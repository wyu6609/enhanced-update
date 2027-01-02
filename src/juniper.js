import {setBatchCulling} from './batchCulling.js'
import {explodedPitch} from './explodedPitch.js'
import {refinePaint} from './model/panelNormals.js'
import {Casting} from './cars/castings.js'
import {coolantCoupler} from './cars/evCooling.js'
import {juniperDetail} from './cars/teslaDetail.js'
import {hoodContour} from './cars/hoodContour.js'
import {hoodFittings} from './cars/fleetExteriorFinish.js'
import {juniperHardware} from './cars/electricHardware.js'
import {mechanismTime} from './operatingModes.js'
import {brakePressure,pressureDirection} from './brakePressure.js'
import {wheelAngle} from './cars/evOperation.js'
import {brakeHydraulics} from './cars/brakeHydraulics.js'
import {teslaAero} from './cars/teslaAero.js'
import {factoryFitments} from './cars/factoryFitments.js'
export {createTeslaVision,createParkedCabin} from './animation/teslaVision.js'
import {detailSurface,selectionFinishes} from './model/surfaceDetail.js'
import {fitJuniperSection,fitJuniperSkin} from './juniperExterior.js'
import {overviewOffset} from './juniperLayout.js'
import {resolution} from './renderQuality.js'
import {juniperReveal} from './animation/teslaSequence.js'
import {createDissolve} from './animation/rav4Dissolve.js'
import {juniperCamera,juniperPanels,juniperDoorPose,openJuniper,doorSection} from './animation/juniperDocumentary.js'
import {focusMount} from './animation/focusMount.js'
import {paintedShot} from './animation/transparency.js'
import {createJuniperAnnotations} from './animation/tourAnnotations.js'
import * as T from 'three'
import {glassMaterial,wholeCarFade} from './animation/xray.js'
import {fitGlass,fitSeal,matchGlassEdges} from './juniperGlass.js'
import {decode, shot, includesPart, generatedWheel, juniperArchive} from './flux.js'
import {disposeTree} from './model/renderResources.js'
import partText from './juniper-parts.json' with {type:'json'}

// The original PartText catalog pairs the name and description of each
// part, in FluxLanguages.h order. "zh" is the Cantonese asset stem.
const textByKey = new Map(partText.map(row => [row[0],row]))
const columns = {
  zh:7, yue:1, 'yue-Hant':1, 'zh-Hant':1,
  hi:3, 'hi-IN':3, bn:5, 'bn-BD':5,
  cmn:7, 'cmn-Hans':7, 'zh-Hans':7,
}

function partLabel({key,name,description},language) {
  const row = textByKey.get(key)
  const i = columns[language]
  return row && i ? {key,name:row[i],description:row[i+1]} : {key,name,description}
}

// The Flux export groups the panoramic panel, rear window and lamp covers
// under one name. Exclude optics and the windshield from the privacy tint.
export function surface({key,id,finish,imported}) {
  if(imported && key==='rearBar' && finish==='tail')return 'indirectTail'
  if(imported)return finish
  if (finish==='black' && ['screenFront','screenRear','sunroof'].includes(key))return 'frit'
  if (/^[fr][lr]_cover$/.test(key) && finish==='satin')return 'graphite'
  if (key==='frontLightbar' && (finish==='led' || finish==='white'))return 'runningLight'
  if (finish === 'roof') {
    if(key==='screenRear') return 'smoke'
    return key === 'sunroof' ? 'panorama' : 'lens'
  }
  if (id === 'sensors' && finish === 'glass') return 'lens'
  if (finish === 'glass' && id === 'body' && key !== 'screenFront') return 'smoke'
  return finish
}

const finishes = {
  indirectTail:[0x6a0a0f,.16,.48,0x8e0204],
  intake:[0x08090a,0,.86],
  graphite:[0x52575e,.68,.26],
  runningLight:[0xffffff,.03,.16,0xffffff],
  diffuser:[0x24303e,.06,.14,0x04090e],
  panorama:[0x07090c,.25,.115], smoke:[0x0b1016,.22,.10],
  paint:[0xedeeef,.34,.24], black:[0x17191c,.34,.28], satin:[0x41454d,.52,.36],
  rubber:[0x191a1c,.03,.74], cast:[0x676d75,.52,.48], steel:[0xabb3b8,.72,.28],
  chrome:[0xd5d9e0,.78,.16], glass:[0x48555e,.16,.085], fabric:[0x353839,.04,.88],
  blue:[0x1663b6,.3,.23], amber:[0xee821e,.2,.17], lens:[0x384554,.12,.06],
  led:[0xe7fbff,.25,.18,0xc0ecff], white:[0xe6e6e4,.12,.44], red:[0xb81714,.18,.26],
  tail:[0xbd0f14,.22,.2,0xa40308], leather:[0x25282c,.04,.55],
  screen:[0x132638,.23,.14], copper:[0xbc622c,.56,.31], orange:[0xf27215,.12,.5]
}

export function material(name) {
  const [color,metalness,roughness,emissive=0]=finishes[name]
  if (name === 'panorama' || name === 'smoke') {
    const pane = new T.MeshPhysicalMaterial({
      name: name==='smoke' ? 'Smoked glass (30% visible)' : 'Gloss black roof', color, roughness, metalness,
      clearcoat: .92, clearcoatRoughness: .065, envMapIntensity: .16,
      transparent: true, opacity: name==='smoke' ? .70 : .94, depthWrite: false, side: T.DoubleSide,
    })
    pane.forceSinglePass = true
    return pane
  }
  if(name==='diffuser')return new T.MeshStandardMaterial({
    name,color,metalness,roughness,emissive,emissiveIntensity:1.1,side:T.DoubleSide,
    transparent:true,opacity:.42,depthWrite:false,forceSinglePass:true,
  })
  if(name==='runningLight')return new T.MeshStandardMaterial({
    name,color,metalness,roughness,emissive,emissiveIntensity:1.35,side:T.DoubleSide,toneMapped:false,
  })
  if(name==='glass')return new T.MeshPhysicalMaterial({
    name:'Laminated windshield',color:0x34404c,roughness:.115,metalness:.18,
    clearcoat:1,clearcoatRoughness:.085,transparent:true,opacity:.38,
    side:T.DoubleSide,forceSinglePass:true,depthWrite:false,
  })
  // An upward-facing reflector, illuminated from the underside of the
  // spoiler. Use local coordinates so the wash stays attached on opening.
  if(name==='indirectTail'){
    const m=new T.MeshStandardMaterial({name,color,metalness,roughness,emissive,side:T.DoubleSide})
    m.customProgramCacheKey=()=>'juniper-indirect-reflector'
    m.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec2 vReflector;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\n vReflector=position.yz;')
      shader.fragmentShader='varying vec2 vReflector;\n'+shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',`
          #include <emissivemap_fragment>
          float height=vReflector.x+0.015*smoothstep(0.36,0.69,abs(vReflector.y));
          float wash=smoothstep(0.994,1.067,height);
          float beam=1.0-smoothstep(0.001,0.014,abs(height-1.07));
          totalEmissiveRadiance*=0.22+2.1*wash+3.2*beam;
        `)
    }
    return m
  }
  const transparent=name==='lens'
  const m=new T.MeshStandardMaterial({color,metalness,roughness,emissive,
    side:T.DoubleSide, transparent, opacity:transparent ? .31 : 1,
    depthWrite:!transparent})
  m.forceSinglePass=true
  return m
}

async function read(url,signal) {
  const res=await fetch('./juniper/'+url,{signal})
  if(!res.ok) throw Error('Unable to load '+url)
  return res
}

// Flux/HUD.cpp gives the small camera modules a vehicle outline. Coordinates
// here use the exported mesh axes in metres. Signal lines follow the actual
// camera and computer pivots as the components separate.
function sensorGuides(root, parts) {
  const guides=new T.Group()
  root.add(guides)
  const edges=[]
  function line(points) {
    for(let i=1;i<points.length;i++) edges.push(points[i-1],points[i])
  }
  for(const side of [-1,1]) {
    const point=([x,y,z])=>new T.Vector3(-x,z,side*y).multiplyScalar(.01)
    line([[230,0,79],[218,82,82],[144,95,101],[79,94,106],[0,94,109],
      [-91,94,115],[-145,95,119],[-212,93,120],[-239,80,117],[-244,0,117]].map(point))
    line([[230,0,81],[184,74,88],[105,80,103],[37,73,138],[0,71,149],
      [-45,70,157],[-106,75,152],[-160,82,138],[-216,85,121],[-244,0,117]].map(point))
    for(const axle of [-144.5,144.5]) {
      line(Array.from({length:41},(_,i)=>{
        const t=i*Math.PI/20
        return point([axle+35.6*Math.cos(t),81.8,35.6*(1+Math.sin(t))])
      }))
    }
  }
  const outline=new T.LineSegments(new T.BufferGeometry().setFromPoints(edges),
    new T.LineBasicMaterial({color:0x8194b3,transparent:true,opacity:.7,depthWrite:false}))
  guides.add(outline)
  const computer=parts.get('aiComputer')
  const cameras=[...parts.values()].filter(p=>p.optic)
  const links=new T.BufferGeometry()
  const position=new T.BufferAttribute(new Float32Array(cameras.length*6),3)
  links.setAttribute('position',position)
  const signals=new T.LineSegments(links,
    new T.LineBasicMaterial({color:0x377fff,transparent:true,opacity:.75,depthWrite:false}))
  signals.frustumCulled=false
  guides.add(signals)
  const pin=new T.SphereGeometry(.048,16,10)
  const road=new T.MeshBasicMaterial({color:0x3277fa,transparent:true,opacity:.65,depthWrite:false})
  const cabin=new T.MeshBasicMaterial({color:0x0aa076,transparent:true,opacity:.65,depthWrite:false})
  for(const p of cameras) {
    const marker=new T.Mesh(pin,p.key==='cabinCam' ? cabin : road)
    marker.userData.key=p.key
    p.node.add(marker)
    p.marker=marker
  }
  return (mode,amount,filmTime,selected,installed)=>{
    guides.visible=mode==='sensors'
    outline.visible=!installed && amount<.01
    for(const [i,p] of cameras.entries()) {
      const active=selected?.key && parts.get(selected.key)?.optic ? selected.key===p.key :
        filmTime===null || (filmTime>=155.7)===(p.key==='cabinCam')
      p.marker.visible=guides.visible
      p.marker.scale.setScalar(active ? 1 : .65)
      if(!guides.visible) continue
      const end=computer.node.position
      const start=active ? p.node.position : end
      position.setXYZ(2*i,start.x,start.y,start.z)
      position.setXYZ(2*i+1,end.x,end.y,end.z)
    }
    if(guides.visible) position.needsUpdate=true
  }
}

// Collect opaque sections by finish before decoding. Keeping each batch
// below 65,536 vertices preserves the export's 16-bit index footprint.
// A hidden shell section lives in an already-uploaded buffer, so revealing
// it during Explode only changes which instances are drawn.
// A batch draws with a single material. Separate the outer envelope from
// the high-voltage path even when both use the same original finish.
function powerPart(p) {
  return ['front','rear','pack','charging'].includes(p.id) && includesPart(p,p.id,0)
}
// Give the locator shell its own finish without duplicating geometry. Lights
// and brake hardware must remain independently visible inside those batches.
function landmark(p) {
  return (p.id==='body' && !includesPart(p,'headlights',0) && !includesPart(p,'taillights',0)) ||
    (p.id==='wheels' && /_(tire|rim|cover)$/.test(p.key))
}

// A steel batch can contain the active rotor and unrelated suspension.
// For mixed batches, filter Three's culled draw list by material group.
// All groups share the uploaded buffers and each instance draws once.
function contextBatch(mesh,parts,glass,veil,finishes) {
  const {keys,finish,power,landmark}=mesh.userData
  const members=keys.map(key=>parts.get(key))
  const pair=[finish,glass]
  const prepare=mesh.onBeforeRender
  let drawing=0
  for(let i=0;i<3;i++)mesh.geometry.addGroup(0,mesh.geometry.index.count,i)
  mesh.onBeforeRender=function(renderer,scene,camera,geometry,material,group) {
    drawing=group?.materialIndex??pair.indexOf(material)
    prepare.call(this,renderer,scene,camera,geometry,material,group)
  }
  mesh.setCustomSort(list=>{
    let count=0
    for(const item of list) {
      if(members[item.index].layer===drawing)list[count++]=item
    }
    list.length=count
  })
  // Three raycasts a BatchedMesh through an internal mesh without groups.
  // Use the single source material for that pass so mixed groups still pick.
  const cast=mesh.raycast
  mesh.raycast=function(ray,hits) {
    const drawn=this.material
    this.material=finish
    try {cast.call(this,ray,hits)} finally {this.material=drawn}
  }
  return (xray,highlight,braking)=>{
    const mixed=members.some(p=>p.layer!==members[0].layer)
    pair[0]=(highlight && landmark && landmark!==highlight)||xray&&(!power||braking) ? veil : finish
    mesh.sortObjects=mixed
    if(members.some(p=>p.layer===2))pair[2]=finishes.get(finish)
    else pair.length=2
    mesh.material=mixed?pair:pair[members[0].layer]
  }
}
function planBatches(sections, materials) {
  const byFinish=new Map()
  return sections.map(section=>{
    const finish=surface(section)
    if(finish==='frit' || materials[finish].transparent) return null
    const key=finish+'/'+(landmark(section)?section.id:powerPart(section))
    let batch=byFinish.get(key)
    if(!batch || batch.vertices+section.length>65535) {
      batch={vertices:0,indices:0,count:0}
      byFinish.set(key,batch)
    }
    batch.vertices+=section.length
    batch.indices+=section.count
    batch.count++
    return batch
  })
}

function addSection(root, batch, part, geometry, mat, finish) {
  const hinge=doorSection(part.key,geometry,finish)
  if(hinge){
    // A single pickable part can span both doors and the fixed quarter
    // window. Fit each pane or card to its own hinge, not the full flank.
    part.splitDoor??=new Map()
    if(!part.splitDoor.has(hinge))part.splitDoor.set(hinge,new T.Box3())
    part.splitDoor.get(hinge).union(geometry.boundingBox)
  }
  if(!batch) {
    // Keep transparent surfaces separate for back-to-front sorting.
    const mesh=new T.Mesh(geometry,mat)
    mesh.userData={key:part.key,finish,hinge}
    part.node.add(mesh)
    return
  }
  if(!batch.mesh) {
    const mesh=new T.BatchedMesh(batch.count,batch.vertices,batch.indices,mat)
    mesh.sortObjects=false
    mesh.frustumCulled=false
    mesh.userData.keys=[]
    mesh.userData.finish=mat
    mesh.userData.power=powerPart(part)
    mesh.userData.landmark=landmark(part) ? part.id : null
    batch.mesh=mesh
    root.add(mesh)
  }
  const mesh=batch.mesh
  const instance=mesh.addInstance(mesh.addGeometry(geometry))
  mesh.userData.keys[instance]=part.key
  mesh.setColorAt(instance,mat.userData.base)
  part.instances.push({mesh,instance,hinge})
}

// Clear the undertray and outer panels before moving the frame through
// the cabin. Each path is reversible so scrubbing never changes the fit.
export function separationFor({key,id},amount) {
  // Clear the tightly packed nose and rocker cavities by the time the
  // shell appears at 23%. Ease out gradually so the dial still has travel.
  const s=amount+amount*(1-amount)*(.18+4*(1-amount)**3)
  if(key==='undertray')return 1-(1-s)**11
  if(key==='steering_column')return 1-(1-s)**5
  if(key==='rearCam')return 1-(1-s)**4
  if(key==='shell_roof_front')return s
  // Lead with outer closures, follow with glazing and lamps, then expose
  // the inner structure. Leave useful travel in the second half of the dial.
  if(/^(hood|sunroof|deck|frontDoor[LR]|rearDoor[LR])$/.test(key))return 1-(1-s)**2
  if(id==='body'||key==='noseCam'||(id==='wheels'&&!key.endsWith('_hub')))return s+.55*s*(1-s)
  if(id==='cabin'||id==='sensors')return s+.24*s*(1-s)
  return s
}

// The side glass shares one pick target per flank. Lift the two movable
// panes clear of the surround, leaving the fixed quarter in its own frame.
function paneOffset(out,hinge,spread) {
  return out.set(hinge.startsWith('front')?-.21:.21,.47,0).multiplyScalar(spread)
}

// Carpet wraps the rear dampers and charging loom, then turns out under the
// quarter glass. Attach both returns to the cargo floor for cutaway views.
function cargoReturns() {
  const positions=[],indices=[]
  for(const side of [-1,1]){
    let last
    // Longitudinal station, clear half-width, wheelhouse crown, outer lip.
    for(const [x,z,h,lip] of [[1.125,.51,1.026,.739],[1.255,.476,1.035,.736],
      [1.5,.472,1.038,.726],[1.72,.479,1.032,.713],[1.972,.495,1.02,.688],
      [2.132,.499,1.014,.656]]){
      const start=positions.length/3
      for(const [w,y] of [[z,.653],[z,h-.052],[z+.015,h-.018],[z+.051,h],[lip,h],[lip,h-.19]]){
        positions.push(x,y,w*side)
        const i=positions.length/3-1
        if(last!==undefined && i>start){
          const j=last+i-start
          indices.push(j-1,i-1,i,j-1,i,j)
        }
      }
      last=start
    }
  }
  // Tuck a short transverse return under the rear cushion at the joint
  // between the seat pan and the stepped luggage floor.
  const i=positions.length/3
  for(const z of [-.56,.56])positions.push(.902,.52,z,1.065,.634,z,1.228,.65,z)
  indices.push(i,i+1,i+4,i,i+4,i+3,i+1,i+2,i+5,i+1,i+5,i+4)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

// A single selection owns these bytes. decode() expands its deltas in place.
export async function prepareBody({signal,progress=()=>{}}={}) {
  return Promise.all([
    read(juniperArchive+'.json',signal).then(r=>r.json()),
    read(juniperArchive+'.dat',signal).then(r=>{
      const total=Number(r.headers.get('Content-Length'))
      let stream=r.body
      if(total>0 && typeof TransformStream!=='undefined') {
        let received=0, last=0
        stream=stream.pipeThrough(new TransformStream({
          transform(chunk,controller) {
            received+=chunk.byteLength
            const percent=Math.min(38,Math.floor(38*received/total))
            if(percent>last) {
              progress(.12+percent/100,'Reading component data')
              last=percent
            }
            controller.enqueue(chunk)
          }
        }))
      }
      return new Response(stream.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    }),
  ])
}

export async function loadCar({renderer,scene,camera,profile,shadow,environment,glassFade,build,progress=()=>{},frameCamera,signal,preview,takeBody,loadLog}) {
  progress(.12,'Reading component data')
  const [data,bytes]=await (takeBody?takeBody():prepareBody({signal,progress}))
  if(signal?.aborted)throw signal.reason??new DOMException('Vehicle changed','AbortError')
  loadLog?.mark('bodyReady')
  progress(.54,'Decoding 3D geometry')
  const root=new T.Group(), parts=new Map()
  if(preview)scene.add(root)
  const materials=Object.fromEntries(Object.keys(finishes).map(k=>[k,material(k)]))
  // Explicitly bind the env map so Three uses the roof's own intensity
  // instead of the brighter studio setting used for the white bodywork.
  materials.panorama.envMap=materials.smoke.envMap=environment
  materials.panorama.envMapIntensity=.30
  materials.intake.envMap=environment
  materials.intake.envMapIntensity=.04
  materials.glass.envMap=environment
  materials.glass.envMapIntensity=.46
  for(const mat of Object.values(materials)) {
    if(mat.name==='diffuser'||mat.transparent) continue
    mat.userData.base=mat.color.clone()
    mat.color.setHex(0xffffff)
  }
  // Painted returns follow the hood, rails and hatch when separated.
  // Black edge bands stay attached to their own glass.
  materials.surround=material('paint')
  materials.paint.userData.bodyPaint=materials.surround.userData.bodyPaint=true
  materials.frit=new T.MeshStandardMaterial({color:0x080a0e,metalness:.18,roughness:.18,
    envMap:environment,envMapIntensity:.16,side:T.DoubleSide})
  for(const name of ['paint','surround','leather','fabric','rubber']){
    detailSurface(materials[name],name==='rubber'?'rubber':/paint|surround/.test(name)?'pearl':'hide',profile)
  }
  const trim=[]
  // Keep the original wheel part keys, offsets and labels, but replace the
  // oversized donor faces with three batches for the 19-inch Crossflow.
  const sections=data.sections.filter(s=>!generatedWheel(s))
  // Plan the original batches once. Only the structure that the assembled
  // view hides can wait, even when the user turns the camera underneath.
  const sectionBatches=planBatches(sections,materials)
  let completed=0
  function* assemble(unpack,hidden=false) {
    const glazing={}
    for(const [indexInFile,s] of sections.entries()) {
      if(preview&&includesPart(s,'all',0)===hidden)continue
      signal?.throwIfAborted()
      const raw=unpack(s)
      // The imported liftgate combines two badges. The US car keeps only
      // MODEL Y below the 791 mm gap. Filter complete faces before batching.
      if(s.imported && s.key==='deck' && s.finish==='chrome'){
        const {index,position}=raw
        let end=0
        for(let i=0;i<index.length;i+=3){
          if(position[index[i]*3+1]>.791)continue
          index.copyWithin(end,i,i+3)
          end+=3
        }
        raw.index=index.subarray(0,end)
      }
      if(s.imported || s.key==='chargeDoor')fitJuniperSkin(s,raw)
      else fitJuniperSection(s,raw)
      // The imported rotors and fixed calipers were 10.8 mm above the hub.
      if(s.imported && /_(rotor|caliper)$/.test(s.key) && s.id==='wheels'){
        for(let i=1;i<raw.position.length;i+=3)raw.position[i]-=.01083
      }
      const finish=surface(s)
      let fitted
      if(finish==='frit') fitted=fitSeal(s.key,raw,glazing[s.key])
      else if(!s.imported && (s.key==='screenFront' || s.finish==='roof' && finish!=='lens')) {
        fitted=glazing[s.key]=fitGlass(s.key,raw)
      }
      const {position,normal}=fitted||raw
      const index=fitted ? fitted.regions.find(r=>r.region==='pane').index : raw.index
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.BufferAttribute(position,3))
      g.setAttribute('normal',new T.BufferAttribute(normal,3,true))
      g.setIndex(new T.BufferAttribute(index,1))
      g.computeBoundingBox()
      // Both dark inserts share the fascia's pick key and service pose.
      // Only the lower lip lies entirely below 350 mm in the fitted model.
      const group=s.key==='nose' && finish==='intake'
        ? (g.boundingBox.max.y<.35?'noseLip':'noseIntake') : s.key
      let part=parts.get(group)
      if(!part) {
        part={...s,node:new T.Group(),instances:[],bounds:new T.Box3(),offset:new T.Vector3(...s.offset).multiplyScalar(.001)}
        parts.set(group,part)
        root.add(part.node)
      }
      part.bounds.union(g.boundingBox)
      if(finish==='lens' && /^headlight[LR]$/.test(s.key) && s.length===2499) {
        const panel=new T.BufferGeometry()
        panel.setAttribute('position',g.attributes.position)
        panel.setAttribute('normal',g.attributes.normal)
        const count=48*8*6
        panel.setIndex(new T.BufferAttribute(index.subarray(0,count),1))
        g.setIndex(new T.BufferAttribute(index.subarray(count),1))
        addSection(root,null,part,panel,materials.diffuser,'diffuser')
      }
      // The painted glass surround shares vertices with the pane.
      if(finish==='paint')refinePaint(g,materials[finish])
      // Read the painted section while its original vertices are available.
      // The stamped inner hood follows the same panel and pick key even
      // after the outer skin enters the shared body paint batch.
      if(group==='hood'&&finish==='paint'){
        const contour=hoodContour(new T.Mesh(g,materials[finish]))
        const casting=contour&&hoodFittings(contour,'juniper')
        if(casting?.parts.length){
          const inner=casting.merge()
          materials.hoodTrim=new T.MeshStandardMaterial({vertexColors:true,metalness:.24,roughness:.55,side:T.DoubleSide})
          trim.push(['hood',inner,'hoodTrim'])
        }
      }
      addSection(root,sectionBatches[indexInFile],part,g,materials[finish],finish)
      if(hidden){
        // A drag can redraw the preview between generator steps.
        part.node.visible=false
        const item=part.instances.at(-1)
        if(item)item.mesh.setVisibleAt(item.instance,false)
      }
      if(fitted) for(const r of fitted.regions) {
        if(r.region==='pane')continue
        const border=new T.BufferGeometry()
        border.setAttribute('position',g.attributes.position)
        border.setAttribute('normal',g.attributes.normal)
        border.setIndex(new T.BufferAttribute(r.index,1))
        const band=r.region==='frit'
        trim.push([band?s.key:r.region,border,band?'frit':'surround'])
      }
      if(++completed%32===0)progress(.62+.32*completed/sections.length)
      yield
    }
    if(hidden)return
    const crossflow=teslaAero('juniper',profile)
    const wheelBatches={}
    for(const s of data.sections){
      if(!generatedWheel(s)||parts.has(s.key))continue
      const kind=s.key.slice(3),finish='crossflow_'+kind
      const {geometry,material}=crossflow[kind]
      material.userData.base=material.color
      materials[finish]=material
      const batch=wheelBatches[kind]??={count:4,vertices:geometry.attributes.position.count*4,indices:geometry.index.count*4}
      // 1,636 mm track at wheel centre for both axles on 19-inch wheels.
      // https://service.tesla.com/docs/ModelY/ServiceManual/2025/en-us/GUID-0F747E8A-CCE5-4788-9F14-5008EC8FD846.html
      const sign=s.key[1]==='l'?1:-1
      const g=geometry.clone()
      if(sign<0)g.rotateY(Math.PI)
      g.translate(s.key[0]==='f'?-1.445:1.445,factoryFitments.juniper.front.R,sign*.818)
      g.computeBoundingBox()
      const part={...s,finish,node:new T.Group(),instances:[],bounds:g.boundingBox,offset:new T.Vector3(...s.offset).multiplyScalar(.001)}
      parts.set(s.key,part)
      root.add(part.node)
      addSection(root,batch,part,g,material,finish)
      yield
    }
    matchGlassEdges(glazing.screenFront,glazing.sunroof)
    matchGlassEdges(glazing.sunroof,glazing.screenRear)
  }
  // Release the decoder and its full archive as soon as both passes finish.
  let unpack=decode(data,bytes)
  progress(.62,'Assembling vehicle')
  await build(assemble(unpack))
  signal?.throwIfAborted()
  if(parts.has('cargo')){
    materials.cargoTrim=new T.MeshStandardMaterial({color:0x22262a,roughness:.92,side:T.DoubleSide})
    trim.push(['cargo',cargoReturns(),'cargoTrim'])
  }
  const extremum=new T.Vector3()
  for(const [key,geometry,finish] of trim) {
    const part=parts.get(key)
    for(const i of geometry.index.array)part.bounds.expandByPoint(extremum.fromBufferAttribute(geometry.attributes.position,i))
    addSection(root,null,part,geometry,materials[finish],finish)
  }
  const showroomBounds=new T.Box3()
  const visible=[]
  const out=new T.Vector3(), right=new T.Vector3(), up=new T.Vector3(), point=new T.Vector3()
  const box=new T.Box3(), sectionBox=new T.Box3(), center=new T.Vector3(), delta=new T.Vector3()
  const rad=Math.PI/180
  const slope=.91*Math.tan(9*rad)
  const fitCorners=new Uint8Array(4)
  // Each signed screen edge reaches its maximum at a single box corner.
  // Retain the original dot products and division order at those corners.
  function supportCorner(axis,k){
    return (out.x+axis.x*k<0?1:0)|(out.y+axis.y*k<0?2:0)|(out.z+axis.z*k<0?4:0)
  }
  // Use the same per-part camera fit for the installed preview and full car.
  function fitOrbit(yaw,pitch,fixed,trace=false){
    box.getCenter(center)
    out.set(-Math.cos(yaw)*Math.cos(pitch),Math.sin(pitch),Math.sin(yaw)*Math.cos(pitch))
    right.crossVectors(camera.up,out).normalize()
    up.crossVectors(out,right)
    fitCorners[0]=supportCorner(up,1/slope)
    fitCorners[1]=supportCorner(up,-1/slope)
    fitCorners[2]=supportCorner(right,1/(slope*camera.aspect))
    fitCorners[3]=supportCorner(right,-1/(slope*camera.aspect))
    let radius=.12
    for(const p of visible) {
      const {min,max}=trace ? box : p.framing
      if(trace||fixed) delta.copy(center).negate()
      else delta.copy(p.node.position).sub(p.center).sub(center)
      for(let j=0;j<4;j++) {
        const i=fitCorners[j]
        point.set(i&1?min.x:max.x,i&2?min.y:max.y,i&4?min.z:max.z).add(delta)
        const edge=Math.max(Math.abs(point.dot(up)),Math.abs(point.dot(right))/camera.aspect)
        radius=Math.max(radius,point.dot(out)+edge/slope)
      }
      if(trace) break
    }
    camera.position.copy(center).addScaledVector(out,radius)
    camera.lookAt(center)
    return radius
  }
  function projectOrbit(radius){
    camera.near=.005*radius
    camera.far=4*radius
    camera.updateProjectionMatrix()
    frameCamera?.(camera,radius)
  }
  if(preview){
    for(const p of parts.values()){
      if(p.id==='body'||p.id==='wheels')showroomBounds.union(p.bounds)
      p.framing=p.bounds
      visible.push(p)
      box.union(p.bounds)
    }
    try{
      const shown=preview({showroomBounds,draw(state,orbit){
        const yaw=(orbit.yaw+(state.yaw??0))*rad
        const pitch=T.MathUtils.clamp(orbit.pitch+(state.pitch??0),-82,82)*rad
        shadow.visible=true
        shadow.material.opacity=1
        camera.zoom=orbit.zoom
        projectOrbit(fitOrbit(yaw,pitch,true))
      }})
      if(shown)await new Promise(requestAnimationFrame)
    }catch(error){console.warn('Juniper preview unavailable',error)}
    signal?.throwIfAborted()
    await build(assemble(unpack,true))
    signal?.throwIfAborted()
  }
  unpack=null
  // Anchor both hose connections to the receiving cutaway, independent
  // of its cooling loop. These coordinates follow the imported tubing.
  const {batteryFeed,batteryReturn,pcsFeed,rearInverter}=data.thermalPaths
  materials.coupling=new T.MeshStandardMaterial({vertexColors:true,metalness:.45,roughness:.4})
  juniperHardware(parts,materials.coupling)
  for(const [key,feed,outlet,sign] of [['packCooling',batteryFeed,batteryReturn,-1],['pcs',pcsFeed,rearInverter,1]]){
    const p=parts.get(key),coupling=new Casting()
    for(const port of [feed.at(-1),outlet[0]])coolantCoupler(coupling,port.map(x=>x*.001),sign)
    const mesh=coupling.bake(p.node,materials.coupling)
    mesh.userData={key,finish:'coupling'}
    mesh.geometry.computeBoundingBox()
    p.bounds.union(mesh.geometry.boundingBox)
  }
  // Attach the missing
  // pressure circuit using the fitted caliper centres, before pivot setup.
  const corners=['fl','fr','rl','rr'].map(prefix=>{
    const center=key=>parts.get(prefix+'_'+key).bounds.getCenter(new T.Vector3())
    const {x,y,z}=center('hub')
    return {x,y,z,clamp:center('caliper').toArray()}
  })
  const hydraulicParts=[]
  brakeHydraulics((name,id,offset,description)=>{
    const key='hydraulic_'+hydraulicParts.length,node=new T.Group()
    const p={key,name,id,description,node,instances:[],offset:new T.Vector3(...offset)}
    hydraulicParts.push(p)
    root.add(node)
    parts.set(key,p)
    return node
  },corners,'juniper')
  for(const p of hydraulicParts){
    p.bounds=new T.Box3().setFromObject(p.node)
    const mesh=p.node.children[0]
    materials.hydraulics=mesh.material
    mesh.userData={key:p.key,finish:'hydraulics'}
  }
  juniperDetail(parts,profile,materials)
  // Measure the installed shell once, before doors or exploded offsets move it.
  const low=profile?.tier==='Low'
  for(const [group,p] of parts) {
    p.center=p.bounds.getCenter(new T.Vector3())
    p.overviewOffset=overviewOffset(group,p.offset)
    // These classifications depend only on the installed part ID and key.
    p.landmark=landmark(p)
    p.power=powerPart(p)
    p.brake=includesPart(p,'brakes',0)
    if(p.id==='body'||p.id==='wheels')showroomBounds.union(p.bounds)
    // The tray, upper covers and suspension can show through the wheel
    // openings. Only skip the enclosed assemblies in a closed exterior.
    p.enclosed=low&&(p.id==='front'||p.id==='rear'||
      (p.id==='pack'&&!['packTray','packLid','bayCover'].includes(p.key)))
    // The asymmetrical wheel trim still turns around the axle.
    if(p.imported && /_(cover|rotor|rim)$/.test(p.key) && p.id==='wheels'){
      const axle=parts.get(p.key.slice(0,3)+'tire').bounds.getCenter(new T.Vector3())
      p.center.x=axle.x
      p.center.y=axle.y
    }
    p.spin=({rotor:9,gear:-3,wheel:1}[p.motion]||0)
    for(const m of p.node.children) m.position.copy(p.center).negate()
  }
  const updateGuides=sensorGuides(root,parts)
  const paths=[]
  const dotGeometry=new T.SphereGeometry(.021,10,8)
  const energy=new T.MeshBasicMaterial({color:0xff9636})
  const coolant=new T.MeshBasicMaterial({color:0x1bcbff})
  // Use the actual cable, hydraulic and thermal centerlines for operating
  // modes. Tap the exported paths in millimetres and native pipes in metres.
  const pulse=new T.MeshBasicMaterial({depthTest:false,depthWrite:false,toneMapped:false,transparent:true,opacity:.95})
  // Add smaller evenly spaced pulses to the long runs in a single draw.
  // Short flex hoses keep just their leading bead.
  const repeat=new T.InstancedMesh(dotGeometry,pulse,24)
  repeat.frustumCulled=false
  repeat.renderOrder=12
  repeat.visible=false
  repeat.name='Flow indicators'
  root.add(repeat)
  const stamp=new T.Matrix4(),sample=new T.Vector3()
  const accents=[],tint=new T.Color()
  // Preserve each section's original per-instance color. A given hardware
  // finish can share a batch with unrelated trim or a different wheel.
  for(const {key,instances} of parts.values()){
    const mode=/_caliper$/.test(key)?'brakes':/^(inlet|chargeHarness|pcs|fastContactor)$/.test(key)?'charging':
      /_(inverter|windings)$/.test(key)?'cut':null
    if(mode)for(const {mesh,instance} of instances){
      const original=new T.Color()
      mesh.getColorAt(instance,original)
      accents.push({mesh,instance,original,mode,frontLeft:key==='fl_caliper',level:0})
    }
  }
  function tracePath(name,mode,points,scale=1){
    const curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v).multiplyScalar(scale)))
    const base=mode==='thermal'?coolant:energy
    const bead=new T.Mesh(dotGeometry,base)
    bead.userData.route=name
    root.add(bead)
    const count=mode==='thermal'?1:Math.min(4,Math.ceil(curve.getLength()/.88))
    paths.push({mode,curve,bead,base,count,frontLeft:/front left$/.test(name)})
  }
  for(const [name,points] of Object.entries(data.paths))
    tracePath(name,name==='charge'?'charging':'cut',points,.001)
  for(const [name,points] of Object.entries(data.thermalPaths))tracePath(name,'thermal',points,.001)
  for(const {name,node} of hydraulicParts){
    const {brakePath,brakeFlex}=node.userData
    if(brakePath)tracePath(name,'brakes',brakePath)
    if(brakeFlex)tracePath(name,'brakes',brakeFlex)
  }
  if(!preview)scene.add(root)
  const inspection=selectionFinishes()
  const ray=new T.Raycaster()
  const transform=new T.Matrix4()
  const veil=new T.MeshPhongMaterial({color:0x728ca9,opacity:.05,transparent:true,
    depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
  const batches=root.children.filter(m=>m.isBatchedMesh)
  // Avoid uploading entire hidden batches until their first reveal. Mixed
  // batches keep their existing buffers and switch visibility per instance.
  const buried=low?batches.filter(m=>m.userData.keys.every(key=>
    parts.get(key).enclosed||key.startsWith('shell_'))):[]
  let skipEnclosed=false,lastCulling
  const skin=glassMaterial(.86,1,glassFade), tires=glassMaterial(.92,.56,glassFade), hardware=glassMaterial(.7,.55,glassFade)
  const contextBatches=batches.map(m=>contextBatch(m,parts,
    m.userData.landmark==='body'?skin:m.userData.landmark==='wheels'?tires:hardware,veil,inspection))
  let lastXray,lastHighlight,lastBraking,lastPose
  const annotate=createJuniperAnnotations(parts)
  const focus=new T.Vector3(),sectionPose=new T.Matrix4()
  const size=renderer&&resolution(profile,!profile.stillDpr)
  const dissolve=renderer&&createDissolve(renderer,scene,true)
  const fadeCutaway=wholeCarFade(veil)
  function draw(state,orbit) {
    fadeCutaway(state)
    const {film=false,time,selected,cue=time}=state
    const xray=!film && !!state.xray
    const pose=film?shot(time):state
    const op=!film&&state.operation
    const angle=op?wheelAngle(mechanismTime(op),op.phase):pose.angle??0
    const reversing=op?op.key==='regen':pose.reversing
    const turning=!op&&xray&&state.activity?.motor ? (state.activity.drive?.time??state.engineTime)*.84 : 0
    const [azimuth,elevation,fx,fy,fz,span,weight]=film ? juniperCamera(time) : []
    const painted=film && (state.painted??paintedShot(state.transparency,pose.exterior && juniperReveal(time)===0))
    const mode=painted?'all':(cue===time?pose.mode:shot(cue).mode)
    // The fitted overview contains every visible assembly. Reuse its batch
    // draw list while orbiting; restore per-instance culling for close views.
    const culling=!!(film||mode!=='all'||selected||state.context||state.vision||state.compute||orbit.zoom>1)
    if(culling!==lastCulling){
      for(const mesh of batches)setBatchCulling(mesh,culling)
      lastCulling=culling
    }
    const installed=film && !painted
    const inspecting=!film && state.context && (mode!=='all' || !!selected)
    const amount=film ? 0 : pose.amount
    const doors=!film && mode==='all' && !amount && !xray && !state.vision && !state.selected && state.doors
    const panels=film && state.transparency!==0 && time<144 ? openJuniper(time) : null
    const highlight=(!film && state.highlight) ? mode : undefined
    const braking=op?.key==='brake'&&mode==='all'&&xray
    let regroup=lastXray!==xray || lastHighlight!==highlight || lastBraking!==braking
    const yaw=(orbit.yaw+(azimuth??pose.yaw??0))*rad
    const tilt=mode==='all'&&amount&&!state.vision?explodedPitch(orbit.pitch,amount):orbit.pitch
    const pitch=T.MathUtils.clamp(tilt+(elevation??pose.pitch??0),-82,82)*rad
    // Restore the drive units before the camera can see under the tray,
    // and whenever an interactive view could expose or select internals.
    const closed=!state.knoll&&low&&!film&&mode==='all'&&!amount&&!state.transition&&!xray&&!op&&
      !state.vision&&!state.compute&&!state.context&&!selected&&!highlight&&!doors&&pitch>=6*rad
    if(closed!==skipEnclosed){
      skipEnclosed=closed
      for(const mesh of buried)mesh.visible=!closed
    }
    // The inspector already eases its 970 ms transition. Keep the film's
    // original motion curve, and follow the slider directly in the inspector.
    const spread=film ? T.MathUtils.smoothstep(amount,0,1) : amount
    shadow.visible=!installed&&!inspecting&&!highlight&&!xray&&mode==='all'&&amount<.18
    shadow.material.opacity=Math.max(0,1-amount/.18)
    energy.color.setHex(reversing?0x0ecb89:0xff9636)
    const route=op&&(op.key==='charge'?'charging':op.key==='brake'?'brakes':'cut')
    pulse.color.setHex(reversing?0x12bf78:route==='brakes'?0xef4136:0x168dff)
    for(const a of accents){
      const level=route!==a.mode||amount>0?0:route==='brakes'?.82*brakePressure(op,a.frontLeft):
        .42+.21*Math.sin(op.time*4)
      if(!level&&!a.level)continue
      a.mesh.setColorAt(a.instance,tint.copy(a.original).lerp(pulse.color,level))
      a.level=level
    }
    let dots=0
    for(const p of paths) {
      if(op){
        // Never project an installed line across separated components.
        const live=mode==='thermal'?p.mode==='thermal' && route!=='brakes'
          :p.mode===route && (mode==='all'||mode===route||mode==='cut'&&route==='brakes')
        p.bead.visible=amount===0 && live
        p.bead.material=p.mode==='thermal'?coolant:pulse
        p.bead.renderOrder=12
        if(p.bead.visible){
          const t=op.time*.66%1
          const pressure=p.mode==='brakes'?brakePressure(op,p.frontLeft):1
          const direction=p.mode==='brakes'?pressureDirection(op,p.frontLeft):1
          if(!direction){p.bead.visible=false;continue}
          const size=.35+.65*pressure
          const reverse=(reversing&&p.mode==='cut')||direction<0
          p.bead.scale.setScalar(size)
          p.curve.getPointAt(reverse?1-t:t,p.bead.position)
          for(let j=1;j<p.count;j++){
            const f=(t+j/p.count)%1
            p.curve.getPointAt(reverse?1-f:f,sample)
            const r=size*.73
            repeat.setMatrixAt(dots++,stamp.makeScale(r,r,r).setPosition(sample))
          }
        }
        continue
      }
      p.bead.scale.setScalar(1)
      p.bead.material=p.base
      p.bead.renderOrder=0
      p.bead.visible=amount===0 && (film ? p.mode===mode&&(mode!=='cut'||time<144)
        : xray && p.mode==='cut' && (mode==='all'||mode==='cut'))
      if(p.bead.visible) {
        // Keep each pulse at the same point when power reverses at 131.8 s.
        const phase=((film?time:state.engineTime||0)%18)*.66
        const t=reversing ? (phase-2*5.8*.66+10)%1 : phase%1
        p.curve.getPointAt(reversing?1-t:t,p.bead.position)
      }
    }
    repeat.visible=dots>0
    repeat.count=dots
    if(dots)repeat.instanceMatrix.needsUpdate=true
    // Orbit, zoom and animated routing dots leave the physical installation
    // untouched. Keep its picking list, context layers and posed bounds until
    // a part actually needs to move or its filter changes. Film cues always
    // refresh because their hinges and spreads are continuous functions of time.
    const cached=!film && !regroup && lastPose && lastPose.mode===mode &&
      lastPose.amount===amount && lastPose.closed===closed && lastPose.inspecting===inspecting &&
      lastPose.selected===selected?.key && lastPose.hasSelection===!!selected &&
      lastPose.compute===state.compute && lastPose.keepFrame===state.keepFrame &&
      lastPose.angle===angle && lastPose.turning===turning && lastPose.steer===state.steer &&
      lastPose.doors===!!doors && lastPose.front===doors?.front && lastPose.rear===doors?.rear &&
      lastPose.hood===doors?.hood && lastPose.hatch===doors?.hatch
    if(!cached){
      const posePanels=doors ? juniperPanels(doors) : panels
      box.makeEmpty()
      visible.length=0
      for(const p of parts.values()) {
        const match=state.compute ? p.key==='aiComputer' : installed && mode==='all' ? includesPart(p,'cut',0,cue) :
          highlight==='cut' ? p.power : !(closed&&p.enclosed)&&includesPart(p,mode,amount,film ? cue : null)
        const shell=p.landmark
        const context=installed ? shell||!match : !!inspecting && (!match || (mode==='all' && p.key!==selected.key))
        const activeBrake=braking&&p.brake
        const opaque=!xray||(braking?activeBrake:p.power)
        p.pickable=!film && match && opaque
        const framed=match||!!(highlight&&shell)
        p.node.visible=installed ? !p.key.startsWith('shell_') : framed||!!(inspecting&&!p.key.startsWith('shell_'))
        if(p.shown!==p.node.visible){
          for(const {mesh,instance} of p.instances)mesh.setVisibleAt(instance,p.node.visible)
          p.shown=p.node.visible
        }
        const highlighted=!film && (selected ? p.key===selected.key : !!(highlight&&match))
        const layer=context?1:highlighted||activeBrake?2:0
        if(p.layer!==layer)regroup=true
        p.layer=layer
        if(!p.node.visible)continue
        // A system can separate while the rest of the vehicle stays mounted.
        // A pick in Full vehicle never moves parts out of their current pose.
        const separation=film ? panels?.spread(p)??0 : inspecting&&!match ? 0 : mode==='all' ? separationFor(p,spread) : spread
        const offset=!film && mode==='all' ? p.overviewOffset : p.offset
        delta.copy(offset).multiplyScalar(separation)
        // Rewriting even one unchanged instance forces a batch texture upload.
        // A seek or filter can restore visibility without changing the pose.
        const rotation=(turning&&p.motion!=='wheel'?turning:angle)*p.spin
        const steering=p.key==='steerWheel' ? state.steer||0 : 0
        const hinge=posePanels?.panel(p.key)
        const activeDoor=p.splitDoor && !!posePanels?.extension
        const panes=p.splitDoor && p.key.startsWith('window') && !film && mode==='all'
          ? T.MathUtils.smoothstep(separation,.38,1) : 0
        const moved=p.lastOffset!==offset || p.lastSpread!==separation || p.lastPanes!==panes || p.lastSpin!==rotation || p.lastSteer!==steering ||
          hinge || p.wasHinged || activeDoor || p.wasSplit
        if(moved) {
          p.lastOffset=offset
          p.lastSpread=separation
          p.lastPanes=panes
          p.lastSpin=rotation
          p.lastSteer=steering
          p.wasHinged=!!hinge
          p.wasSplit=activeDoor
          p.node.position.copy(p.center).add(delta)
          p.node.rotation.set(steering,0,rotation)
          if(hinge)p.node.applyMatrix4(hinge)
          p.node.updateMatrix()
          transform.makeTranslation(-p.center.x,-p.center.y,-p.center.z).premultiply(p.node.matrix)
        }
        if(moved)for(const {mesh,instance,hinge} of p.instances) {
          const post=hinge&&posePanels?.panel(hinge)
          mesh.setMatrixAt(instance,post?sectionPose.multiplyMatrices(post,transform):transform)
        }
        for(const m of p.node.children) {
          if(moved && m.userData.hinge){
            const panel=posePanels?.panel(m.userData.hinge)
            if(panes)paneOffset(m.position,m.userData.hinge,panes)
            else m.position.set(0,0,0)
            m.rotation.set(0,0,0)
            if(panel)m.applyMatrix4(panel)
            m.position.sub(p.center)
          }
          if(m!==p.marker) m.material=context ? (shell?skin:hardware) : highlighted?inspection.get(materials[m.userData.finish]):!match||!opaque?veil:materials[m.userData.finish]
        }
        // Include installed glass-context parts in the camera fit only. The
        // material and pickability above still follow the active component.
        if(inspecting&&!framed&&!state.keepFrame)continue
        visible.push(p)
        p.framing=p.bounds
        if(doors && (hinge || activeDoor)){
          const posed=p.posedBounds??=new T.Box3()
          posed.copy(p.bounds)
          if(hinge)posed.applyMatrix4(hinge)
          if(activeDoor)for(const [name,bounds] of p.splitDoor){
            const turn=posePanels.panel(name)
            if(turn)posed.union(sectionBox.copy(bounds).applyMatrix4(turn))
          }
          p.framing=posed
          box.union(posed)
          continue
        }
        if(film)delta.set(0,0,0)
        if(panes){
          const posed=p.posedBounds??=new T.Box3()
          posed.copy(p.bounds)
          for(const [name,bounds] of p.splitDoor)
            posed.union(sectionBox.copy(bounds).translate(paneOffset(point,name,panes)))
          p.framing=posed
        }
        box.expandByPoint(point.copy(p.framing.min).add(delta))
        box.expandByPoint(point.copy(p.framing.max).add(delta))
      }
      if(regroup) {
        for(const update of contextBatches)update(xray,highlight,braking)
        lastBraking=braking
        lastXray=xray
        lastHighlight=highlight
      }
      lastPose=film ? null : {mode,amount,closed,inspecting,selected:selected?.key,hasSelection:!!selected,
        compute:state.compute,keepFrame:state.keepFrame,angle,turning,steer:state.steer,doors:!!doors,
        front:doors?.front,rear:doors?.rear,hood:doors?.hood,hatch:doors?.hatch}
    }
    updateGuides(state.compute?'all':mode,amount,film ? time : null,selected,installed)
    const trace=!state.keepFrame && mode==='sensors' && amount<.01
    if(trace) {
      box.expandByPoint(point.set(-2.34,0,-.96))
      box.expandByPoint(point.set(2.46,1.62,.96))
    }
    const radius=fitOrbit(yaw,pitch,film||doors,trace)
    camera.zoom=film ? orbit.zoom/(1+.24*(panels?.extension||0)) : orbit.zoom
    if(installed && state.follow!==false)focusMount(camera,focus.set(fx,fy,fz),span,weight,1)
    projectOrbit(radius)
    if(film&&state.markers&&!state.markers.hidden){
      const boundary=Math.min(time%18,18-time%18)
      state.markers.style.opacity=String(T.MathUtils.smoothstep(boundary,0,.55))
      annotate(state.markers,mode,camera,time,installed)
    }
  }
  return {
    showroomBounds,
    panelPose:juniperDoorPose,doorKeys:['front','rear','hatch','hood'],
    assemblies:[...parts.values()].map(p=>({...p,group:p.node,system:p.id})),
    draw,visionCamera:camera,
    inspectionTarget({selected,mode,amount}){
      let part=selected&&parts.get(selected.key)
      if(!selected){
        for(const p of visible){
          if(!includesPart(p,mode,amount))continue
          if(!part||p.bounds.getSize(point).lengthSq()>part.bounds.getSize(point).lengthSq())part=p
        }
      }
      if(!part)return
      const span=T.MathUtils.clamp(part.bounds.getSize(point).length()*1.35,.5,3)
      return {target:part.bounds.getCenter(point).add(part.node.position).sub(part.center),span}
    },
    renderFilm(time,orbit,dt,markers,labels,follow,transparency){
      const canvas=renderer.domElement
      const w=canvas.clientWidth,h=canvas.clientHeight
      const ratio=size(w,h,dt,false,!!dt)
      if(canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio))renderer.setDrawingBufferSize(w,h,ratio)
      camera.aspect=w/h
      renderer.setViewport(0,0,w,h)
      const reveal=transparency===undefined ? juniperReveal(time) : +(transparency>0)
      const frame=(painted,tags,cue=time)=>{
        draw({film:true,time,cue,follow,transparency,painted,markers:tags},orbit)
        renderer.render(scene.parent,camera)
      }
      // Reuse the same pose in both passes, with no retained frame history.
      const boundary=18*Math.round(time/18)
      if(reveal===1&&boundary>=18&&boundary<=126&&Math.abs(time-boundary)<.55){
        const mix=T.MathUtils.smoothstep(time,boundary-.55,boundary+.55)
        try{
          frame(false,mix>=.5?markers:null,boundary+.01)
          dissolve.capture(mix)
          frame(false,mix<.5?markers:null,boundary-.01)
        }finally{dissolve.clear()}
        return
      }
      if(reveal===0||reveal===1)return frame(!reveal,markers)
      try{
        frame(false,reveal>=.5?markers:null)
        dissolve.capture(reveal)
        frame(true,reveal<.5?markers:null)
      }finally{dissolve.clear()}
    },
    pick(x,y,language='en') {
      ray.setFromCamera({x,y},camera)
      // A batch may contain both glass and solid members. Filter hits by
      // part so a mounted shell cannot intercept an isolated system pick.
      const targets=batches.filter(m=>m.userData.keys.some(key=>parts.get(key).pickable))
      for(const part of visible) if(part.pickable) {
        for(const m of part.node.children)if(m.visible && m.material!==veil)targets.push(m)
      }
      for(const hit of ray.intersectObjects(targets,false)) {
        const {key,keys}=hit.object.userData
        const part=parts.get(keys ? keys[hit.batchId] : key)
        if(part.pickable)return {...partLabel(part,language),displayText:lang=>partLabel(part,lang)}
      }
      return null
    },
    dispose() {
      dissolve?.dispose()
      scene.remove(root)
      disposeTree(root)
      for(const m of Object.values(materials)) m.dispose()
      skin.dispose()
      tires.dispose()
      hardware.dispose()
      veil.dispose()
      energy.dispose()
      inspection.dispose()
    }
  }
}
