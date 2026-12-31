import {m3Transmission} from './m3Mechanicals.js'
import {material,seq,mix} from './bodyKit.js'
import {auxiliaries} from './m3Chassis.js'
import {interior} from './m3Interior.js'
import {wheel} from './m3Wheel.js'

import {m3Front} from './m3Front.js'
import {m3Rear} from './m3Rear.js'
import {g80} from './m3Sections.js'
import {registerTrim} from './panelTools.js'

function details(c){
  const {begin,skin,strip,patch,line,oval,black,trim,gun,lens,alloy,paint,satin,
    red,flank,belt,hoodAt,roofAt,roofStart,roofFinish,tail}=c
  const blue=material('M blue',0x1581c8,.35,.2)
  const badge=(at,m)=>{
    for(const [i,col] of [blue,lens,red].entries()){
      const a=-.047+i*.008
      strip(col,[at(a,-.01),at(a+.009,.01)],.0038)
    }
    for(const path of [[[-.018,-.01],[-.009,.01],[-.005,-.004],[.007,.01],[.001,-.01]],
      [[.012,.01],[.036,.01],[.032,0],[.015,0],[.032,0],[.027,-.01],[.008,-.01]]]){
      strip(m,path.map(p=>at(...p)),.0023)
    }
  }
  const roundel=(f,r)=>{
    const pt=(a,w,d)=>f(r*w*Math.cos(a),r*w*Math.sin(a),d)
    skin(black,[0,1].map(z=>seq(36,t=>pt(t*2*Math.PI,z,0))))
    oval(satin,(a,b)=>f(a,b,.001),0,0,r,r,.002)
    for(let n=0;n<4;n++){
      skin(n%2?paint:blue,[0,.687].map(z=>seq(9,t=>pt((n+t)*Math.PI/2,z,.002))))
    }
  }
  begin('Hood roundel',[-.35,.87,0])
  roundel((u,v,d)=>{
    const p=hoodAt(.05+.69*v,u/.803)
    p[1]+=.005+d
    return p
  },.041)
  begin('Trunk roundel',[.48,.78,0])
  roundel((u,v,d)=>tail(-u/.838,.906+v*1.12,.016+d),.037)

  m3Front(c,badge)
  m3Rear(c,badge)
  // The triangular gill extends to the lower scallop, past the round
  // front wheel opening. Trace the black spine separately from its bezel.
  for(const s of [-1,1]){
    const wing=(x,y,d)=>flank(s,x,y,d)
    begin((s>0?'Driver':'Passenger')+' M fender vent',[-.51,.283,1.21*s])
    const duct=[[-1.011,.689],[-.987,.724],[-.888,.803],[-.787,.814],
      [-.812,.779],[-.911,.648],[-.949,.566],[-.957,.504],[-1.002,.608]]
    patch(black,wing,duct,.009,.019)
    line(gun,wing,[duct[0],duct[1],duct[2],duct[3],duct[4]],.017,.004)
    line(trim,wing,[[-.974,.682],[-.875,.784],[-.803,.806]],.016,.007)
    for(const h of [.66,.699,.731]){
      line(satin,wing,[[-.982+(h-.66)*.56,h],[-.935+(h-.66)*.79,h+.007]],.018,.003)
    }
    badge((u,v)=>wing(-.891+u*s,.748+v,.023),alloy)
  }
  begin('Rear quarter window return',[.53,.413,0])
  for(const s of [-1,1]){
    const pane=(x,h,d=0)=>c.sideGlass(s,x,belt(x)+h,d)
    const bend=[[1.206,.016],[1.276,.026],[1.317,.05],[1.377,.105],[1.419,.141],
      [1.449,.147],[1.472,.14]]
    patch(paint,pane,[[1.248,.001],[1.318,.051],[1.41,.13],[1.448,.14],[1.498,.102],
      [1.52,.067],[1.511,.001]],.012,.008)
    line(black,pane,bend,.022,.008)
    const edge=(x,h,d)=>flank(s,x,h,d)
    const blade=[[-1.024,.181],[-.934,.163],[-.555,.157],[.505,.161],
      [.89,.168],[1.036,.219],[.902,.228],[-.86,.211]]
    patch(black,edge,blade,.038,.046)
    line(gun,edge,[[-.962,.187],[-.845,.197],[.807,.208],[1.019,.217]],.041,.0037)
  }
  begin('Carbon roof channels and shark fin',[.03,1.272,0])
  for(const s of [-1,1]){
    strip(paint,seq(40,t=>roofAt(mix(roofStart,roofFinish,t),s*.964)),.012)
    skin(black,[.221,.283,.338].map((v,i)=>seq(45,t=>{
      const p=roofAt(mix(roofStart,roofFinish,t),s*(v+.074*(1-t)))
      p[1]+=.0007+(i===1?.0017:.0003)*Math.sin(Math.PI*t)
      return p
    })))
  }
  skin(black,[[1.068,.004,.002],[1.113,.027,.025],[1.184,.018,.041],[1.212,.004,.012]]
    .map(([x,w,h])=>seq(16,t=>{
      const p=roofAt(x,w*Math.cos(t*Math.PI))
      p[1]+=-.003+h*Math.sin(t*Math.PI)
      return p
    })))
}

export const design={
  loadBody:options=>import('./m3Imported.js').then(m=>m.loadM3(options)),
  transmission:m3Transmission,
  sections:g80,register:registerTrim,headerMatch:true,archPower:2.035,lip:.041,
  bonnet:{dome:.019,wing:.023},
  wingMirrors:true,smoke:true,darkRoof:true,lightPillars:true,mirrorHalfSpan:1.034,
  mirrorReach:s=>s>0?1.04:1.028,mirrorStation:-.429,mirrorRise:.018,
  handles:{height:.11,inset:.009,offset:.223},pillarRake:.13,glassInset:.127,
  quarterSweep:.181,quarterDivider:false,sideEnd:1.508,
  leather:0x211e23,insert:0xac1921,accent:0x3087cf,manual:false,
  details,wheel,interior,auxiliaries,
}
