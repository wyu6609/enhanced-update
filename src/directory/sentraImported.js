import {Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

// Ddiaz Design, 2021 Nissan Sentra Sylphy ePower. See public/sentra/CREDITS.md.
const labels={
  hood:['Hood',[-.55,1.08,0]],
  shell:['Body shell and wheel arches',[0,.72,0]],
  nose:['Front grille and fascia',[-1.32,.04,0]],
  bumper:['Rear bumper',[1.22,.02,0]],
  lid:['Trunk lid',[.88,.9,0]],
  cargo:['Trunk liner',[.77,.32,0],'cab'],
  wiper:['Windshield wipers',[-.54,.73,0]],
  screen:['Laminated windshield',[-.32,1.21,0]],
  back:['Rear windshield',[.5,1.14,0]],
  roof:['Roof panel',[0,1.56,0]],
  liner:['Headliner and pillar trim',[0,1.02,0],'cab'],
  dash:['Dashboard and controls',[-.52,.48,0],'cab'],
  cab:['Cabin floor and console',[0,-.54,0],'cab'],
  bench:['Rear seats',[.59,.54,0],'cab']
}
for(const [key,s,side] of [['L',1,'Driver '],['R',-1,'Passenger ']]){
  labels['front'+key]=[side+'front door',[-.25,.06,s*1.55]]
  labels['rear'+key]=[side+'rear door',[.31,.06,s*1.55]]
  labels['seat'+key]=[side+'front seat',[.05,.54,s*.71],'cab']
  labels['lamp'+key]=[side+'headlamp',[-1.15,.35,s*.78]]
  labels['tail'+key]=[side+'rear lamp',[1.21,.36,s*.74]]
}

export async function loadSentra({signal}={}){
  const local=typeof document==='undefined'
  const response=local
    ? new Response(process.getBuiltinModule('fs').readFileSync(new URL('../../public/sentra/body.bin',import.meta.url)))
    : await fetch((import.meta.env?.BASE_URL??'/')+'sentra/body.bin',{signal})
  if(!response.ok)throw Error('Sentra body '+response.status)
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
    for(const value of Object.values(m))if(value?.isTexture)textures.add(value)
    if(m.name==='orange14'||m.name==='jingping_black')m.userData.bodyPaint=true
    if(m.name==='light_texmat')m.name='LED light guide'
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
        if(role==='roof'||role==='liner')group.userData.cabinCover='roof'
        if(/^(front|rear)[LR]$/.test(role)){
          const left=role.endsWith('L')
          group.userData.cabinCover=left?'left':'right'
          const front=role.startsWith('front')
          group.userData.door=front?'front':'rear'
          group.userData.doorSide=left?1:-1
          group.userData.doorHinge=new Vector3(front ? -.815 : .26,.5,left ? .85 : -.85)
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
