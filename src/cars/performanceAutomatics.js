import {joint} from './motorCore.js'
import {applyPiston,converter,planetary,pack,turbineAngle} from './toyotaAutomatic.js'

// Family-specific gear trains. Positions are fractions of the gear chamber
// between the pump and the tail support. See docs/performance-transmission-internals.md.
const steel=0xc2cdd3,iron=0x475461,cast=0x8d9ca6,black=0x23313e,gold=0xd8a454,copper=0xc18048
const eight={
  code:'8HP',stages:[.10,.29,.49,.91],
  brakes:[['A',.03],['B',.20]],clutches:[['E',.59],['C',.695],['D',.80]],
  pump:'Vane pump and chain',chain:true,
}
const ten={
  code:'10R80',stages:[.09,.34,.58,.84],
  brakes:[['A',.04],['B',.205]],clutches:[['C',.265],['D',.447],['F',.701],['E',.936]],
  pump:'Stator support, pump pinion and driven gear',ford:true,
}
const nine={
  code:'9G-TRONIC',stages:[.115,.345,.56,.875],
  brakes:[['B08',.07],['B05',.24],['B06',.46]],clutches:[['K81',.31],['K38',.67],['K27',.782]],
  pump:'Main oil pump and roller chain',chain:true,auxiliary:true,
}
const directShift={
  code:'AJA0F',stages:[.14,.53,.77],compound:true,
  brakes:[['B1',.08],['B2',.8]],clutches:[['C3',.30],['C2',.41],['C1',.645],['C4',.91]],
  pump:'Front oil pump, internal gear and driven ring',
}

function oilSupply({surface,moving},part,family,z,angle){
  const node=part(family.pump,[-.37,-.12,.05])
  const rotor=joint(node,0,0,z)
  if(family.chain){
    const pump=joint(node,0,-83,z)
    for(const group of [rotor,pump])surface(group,({gear})=>gear(steel,0,23,16,10))
    surface(node,({box,disk,circle})=>{
      disk(cast,0,-83,z+17,32,19)
      circle(gold,0,-83,z+23,22,14,4,12,10)
      for(const s of [-1,1])for(let i=0;i<11;i++){
        box(i%2?steel:iron,24*s,-i*8.3,z,6,8,12)
      }
    })
    moving.push(state=>{pump.rotation.z=angle(state)})
  }else if(family.ford){
    const pump=joint(node,0,-87,z)
    surface(rotor,({gear})=>gear(steel,0,42,28,13))
    surface(pump,({gear,disk})=>{
      gear(gold,0,45,30,11)
      disk(cast,0,0,15,35,18)
    })
    moving.push(state=>{pump.rotation.z=-angle(state)*28/30})
  }else{
    surface(rotor,({gear})=>gear(steel,0,30,18))
    surface(node,({sleeve,circle})=>{
      sleeve(cast,0,-10,z,60,42,22)
      circle(gold,0,-10,z,40,7,6,16,24)
    })
  }
  moving.push(state=>{rotor.rotation.z=angle(state)})
  if(family.auxiliary)surface(part('M42 electric oil pump and feed port',[.32,-.29,.11]),({disk,circle,box})=>{
    disk(iron,75,-98,z+24,26,66)
    circle(steel,75,-98,z+24,26,4,4,65,10)
    disk(cast,75,-98,z+59,31,17)
    box(black,75,-122,z,23,21,34)
  })
}

function hydraulics({surface},part,family,z,length){
  const controller=family.ford?'Main control and separator plate':family.auxiliary?'Y3/8 hydraulic control and integrated controller':
    family.compound?'Hydraulic valve body and separator plate':'Mechatronics and transmission controller'
  surface(part(controller,[-.06,-.33,-.05]),({box,disk})=>{
    box(cast,0,-132,z,163,27,length)
    box(iron,0,-132,z,169,4,length+5)
    for(let i=-3;i<=3;i++){
      box(steel,i*21,-117,z,12,6,length-18)
      box(iron,i*21,-113,z+((i+4)%3-1)*37,16,4,14)
    }
    if(!family.ford&&!family.compound){
      box(black,-12,-149,z+45,102,11,128)
      for(let i=-1;i<=1;i++)box(0x286260,-12+i*30,-156,z+45,24,6,32)
      disk(iron,38,-130,z+length/2+11,17,34)
    }
  })
  const spool=part('Shift solenoids and pressure regulator bores',[.23,-.19,.27])
  surface(spool,({disk,box})=>{
    const n=family.auxiliary?9:8
    for(let i=0;i<n;i++){
      const p=z+(i-(n-1)/2)*24
      disk(iron,79,-132,p,11,43,'x',10)
      disk(i<n-2?gold:copper,93,-132,p,11.5,8,'x',10)
      disk(steel,45,-132,p,6,34,'x',8)
      box(black,104,-132,p,12,15,13)
    }
  })
  surface(part('Oil pan, filter pickup and drain plug',[.04,-.48,.18],true),({box,disk})=>{
    box(black,0,-169,z,194,11,length+22)
    for(let i=-4;i<=4;i++)box(iron,0,-178,z+i*length/10,174,7,6)
    box(cast,-12,-158,z-55,113,12,68)
    for(let i=-5;i<=5;i++)box(iron,-12+i*8,-151,z-55,4,4,58)
    disk(gold,72,-175,z+length*.35,8,12,0,6)
  })
}

// The AMG MCT starts through an oil-cooled plate stack instead of a
// hydrodynamic converter. The outer drum follows the crank at standstill.
function wetStart({surface,moving},part,face){
  const basket=part('Wet start clutch drum and flywheel',[-.26,.19,.03])
  surface(basket,({disk,circle,sleeve})=>{
    disk(steel,0,0,face+6,109,9)
    sleeve(iron,0,0,face+36,106,99,53)
    circle(cast,0,0,face+36,98,5,6,55,20)
  })
  const stack=part('Wet start friction plates and apply piston',[.29,.12,.041])
  surface(stack,tools=>pack(tools,face+38,92))
  const piston=joint(stack,0,0,face+61)
  surface(piston,({sleeve})=>sleeve(steel,0,0,0,94,54,8))
  moving.push(({crank,theta,operation})=>{
    basket.rotation.z=crank??theta
    stack.rotation.z=theta
    piston.position.z=face+(operation?.key==='idle'?67:56)
  })
}

function automatic(rig,family){
  const {id,surface,make,moving,crankEnd,output,gears}=rig
  const part=make.bind(null,'gearbox')
  const [x,y,end]=output
  const phev=id==='g90',integrated=phev||id==='x6'
  const front=crankEnd+8,face=crankEnd+(integrated?148:83)
  const base=face+35,len=end-base-63
  const at=t=>base+t*len
  const label=rig.spec.wetStart?'MCT 9-speed':family.code
  const angle=phev?state=>state.shaft:turbineAngle
  const apply=(node,z,r,name)=>{
    if(family.code==='8HP')applyPiston(rig,node,z,r,'ABC'.includes(name),'CDE'.includes(name))
    if(family.ford)applyPiston(rig,node,z,r,'AE'.includes(name),'CDEF'.includes(name))
  }
  if(rig.spec.wetStart)wetStart(rig,part,front)
  else if(!phev)converter(rig,part,id==='x6'?crankEnd+76:front,true)
  const shell=part(label+' case, bellhousing and extension',[.43,.4,.40],true)
  surface(shell,({sleeve,circle,disk,box})=>{
    sleeve(cast,0,0,(front+face)/2,142,127,face-front)
    circle(steel,0,0,front+6,140,10,10,28,16)
    disk(cast,0,0,(face+end-43)/2,116,end-face-43)
    circle(steel,0,0,(face+end-43)/2,116,8,7,end-face-48,17)
    for(const t of [0,.33,.66,1])disk(iron,0,0,at(t),121,8)
    disk(iron,0,0,end-35,73,44)
    box(cast,0,-102,at(.5),172,30,len)
  })
  const input=part(gears+'-speed automatic input shaft',[.02,.06,.05])
  surface(input,({disk,circle})=>{
    disk(steel,0,0,at(.47),13,len+67)
    for(const t of [.02,.83])circle(iron,0,0,at(t),14,4,4,64,12)
  })
  oilSupply(rig,part,family,face+13,phev?angle:state=>state.crank??state.theta)
  for(const [i,pos] of family.stages.entries()){
    const compound=family.compound&&i===0
    const name='Planetary gearset '+(i+1)+(compound?' with long and short pinions':'')
    const node=part(name,[-.08,.16,-.075+i*(family.compound?.265:.18)])
    planetary(rig,node,at(pos),compound,1/(1+.25*i),angle)
  }
  for(const [j,[name,pos]] of family.brakes.entries()){
    const plates=part(name+' stationary multi-plate brake',[.25,.29,-.36+j*.215])
    surface(plates,tools=>pack(tools,at(pos),105,true))
    apply(plates,at(pos),105,name)
  }
  for(const [j,[name,pos]] of family.clutches.entries()){
    const plates=part(name+' rotating clutch pack and piston',[-.25,-.015,.015+j*.174])
    surface(plates,tools=>pack(tools,at(pos),88))
    apply(plates,at(pos),88,name)
    moving.push(state=>{plates.rotation.z=angle(state)})
  }
  if(family.ford){
    const cylinder=part('CDF clutch cylinder and splined shells',[.22,.14,-.14])
    surface(cylinder,({sleeve,circle})=>{
      sleeve(iron,0,0,at(.48),97,93,len*.5)
      circle(steel,0,0,at(.48),98,6,6,len*.5,16)
    })
    moving.push(state=>{cylinder.rotation.z=angle(state)})
    surface(part('One-way clutch and roller cage',[.25,.09,-.32]),({sleeve,circle})=>{
      sleeve(iron,0,0,at(.16),70,54,13)
      circle(gold,0,0,at(.16),61,11,9,18,18)
    })
  }
  if(family.compound){
    const link=part('Common middle and rear sun shaft',[.2,-.13,.39])
    surface(link,({sleeve,circle})=>{
      sleeve(steel,0,0,at(.65),19,14,len*.24)
      circle(iron,0,0,at(.65),19,3,4,len*.20,12)
    })
    moving.push(state=>{link.rotation.z=angle(state)*.8})
  }
  hydraulics(rig,part,family,at(.5),Math.min(320,len))
  const out=joint(part('Output shaft and drive flange',[.06,.04,.60]),x,y,end)
  surface(out,({disk,circle})=>{
    disk(iron,0,0,-48,21,96)
    disk(steel,0,0,-12,45,19)
    circle(iron,0,0,-13,35,11,11,25,6)
    disk(iron,0,0,-55,48,16)
    circle(steel,0,0,-55,50,10,10,15,16)
  })
  surface(part('Parking pawl and return spring',[.24,.16,.53]),({disk,box,circle})=>{
    disk(steel,x+66,y+24,end-55,10,34)
    box(iron,x+58,y,end-55,12,54,16,-.27)
    circle(gold,x+66,y+24,end-55,13,4,4,21,13)
  })
  moving.push(state=>{
    input.rotation.z=angle(state)
    out.rotation.z=state.shaft
  })
}

export const zfAutomatic=rig=>automatic(rig,eight)
export const fordAutomatic=rig=>automatic(rig,['explorer','bronco2','broncosport'].includes(rig.id)?{...ten,code:'10R60'}:ten)
export const mercedesAutomatic=rig=>automatic(rig,nine)
export const lexusAutomatic=rig=>automatic(rig,directShift)
