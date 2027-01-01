import {readM3} from './bodyArchives.js'
import {builder,material} from './bodyKit.js'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {installM3Cockpit} from './m3Cockpit.js'

const labels={
  hood:['Carbon-fiber bonnet',[-.35,1.1,0]],roof:['Carbon-fiber roof',[0,1.45,0]],
  shell:['Modified body shell and wheel arches',[0,.47,0]],aero:['Carbon splitter, skirts and diffuser',[0,-.30,0]],
  trunk:['Trunk lid',[1.05,.85,0]],wing:['Adjustable rear wing',[1.12,1.1,0]],
  windshield:['Windshield',[-.48,1,0]],backlight:['Rear windshield',[.55,1,0]],
  headL:['Driver LED headlamp',[-1.08,.2,.8]],headR:['Passenger LED headlamp',[-1.08,.2,-.8]],
  tailL:['Driver tail lamp',[1.12,.24,.8]],tailR:['Passenger tail lamp',[1.12,.24,-.8]],stop:['High mount stop lamp',[.8,.8,0]],
  steering:['Steering wheel, M buttons and shift paddles',[-.193,.634,.53],'cab'],
  dash:['Dashboard, vents and climate controls',[-.36,.84,0],'cab'],cabin:['Cabin floor, console and trim',[0,-.45,0],'cab'],
  headliner:['Headliner and overhead controls',[0,1.3,0],'cab'],
  seatL:['Driver front seat and adjustment rails',[-.08,.42,.81],'cab'],seatR:['Passenger front seat and adjustment rails',[-.08,.42,-.81],'cab'],rearSeat:['Rear seat and belts',[.7,.6,0],'cab'],
}
for(const [side,s] of [['L',1],['R',-1]]){
  const name=s>0?'Driver':'Passenger'
  for(const [row,x] of [['F',-.35],['R',.55]]){
    labels['door'+row+side]=[name+(row==='F'?' front':' rear')+' door',[x,.25,1.15*s]]
    labels['glass'+row+side]=[name+(row==='F'?' front':' rear')+' door glass',[x,.75,1.1*s]]
  }
  labels['quarter'+side]=[name+' rear door main window',[.7,.85,1.1*s]]
}

// Register both lips to one symmetric curve in millimetres. Ease out
// before the headlights and retain the original vent and kidney contours.
const edge=[[0,-2149,719],[30,-2151,720],[60,-2153,726],[78,-2153,731],[100,-2152,732],[150,-2149,731],
    [210,-2145,730],[270,-2141,728],[320,-2136,725],[340,-2133,720],
    [380,-2121,711],[420,-2109,702],[450,-2100,697],[500,-2086,692],[550,-2073,689]]
function seam(z){
  const j=edge.findIndex(row=>row[0]>z)
  const [a,b,c]=edge[j-1],[d,e,f]=edge[j],t=(z-a)/(d-a)
  const oldX=b+(e-b)*t,oldY=c+(f-c)*t
  const fade=1-T.MathUtils.smoothstep(z,315,545)
  return {oldX,oldY,fade,dx:(-2153+.000185*z*z-oldX)*fade,dy:(732-.000076*z*z-oldY)*fade}
}

// A recessed rubber return keeps the joint dark from shallow angles.
function bonnetSeal(shell){
  const b=builder(()=>shell)
  b.begin('Bonnet seal')
  b.skin(material('Bonnet weatherstrip',0x14161a,.04,.77),Array.from({length:101},(_,i)=>{
    const z=(i-50)*9
    const {oldX,oldY,dx,dy}=seam(Math.abs(z))
    const x=oldX+dx,y=oldY+dy
    return [[x-2,y-6,z],[x+7,y-3,z],[x+16,y-3,z],[x+16,y-17,z]]
      .map(point=>point.map(v=>v*.001))
  }))
  b.finish()
}

function fitLeadingEdge(geometry,hood){
  const {position,normal}=geometry.attributes
  const changed=[]
  for(let i=0;i<position.count;i++){
    const x=position.getX(i)*1000,y=position.getY(i)*1000,z=Math.abs(position.getZ(i))*1000
    if(z>=550||x< -2220||x> -1980||y<675)continue
    const {oldX,oldY,dx,dy,fade}=seam(z)
    const depth=hood?x-oldX:oldX-x
    if(depth< -9||depth>85)continue
    const blend=1-T.MathUtils.smoothstep(depth,3,85)
    // Keep the painted return below the carbon lip, including at the
    // centre where the donor bonnet had a pronounced badge recess.
    const lift=hood?0:(oldY-3-.48*depth-y)*fade
    position.setX(i,(x+(dx+(hood?0:2.5*fade))*blend)/1000)
    position.setY(i,(y+(dy+lift)*blend)/1000)
    changed.push(i)
  }
  if(!changed.length)return
  // Preserve the artist's normals everywhere outside the repaired lip.
  const original=normal.clone()
  geometry.computeVertexNormals()
  for(const i of changed)original.copyAt(i,normal,i)
  geometry.setAttribute('normal',original)
  geometry.computeBoundingBox()
  geometry.computeBoundingSphere()
}

// The G80 export shares a red center-cap material with the rear spoke faces.
// The hub badge is recessed (92-95 mm), the spoke castings start at 103 mm.
function matchSpokes(wheel,silver){
  const red=wheel.children.find(m=>m.isMesh&&m.material.name==='Material.032')
  if(!red||!silver)return
  const g=red.geometry,position=g.attributes.position,cap=[],spokes=[]
  for(let i=0;i<g.index.count;i+=3){
    const a=g.index.getX(i)
    const target=Math.abs(position.getZ(a))>.1?spokes:cap
    target.push(a,g.index.getX(i+1),g.index.getX(i+2))
  }
  if(!spokes.length)return
  const faces=new T.BufferGeometry()
  for(const [key,value] of Object.entries(g.attributes))faces.setAttribute(key,value)
  faces.setIndex(spokes)
  g.setIndex(cap)
  const cast=red.clone(false)
  cast.name='Silver spoke faces'
  cast.geometry=faces
  cast.material=silver
  wheel.add(cast)
}

export async function loadM3({archive,signal,profile}={}){
  signal?.throwIfAborted()
  const local=typeof document==='undefined'
  const bytes=await (archive??readM3(signal))
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  // Headless geometry checks need no browser image decoder; production keeps original textures.
  if(local)loader.register(()=>({name:'geometryOnly',loadTexture:()=>Promise.resolve(new T.Texture())}))
  const {scene,asset}=await loader.parseAsync(bytes,'')
  const textures=new Set(),geometries=new Set(),materials=new Set(),paint=new Map()
  scene.traverse(m=>{if(!m.isMesh)return
    geometries.add(m.geometry);materials.add(m.material)
    for(const value of Object.values(m.material))if(value?.isTexture){textures.add(value);value.anisotropy=profile?.tier==='Low'?2:8}
  })
  let installed=false
  const dispose=()=>{
    for(const t of textures){t.source?.data?.close?.();t.dispose()}
    if(!installed){for(const g of geometries)g.dispose();for(const m of materials)m.dispose()}
  }
  try{signal?.throwIfAborted()}catch(error){dispose();throw error}
  const pivots=asset.extras.registration.pivots
  const silver=[...materials].find(m=>m.name==='Material.039')
  const front=pivots.wheelFL,rear=pivots.wheelRL
  const fit={pattern:'mesh',count:5,finish:'silver',lugs:5,tread:'sport',
    front:{R:front[1],W:.2982,rim:22,rimWidth:10.5},rear:{R:rear[1],W:.3624,rim:23,rimWidth:12}}
  // Queue the original textures while the CPU assembles the suspension.
  // initTexture and the first draw share the same renderer cache.
  function primeTextures(renderer){
    for(const t of textures)renderer.initTexture(t)
  }
  return {includesCabin:true,dispose,primeTextures,runningConfig:{importedWheels:true,trackFront:front[2],trackRear:rear[2],tire:front[1],tireRear:rear[1],wheelFit:fit},install(part,parts){
    for(const group of [...scene.children]){
      const key=group.userData.part??group.name
      if(key.startsWith('wheel')){
        const front=key.includes('F'),left=key.endsWith('L')
        const existing=parts.find(p=>p.system==='wheels'&&p.name.startsWith((front?'Front ':'Rear ')+(left?'left ':'right ')))
        if(!existing)throw Error('Missing M3 wheel attachment '+key)
        if(!front)matchSpokes(group,silver)
        const hub=existing.group.children[0]
        // Keep the rotating hub captured by the chassis animation. Only replace its visible children.
        const sourcePosition=group.position.clone();group.position.set(0,0,0)
        group.quaternion.copy(hub.quaternion).invert()
        hub.add(group);hub.position.copy(sourcePosition)
        existing.name=existing.group.name=(front?'Front ':'Rear ')+(left?'left ':'right ')+'modified alloy wheel and tire'
        continue
      }
      const label=labels[key];if(!label)throw Error('Unmapped M3 part '+key)
      const [name,offset,system='body']=label,owner=part(name,system,offset)
      // The import calls the large moving rear panes quarterL/R. The small
      // panes already follow the rear frames via the door glass labels.
      if(key==='quarterL'||key==='quarterR'){
        owner.userData.door='rear'
        owner.userData.doorSide=key==='quarterL'?1:-1
      }
      if(key==='wing')owner.userData.door='hatch'
      if(key==='headliner'||key==='roof')owner.userData.cabinCover='roof'
      if(key.startsWith('door'))owner.userData.cabinCover=key.endsWith('L')?'left':'right'
      group.traverse(m=>{if(!m.isMesh)return
        const original=m.material
        if(key==='hood')fitLeadingEdge(m.geometry,true)
        if(original.name==='Material.032'&&!['hood','roof','aero'].includes(key)){
          if(key==='shell')fitLeadingEdge(m.geometry,false)
          if(!paint.has(original)){const finish=original.clone();finish.name='Metallic pearl';finish.userData.bodyPaint=true;paint.set(original,finish)}
          m.material=paint.get(original)
        }
        if(m.material.transparent){m.material.depthWrite=false;m.material.forceSinglePass=true}
        if(key==='hood'||key==='roof')m.material.userData.carbonFiber=true
      })
      owner.add(group)
      if(key==='shell')bonnetSeal(owner)
    }
    for(const texture of installM3Cockpit(part))textures.add(texture)
    installed=true
  }}
}
