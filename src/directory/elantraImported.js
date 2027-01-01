import {Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {builder,material} from '../cars/bodyKit.js'

// The 2021 outer panels are registered to the existing SE axle centres.
// Leave the seats, controls, driveline, suspension and wheels to the viewer.
const labels={
  hood:['Hood',[-.47,1.02,0]],
  nose:['Front bumper',[-1.25,.03,0]],
  bumper:['Rear bumper',[1.13,.02,0]],
  hatch:['Trunk lid',[1.21,.37,0]],
  screen:['Laminated windshield',[-.19,1.24,0]],
  back:['Rear windshield',[.84,.89,0]],
  roof:['Roof panel',[0,1.54,0]],
  floor:['Underbody shields',[0,-.56,0]]
}
for(const [key,s,side] of [['L',1,'Driver '],['R',-1,'Passenger ']]){
  for(const [role,name,x,y,z] of [
    ['lamp','LED headlamp',-1.31,.34,.67],['tail','rear lamp',1.27,.35,.74],
    ['fender','front fender',-.47,.27,1.21],['quarter','rear quarter panel',.53,.35,1.19],
    ['sill','rocker trim',0,-.32,1.12],['mirror','side mirror',-.45,.43,1.7],
    ['front','front door',-.18,.05,1.51],['frontGlass','front door glass',-.16,.64,1.34],
    ['rear','rear door',.28,.05,1.51],['rearGlass','rear door glass',.24,.64,1.34],
    ['frontCard','front interior door panel',-.22,.18,1.25],['rearCard','rear interior door panel',.25,.18,1.25]
  ])labels[role+key]=[side+name,[x,y,z*s]]
}

function mount(group,row,sign){
  group.userData.cabinCover=sign>0?'left':'right'
  group.userData.door=row
  group.userData.doorSide=sign
  group.userData.doorHinge=new Vector3(row==='front'?-.916:.206,.62,.827*sign)
}

function finishInterior(part){
  const {begin,box,rod,skin,finish}=builder(part)
  const trim=material('Engine bay trim',0x222831,.14,.64)
  const rubber=material('Wheel arch liner',0x15171a,.05,.87)
  begin('Cowl and radiator support',[-.66,.49,0])
  box(trim,-1.052,.724,0,.117,.329,1.309,.024)
  box(trim,-1.98,.576,0,.104,.087,1.157,.019)
  for(const s of [-1,1]){
    box(trim,-1.503,.647,.575*s,.902,.164,.147,.023)
    rod(trim,[-1.304,.673,s*.526],[-1.304,.766,s*.526],.079)
  }
  begin('Wheel arch liners',[0,-.41,0])
  for(const axle of [-1.36,1.36])for(const sign of [-1,1]){
    const row=[]
    for(let i=0;i<=32;i++){
      const a=Math.PI*(i/32*1.09-.045)
      const x=axle+.375*Math.cos(a),y=.317+.374*Math.sin(a)
      row.push([[x,y,.643*sign],[x,y,.868*sign]])
    }
    skin(rubber,row)
    skin(rubber,row.map(([p])=>[p,[axle,.317,p[2]]]))
  }
  finish()
}

export async function loadElantra({signal}={}){
  const local=typeof document==='undefined'
  const response=local
    ? new Response(process.getBuiltinModule('fs').readFileSync(new URL('../../public/elantra/body.bin',import.meta.url)))
    : await fetch((import.meta.env?.BASE_URL??'/')+'elantra/body.bin',{signal})
  if(!response.ok)throw Error('Elantra body '+response.status)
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
    if(m.name==='carpaint')m.userData.bodyPaint=true
    if(m.transparent){m.depthWrite=false;m.forceSinglePass=true}
  }
  function dispose(){
    for(const t of textures){t.source?.data?.close?.();t.dispose()}
    if(!installed)for(const mesh of scene.children){mesh.geometry.dispose();mesh.material.dispose()}
  }
  if(signal?.aborted){dispose();signal.throwIfAborted()}
  return {includesCabin:false,dispose,install(part){
    const groups=new Map()
    for(const mesh of [...scene.children]){
      const role=mesh.userData.part
      if(!groups.has(role)){
        const [name,offset,system='body']=labels[role]
        const group=part(name,role.includes('Card')?'cab':system,offset)
        if(role==='roof')group.userData.cabinCover='roof'

        if(/^(front|rear|mirror)/.test(role))mount(group,role.startsWith('rear')?'rear':'front',role.endsWith('L')?1:-1)
        groups.set(role,group)
      }
      const owner=groups.get(role)
      mesh.name=owner.name
      owner.add(mesh)
    }
    finishInterior(part)
    installed=true
  }}
}
