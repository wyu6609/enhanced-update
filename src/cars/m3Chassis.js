import {s58Ancillaries} from './m3Mechanicals.js'
import {engineTrim} from './f90EngineTrim.js'
// Reinforcements laid out from BMW's G80 launch notes. The mounting positions
// use the corresponding modeled strut tops and carrier rails, in metres.
export function auxiliaries(c){
  engineTrim(c,'m3')
  if(c.motor.engine==='S58B30T0')s58Ancillaries(c)
  const {item,axis:a,front,rear,base,trackFront,floor,running:r}=c
  const Y=[0,1,0],black=0x1a1e27,steel=0x737d89,alloy=0xbfc4ce,graphite=0x38424e
  const tower=trackFront-r.width/2-.083
  const frame=item('Front axle shear plate and tie bars','frame',[-.41,-.313,0])
  const mounts=item('M tower crossbrace and cowl reinforcement','frame',[-.281,.514,0])
  const cooler=item('Flat engine oil cooler','cooling',[-.514,-.241,0])
  const bridge=item('Tunnel bracing and exhaust shields','frame',[0,-.293,0])
  const y=floor-.036
  const bolt=(g,[x,h,z])=>{
    g.disk(black,[x,h,z],Y,.022,.026,10)
    g.disk(alloy,[x,h,z],Y,.013,.036,6)
  }
  const nose=front+.231
  const bulk=base-.084
  mounts.box(black,[bulk,.804,0],[.043,.039,.847],.007)
  mounts.box(black,[nose,.717,0],[.063,.028,.834],.008)
  mounts.bar(black,[-a+.103,.797,-tower],[-a+.103,.797,tower],.035,.024)
  cooler.box(black,[nose,.164,0],[.243,.045,.521],.009)
  for(let k=-9;k<=9;k++)cooler.box(steel,[nose,.141,.026*k],[.217,.009,.009])
  bridge.box(graphite,[.027,.134,0],[.12,.024,.514],.003)
  const side=rear-.296
  for(const s of [-1,1]){
    const name=s>0?'Driver':'Passenger'
    const p=(x,h,z)=>[x,h,z*s]
    const top=p(-a+.045,r.tower,tower)
    mounts.disk(black,top,Y,.069,.025,18)
    const tab=p(top[0]+.054,.796,tower)
    const head=p(nose,.717,.378)
    const back=p(bulk,.806,.29)
    for(const anchor of [tab,head,back])bolt(mounts,anchor)
    mounts.bar(black,tab,back,.042,.023)
    mounts.bar(black,tab,head,.038,.022)
    mounts.bar(black,tab,p(-a+.081,.429,r.rail),.031,.028)
    frame.box(alloy,p(-a,.155,.234),[.78,.023,.361],.01)
    for(let i=0;i<4;i++)frame.box(steel,p(-a,.145,.113+.067*i),[.639,.016,.019],.006)
    const tab1=p(-a+.334,.148,.307),tab2=p(-.713,.174,.691)
    frame.bar(graphite,tab1,tab2,.058,.02)
    for(const anchor of [tab1,tab2,p(-a-.339,.147,.315)])bolt(frame,anchor)
    const pan=item(name+' floor stamping and sill','frame',[.018,-.215,.417*s])
    pan.box(graphite,p(.041,y,.514),[1.78,.029,.557],.009)
    pan.box(black,p(.047,y-.018,.791),[1.917,.076,.081],.009)
    for(const v of [.297,.366,.569,.624,.682])pan.box(steel,p(.042,y-.018,v),[1.663,.014,.018],.006)
    bridge.box(alloy,p(.1,y,.221),[1.623,.076,.009])
    bridge.bar(steel,p(.027,.137,.21),p(.027,y-.006,.526),.066,.022)
    bolt(bridge,p(.027,.138,.199))
    const brace=item(name+' rear carrier and luggage floor braces','frame',[.446,-.204,.287*s])
    const pivot=p(a+.137,.372,r.rail)
    const tail=p(side,.434,.192)
    brace.bar(graphite,p(a-.431,.177,.603),pivot,.041,.031)
    brace.bar(steel,pivot,tail,.037,.028)
    brace.bar(steel,tail,p(side,.451,r.rail),.042,.024)
    for(const point of [pivot,tail,p(a-.431,.177,.603)])bolt(brace,point)
  }
}
