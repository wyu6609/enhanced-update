import {BufferAttribute} from 'three'
import {islands} from './islands.js'

// The January exports include solid stand-ins behind the grille and inside
// the fenders. Work in vehicle coordinates and preserve the original UVs.
export function cleanFordDonor(id,i,g){
 const short=id==='bronco2'
 if(short?![12,16,20].includes(i):id!=='broncosport'||![69,114,124,130,137].includes(i))return
 const keep=[]
 const p=g.attributes.position
 islands(g,({lo,hi,indices})=>{
  if(short&&i===12){
   // Follow the UV seams between the outer wings, wheel tubs and bay floor.
   if(lo[0]<-.85&&lo[1]<.9&&hi[1]<1.08&&lo[2]<.7&&hi[2]>-.7)return
  }else if(i===69){
   if(lo[0]<-1.62&&hi[0]>-1.71&&hi[1]<.455&&lo[1]>.32&&lo[2]>-.65&&hi[2]<.65)return
  }else if(i===114){
   // The planar back wall of the grille overlaps the upper radiator tank.
   if(lo[0]>-1.846&&hi[0]<-1.842&&hi[2]-lo[2]>1.5)return
  }else if(i===124||i===130){
   // Paired placeholder rails extend from the old strut towers to the tank.
   if(lo[0]<-1.86&&hi[0]>1.11&&lo[2]>-.54&&hi[2]<.54)return
  }else{
   if(i===137&&lo[0]<-1.95&&hi[0]<-.77&&lo[2]>-.39&&hi[2]<.39)return
   if(i===16&&lo[0]<-1.1&&hi[0]<-.77&&lo[1]>.55&&hi[1]<.88&&lo[2]>-.52&&hi[2]<.52)return
   if(i===20||lo[0]<-1.95&&hi[0]>1.8){
    // The outer wheel arches are welded to the rockers. Only trim the
    // inboard returns where the new liners and suspension towers meet.
    for(let j=0;j<indices.length;j+=3){
     const a=indices[j],b=indices[j+1],c=indices[j+2]
     // Expose the raised driveshaft tunnel instead of the donor's flat pan.
     if((i===16||i===137)&&[a,b,c].some(n=>p.getX(n)>-1.1&&p.getX(n)<1.2&&
       Math.abs(p.getZ(n))<.31&&p.getY(n)<.541))continue
     if([a,b,c].some(n=>p.getX(n)<(short?-.77:-.95)&&Math.abs(p.getZ(n))<.59&&
        (i!==16||p.getX(n)>-1.74&&p.getY(n)<.65)))continue
     keep.push(a,b,c)
    }
    return
   }
  }
  keep.push(...indices)
 },i!==12&&i!==114)
 const map=new Map()
 for(const n of keep)if(!map.has(n))map.set(n,map.size)
 for(const [name,attr] of Object.entries(g.attributes)){
  const size=attr.itemSize,out=new Float32Array(size*map.size)
  for(const [n,k] of map)for(let j=0;j<size;j++)out[k*size+j]=attr.getComponent(n,j)
  g.setAttribute(name,new BufferAttribute(out,size))
 }
 g.setIndex(keep.map(n=>map.get(n)))
 g.boundingSphere=g.boundingBox=null
}
