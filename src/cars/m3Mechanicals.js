import {zfAutomatic} from './performanceAutomatics.js'
import {X,Y,Z,rot,circle} from './castings.js'

// BMW S58 training establishes the two high-pressure pumps, Valvetronic,
// dual oil-return stages and indirect charge cooling. Mounts, wiring routes
// and unprinted internal clearances are fitted illustrations, not factory CAD.
export function s58Ancillaries(c){
  const {item,motor:{origin:[x,y,z],spacing=91}}=c
  const P=(a,b,d)=>[x+a,y+b,z+d],black=0x171c23,alloy=0xa9b3bd,steel=0x667583,brass=0xc2a167
  const pump=item('S58 twin 350-bar high-pressure fuel pumps','intake',[-.17,.53,.3])
  const harness=item('S58 DME, six ignition connectors and engine harness','engine',[-.28,.48,.36])
  for(const a of [-.168,.105]){
    pump.box(alloy,P(a,.27,.109),[.059,.038,.065],.006)
    pump.disk(steel,P(a,.303,.109),Y,.026,.038,24)
    pump.disk(alloy,P(a,.324,.109),Y,.021,.007,24)
    for(const s of [-1,1])pump.disk(steel,P(a+s*.024,.29,.109),Y,.004,.04,6)
    pump.box(black,P(a+.027,.305,.109),[.022,.024,.03],.003)
    pump.path(brass,[P(a,.31,.13),P(a+.035,.329,.16),P(a+.049,.29,.18)],.0035,14)
  }
  pump.path(0x333942,[P(-.24,.27,.133),P(-.2,.298,.14),P(-.168,.306,.14),P(.105,.306,.14)],.0045,20)
  const valvetronic=item('S58 Valvetronic eccentric shaft and intermediate levers','engine',[.06,.55,.22])
  valvetronic.disk(steel,P(0,.333,.044),X,.009,.578,24)
  for(let i=0;i<6;i++){
    const a=(i-2.5)*spacing/1000
    valvetronic.disk(alloy,P(a,.333,.044),X,.017,.019,20)
    for(const d of [-.016,.016]){
      valvetronic.bar(steel,P(a+d,.329,.044),P(a+d,.303,.018),.011,.009)
      valvetronic.disk(0xc6cdd4,P(a+d,.305,.02),X,.008,.012,16)
    }
    harness.box(black,P(a,.363,-.006),[.038,.028,.028],.004)
    harness.box(0x4c5661,P(a+.017,.367,-.009),[.012,.016,.023],.002)
    harness.path(0x292f36,[P(a+.022,.369,-.009),P(a+.03,.369,-.064),P(a,.36,-.084)],.003,9)
  }
  const actuator=item('S58 Valvetronic electric motor and reduction drive','engine',[.29,.49,.21])
  actuator.disk(black,P(.225,.33,.083),X,.026,.084,24)
  actuator.disk(alloy,P(.264,.33,.083),X,.03,.012,24)
  actuator.disk(brass,P(.279,.33,.059),X,.027,.013,28)
  circle(26,a=>actuator.box(steel,P(.279,.33+.027*Math.cos(a),.059+.027*Math.sin(a)),[.014,.004,.004],0,rot(X,a)))
  actuator.box(black,P(.192,.33,.083),[.03,.038,.052],.004)
  const oil=item('S58 split-sump pickup and twin oil return stages','engine',[-.03,-.34,.18])
  oil.box(0x707d87,P(.013,-.194,0),[.414,.042,.146],.012)
  for(const a of [-.16,.13]){
    oil.disk(alloy,P(a,-.178,.035),Z,.033,.064,24)
    oil.disk(steel,P(a,-.178,.07),Z,.026,.009,24)
    oil.path(steel,[P(a,-.176,.035),P(a-.035,-.201,-.014),P(a-.06,-.204,-.044)],.009,12)
    oil.box(0x333e49,P(a-.06,-.212,-.044),[.057,.012,.044],.008)
    for(let i=-2;i<=2;i++)oil.box(alloy,P(a-.06+i*.009,-.22,-.044),[.003,.002,.036])
  }
  const ecu=item('S58 DME enclosure, connectors and power distribution','engine',[-.38,.45,-.39])
  const at=[x+.56,.704,-.57]
  ecu.box(alloy,at,[.157,.054,.142],.007)
  for(let i=-6;i<=6;i++)ecu.box(steel,[at[0]+i*.011,at[1]+.031,at[2]],[.004,.009,.13])
  for(let i=-1;i<=1;i++){
    ecu.box(black,[at[0]-.089,at[1],at[2]+i*.044],[.031,.031,.036],.003)
    ecu.box(0x394653,[at[0]-.107,at[1],at[2]+i*.044],[.009,.02,.026],.002)
    harness.path(black,[[at[0]-.11,at[1],at[2]+i*.044],[x+.25,.721,-.5],[x+.20,.746,-.19],P(.2,.36,-.084)],.006,24)
  }
  const cooling=item('S58 low-temperature coolant pump and charge-cooler plumbing','cooling',[-.5,.22,-.29])
  const p=P(-.49,.14,-.40)
  cooling.disk(black,p,X,.032,.091,24)
  cooling.disk(alloy,[p[0]-.048,p[1],p[2]],X,.038,.017,24)
  cooling.path(0x252c34,[p,[x-.49,.62,-.42],[x-.37,.69,-.3],[x-.31,.65,.12]],.012,22)
  cooling.path(0x252c34,[[x-.28,.65,.12],[x-.37,.60,.19],[x-.62,.43,.25],[x-.65,.30,.31]],.012,22)
  for(const [a,b,d] of [[-.37,.298,-.3],[-.49,.228,-.42]])cooling.disk(steel,P(a,b,d),X,.015,.009,18)
}

export function m3Transmission(rig){
  zfAutomatic(rig)
  const {make,surface,crankEnd,output}=rig,part=make.bind(null,'gearbox'),end=output[2],mid=(crankEnd+end)/2
  surface(part('8HP input and output speed sensors with conductor plate',[.19,-.25,-.19]),({box,disk,tube})=>{
    box(0x244d42,0,-152,mid+43,123,5,205)
    for(let i=0;i<10;i++){
      box(0xb99d5b,-53+i*11,-155,mid+45,2,1,175)
      box(0x101820,-43+i*9,-159,mid+(i%3)*24,8,7,13)
    }
    for(const z of [crankEnd+137,end-79]){
      disk(0x212a33,42,-75,z,7,25,0,16)
      tube(0x303a41,3,[[42,-75,z],[55,-108,z],[37,-151,z]])
    }
    box(0x111a22,55,-147,mid+127,31,17,35)
    for(let i=0;i<8;i++)disk(0xc2a55d,45+(i%4)*6,-155,mid+118+Math.floor(i/4)*9,1.1,9,0,6)
  })
  surface(part('8HP cooler fittings, sealing sleeves and electrical connector',[.34,-.19,.31]),({disk,sleeve,tube})=>{
    for(const d of [-1,1]){
      sleeve(0xaab6bf,d*94,-37,crankEnd+185,12,8,26)
      tube(0x414c57,7,[[d*94,-37,crankEnd+185],[d*121,-42,crankEnd+185],[d*127,-44,crankEnd+106]])
    }
    disk(0x1b222b,96,-93,end-91,20,29,'x',24)
    for(let j=0;j<3;j++)sleeve(0x151a21,96,-93,end-89+j*6,21,18,3)
  })
}
