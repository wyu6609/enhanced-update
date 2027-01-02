import {panelValues} from '../model/panelValues.js'
// 2021 Model S Plaid by geyges, adapted for the interactive chassis.
// Source and license in public/models/CREDITS.txt. See tools/import-models.mjs.
import * as T from 'three'
import {moveIslands} from './fleetFit.js'
import {modelSTimeline} from './modelSPanels.js'
import {modelSPaint} from './modelSPaint.js'
import {separatePart} from './plaidMotion.js'
import {separatePlaidLights} from './plaidLights.js'

function finish(id,map){
  const solid=(color,roughness=.48,metalness=.12,options={})=>new T.MeshStandardMaterial({
    color,roughness,metalness,side:T.DoubleSide,forceSinglePass:true,map,...options})
  const glass=(color,opacity,name='Glass')=>solid(color,.105,.22,{transparent:true,opacity,depthWrite:false,name})
  if([1,2,4].includes(id))return modelSPaint(map)
  if(id===15||id===47)return glass(0x172737,.46,'Laminated glass')
  if(id===49)return glass(0x0e1922,.83,'Panoramic glass')
  if(id===41||id===14)return glass(0x7ba2af,.14,'Lens')
  if(id===27)return solid(0x121418,.25,.12,{map:null,emissive:0xffffff,emissiveMap:map,emissiveIntensity:1.35})
  if(id===12)return solid(0xffffff,.25,.56)
  if(id===51)return solid(0xffffff,.32,.44)
  if([42,43,44].includes(id))return new T.MeshBasicMaterial({color:0xffffff,map,toneMapped:false,side:T.DoubleSide})
  if(id===7||id===21)return solid(0x9da6ac,.36,.85)
  if(id===30||id===34)return solid(0xbec4ca,.14,.91)
  if([6,17,35].includes(id))return solid(0x292b31,.68,.04,{name:'Leather'})
  if(id===10||id===22)return solid(0xbdb7ae,.62,.045,{name:'Stone leather'})
  if(id===31)return solid(0xb12029,.5)
  if(id===37)return solid(0x164a7d,.44)
  if(id===0||id===3)return solid(0x393e42,.47,.28,{envMapIntensity:.52})
  if(id===46)return solid(0x20252a,.24,.47)
  if(map)return solid(0xffffff,.53,.18)
  return solid(id===29?0x0c1015:0x23252a,.58,.07)
}

async function texturesFor(images,bytes,offset){
  const textures={}
  if(typeof document==='undefined')return textures
  const loader=new T.TextureLoader()
  const result=await Promise.allSettled(Object.entries(images).map(async([key,[length,type]])=>{
    const image=new Blob([new Uint8Array(bytes,offset,length)],{type})
    offset+=length
    const url=URL.createObjectURL(image)
    try{
      const tex=await loader.loadAsync(url)
      tex.flipY=false
      tex.colorSpace=T.SRGBColorSpace
      tex.wrapS=tex.wrapT=T.RepeatWrapping
      textures[key]=tex
    }finally{URL.revokeObjectURL(url)}
  }))
  const error=result.find(x=>x.status==='rejected')
  if(error){
    for(const t of Object.values(textures))t.dispose()
    throw error.reason
  }
  return textures
}

// v1 packed world-space normals before fit() in tools/import-models.mjs
// rotated the body to (z, y, -x) and scaled it to the measured wheelbase.
// Apply that rotation and inverse scale in place, preserving authored creases.
function fitV1Normals(p,n){
  for(let i=0;i<n.length;i+=3){
    // Breakpoints are in fitted coordinates, after the position transform.
    const sx=p[i]<-1.48?.961/.959789:p[i]>1.48?1.1/1.114679:1.48/1.485
    const sy=p[i+1]<.359?.883:.98485
    const x=n[i+2]/sx,y=n[i+1]/sy,z=-n[i]
    const scale=127/(Math.sqrt(x*x+y*y+z*z)||1)
    n[i]=Math.round(x*scale)
    n[i+1]=Math.round(y*scale)
    n[i+2]=Math.round(z*scale)
  }
  return n
}

export async function loadModelSBody(){
  const path='./models/geometry.dat'
  const response=typeof document==='undefined'
    ?new Response(process.getBuiltinModule('fs').readFileSync('public/'+path))
    :await fetch(path)
  if(!response.ok)throw Error('Model S panels: HTTP '+response.status)
  const bytes=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const size=new DataView(bytes).getUint32(0,true)
  const {version,sections,parts,images,joints}=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,size)))
  if(version!==1)throw Error('Unsupported Model S panel format')
  let offset=4+size+size%2
  const read=(Type,count)=>{
    const out=new Type(bytes,offset,count)
    offset+=out.byteLength
    return out
  }
  const decoded=sections.map(([index,side,id,count,length,scale,map])=>{
    const geometry=new T.BufferGeometry()
    const p=panelValues(read(Int16Array,count*3))
    geometry.setAttribute('position',new T.BufferAttribute(p,3))
    const normal=fitV1Normals(p,read(Int8Array,count*3))
    geometry.setAttribute('normal',new T.BufferAttribute(normal,3,true))
    offset+=count%2
    geometry.setIndex(new T.BufferAttribute(read(Uint16Array,length),1))
    if(scale)geometry.setAttribute('uv',new T.BufferAttribute(panelValues(read(Int16Array,count*2),scale),2))
    return {geometry,index,side,id,map}
  })
  if(offset+Object.values(images).reduce((sum,[n])=>sum+n,0)!==bytes.byteLength)throw Error('Incomplete Model S panels')
  const textures=await texturesFor(images,bytes,offset)
  const materials=new Map(),owned=new Set()
  return {
    exterior({part}){
      const groups=new Map()
      for(const {index,side,id,map,geometry} of decoded){
        const [label,system,[x,y,z],joint]=parts[index]
        const title=label==='Liftgate tail light'?'Liftgate high-mounted rear light':label
        const name=side?(side>0?'Driver ':'Passenger ')+title:title
        if(!groups.has(name)){
          const group=part(name,system,[x,y,side?side*z:z])
          group.userData.hinge=joint
          groups.set(name,group)
        }
        if(!materials.has(id)){
          const texture=textures[map]??null
          const material=finish(id,texture)
          if(texture&&!owned.has(texture)){
            owned.add(texture)
            material.addEventListener('dispose',()=>texture.dispose())
          }
          materials.set(id,material)
        }
        groups.get(name).add(new T.Mesh(geometry,materials.get(id)))
      }
      separatePlaidLights(part,groups,false)
      // The lower intake and painted bumper share a service assembly.
      const bumper=groups.get('Front bumper')
      for(const mesh of bumper.children){
        if(!mesh.material.userData.bodyPaint)mesh.userData.lowerIntake=true
      }
      // The donor shares a baked door-card texture with the demister pad,
      // producing repeated bright scallops across the base of the glass.
      // Isolate the pad without touching the glass, doors or floor carpet.
      const lining=groups.get('Cabin floor, pillars and cargo lining'),pad=new T.Group()
      moveIslands(lining,pad,materials.get(24),({min,max})=>
        min.x< -1.04&&max.x<-.75&&min.y>.94&&max.y<1&&min.z<-.65&&max.z>.65)
      for(const mesh of [...pad.children]){
        mesh.material=new T.MeshStandardMaterial({name:'Dashboard demister pad',color:0x252930,
          metalness:.025,roughness:.85,side:T.DoubleSide})
        lining.add(mesh)
      }
    },
    panels:parts=>modelSHinges(parts,joints)
  }
}

// The supplied opening animation uses two unequal hood links and a translating
// lid. Apply their measured halfway and full travel to the same manual and film
// controls, without advancing the source animation's independent clock.
const axes={
  39:['front',[0,-65.245,1.173]],87:['front',[0,65.123,1.171]],
  66:['rear',[0,-68.055,1.366]],114:['rear',[0,68.11,1.367]],
  150:['hood',[0,0,70.435]],153:['hood',[0,0,43.823]],156:['hood',[0,0,-57.9]],
  238:['hatch',[0,0,55]],21:['port',[-2.463,73.498,-10.951]],
}
function modelSHinges(parts,joints){
  const moving=[]
  for(const {group} of parts){
    const id=group.userData.hinge
    if(!id)continue
    const [key,degrees]=axes[id],axis=new T.Vector3(...degrees)
    const angle=T.MathUtils.degToRad(axis.length())
    moving.push({id,group,key,axis:axis.normalize(),angle,pivot:new T.Vector3(...joints[id])})
  }
  let posed=false
  function set(values={}){
    for(const {id,group,key,axis,angle,pivot} of moving){
      const t=values[key]||0,a=Math.min(1,2*t),b=Math.max(0,2*t-1)
      const travel=id===156?T.MathUtils.degToRad(17.885*a+40.015*b):angle*t
      group.quaternion.setFromAxisAngle(axis,travel)
      const p=group.position.copy(pivot).applyQuaternion(group.quaternion).negate().add(pivot)
      if(id===156){p.x-=.036*a+.051*b;p.y+=.045*a+.021*b}
      group.updateMatrix()
    }
    posed=true
  }
  function restore(){if(posed){set();posed=false}}
  function separate(group,system,offset,e){
    if(system==='cab'||system==='body')group.position.copy(offset).multiplyScalar(e)
    else separatePart(group,system,offset,e)
  }
  return {keys:['front','rear','hatch','hood','port'],set,restore,separate,at:modelSTimeline}
}
