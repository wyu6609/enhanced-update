import {loadX6} from './x6Imported.js'
import {engineTrim} from './f90EngineTrim.js'
import {material,seq,mix} from './bodyKit.js'
import {interior} from './x6Interior.js'
import {registerTrim} from './panelTools.js'
import {x6} from './x6Sections.js'
import {x6Front} from './x6Front.js'
import {x6Rear,rearFascia} from './x6Rear.js'
import {zfAutomatic} from './performanceAutomatics.js'
import {bmwElectric} from './germanElectrification.js'

export const design={
  loadBody:loadX6,
  transmission:zfAutomatic,electrification:bmwElectric,
  sections:x6,rearFascia,register:registerTrim,headerMatch:true,archPower:2.026,lip:.055,
  bonnet:{dome:.029,wing:.023},details,interior,auxiliaries,
  wingMirrors:true,mirrorHalfSpan:1.106,mirrorStation:-.641,mirrorRise:.012,
  smoke:true,lightPillars:true,noRearWiper:true,fuelSide:-1,
  handles:{height:.145,inset:.009,offset:.193},glassInset:.194,
  sideEnd:1.655,quarterSweep:.213,pillarRake:.112,quarterPillar:[1.328,.027,-.112],
  leather:0x995535,insert:0xbc7148,accent:0xe0a97b
}

const sides=[-1,1]

// Bracket profiles and cowl hardpoints are schematic. The tray locates to the
// actual enclosure supplied by performanceMotor, above the right front rail.
function auxiliaries(c){
  engineTrim(c,'x6')
  const {item,motor,base,axis,floor,running}=c
  const steel=0x59616a,dark=0x252932,silver=0xc3c9d0
  const [x,y,z]=motor.battery,seat=y-.073
  const carrier=item('48 V battery tray and hold-downs','battery',[.136,-.282,-.264])
  carrier.box(steel,[x,seat-.011,z],[.352,.021,.27],.008)
  for(const s of sides){
    carrier.box(dark,[x,seat+.008,z+s*.125],[.35,.023,.015])
    carrier.bar(steel,[x-.118,seat-.011,z+.068*s],[x-.169,seat-.04,z+.068*s],.023,.026)
    for(const k of sides)carrier.disk(silver,[x+k*.145,seat+.022,z+s*.125],[0,1,0],.009,.01,6)
  }
  const brace=item('Cowl crossmember and battery shelf supports','frame',[-.053,.371,.018])
  const upright=base+.012,top=1.038
  brace.box(steel,[upright,top,0],[.046,.048,1.352])
  for(const s of sides){
    const r=s*running.rail
    brace.bar(steel,[upright,floor-.018,r],[upright,top,r],.03,.038)
    brace.box(dark,[upright,top+.023,r],[.042,.005,.087])
    brace.disk(silver,[upright,top+.028,r],[0,1,0],.012,.008,6)
  }
  brace.bar(steel,[x-.124,seat-.032,z],[upright,seat-.032,z],.027,.213)
  brace.bar(steel,[x-.133,seat-.029,z],[upright,.679,z],.035,.037)
  brace.bar(steel,[x-.163,seat-.035,z],[-axis+.057,seat-.016,-running.rail],.033,.058)
  // The drawing fixes the unladen height but does not identify the
  // limiting part. The model assigns it to the panel below the carrier.
  const plate=item('Front axle underbody shield','frame',[-.193,-.466,0])
  const bottom=running.groundClearance
  plate.box(dark,[-axis,bottom+.008,0],[.473,.016,.915],.007)
  for(const sign of sides){
    plate.bar(steel,[-axis+.216*sign,bottom+.016,0],[-axis+.312*sign,bottom+.061,0],.013,.836)
    for(const z of [-.344,-.153,.153,.344]){
      plate.disk(steel,[-axis+.179*sign,bottom+.005,z],[0,1,0],.011,.009,6)
    }
  }
}
const name=s=>s>0?'Driver':'Passenger'

function details(c){
  const {begin,hoodAt,strip,skin,black,satin,paint,red,oval}=c
  const blue=material('Roundel blue',0x147bc9,.29,.23)
  const midnight=material('M dark blue',0x162e6a,.28,.19)
  const flag=at=>{
    for(const [i,m] of [blue,midnight,red].entries()){
      const x=-.038+.011*i
      skin(m,[[at(x,-.011),at(x+.01,-.011)],[at(x+.01,.011),at(x+.02,.011)]])
    }
    strip(paint,[[-.003,-.01],[.007,.01],[.011,.01],[.011,-.008],[.029,.01],[.032,.01],[.022,-.01]]
      .map(([u,v])=>at(u,v)),.003)
  }
  const roundel=(at,r)=>{
    const arc=(a,b,d,r)=>[0,r].map(k=>seq(10,t=>at(k*Math.cos(mix(a,b,t)),k*Math.sin(mix(a,b,t)),d)))
    for(let i=0;i<4;i++){
      const start=i*Math.PI/2,end=start+Math.PI/2
      skin(black,arc(start,end,0,r))
      skin(i%2?blue:paint,arc(start,end,.0015,r*.708))
    }
    oval(satin,at,0,0,r,r,.0018)
  }
  begin('Bonnet roundel',[-.536,.953,0])
  roundel((u,v,d=0)=>{
    const p=hoodAt(.044+.74*v,u/.855)
    p[1]+=.004+d
    return p
  },.044)
  x6Front(c,flag)
  x6Rear(c,flag,roundel)
  for(const s of sides)side(c,s,flag)
  roof(c)
}

function side(c,s,flag){
  const {begin,patch,line,flank,skin,black,gun,satin,sill,trim,paint}=c
  const wing=(x,y,d=0)=>flank(s,x,y,d)
  begin(name(s)+' front fender breather',[-.357,.155,s*1.305])
  const pocket=[[-1.161,.781],[-1.077,.784],[-1.044,.766],[-.936,.623],
    [-.864,.561],[-.917,.561],[-1.017,.64],[-1.107,.739]]
  patch(trim,wing,pocket,.011,.019)
  line(black,wing,pocket.concat([pocket[0]]),.014,.007)
  for(let i=0;i<3;i++){
    const x=-1.062+.02*i,y=.714-.027*i
    line(gun,wing,[[x-.02,y],[x+.025,y+.013]],.018,.0045)
  }
  line(satin,wing,[[-1.143,.774],[-1.067,.77],[-1.018,.716],[-.948,.625]],.019,.003)
  flag((u,v)=>wing(-1.055+s*u,.831+v,.014))
  begin(name(s)+' gloss rocker trim',[0,-.331,s*1.21])
  const path=(x,h,d)=>wing(x,sill+h+.055*Math.max(0,x)**4,d)
  skin(black,[[.001,.052],[.026,.038],[.071,.013],[.084,.002]]
    .map(([h,d])=>seq(42,t=>path(t*2.061-1.034,h,d))))
  skin(paint,[[.073,.012],[.087,.012],[.108,.007],[.132,.002]]
    .map(([h,d])=>seq(42,t=>path(t*2.061-1.034,h,d))))
  line(satin,wing,[[-.988,sill+.059],[-.716,sill+.059],[.44,sill+.061],[.873,sill+.092],
    [1.004,sill+.111]],.026,.0025)
}

function roof(c){
  const {begin,skin,strip,roofAt,roofStart,roofFinish,black,paint,rubber}=c
  begin('Panoramic roof glazing and antenna',[.019,1.644,0])
  const at=(u,v,d=0)=>{
    const x=mix(roofStart+.014,roofFinish-.014,u)
    const p=roofAt(x,v)
    p[1]+=.007+d
    return p
  }
  const glass=material('Panoramic smoked glass',0x151c24,.287,.087)
  skin(glass,seq(26,t=>seq(30,v=>at(t,1.786*v-.893))))
  for(const u of [0,.66,1])strip(black,seq(30,t=>at(u,1.786*t-.893)),.006)
  for(const s of sides){
    strip(rubber,seq(24,t=>at(t,s*.893)),.005)
    strip(paint,seq(26,t=>at(t,s*.951,.006)),.012)
  }
  // The base follows the roll of the rear header under the shark fin.
  skin(black,[[.796,.002,.004],[.826,.012,.021],[.887,.026,.034],
    [.941,.041,.033],[.963,.036,.026],[.977,.012,.016],[.979,.001,.001]]
    .map(([u,h,w])=>seq(24,t=>{
      const z=Math.cos(2*Math.PI*t),height=Math.sin(2*Math.PI*t)
      return at(u,w*z,h*(.5+.5*height)-.005)
    })))
}
