import {Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

// The uploaded EU body and left-hand-drive cabin share a single registration
// to the 2022 axle centres. The animated FA24, TL70 and running gear remain
// separate so the original mechanical lessons work in X-ray and explode.
const labels={
  hood:['Hood',[-.47,1.02,0]],
  bay:['Engine bay trim',[-.65,.54,0]],
  nose:['Front bumper',[-1.12,.03,0]],
  bumper:['Rear bumper',[1.13,.02,0]],
  trunk:['Trunk lid',[.83,.86,0]],
  cargo:['Trunk liner',[.62,.34,0],'cab'],
  wipers:['Windshield wipers',[-.51,.75,0]],
  screen:['Laminated windshield',[-.19,1.24,0]],
  rear:['Rear windshield',[.47,1.16,0]],
  roof:['Roof panel',[0,1.54,0]],
  headliner:['Headliner',[.06,1.02,0],'cab'],
  floor:['Cabin floor and insulation',[0,-.56,0],'cab'],
  dash:['Dashboard and controls',[-.42,.59,0],'cab'],
  display:['Instrument display',[-.31,.84,.3],'cab'],
  steering:['Steering wheel and column',[-.12,.36,.85],'cab'],
  console:['Center console',[.13,.52,0],'cab'],
  backSeat:['Rear seats',[.63,.58,0],'cab']
}
for(const [key,s,side] of [['L',1,'Driver '],['R',-1,'Passenger ']]){
  for(const [role,name,x,y,z,system='body'] of [
    ['lamp','LED headlamp',-1.31,.34,.67],['tail','rear lamp',1.27,.35,.74],
    ['fender','front fender',-.47,.27,1.21],['quarter','rear quarter panel',.53,.35,1.19],
    ['sill','rocker trim',0,-.32,1.12],['mirror','side mirror',-.45,.43,1.7],
    ['door','front door',-.18,.05,1.51],['doorGlass','front door glass',-.16,.64,1.34],
    ['card','front interior door panel',-.15,.03,1.22,'cab'],
    ['jamb','door seal',.03,.17,.96],['fixed','fixed quarter glass',.62,.74,.98],
    ['frontSeat','front seat',.08,.56,.73,'cab']
  ])labels[role+key]=[side+name,[x,y,z*s],system]
}

export async function loadGR86({signal}={}){
  const local=typeof document==='undefined'
  const response=local
    ? new Response(process.getBuiltinModule('fs').readFileSync(new URL('../../public/gr86/2022.bin',import.meta.url)))
    : await fetch((import.meta.env?.BASE_URL??'/')+'gr86/2022.bin',{signal})
  if(!response.ok)throw Error('GR86 body '+response.status)
  const bytes=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  signal?.throwIfAborted()
  const loader=new GLTFLoader()
  // Headless fit checks do not have an image decoder.
  if(local)loader.register(()=>({name:'geometryOnly',loadTexture:()=>Promise.resolve(null)}))
  const {scene}=await loader.parseAsync(bytes,'')
  let installed=false
  const textures=new Set()
  for(const mesh of scene.children){
    const m=mesh.material
    if(m.map)textures.add(m.map)
    if(m.name==='CAR_Paint')m.userData.bodyPaint=true
    if(m.name==='Light_Map')m.name='LED light guide'
    if(m.transparent){m.depthWrite=false;m.forceSinglePass=true}
  }
  function dispose(){
    for(const t of textures){t.source?.data?.close?.();t.dispose()}
    if(!installed)for(const mesh of scene.children){mesh.geometry.dispose();mesh.material.dispose()}
  }
  if(signal?.aborted){dispose();signal.throwIfAborted()}
  return {includesCabin:true,dispose,install(part){
    const groups=new Map()
    for(const mesh of [...scene.children]){
      const role=mesh.userData.part
      if(!groups.has(role)){
        const [name,offset,system='body']=labels[role]
        const group=part(name,system,offset)
        if(role==='roof'||role==='headliner')group.userData.cabinCover='roof'
        if(/^(door|doorGlass|card|mirror)[LR]$/.test(role)){
          const left=role.endsWith('L')
          group.userData.cabinCover=left?'left':'right'
          group.userData.door='front'
          group.userData.doorSide=left?1:-1
          if(role==='doorL'||role==='doorR')group.userData.doorHinge=new Vector3(-.639,.5,left ? .798 : -.798)
        }
        groups.set(role,group)
      }
      const owner=groups.get(role)
      mesh.name=owner.name
      owner.add(mesh)
    }
    installed=true
  }}
}
