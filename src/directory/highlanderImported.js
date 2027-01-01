import {Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {builder,material} from '../cars/bodyKit.js'

// The 2020 outer panels are registered to the existing LE axle centres.
// Leave the seats, controls, driveline, suspension and wheels to the viewer.
const labels={
  hood:['Hood',[-.47,1.02,0]],
  nose:['Front bumper',[-1.25,.03,0]],
  bumper:['Rear bumper',[1.13,.02,0]],
  hatch:['Liftgate',[1.21,.37,0]],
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
    ['fixed','fixed quarter glass',.62,.74,.98]
  ])labels[role+key]=[side+name,[x,y,z*s]]
}

function mount(group,row,sign){
  group.userData.cabinCover=sign>0?'left':'right'
  group.userData.door=row
  group.userData.doorSide=sign
  group.userData.doorHinge=new Vector3(row==='front'?-.936:.154,.7,.886*sign)
}

// The donor packs the muffler into the black bumper batch. Split its
// disconnected triangles so X-ray, selection and explosion use the exhaust.
function separateSilencer(mesh,part){
  const g=mesh.geometry,p=g.attributes.position
  const exhaust=[],bumper=[],indices=g.index.array
  const inside=i=>p.getZ(i)>-.52&&p.getZ(i)<-.38&&p.getY(i)<(p.getX(i)>2.19 ? .425 : .46)
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i],b=indices[i+1],c=indices[i+2]
    const target=inside(a)&&inside(b)&&inside(c)?exhaust:bumper
    target.push(a,b,c)
  }
  if(!exhaust.length)return
  // Compact both sets so bounds and pivots exclude the other part.
  function subset(list){
    const ids=[...new Set(list)],lookup=new Map(ids.map((id,i)=>[id,i]))
    const out=new g.constructor()
    for(const [key,attr] of Object.entries(g.attributes)){
      const dst=new attr.constructor(new attr.array.constructor(ids.length*attr.itemSize),attr.itemSize,attr.normalized)
      ids.forEach((id,i)=>dst.copyAt(i,attr,id))
      out.setAttribute(key,dst)
    }
    return out.setIndex(list.map(id=>lookup.get(id)))
  }
  const muffler=mesh.clone()
  muffler.geometry=subset(exhaust)
  mesh.geometry=subset(bumper)
  g.dispose()
  muffler.name='Rear silencer and tailpipe'
  part(muffler.name,'exhaust',[.36,-.117,-.433]).add(muffler)
}

function finishInterior(part){
  const {begin,box,rod,finish,skin}=builder(part)
  const trim=material('Charcoal lining',0x21252c,.08,.7)
  const insert=material('Soft trim',0x373d45,.12,.58)
  const satin=material('Satin aluminum',0x858c97,.66,.29)
  begin('Firewall and cowl',[-.36,.77,0])
  box(trim,-1.076,.744,0,.07,.794,1.46,.03)
  box(trim,-1.145,1.114,0,.184,.067,1.442,.023)
  for(let i=-12;i<=12;i++)box(insert,-1.174,1.15,i*.046,.071,.007,.016,.003)
  begin('Radiator support',[-.83,.64,0])
  box(trim,-2.121,.855,0,.132,.127,1.249,.02)
  box(satin,-2.131,.917,0,.082,.027,.156,.013)
  for(const sign of [-1,1]){
    box(insert,-1.589,.919,.609*sign,.972,.147,.15,.043)
    box(trim,-1.531,.713,.64*sign,.947,.36,.077,.029)
    rod(trim,[-1.425,.914,.569*sign],[-1.425,.994,.569*sign],.089)
    rod(satin,[-1.425,.99,.569*sign],[-1.425,1.003,.569*sign],.031)
    rod(insert,[-1.137,1.137,.495*sign],[-1.425,.994,.569*sign],.013)
  }
  begin('Battery and fuse block',[-.74,.88,.53])
  box(trim,-1.826,.867,.402,.282,.182,.19,.016)
  box(insert,-1.826,.957,.402,.289,.018,.201,.007)
  box(material('Positive terminal',0xc72b27),-1.744,.977,.45,.064,.024,.061,.005)
  box(satin,-1.908,.974,.45,.043,.021,.038,.005)
  begin('Coolant expansion tank',[-.74,.88,-.53])
  box(material('Moulded tank',0xc3c4c2,.05,.63),-1.763,.881,-.456,.22,.15,.135,.033)
  rod(trim,[-1.785,.954,-.46],[-1.785,.988,-.46],.037)
  begin('Wheel arch liners',[0,-.41,0])
  for(const axle of [-1.425,1.425])for(const sign of [-1,1]){
    const row=[]
    for(let i=0;i<=38;i++){
      const a=Math.PI*(i/38*1.09-.045)
      const x=axle+.435*Math.cos(a),y=.381+.451*Math.sin(a)
      row.push([[x,y,.654*sign],[x,y,.915*sign]])
    }
    skin(trim,row)
    skin(trim,row.map(([p])=>[p,[axle,.381,p[2]]]))
  }
  for(const sign of [-1,1]){
    const side=sign>0?'Driver ':'Passenger '
    for(const row of ['front','rear']){
      const x=row==='front'?-.37:.58
      const panel=begin(side+row+' interior door panel',[row==='front'?-.19:.21,.06,sign*1.21],'cab')
      mount(panel,row,sign)
      box(trim,x,.766,sign*.775,.72,.532,.034,.016)
      box(insert,x,.836,sign*.746,.676,.282,.036,.016)
      box(trim,x,.767,sign*.715,.586,.051,.078,.019)
      box(satin,x-.14,.928,sign*.723,.146,.018,.017,.008)
      rod(insert,[x-.15,.79,sign*.688],[x-.012,.883,sign*.723],.018)
      box(trim,x,.57,sign*.745,.524,.101,.078,.023)
    }
    begin(side+'door jamb and sill',[0,.02,sign*.87])
    box(trim,-.025,.337,sign*.723,1.85,.088,.244,.024)
    rod(trim,[.145,.381,sign*.735],[.191,1.166,sign*.74],.044)
    rod(trim,[.191,1.166,sign*.74],[.212,1.574,sign*.614],.033)
    box(trim,1.76,.921,sign*.717,1.13,.49,.152,.044)
  }
  begin('Cargo floor',[.67,.37,0],'cab')
  box(trim,1.927,.671,0,.894,.081,1.36,.033)
  box(trim,2.384,.679,0,.21,.069,1.281,.031)
  finish()
}
export async function loadHighlander({signal}={}){
  const local=typeof document==='undefined'
  const response=local
    ? new Response(process.getBuiltinModule('fs').readFileSync(new URL('../../public/highlander/body.bin',import.meta.url)))
    : await fetch((import.meta.env?.BASE_URL??'/')+'highlander/body.bin',{signal})
  if(!response.ok)throw Error('Highlander body '+response.status)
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
    if(m.name==='Paint_Color')m.userData.bodyPaint=true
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
        const group=part(name,system,offset)
        if(role==='roof')group.userData.cabinCover='roof'
        if(role==='hatch')group.userData.doorHinge=new Vector3(1.88,1.604,0)
        if(/^(front|rear|mirror)/.test(role))mount(group,role.startsWith('rear')?'rear':'front',role.endsWith('L')?1:-1)
        groups.set(role,group)
      }
      if(role==='bumper'&&mesh.material.name==='Index_0_1')separateSilencer(mesh,part)
      const owner=groups.get(role)
      mesh.name=owner.name
      owner.add(mesh)
    }
    finishInterior(part)
    installed=true
  }}
}
