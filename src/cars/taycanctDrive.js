import {castingKit,circle,rot,Y,Z} from './castings.js'
import {gear} from './helicalGear.js'
import {wheelAngle} from './evOperation.js'
import {teslaChassis} from './tesla2026Systems.js'
import {factoryFitments} from './factoryFitments.js'
import {addFactoryTire} from './factoryTire.js'

// Porsche launch specifications. Component cross-sections, cover shapes,
// gear tooth counts and routing are illustrative, in metres.
const fit=factoryFitments.taycanct
export const dimensions={wheelbase:2.904,front:1.009,rear:1.061,width:1.967,height:1.409,
  tire:[fit.front.R,fit.rear.R],track:[1.710,1.672],tread:[.255,.295],clearance:.146,dual:true}
const dark=0x242a30,seal=0x13181e,steel=0x9babb6,alloy=0xd2dade,copper=0xc7773d,
  brass=0xcda257,orange=0xf97416,blue=0x28779b,yellow=0xf5c621,sides=[-1,1]

function wheels(w,{hub,s,profile}){
  const axle=hub[0]<0?fit.front:fit.rear
  const {B,lip}=axle,face=lip+.006
  const at=(r,t,d)=>[hub[0]+r*Math.cos(t),hub[1]+r*Math.sin(t),hub[2]+s*d]
  addFactoryTire(w,hub,s,axle,fit.tread,profile?.tier==='Low')
  w.lathe(dark,hub,Z,[[B-.016,-lip],[B,-lip],[B,lip],[B-.016,lip],[B-.016,-lip]],56)
  w.lathe(alloy,at(0,0,face),Z,[[B-.011,-.012],[B+.003,-.012],[B+.003,0],[B-.011,0],[B-.011,-.012]],56)
  w.disk(dark,at(0,0,face-.024),Z,.079,.049,32)
  circle(5,t=>{
    w.bar(dark,at(.056,t,face-.023),at(.236,t+.125,face-.022),.104,.033)
    for(const j of sides)w.bar(alloy,at(.058,t+.17*j,face-.003),at(.249,t+.12+.15*j,face),.019,.012)
    w.disk(steel,at(.065,t+.62,face),Z,.012,.009,6)
  })
  w.disk(steel,at(0,0,face),Z,.043,.005,28)
  w.disk(seal,at(0,0,face+.004),Z,.039,.005,28)
  w.box(brass,at(0,0,face+.008),[.034,.041,.004],.002)
  for(const j of sides)w.box(0x8e1817,at(.009,j*1.57,face+.011),[.031,.005,.002])
}

function brakes(disc,caliper,{hub,s,front}){
  const r=front?.21:.205,h=front?.02:.016,z=hub[2]-s*.012
  const at=(u,t,d=0)=>[hub[0]+u*Math.cos(t),hub[1]+u*Math.sin(t),z+s*d]
  for(const k of sides)disc.lathe(0x55575a,at(0,0),Z,[[.118,k*h],[r,k*h],[r,k*h*.46],[.118,k*h*.46],[.118,k*h]],52)
  disc.disk(dark,at(0,0),Z,.127,h*2.3,36)
  circle(24,t=>{
    disc.bar(steel,at(.126,t),at(r-.004,t+.08),.009,.015)
    for(let i=0;i<3;i++)disc.disk(seal,at(.14+i*.024,t+i*.045,h),Z,.0035,.002,6)
  })
  const side=front?1:-1
  caliper.box(yellow,[hub[0]+side*.178,hub[1],z],[.073,.189,.086],.02)
  for(let i=0;i<(front?5:2);i++){
    const y=hub[1]+(front?(i-2)*.034:(i-.5)*.071)
    caliper.disk(yellow,[hub[0]+side*.166,y,z+s*.043],Z,front?.017:.029,.008,14)
  }
}

function charging(item){
  const charger=item('Onboard charger and DC converter','charging',[-.21,.5,.31])
  charger.box(steel,[-1.07,.49,.343],[.21,.116,.28],.014)
  for(let i=-5;i<=5;i++)charger.box(dark,[-1.07,.55,.343+i*.021],[.182,.01,.008])
  for(const s of sides){
    const link=item((s>0?'AC':'Combined AC and DC')+' charging cable','charging',[-.35,.15,s*.47])
    const path=[[-.89,.234,s*.342],[-1,.427,s*.386],[-1.008,.534,s*.591],[-1.026,.649,s*.796],[-1.055,.74,s*.90]]
    link.path(orange,path,.014,24,8)
    link.userData.chargePath=path
  }
}
export function chassis(options){
  // Fit the radiator below the luggage well and keep the upper hose on the header.
  let radiator
  function part(name,...args){
    const group=options.part(name.replace('rear rear link','rear link'),...args)
    if(name==='Liquid cooling radiator and heat pump')radiator=group
    return group
  }
  const animate=teslaChassis({...options,part,id:'taycanct',dimensions,wheelBuilder:wheels,brakeBuilder:brakes,chargeBuilder:charging})
  radiator.traverse(mesh=>{if(mesh.isMesh)mesh.geometry.translate(0,-.184,0)})
  return animate
}

function battery(item){
  const tray=item('Battery tray and impact rails','battery',[0,-.55,0],{housing:true})
  const cold=item('Battery cooling plate and manifolds','cooling',[0,-.38,.26])
  const cover=item('High voltage battery cover','battery',[.04,.47,0],{housing:true})
  tray.box(dark,[0,.152,0],[1.934,.012,1.465],.005)
  cold.box(steel,[0,.166,0],[1.89,.012,1.42])
  for(const s of sides){
    tray.box(steel,[0,.218,s*.727],[1.934,.124,.025])
    cold.rod(blue,[-.92,.187,s*.708],[.92,.187,s*.708],.008)
    tray.box(steel,[s*.96,.218,0],[.02,.12,1.45])
  }
  // Thirty-three 12-cell modules. Lower the floor at the two rear
  // footwells and stack a second row under the rear bench.
  for(let row=0;row<7;row++){
    const x=-.782+.312*Math.min(row,5),y=row===6?.326:.222
    const bank=item('High-voltage cell module row '+(row+1),'battery',[(row-3)*.115,row===6?.34:-.18,(row%2?1:-1)*.29])
    for(let col=-2;col<=2;col++){
      if(row===4&&Math.abs(col)===1)continue
      const z=col*.28
      bank.box(dark,[x,y-.044,z],[.302,.011,.27])
      for(let i=0;i<12;i++){
        const px=x+(i-5.5)*.0245
        bank.box(i%2?steel:alloy,[px,y,z],[.023,.077,.258])
        bank.box(copper,[px,y+.041,z+.081*(i%2?1:-1)],[.019,.006,.025])
      }
      for(const s of sides)bank.box(brass,[x,y+.045,z+s*.081],[.291,.005,.012])
      if(row!==5)cover.box(0x526371,[x,y+.054,z],[.309,.008,.278])
    }
  }
  const bms=item('Battery management and high voltage contactors','battery',[-.44,.18,-.42])
  bms.box(0x235d48,[-.817,.289,0],[.21,.016,.232])
  for(const s of sides)bms.disk(dark,[-.817,.314,s*.062],Y,.038,.056,16)
}

function axle(item,front){
  const k=front?-1:1,label=front?'Front ':'Rear ',x=k*1.452,y=dimensions.tire[front?0:1]
  const mx=x-k*.267,my=y+.055,r=front?.12:.139
  const motion=(x,y,speed)=>({pivot:[x,y,0],dir:Z,speed})
  const casing=item(label+'electric motor casing','hybrid',[k*.32,.21,-.51],{housing:true})
  casing.lathe(steel,[mx,my,-.069],Z,[[r,-.153],[r+.012,-.153],[r+.012,.153],[r,.153],[r,-.153]],40)
  const stator=item(label+'stator and hairpin windings','hybrid',[k*.2,.12,-.28])
  const rotor=item(label+'motor rotor','hybrid',[k*.18,-.08,.29],motion(mx,my,8))
  rotor.disk(dark,[mx,my,-.068],Z,r*.58,.269,32)
  rotor.disk(alloy,[mx,my,-.03],Z,.022,.434,20)
  circle(24,(t,i)=>{
    const at=(a,z)=>[mx+a*Math.cos(t),my+a*Math.sin(t),z]
    stator.box(steel,at(.87*r,-.069),[.024,.021,.22],0,rot(Z,t))
    stator.box(copper,at(.735*r,-.069),[.018,.019,.248],0,rot(Z,t))
    for(const s of sides)stator.box(copper,at(.8*r,-.069+s*.123),[.035,.019,.012],0,rot(Z,t))
    if(!(i%2))rotor.box(i%4?blue:0xb04235,at(.574*r,-.069),[.008,.026,.25],0,rot(Z,t))
  })
  const inverter=item(label+'pulse inverter','hybrid',[k*.18,.58,-.14])
  inverter.box(steel,[mx,my+r+.071,-.034],[.25,.104,.297],.01)
  for(let i=-5;i<=5;i++)inverter.box(dark,[mx+i*.02,my+r+.127,-.034],[.009,.012,.258])
  const links=item(label+'high voltage cables','battery',[k*.29,.13,.43])
  for(const s of sides){
    const path=[[k*.937,.235,s*.105],[k*1.015,.322,s*.217],[mx-k*.16,my+r+.056,s*.091],[mx,my+r+.069,s*.091]]
    links.path(orange,path,.011,18)
    if(s>0)links.userData.powerPath=path
  }
  // The illustrated reduction train shows cruising gear. The rear
  // launch stage is separate from the two permanently meshed pairs.
  const mid=x-k*.137,high=y+.107
  const input=item(label+'reduction gear input','gearbox',[k*.33,.22,.42],motion(mx,my,8))
  const counter=item(label+'reduction gear countershaft','gearbox',[k*.4,.1,.6],motion(mid,high,-8/3))
  const output=item(label+'differential and final drive','drive',[k*.5,-.08,.34],motion(x,y,1))
  const p=Math.hypot(mx-mid,my-high)/72,q=Math.hypot(x-mid,y-high)/77
  gear(input,mx,my,.119,p*18,18,1,0,dark)
  gear(counter,mid,high,.119,p*54,54,-1,.05,steel)
  gear(counter,mid,high,.187,q*21,21,1,0,dark)
  gear(output,x,y,.187,q*56,56,-1,.05,steel)
  counter.disk(steel,[mid,high,.153],Z,.021,.132,16)
  output.disk(steel,[x,y,0],Z,.026,.58,18)
  output.disk(dark,[x,y,0],Z,.084,.145,24)
  if(!front){
    const shift=item('Rear two-speed planetary launch stage','gearbox',[.17,.03,.86],motion(mx,my,8))
    gear(shift,mx,my,.239,.031,18,1,0,brass)
    circle(3,t=>gear(shift,mx+.059*Math.cos(t),my+.059*Math.sin(t),.239,.028,16,-1,t,steel))
    for(let i=0;i<5;i++)shift.disk(i%2?steel:dark,[mx,my,.265+i*.006],Z,.093,.005,32)
    shift.disk(alloy,[mx,my,.21],Z,.018,.163,18)
  }
}

export function motor({part}){
  const {item,finish,spin}=castingKit(part)
  battery(item)
  axle(item,true)
  axle(item,false)
  finish()
  return (time,spread,phase)=>spin(wheelAngle(time,phase))
}
