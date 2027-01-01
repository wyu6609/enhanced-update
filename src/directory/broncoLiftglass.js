import {BufferAttribute,BufferGeometry,Mesh} from 'three'
import {material} from '../cars/bodyKit.js'
import {islands} from './islands.js'

// Copy only the vertices used by this owner. Stale vertices from another
// opening would inflate the bounds used for selection and exploded views.
function subset(source,indices){
 const geometry=new BufferGeometry(),remap=new Map()
 geometry.setIndex(indices.map(i=>{
  if(!remap.has(i))remap.set(i,remap.size)
  return remap.get(i)
 }))
 for(const [name,a] of Object.entries(source.attributes)){
  const dst=new BufferAttribute(new Float32Array(remap.size*a.itemSize),a.itemSize)
  for(const [i,j] of remap)for(let k=0;k<a.itemSize;k++)dst.setComponent(j,k,a.getComponent(i,k))
  geometry.setAttribute(name,dst)
 }
 return geometry
}

function shortOwner(lo,hi){
 // The spare, tire carrier, center brake light and lower seal ride the gate.
 if(lo[1]<1.376||hi[0]>2)return 'gate'
 // The two telescoping stays have separate barrel and rod meshes. Carry
 // their lower ball joints on the shell and their upper joints on the pane.
 if(Math.abs(lo[2]+hi[2])>1.07){
  if(hi[1]<1.43)return 'roof'
  if(hi[1]-lo[1]>.2)return (lo[1]<1.45?'rod':'barrel')+(lo[2]>0?'+':'-')
 }
 return 'liftglass'
}

function longOwner(key,lo,hi){
 if(lo[0]<2.05||lo[1]<1.30||hi[1]<1.65)return key
 if(key==='shell')return 'hinge'
 if(lo[1]>1.70)return 'roof'
 return 'liftglass'
}

export function broncoLiftglass(id,output,materials){
 const long=id==='broncosport'
 if(!long&&id!=='bronco2')return
 const gasket=material('Liftglass seal and hinge pads',0x171a1d,.06,.61)
 materials.add(gasket)
 for(let i=output.length-1;i>=0;i--){
  const [key,m]=output[i]
  if(long?key!=='glass'&&!(key==='shell'&&m.material.name==='Carro_Plastico'):key!=='gate')continue
  const g=m.geometry
  g.computeBoundingBox()
  if(g.boundingBox.max.y<1.376||g.boundingBox.max.x<(long?2.05:1.81))continue
  const batches=new Map()
  islands(g,({lo,hi,indices})=>{
   const owner=long?longOwner(key,lo,hi):shortOwner(lo,hi)
   if(!batches.has(owner))batches.set(owner,[])
   for(const n of indices)batches.get(owner).push(n)
  })
  if(batches.size===1&&batches.has(key))continue
  output.splice(i,1)
  for(const [owner,indices] of batches){
   const geometry=batches.size===1?g:subset(g,indices)
   const trim=long&&owner!==key&&m.material.name==='Carro_Vidros_3'
   const mesh=new Mesh(geometry,trim?gasket:m.material)
   if(owner==='hinge'){
    // The four-door source has both mounting pads but only the left leaf.
    const right=geometry.clone().scale(1,1,-1)
    const ix=right.index.array
    for(let k=0;k<ix.length;k+=3)[ix[k],ix[k+1]]=[ix[k+1],ix[k]]
    output.push(['liftglass',mesh],['liftglass',new Mesh(right,m.material)])
   }else if(owner.endsWith('+')||owner.endsWith('-')){
    const side=owner.endsWith('+')?1:-1
    mesh.userData.liftStay={
     base:[1.894,1.418,side*.577],tip:[1.863,1.688,side*.551],
     barrel:owner.startsWith('barrel')
    }
    output.push(['liftglass',mesh])
   }else output.push([owner,mesh])
  }
  if(batches.size!==1)g.dispose()
 }
}
