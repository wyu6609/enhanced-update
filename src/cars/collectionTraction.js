import {castingKit,X,Y,Z,rot,add,circle,lerp} from './castings.js'
import {wheelAngle} from './evOperation.js'
import {electricHardware} from './electricHardware.js'
import {axleDrives,spur} from './collectionDrive.js'
import {joint} from './motorCore.js'
import {planetary,pack as clutchPack} from './toyotaAutomatic.js'

const iron=0x535965,black=0x202630,alloy=0xa6b0b7,copper=0xca713b,orange=0xf96b15
const blue=0x277591,gold=0xb89252,steel=0x8a95a1
const sides=[-1,1]

// Tour chapters are component names. The operating controls use 'charge'.
// Keep motor and chassis on one clock even when a chapter is sought directly.
function ioniqWheelAngle(seconds,phase,operation){
  if(operation?.stationary||phase==='charging'||phase==='battery'||phase==='all')return 0
  return wheelAngle(seconds,phase)
}

// Integrate a linear slowdown over the ten-second brake demonstration.
// Set the final angle to zero for a seamless handoff to the charging inlet.
export function ioniqTourTime(phase,age){
  if(phase==='brakes')return -(Math.max(0,10-age)**2)/20
}

export const ioniqChassis={
  base:-1.053,floor:.417,style:'suv',drive:'awd',
  // Chassis hard points only. No combustion rig, fuel tank or exhaust.
  motor:{layout:'EV',electric:true,origin:[-1.5,.363,0],output:[-1.5,.363,0],
    coolant:[[-1.69,.578,.083],[-1.679,.451,-.207]],exhaust:[],finalDrive:1},
  running:{rim:21,rimWidth:9.5,width:.275,spokes:5,pistons:4,pistonsRear:1,
    rotor:.2,rotorRear:.18,caliper:0xd83930,rotorThickness:.034,rotorRearThickness:.02,ventedRear:true,groundClearance:.142,rail:.566},
  design:{drivetrain:axleDrives,fuelTank(){},exhaust(){},wheelAngle:ioniqWheelAngle},
}

// 32 modules with twelve pouch sections each. Preserve the full count on
// mobile without instancing 384 selectable nodes into the pick hierarchy.
function floorBattery({item}){
  const center=[0,.238,0]
  const shell=item('Underfloor HV battery tray and impact shield','battery',[0,-.572,0],{housing:true})
  shell.box(iron,[0,.16,0],[2.035,.016,1.36],.006)
  const roof=item('Sealed pack lid and flange bolts','battery',[0,.77,0],{housing:true})
  roof.box(steel,[0,.319,0],[2.051,.013,1.361],.006)
  for(const s of sides){
    shell.box(alloy,[0,.239,s*.664],[2.036,.143,.028],.005)
    shell.box(iron,[1.008*s,.239,0],[.021,.143,1.318],.004)
    for(let i=0;i<19;i++)roof.disk(iron,[-.957+i*.106,.33,s*.661],Y,.008,.008,6)
  }
  const plate=item('Pack coolant cold plates and manifolds','cooling',[0,-.456,.396])
  plate.box(steel,add(center,Y,-.061),[1.977,.017,1.299])
  for(const s of sides){
    plate.disk(blue,[0,.184,.627*s],X,.011,1.928)
    for(let j=0;j<8;j++)plate.disk(blue,[-.858+.245*j,.181,.315*s],Z,.006,.625,8)
    plate.path(blue,[[-.963,.184,s*.627],[-1.065,.191,s*.627],[-1.171,.351,s*.476],
      [-1.248,.516,s*.367],[-1.463,.533,s*.279]],.011,19,8)
  }
  const rails=item('Module bus bars and voltage sense harness','battery',[0,.529,.577])
  for(let i=0;i<8;i++){
    const x=(i-3.5)*.244
    const bank=item('Battery row '+(i+1)+' - four pouch modules','battery',[x*.397,.129,(i%2?1:-1)*.428])
    for(let j=0;j<4;j++){
      const z=(j-1.5)*.305
      bank.box(iron,[x,.192,z],[.233,.012,.294])
      for(const s of sides)bank.box(alloy,[x+.114*s,.25,z],[.007,.107,.289])
      for(let k=0;k<12;k++){
        const xc=x+(k-5.5)*.018
        bank.box(k%2?0x708896:0x475967,[xc,.252,z],[.016,.105,.281])
        for(const s of sides)bank.box(s>0?copper:alloy,[xc,.302,z+.119*s],[.012,.007,.025])
      }
      for(const s of sides)rails.box(copper,[x,.307,z+.119*s],[.211,.003,.018])
      if(j<3)rails.box(copper,[x+.092,.307,z+.1525],[.013,.004,.069])
    }
    rails.disk(black,[x,.312,0],Z,.004,1.229,9)
  }
  const block=item('Power relay assembly and service disconnect','battery',[.57,.35,-.378])
  block.box(black,[.828,.347,0],[.298,.047,.31],.012)
  for(const s of sides){
    block.disk(iron,[.889,.381,.062*s],Y,.032,.04,18)
    block.disk(copper,[.889,.405,.062*s],Y,.009,.008,6)
    block.bar(copper,[.828,.401,.062*s],[.889,.401,.062*s],.011,.005)
  }
  block.box(orange,[.759,.389,0],[.063,.041,.11],.007)
  const bms=item('Battery monitoring board and isolation connectors','battery',[.277,.569,-.506])
  bms.box(0x28654e,[.592,.347,0],[.145,.007,.243])
  for(const s of sides){
    for(let i=-3;i<=3;i++)bms.box(black,[.59+.031*s,.355,.028*i],[.023,.01,.019])
    bms.box(alloy,[.59+.061*s,.358,0],[.014,.021,.187])
  }
}

function chargeCircuit({item},rear){
  // Recess the inlet behind the right rear charge door.
  const socket=[1.899,.886,-.742],charger=[1.09,.54,-.304],pack=[.889,.401,-.062]
  const port=item('Right rear charge inlet and locking pin','charging',[.417,.118,-.673])
  port.box(black,socket,[.121,.168,.067],.016)
  port.disk(iron,add(socket,Z,-.031),Z,.048,.022,28)
  for(const [x,y] of [[0,0],[.023,.019],[-.023,.019],[.018,-.023],[-.018,-.023]]){
    const p=[socket[0]+x,socket[1]+y,socket[2]-.044]
    port.disk(black,p,Z,.011,.011,18)
    port.disk(copper,p,Z,.004,.012,12)
  }
  port.box(steel,[socket[0],socket[1]+.083,socket[2]],[.024,.014,.041])
  const iccu=item('Integrated charging control unit and low-voltage converter','charging',[.349,.482,-.392],{housing:true})
  iccu.box(alloy,charger,[.255,.082,.349],.011)
  for(let j=-8;j<=8;j++)iccu.box(iron,add(add(charger,Y,.046),Z,j*.019),[.216,.014,.007])
  for(const s of sides){
    const line=item((s>0?'Positive':'Negative')+' charging cable and interlock','charging',[.267,-.126,-.482+s*.088])
    const path=[pack,[.997,.40,-.183],charger,[1.199,.596,-.499],[1.325,.653,-.567],
      [1.565,.755,-.583],[1.771,.801,-.671],[1.854,.865,-.692],socket].map(v=>add(v,X,.02*s))
    line.path(orange,path,.011,32,8)
    if(s===1)line.userData.chargePath=path
    for(const p of [path[2],path.at(-1)])line.disk(black,p,Z,.018,.051,10)
  }
  const lv=item('Low-voltage battery and fuse block','charging',[-.392,.302,.293])
  lv.box(black,[-1.542,.585,.388],[.22,.169,.144],.009)
  for(const s of sides)lv.disk(s>0?0xbe2929:alloy,[-1.542+.079*s,.679,.388],Y,.011,.023)
  const step=item('Rear inverter boost charging link','charging',[.331,-.135,.483])
  step.path(orange,[charger,[1.272,.561,-.168],rear],.012,11,9)
}

// Gear-pair counts are display ratios. They reproduce the published
// front 2.263, rear 2.265 and common 4.706 reductions to quoted precision.
export function ioniqRatios(front){
  const [pin,driven]=front?[19,43]:[34,77]
  return {pin,driven,counter:80/17,rotor:80/17*driven/pin}
}

function traction(kit,config,s){
  const front=s<0,where=front?'Front ':'Rear ',{item}=kit
  const {pin,driven,counter,rotor}=ioniqRatios(front)
  const y=config.tire,x=config.axis*s,z=.108
  const p=[x+s*.12125,y,z]
  const axis=add(p,X,s*.131)
  const sign=front?1:-1
  const dc=[axis[0],y+.163,-.133]
  const c=[axis[0],y,-.133]
  const body=item(where+'traction motor housing and water jacket','hybrid',[s*.417,.338,-.226],{housing:true})
  body.disk(alloy,c,Z,.134,.289,34)
  for(let j=-6;j<=6;j++)body.disk(steel,add(c,Z,j*.022),Z,.14,.005,30)
  circle(10,a=>body.disk(iron,[c[0]+.131*Math.cos(a),y+.131*Math.sin(a),c[2]],Z,.006,.302,8))
  const stator=item(where+'stator and three-phase copper windings','hybrid',[s*.209,.317,-.339])
  stator.lathe(iron,c,Z,[[.086,-.121],[.13,-.121],[.13,.121],[.086,.121],[.086,-.121]],48)
  circle(36,a=>{
    const at=(r,b,t)=>[c[0]+Math.cos(b)*r,y+Math.sin(b)*r,c[2]+t]
    stator.box(copper,at(.099,a,0),[.02,.009,.245],0,rot(Z,a))
    for(const t of sides)stator.path(copper,[at(.098,a,.108*t),at(.111,a+.033,.135*t),at(.115,a+.147,.116*t)],.0045,5,5)
  })
  const r=item(where+'permanent magnet motor rotor','hybrid',[s*.31,.177,-.601],{pivot:c,dir:Z,speed:rotor})
  r.disk(iron,c,Z,.082,.224,40)
  r.disk(steel,add(c,Z,.079),Z,.02,.458,18)
  circle(12,a=>r.box(copper,[c[0]+.077*Math.cos(a),y+.077*Math.sin(a),c[2]],[.009,.027,.225],0,rot(Z,a)))
  const casing=item(where+'single-speed reduction housing','gearbox',[s*.375,.35,.263],{housing:true})
  casing.box(steel,[x+.117*s,y,.108],[.427,.227,.182],.04)
  const input=item(where+'input pinion','gearbox',[s*.207,.187,.363],{pivot:axis,dir:Z,speed:rotor})
  const countershaft=item(where+'reduction gear and countershaft','gearbox',[s*.283,-.166,.412],{pivot:p,dir:Z,speed:-counter})
  const ringAxis=[x,y,z],output=item(where+'final reduction wheel','gearbox',[s*.123,-.138,.457],{pivot:ringAxis,dir:Z})
  spur(input,add(axis,Z,-.052),Z,.131*pin/(pin+driven),pin,.027)
  spur(countershaft,add(p,Z,-.052),Z,.131*driven/(pin+driven),driven,.027,gold,Math.PI/driven)
  countershaft.disk(iron,p,Z,.012,.155)
  spur(countershaft,add(p,Z,.034),Z,.02125,17,.021)
  spur(output,add(ringAxis,Z,.034),Z,.1,80,.021,steel,Math.PI/80)
  const coupling=item(front?'Front axle dog clutch and sliding sleeve':'Rear electronic limited-slip clutch pack',
    'drive',[s*.239,.187,.382],{pivot:ringAxis,dir:Z})
  if(front){
    coupling.disk(iron,ringAxis,Z,.05,.043,24)
    circle(12,a=>coupling.box(alloy,[x+.044*Math.cos(a),y+.044*Math.sin(a),.126],[.012,.009,.022],0,rot(Z,a)))
  }else for(let k=0;k<7;k++)coupling.disk(k%2?copper:iron,[x,y,.079+.007*k],Z,.062,.005,26)
  const inverter=item(where+'inverter bridge and DC-link capacitors','hybrid',[s*.142,.462,-.205])
  inverter.box(alloy,dc,[.219,.056,.283],.012)
  for(let j=-1;j<=1;j++){
    inverter.box(black,[dc[0]+.043,y+.203,dc[2]+.072*j],[.091,.033,.062],.005)
    inverter.disk(copper,[dc[0]-.056,y+.205,dc[2]+.072*j],Y,.029,.04,16)
    inverter.path(orange,[[dc[0]+.085*sign,y+.168,dc[2]+.04*j],[dc[0]+.141*sign,y+.139,dc[2]+.04*j],
      [dc[0]+.133*sign,y+.042,dc[2]+.04*j]],.009,9,7)
  }
  const cable=item(where+'inverter HV supply pair','hybrid',[s*.44,.116,-.196])
  for(const side of sides){
    const path=[[.887,.394,.064],[.844,.324,.434],[.841*s,.314,.448],[1.074*s,.344,.423],[1.268*s,.481,.333],
      [1.486*s,.567,.208],[1.592*s,.549,-.016],dc].map(p=>add(p,Z,.018*side))
    if(!front)path.splice(1,1)
    cable.path(orange,path,.011,30,9)
    if(side===1)cable.userData.powerPath=path
  }
  return dc
}

export function ioniqMotor({part,config}){
  const kit=castingKit(part)
  floorBattery(kit)
  traction(kit,config,-1)
  chargeCircuit(kit,traction(kit,config,1))
  electricHardware('ioniq5n',kit.item)
  kit.finish()
  return (seconds,amount,phase,combustion,operation)=>kit.spin(ioniqWheelAngle(seconds,phase,operation))
}

// GR GT prototype. The carbon torque tube carries crank motion to a
// single rear motor and eight-speed transaxle. No charging inlet.
export function grHybrid(rig){
  const {make,surface,moving,crankEnd,output,spec}=rig
  const part=make.bind(null,'gearbox')
  const rear=output[2],start=crankEnd+29,end=rear+489,face=rear-261
  const tube=make('drive','Carbon torque tube',[0,-.225,.115],true)
  surface(tube,({sleeve,circle})=>{
    sleeve(black,0,0,(face+start)/2,66,58,face-start)
    for(const z of [start,face])circle(alloy,0,0,z,59,8,8,19,10)
  })
  const shaft=make('drive','Propeller shaft inside torque tube',[0,-.16,-.224])
  surface(shaft,({disk})=>disk(steel,0,0,(face+start)/2,24,face-start+62))
  const clutch=part('Wet start clutch and driven plates',[.27,.16,.44])
  surface(clutch,({sleeve,disk})=>{
    for(let j=0;j<9;j++)sleeve(j%2?iron:copper,0,0,face+j*7,113,67,5)
    disk(steel,0,0,face+31,39,72)
  })
  const stator=make('hybrid','Rear motor-generator stator and windings',[.318,.349,.046])
  surface(stator,({sleeve,circle})=>{
    sleeve(iron,0,0,face+127,137,98,109)
    circle(copper,0,0,face+127,114,12,13,121,30)
  })
  const rotor=make('hybrid','Transaxle motor-generator rotor',[-.287,.244,.114])
  surface(rotor,({disk,circle})=>{
    disk(steel,0,0,face+127,93,106)
    circle(copper,0,0,face+127,83,13,15,111,18)
    disk(iron,0,0,face+198,23,288)
  })
  const caseNode=part('Eight-speed transaxle housing and oil pan',[.333,.43,.276],true)
  surface(caseNode,({sleeve,box,circle})=>{
    sleeve(alloy,0,0,(face+end)/2,148,142,end-face)
    circle(steel,0,0,face+7,144,8,8,26,14)
    box(iron,0,-136,rear+189,213,38,391)
  })
  const cluster=part('Transaxle input shaft and clutch packs',[.286,-.186,.225])
  surface(cluster,tools=>{
    tools.disk(iron,0,0,rear+149,19,420)
    for(let i=0;i<4;i++)clutchPack(tools,rear+26+i*97,97)
  })
  // Planetary stations are an educational section. The eight-speed
  // prototype has no public reaction chart or published tooth counts.
  const motorAngle=({drive})=>drive/spec.wheelRate
  for(let i=0;i<4;i++){
    const set=part('Planetary section '+(i+1),[.059+i*.08,.197,.121+i*.052])
    planetary(rig,set,rear-21+i*97,false,1,motorAngle)
  }
  const plates=part('Transmission valve body and solenoids',[.039,-.342,.159])
  surface(plates,({box,disk})=>{
    box(alloy,0,-115,rear+182,172,18,333)
    for(let j=0;j<8;j++)disk(iron,-35,-104,rear+39+41*j,15,98,'x')
  })
  // The gearset sits behind the axle. Its rear output drives a counter
  // gear and returns forward along the left of the case to the LSD.
  const at=rear+446
  const first=part('Output gear to return shaft',[.215,.17,-.137])
  const second=joint(part('Return counter gear',[.27,.174,.25]),-212,0)
  for(const node of [first,second])surface(node,({gear,disk})=>{
    gear(gold,at,106,64,25,node===first?0:Math.PI/64)
    disk(iron,0,0,at-37,24,97)
  })
  const pack=make('battery','Rear hybrid energy storage and bus bars',[.088,.462,.388])
  surface(pack,({box})=>{
    box(iron,0,391,rear,810,91,253)
    for(const s of sides){
      box(alloy,s*116,444,rear,206,16,214)
      box(copper,s*38,458,rear,12,8,127)
    }
  })
  const inverter=make('hybrid','Rear inverter and HV conductors',[.22,.374,-.158])
  surface(inverter,({tube,box})=>{
    box(steel,0,244,face+217,295,81,220)
    for(const s of sides){
      const cable=[[s*56,377,rear],[s*193,309,rear-162],[s*173,282,rear-203],
        [s*74,261,face+241],[s*74,162,face+123]]
      tube(orange,12,cable)
      if(s===1)inverter.parent.userData.powerPath=cable.map(([x,y,z])=>
        [spec.origin[0]+z*.001,spec.origin[1]+y*.001,-x*.001])
    }
  })
  moving.push(({theta,drive})=>{
    shaft.rotation.z=clutch.rotation.z=theta
    rotor.rotation.z=cluster.rotation.z=drive/spec.wheelRate
    first.rotation.z=drive
    second.rotation.z=-drive
  })
}
