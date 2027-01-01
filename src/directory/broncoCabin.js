import {Color,Float32BufferAttribute,Group} from 'three'
import {builder,material} from '../cars/bodyKit.js'
import {islands} from './islands.js'

const charcoal=new Color(0x202329),insert=new Color(0x373a3b),saddle=new Color(0xbd9069)
const piping=new Color(0xd2ab81),graphite=new Color(0x181b1c),silver=new Color(0x9da8ae)

// The four-door donor has individual molded pieces. Apply a single finish
// per piece so a long fascia or door-card triangle cannot blend two colors.
function fourDoorTrim(mesh,door,colors){
 islands(mesh.geometry,({lo,hi,indices})=>{
  let tone=graphite
  if(door){
   const length=hi[0]-lo[0]
   if(Math.max(Math.abs(lo[2]),Math.abs(hi[2]))>.77)tone=mesh.material.color
   else if(lo[1]>1.13&&hi[1]<1.27&&length>.4)tone=saddle
   else if(lo[1]>.98&&hi[1]<1.1)tone=insert
  }else{
   // The two full-width upper panels meet at the defroster. Keep the
   // defroster slots, speaker grilles and instrument pocket dark.
   const fullWidth=hi[2]-lo[2]>1.2
   if(fullWidth&&lo[1]>1.28)tone=saddle
   else if(fullWidth)tone=charcoal
  }
  for(const i of indices)tone.toArray(colors,i*3)
 })
}

// Use the actual cushion, backrest, door-card and dashboard vertices. No
// separate upholstery shells to clip through the seats or stay in a doorway.
function upholster(output,materials,four){
 const leather=material('Bronco leather and bolsters',0xffffff,0,.64)
 leather.vertexColors=true
 const dash=material('Bronco saddle dash and door inserts',0xffffff,0,.55)
 dash.vertexColors=true
 materials.add(leather)
 materials.add(dash)
 for(const [key,mesh] of output){
  const name=mesh.material.name
  const front=key==='seatL'||key==='seatR',rear=key==='bench'
  const door=/^[fr][LR]$/.test(key)
  if(!front&&!rear&&!door&&!['console','dash','wheel','trimL','trimR','cab'].includes(key))continue
  // Keep original chrome, transparent parts, dashboard legends, sound grilles,
  // outside handles, exterior paint and the controls added by fordDetails.
  if(four?!/Carro_Interno/.test(name):!/(BRInterior_XZSG|BRSeats_XSG|BRBumperFront_XSG[37]$)/.test(name))continue
  if(mesh.material.transparent||mesh.material.userData.bodyPaint)continue
  const pos=mesh.geometry.attributes.position
  const colors=new Float32Array(pos.count*3)
  if(four&&(door||key==='dash'))fourDoorTrim(mesh,door,colors)
  else for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),w=Math.abs(z)
   let tone=charcoal
   if(front||rear){
    const line=Math.abs(w-(front?(four?.409:.385):(four?.409:.293)))
    const upper=front?(four?1.38:1.445):(four?1.367:1.451)
    const low=front?(four?.761:.78):(four?.74:.835)
    const inSeat=front?x>(four?-.38:-.105)&&x<(four?.43:.68):x>(four?.6:.76)&&x<(four?1.43:1.5)
    if(inSeat&&y>low&&y<upper&&line<.268){
     const back=y>(rear&&!four?.986:.953)
     const width=back?.138:.163
     const bolster=four?line>width:/BRSeats_XSG1$/.test(name)
     if(bolster)tone=saddle
     else if(line>width-.016&&line<width&&four)tone=piping
     else tone=insert
     if(!four&&name.endsWith('XSG7'))tone=charcoal
     if(rear&&four&&w<.145)tone=insert
    }
   }else if(door){
    const onCard=w<.78
    const high=1.317
    if(onCard&&y>high-.134&&y<high)tone=saddle
    else if(onCard&&y>1.01&&y<1.096)tone=insert
    else if(onCard)tone=graphite
    else {mesh.material.color.toArray(colors,i*3);continue}
    if(/BRInterior_XZSG5$/.test(name))tone=silver
   }else if(key==='dash'){
    const cap=1.370
    if(y>=cap&&y<cap+.102&&w<.672&&x<-.268)tone=saddle
    else if(y>1.213&&y<cap&&z<-.23&&w<.55)tone=insert
    else tone=graphite
   }else if(key==='console'||key==='wheel')tone=graphite
   tone.toArray(colors,3*i)
  }
  mesh.geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
  mesh.material=front||rear?leather:dash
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
