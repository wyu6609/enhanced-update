import {panelValues} from './panelValues.js'
import {unpackPanels} from '../panelDownload.js'
import {at} from './parts.js'
import {cargoTrim} from './rav4Cargo.js'
import {insetPanorama} from './rav4Panorama.js'
import {brightwork,finishXA50} from './rav4Trim.js'
import {refinePaint} from './panelNormals.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {moveIslands,transfer} from '../cars/fleetFit.js'
// 2023 XA50 exterior adaptation. See public/rav4/CREDITS.txt for attribution.
// Keep the original engine, underbody, wheel wells, hitch, cabin and mechanisms.
import * as T from 'three'
const retained = new Set(['bay','wheelLiner','chassisLiner','trim','dash','seats','foldedBackrest',
  'outlet','gateCamera','pillarLiner','doorLatch'])
export function retainHybridPart(part) {
  const { assembly } = part.userData
  return part.name === 'engine-bay' || retained.has(assembly) || /^(curt|doorHingeBase:|doorStriker:)/.test(assembly)
}

function finish(id, m, map, assembly) {
  let mat
  if (assembly === 'gateStopLamp') {
    const lens = m === 5
    mat = new T.MeshStandardMaterial({
      color: lens ? 0xc61624 : 0xff4932, roughness: .19, metalness: .16,
      map: lens ? null : map, emissive: lens ? 0x5c0207 : 0xe01914,
      emissiveMap: lens ? null : map, transparent: lens, opacity: lens ? .56 : 1, depthWrite: !lens,
    })
  } else if (m === 8 || m === 14) {
    mat = new T.MeshPhysicalMaterial({color:0xebebea,roughness:.25,metalness:.26,clearcoat:.58,clearcoatRoughness:.19})
    mat.name = 'pearl-paint'
    mat.userData.bodyPaint = true
  } else if (m === 5 || m === 16 || m === 15) {
    const rear = m === 15, lens = [95,97].includes(id)
    mat = new T.MeshStandardMaterial({
      color:rear ? 0xb30b16 : lens ? 0xaebac7 : 0x142234, metalness: .15, roughness:.12,
      transparent:true, depthWrite:false, opacity:rear ? .53 : lens ? .18 : (id===8 || id===12) ? .42 : .54,
    })
  } else if (m === 3) {
    mat = new T.MeshStandardMaterial({color:0xb7c9d8, metalness:.93, roughness:.1})
  } else {
    mat = new T.MeshStandardMaterial({
      color:map ? 0xffffff : 0x28292b, map:map || null, metalness:m===13 ? .58 : .2, roughness:(m===2 || m===12) ? .36 : .52,
      alphaTest:map ? .35 : 0,
    })
    if (m === 12) {
      mat.emissiveMap = map
      mat.emissive.set(0xffffff)
      mat.emissiveIntensity = .23
    }
  }
  mat.side = T.DoubleSide
  mat.forceSinglePass = true
  return mat
}

// Pack contiguous vertex and index ranges for the inspection splitter.
// Keep the original materials and draw count in the assembled car.
function partitionBody(mesh, id) {
  const source = new T.Group().add(mesh)
  const geometries = [], pieces = []
  let end = 0, until = 0
  function collect(group, assembly) {
    for (const {geometry} of group.children) {
      end += geometry.attributes.position.count
      until += geometry.index.count
      pieces.push({assembly, end, until})
      geometries.push(geometry)
    }
  }
  function take(select) {
    const group = new T.Group()
    moveIslands(source, group, null, select)
    return group
  }
  function split(group, name, bySide = true) {
    const left = new T.Group()
    transfer(group, left, (x, y, z) => z > 0)
    collect(left, bySide ? name + 'Left' : name)
    collect(group, bySide ? name + 'Right' : name)
  }
  if (mesh.userData.assembly === 'roof') {
    // Keep complete welded sections across the cowl and hatch, including
    // the hinge fittings. Only then split the door openings by side.
    if (!mesh.material.transparent) {
      collect(take(({min,max}) => (min.z <= 0 && max.z >= 0) ||
        (min.x > 1.59 && Math.max(-min.z, max.z) < 0.7)), 'crossBody')
      split(take(({min,max}) => min.x > 1.22 || (min.x > 0.9 && max.x > 1.72)), 'rearQuarter')
    }
    split(source, mesh.material.transparent ? 'quarterGlass' : 'sideCage')
  } else if (id === 31) {
    // The black plastic batch contains the entire lower lip and grille.
    // Keep each molded island intact, including the small parking sensors.
    collect(take(({min}) => min.y < 0.30), 'frontBumperValance')
    split(take(({min,max}) => min.z > 0.73 || max.z < -0.73), 'frontBumperSideInsert', false)
    collect(take(({min}) => min.y > 0.90), 'frontBumperGarnish')
    collect(take(({min,max}) => min.z > 0.63 || max.z < -0.63), 'frontBumperCover')
    collect(source, 'frontBumperGrille')
  } else if (id === 32 || id === 36) {
    // The tiny lens below the oval belongs to the grille.
    if (id === 32) collect(take(({max}) => max.y < 0.80), 'frontBumperGrille')
    collect(source, 'frontBumperEmblem')
  } else {
    // Separate the left and right insert lenses before measuring their centers.
    split(source, 'frontBumperSideInsert', false)
  }
  mesh.removeFromParent()
  if (geometries.length > 1) {
    mesh.geometry = mergeGeometries(geometries)
    for (const g of geometries) g.dispose()
  }
  mesh.geometry.userData.pieces = pieces
}

export async function loadHybridBody(report,signal) {
  const local = typeof document === 'undefined'
  const res = local
    ? new Response(process.getBuiltinModule('fs').readFileSync('public/rav4/hybrid-v2.dat'))
    : await fetch('./rav4/hybrid-v2.dat',{signal})
  if (!res.ok) throw new Error('Unable to load RAV4 body '+res.status)
  const buf = await unpackPanels(res,report)
  const head = new DataView(buf).getUint32(0,true)
  const { images, parts } = JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,head-4)))
  const maps = new Map(), materials = new Map(), loader = new T.TextureLoader()
  if (!local) await Promise.all(Object.values(images).map(async ([offset,length,type])=>{
    if (maps.has(offset)) return
    maps.set(offset,null)
    const url = URL.createObjectURL(new Blob([new Uint8Array(buf,head+offset,length)],{type}))
    try {
      const texture = await loader.loadAsync(url)
      texture.flipY = false
      texture.colorSpace = T.SRGBColorSpace
      texture.wrapS = texture.wrapT = T.RepeatWrapping
      texture.anisotropy = 4
      maps.set(offset,texture)
    } finally { URL.revokeObjectURL(url) }
  }))
  const chrome=brightwork()
  const meshes=parts.map(({id,kind,m,n,count,p,v,uv,i})=>{
    // hybrid-v2 groups the raised AWD letters with the interior door cards.
    // The lettering shares the chrome window finish and its own service offset.
    const awd = (id === 39 && kind[1] === 'rearLeft') || (id === 54 && kind[1] === 'rearRight')
    const key = awd ? 'awd' : kind[0] === 'gateStopLamp' ? 'stop/'+m : [5,15,16].includes(m) ? m+'/'+id : m
    if (!materials.has(key)) materials.set(key,awd ? chrome : finish(id,m,maps.get(images[m]?.[0]) ?? null,kind[0]))
    const g = new T.BufferGeometry()
    const decode = (offset,scale)=>new T.BufferAttribute(panelValues(new Int16Array(buf,head+offset,n*3),scale),3)
    g.setAttribute('position',decode(p,10000))
    g.setAttribute('normal',decode(v,32767))
    if (uv != null) g.setAttribute('uv',new T.BufferAttribute(new Float32Array(buf,head+uv,n*2),2))
    g.setIndex(new T.BufferAttribute(new Uint16Array(buf,head+i,count),1))
    refinePaint(g,materials.get(key))
    const mesh = new T.Mesh(g,materials.get(key))
    mesh.userData.assembly = awd ? 'awd' : kind[0]
    if (kind[1]) mesh.userData.panel = kind[1]
    if (kind[0] === 'roof' || (kind[0] === 'frontBumperCover' && [31,32,33,35,36].includes(id)))
      partitionBody(mesh,id)
    mesh.geometry.userData.indexedParts = true
    mesh.geometry.computeBoundingBox()
    return mesh
  })
  const frame = insetPanorama(meshes.find(m => m.userData.assembly === 'moonroof'))
  return [...finishXA50(meshes,parts,chrome), frame, ...cargoTrim()]
}

// Seat the original retainers inside the replacement stampings. Offsets are
// in metres. Keep the cached worker arrays untouched and move the picking
// bounds along with each part. Relative explosion vectors remain unchanged.
// The four existing fastener stacks sit under the donor rail's removable
// covers. Insets are measured from the original roof kit at the same X.
const roofMounts = {
  'Front': [-.041, -.055],
  'Centre front': [-.030, -.072],
  'Centre rear': [-.026, -.088],
  'Rear': [-.033, -.103],
}
function fitOffset(section, name) {
  // Place the complete camera module under the grab lip, in the opening
  // formerly occupied by the donor camera. Keep the body loom attached.
  if (section === 'backupCamera' || name === 'Liftgate · Backup camera') return [-.036,-.044,0]
  if (name === 'Vapour return' || name === 'Fuel filler neck') return [0,0,-.032]
  if (name === 'Center pillar flange' || name === 'Center pillar reinforcement') return [0,0,-.037]
  if (name === 'Engine bay structure') return [0,-.05,0]
  if (name === 'Radiator support') return [0,-.075,0]
  if (name === 'A-pillar trim') return [.042,-.043,-.037]
  if ((name === 'Rear seat' || name === 'Front seat') && section === 'shell') return [0,0,-.056]
  if (name === 'Front Wheelhouse liner' || name === 'Rear Wheelhouse liner') return [0,0,-.023]
  if (name.includes('roof rail · ')) {
    const station = name.split(' · ')[1].replace(/ (seal|insert|washer|socket screw)$/, '')
    const [height, inset] = roofMounts[station]
    return [0, height - (section === 'roofSkin' ? 0 : .021), inset]
  }
  if (section === 'forwardCamera') return [.086,-.051,0]
  if (section === 'frontRadar') return [.022,-.072,0]
  if (section === 'frontBumper') {
    if (/^Upper (bumper|cover)/.test(name)) return [.061,-.079,0]
    if (/side retainer|Corner cover/.test(name)) return [.02,-.025,-.053]
  }
  if (section === 'rearBumper') {
    if (/retainer|Corner cover/.test(name)) return [-.018,0,-.052]
    if (/garnish|Garnish/.test(name)) return [-.053,0,0]
  }
  if (section === 'leftTrim' || section === 'rightTrim') {
    if (/Plastic arch|Arch molding clip|Arch retainer/.test(name)) return [0,-.014,-.056]
    if (/Rocker|Underbody/.test(name)) return [0,.034,-.039]
  }
  if (section === 'liftgate') {
    // Only move the retained mount hardware. Translating the factory
    // spoiler itself would sink its top skin through the hatch and lamp.
    if (/hinge/i.test(name)) return [-.032,-.054,0]
    if (name.startsWith('Roof cap ')) return [-.086,-.033,-.048]
    // The replacement glass is narrower and its lower edge sits below
    // the old beltline. Fit the retained aperture behind the black frit.
    if (name === 'Window reinforcement') return [-.131,-.044,0,.824]
    if (name === 'Garnish mounting flange') return [-.015,-.094,0,.8]
    if (name === 'Stamped inner panel' || name === 'Pressed aperture flange') return [-.006,-.094,0,.79]
    if (name === 'Liftgate harness') return [-.097,-.035,-.048]
    if (name === 'Roof harness boot') return [-.06,-.032,0]
    if (/^Wiper /.test(name)) return [-.031,-.086,0]
    if (/^Support |^Liftgate support barrel|^Upper ball socket/.test(name)) return [-.114,-.027,-.048]
    if (/Defogger|Glass bonding/.test(name)) return [-.059,-.045,0,.882]
    if (/Garnish retain|weatherstrip|Weatherstrip|retainer/.test(name)) return [-.056,-.02,0]
  }
  if (/Garnish retainer/.test(name)) return [0,.014,-.044]
  if (name === 'Hinge pillar' || name === 'Side roof inner rail') return [0,-.027,-.049]
  if (name === 'Rear inner quarter pillar') return [0,-.027,-.099]
}
// Offsets along the gasket's original side profile. Blend towards the
// sill near the bottom and bring the top corners under the roof flange.
const sealDepth = [[.74,.122],[.82,.091],[1,.083],[1.11,.053],[1.18,.012],
  [1.26,-.060],[1.37,-.124],[1.47,-.107],[1.515,-.095]]
function seatSeal(p) {
  p.x += at(p.y,sealDepth)
  p.z *= 1-.1*T.MathUtils.smoothstep(p.y,.74,1.12)
              -.046*(1-T.MathUtils.smoothstep(p.y,.82,1))
  p.y -= .078*(1-T.MathUtils.smoothstep(Math.abs(p.z),.408,.563))
              *(1-T.MathUtils.smoothstep(p.y,.75,.82))
}

export function seatHybridHardware(root) {
  const delta = new T.Vector3(), point = new T.Vector3()
  for (const mesh of root.children) {
    const g = mesh.geometry
    let pos
    for (const part of mesh.userData.ranges || []) {
      const offset = fitOffset(mesh.name,part.name)
      if (!offset) continue
      if (!pos) {
        pos = g.attributes.position.clone()
        g.setAttribute('position',pos)
      }
      delta.fromArray(offset)
      const side = Math.sign(part.bounds.min.z + part.bounds.max.z)
      if (part.name === 'Rear seat' || part.name === 'Front seat') {
        // Only the upper outboard belt anchors need clearance behind the door frame.
        if (part.bounds.max.y < 1.35 || Math.max(-part.bounds.min.z,part.bounds.max.z) < .645) continue
      }
      delta.z *= side
      const width = offset[3] ?? 1
      // Only shorten the final return. The earlier stations also form
      // the A and B pillar joints and must keep their existing positions.
      const rail = part.name === 'Side roof inner rail'
      const seal = part.name === 'Liftgate opening weatherstrip' || part.name === 'Weatherstrip retaining lip'
      const windowFrame = part.name === 'Window reinforcement'
      const pillar = part.name === 'Rear inner quarter pillar'
      const pressing = part.name === 'Stamped inner panel' || part.name === 'Pressed aperture flange'
      part.bounds.makeEmpty()
      for (let i=part.first;i<part.end;i++) {
        point.fromBufferAttribute(pos,i)
        point.z *= width
        if (part.name === 'Liftgate · Backup camera') point.addScaledVector(delta,T.MathUtils.smoothstep(point.x,2.20,2.26))
        else point.add(delta)
        if (rail && point.x > 1.58) {
          point.x = 1.58
          point.z -= .040 * side
        }
        if (seal) seatSeal(point)
        if (windowFrame) {
          const t=T.MathUtils.clamp((point.y-1.219)/.309,0,1)
          // Fit the upper crossmember under the broad black window border.
          point.x += .145-.089*t
          point.y += -.085+.096*t+.048*Math.sin(Math.PI*t)
          point.z *= .91
        }
        // The donor's C-pillar slopes forward beside the quarter light.
        // Keep the foot in the wheel tub and the upper flange behind the reveal.
        if (pillar) {
          const t=T.MathUtils.clamp((point.y-.927)/.267,0,1)
          const u=T.MathUtils.clamp((point.y-1.194)/.363,0,1)
          point.x -= (.122 + (point.x-1.332)*.55)*t + .117*u
          point.z += (.046+.007*u)*t*side
        }
        // Seat the steel and its opening flanges together between the donor's
        // black liner and painted skin, above the scuff plate when closed.
        if (pressing) {
          const t=T.MathUtils.clamp((point.y-.643)/.529,0,1)
          point.y=.74+.407*t
          point.x+=.012-.016*t
        }
        pos.setXYZ(i,point.x,point.y,point.z)
        part.bounds.expandByPoint(point)
      }
    }
    if (pos) g.computeBoundingSphere()
  }
}
