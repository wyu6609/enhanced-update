import {Color,Float32BufferAttribute,Group} from 'three'
import {builder,material} from '../cars/bodyKit.js'
import {islands} from './islands.js'

const beige=0xd1ad83
const graphite=0x202329

// Use the source primitive together with its owner. Both donors share
// upholstery materials with unrelated parts such as the roof bar and belts.
// Color complete panels, never a band across the vertices of a cushion.
function upholstered(key,i,four){
 if(key==='seatL'||key==='seatR'||key==='bench'){
  // Primitive 49 in the four-door bench group is the overhead frame.
  return four?i>=30&&i<=64&&i!==49:i===99||i===100||i===105
 }
 if(key==='cargo')return !four&&i===99
 if(key==='console')return four&&(i===31||i===53||i===60)
 if(/^[fr][LR]$/.test(key)){
  if(!four)return i===50
  // Main door cards, padded upper inserts, lower trim and armrests.
  return [33,38,41,45,46,48,51,54,56,61,62].includes(i)
 }
 return false
}

// A few primitives share an index buffer between trim and moving controls.
// Keep the switches, seat mounts and speaker grilles in their original places.
function panelFinish(key,i,four){
 if(four){
  if(key==='dash'&&[36,50,53,55].includes(i))return (lo,hi)=>hi[2]-lo[2]>.8
 }else{
  if(key==='dash'&&(i===46||i===50))return (lo,hi)=>hi[2]-lo[2]>.8
  if(key==='console'&&i===50)return lo=>lo[0]>.18
  if((key==='seatL'||key==='seatR')&&i===96)return (lo,hi)=>hi[2]-lo[2]>.26
  if((key==='fL'||key==='fR')&&i===47)return (lo,hi)=>hi[0]-lo[0]>.28
 }
}

function upholster(output,materials,four){
 const leather=material('Bronco beige leather',beige,0,.64)
 const trim=material('Bronco beige trim and graphite hardware',0xffffff,0,.59)
 const dark=material('Bronco graphite controls',graphite,0,.56)
 trim.vertexColors=true
 materials.add(leather)
 materials.add(trim)
 materials.add(dark)
 const hide=new Color(beige),plastic=new Color(graphite)
 for(const [key,mesh] of output){
  const {name,transparent,userData}=mesh.material
  const i=userData.donorIndex
  if(i===undefined||transparent||userData.bodyPaint)continue
  if(upholstered(key,i,four)){
   mesh.material=leather
   continue
  }
  const padded=panelFinish(key,i,four)
  if(padded){
   const colors=new Float32Array(mesh.geometry.attributes.position.count*3)
   islands(mesh.geometry,({lo,hi,indices})=>{
    const tone=padded(lo,hi)?hide:plastic
    for(const index of indices)tone.toArray(colors,index*3)
   })
   mesh.geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
   mesh.material=trim
   continue
  }
  if(four&&/Carro_Interno/.test(name)&&['cab','console','wheel','dash','bench','trimL','trimR','fL','fR','rL','rR'].includes(key)){
   mesh.material=dark
  }
 }
}

export function broncoCabin(id,output,materials){
 const four=id==='broncosport'
 if(!four&&id!=='bronco2')return
 upholster(output,materials,four)
 const kit=builder(()=>new Group()),batches=[]
 const start=k=>batches.push([k,kit.begin(k,[0,0,0])])
 const {box,rod}=kit
 const alloy=material('Satin silver bezels',0xc7d1d3,.63,.24)
 const black=material('Vent slats and handle pockets',0x12171a,.04,.52)
 const slate=material('Vent vanes',0x343b40,.24,.39)
 const blue=material('SYNC display',0x073870,.02,.28,0x063568)
 const tile=material('Navigation tile',0x1c6c9d,.03,.37,0x0c4577)
 const cyan=material('Instrument illumination',0x8cdaff,.05,.38,0x3c99e0)
 const white=material('Instrument markings',0xf7faff,.02,.43,0xc3ddff)
 start('dash')
 // The dash fronts have different rake and depth on the two source models.
 for(const s of [-1,1])for(const outer of [false,true]){
  const z=s*(outer?.613:.161)
  const x=four?(outer?-.515:-.491):(outer?-.348:-.284)
  box(alloy,x-.029,1.298,z,.059,.121,.069,.009)
  box(black,x+.001,1.298,z,.005,.111,.059,.004)
  for(let n=-3;n<=3;n++)box(slate,x+.005,1.298+n*.013,z,.008,.005,.055,.002)
  box(alloy,x+.011,1.298,z,.008,.009,.024,.003)
 }
 // Digital speedometer and tachometer recessed behind the steering wheel.
 const dx=four?-.577:-.421,dz=four?.404:.393,dy=four?1.3:1.331
 box(black,dx-.054,dy,dz,.113,.104,.212,.014)
 for(const side of [-1,1]){
  const z=dz+side*.051
  rod(alloy,[dx,dy,z],[dx+.005,dy,z],.044,36)
  rod(blue,[dx+.005,dy,z],[dx+.006,dy,z],.041,36)
  for(let j=0;j<=14;j++){
   const a=2.39-j*.335
   const mark=r=>[dx+.007,dy+Math.cos(a)*r,z+Math.sin(a)*r]
   rod(j%2?cyan:white,mark(j%2?.034:.031),mark(.038),.0009,5)
  }
  rod(white,[dx+.008,dy,z],[dx+.008,dy-.016,z+.025],.0012,7)
 }
 // Blue map, route, media tile and lower soft-key strip on the center stack.
 const sx=(four?-.505:-.301)+.004
 box(blue,sx,1.26,0,.003,.1,.179)
 box(tile,sx+.002,1.268,.035,.002,.077,.1)
 const route=[[.078,1.236],[.058,1.25],[.044,1.25],[.024,1.271],[.024,1.289],[.006,1.3]]
 for(let i=1;i<route.length;i++){
  const at=j=>[sx+.004,route[j][1],route[j][0]]
  rod(white,at(i-1),at(i),.0015,6)
 }
 for(let i=0;i<3;i++)box(i?cyan:white,sx+.003,1.294-i*.009,-.049,.001,.002,.051-i*.009)
 for(const n of [-1,0,1])rod(white,[sx+.002,1.251,-.05+n*.018],[sx+.004,1.251,-.05+n*.018],.004,14)
 for(let i=-2;i<=2;i++)box(cyan,sx+.002,1.219,i*.034,.001,.004,.011)
 for(const s of [-1,1])for(const rear of four?[false,true]:[false]){
  start((rear?'r':'f')+(s>0?'L':'R'))
  const x=rear?.615:four?-.287:-.109
  const y=four?1.203:1.25,z=s*(rear?.672:four?.684:.697)
  box(black,x,y,z+s*.025,.151,.05,.058,.01)
  for(const side of [-1,1])box(alloy,x+side*.053,y,z-s*.005,.012,.016,.024,.004)
  box(alloy,x,y,z-s*.018,.116,.014,.015,.005)
 }
 kit.finish()
 for(const [key,group] of batches)for(const mesh of [...group.children]){
  materials.add(mesh.material)
  output.push([key,mesh])
 }
}
