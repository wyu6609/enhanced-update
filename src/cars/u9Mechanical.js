import {wheelAngle} from './evOperation.js'
import {electricHardware} from './electricHardware.js'
import {bydMotors} from './bydDrive.js'
import {u9Alloy} from './u9Alloy.js'
import {factoryFitments} from './factoryFitments.js'
import {addFactoryTire} from './factoryTire.js'
import {castingKit,rot,circle,X,Y,Z,lerp} from './castings.js'

// The four e4 motors have separate outputs. Each reduction pair drives just
// one half shaft, with no central propshaft or axle differential.
const sides=[1,-1],side=s=>s>0?'Driver':'Passenger'
const grey=0x919ca4,silver=0xd0d7dd,iron=0x49535b,dark=0x23272c,
  copper=0xb86227,orange=0xfe7213,cyan=0x197486,caliperBlue=0x42546b
const fit=factoryFitments.u9
export function u9Motors(options){
  return bydMotors({...options,id:'u9'})
}

export function u9Chassis({part,profile}){
  const {item,finish,spin}=castingKit(part)
  electricHardware('u9',item)
  const core=item('Low temperature radiator and coolant headers','cooling',[-.713,.217,0])
  core.box(iron,[-2.083,.373,0],[.051,.321,.948])
  for(let j=-14;j<=14;j++)core.box(grey,[-2.112,.373+.01*j,0],[.006,.004,.933])
  const pump=item('Electric coolant pump and battery chiller','cooling',[-.23,.492,0])
  pump.box(grey,[-1.909,.319,0],[.138,.142,.366],.018)
  pump.disk(iron,[-1.91,.423,0],Y,.064,.084,22)
  const plumbing=item('Inverter and battery cooling loops','cooling',[0,.35,.13])
  for(const s of sides){
    core.box(dark,[-2.083,.373,.485*s],[.068,.333,.031],.012)
    plumbing.path(dark,[[-2.085,.462,.477*s],[-1.943,.464,.41*s],[-1.908,.332,.185*s]],.016)
    plumbing.path(cyan,[[-1.866,.344,s*.119],[-1.784,.576,s*.189],[-1.665,.594,s*.412],
      [-1.196,.493,s*.413],[-1.029,.282,s*.569],[0,.199,s*.705],[1.063,.283,s*.552],
      [1.259,.521,s*.433],[1.638,.563,s*.385]],.014,42)
    const hub=[-2.018,.374,s*.249]
    const fan=item(side(s)+' electric cooling fan','cooling',[-.415,.267,s*.427],{pivot:hub,dir:X,speed:4})
    fan.disk(dark,hub,X,.042,.061,16)
    circle(7,b=>fan.bar(iron,[hub[0],hub[1]+.032*Math.cos(b),hub[2]+.032*Math.sin(b)],
      [hub[0]-.011,hub[1]+.142*Math.cos(b+.29),hub[2]+.142*Math.sin(b+.29)],.022,.046))
  }
  const frame=item('Carbon monocoque and subframes','frame',[0,-.76,0])
  for(const s of sides){
    frame.box(dark,[0,.203,.738*s],[2.075,.139,.077],.021)
    for(const q of sides)frame.bar(iron,[1.02*s,.204,.709*q],[2.05*s,.216,.49*q],.061,.073)
    frame.box(iron,[2.018*s,.22,0],[.076,.066,1.16],.019)
    const charge=item(side(s)+' DC charging socket and connection','charging',[.41,.443,s*.724])
    charge.box(iron,[1.203,.814,s*.82],[.205,.151,.157],.026)
    charge.disk(dark,[1.203,.82,s*.909],Z,.073,.034,24)
    circle(7,t=>charge.disk(copper,[1.203+.045*Math.cos(t),.82+.045*Math.sin(t),s*.929],Z,.008,.018,8))
    const path=[[.98,.166,s*.657],[.98,.243,s*.631],[.976,.662,s*.644],[1.203,.81,s*.809]]
    charge.userData.chargePath=path
    charge.path(orange,path,.017)
  }
  for(const a of sides)for(const s of sides){
    const axle=a<0?fit.front:fit.rear
    const name=side(s)+(a<0?' front':' rear'),x=a*1.45,y=axle.R
    const w=axle.W/2,z=a<0?.848:.835,wire=[0,0,s]
    const center=[x,y,s*z],point=(d,b=0,r=0)=>[x+r*Math.cos(b),y+r*Math.sin(b),s*(z+d)]
    const spinning={pivot:center,dir:Z}
    const shaft=item(name+' CV half shaft','drive',[a*.178,-.13,s*.628],spinning)
    shaft.rod(grey,[x,y,s*.466],center,.024)
    for(const d of [.523,z-.109])for(let i=-2;i<=2;i++)
      shaft.disk(dark,[x,y,s*(d+i*.014)],Z,.057-.005*Math.abs(i),.012)
    const arms=item(name+' double wishbones and upright','suspension',[a*.18,-.235,s*.53])
    arms.rod(iron,[x,.229,s*.763],[x,.491,s*.743],.04)
    for(const h of [.235,.491])for(const q of sides){
      const ball=[x,h,s*.746],mount=[x+.197*q,h+.019,s*.493]
      arms.bar(grey,mount,ball,.032,.047)
      arms.disk(dark,mount,X,.038,.064)
    }
    const damper=item(name+' damper and DiSus-X hydraulic actuator','suspension',[a*.21,.434,s*.56])
    const foot=[x,.248,s*.702],head=[x,.684,s*.554],at=t=>lerp(foot,head,t)
    damper.rod(silver,foot,head,.023)
    damper.rod(cyan,at(.39),head,.051)
    for(const h of [.06,.411,.862,.968])damper.rod(iron,at(h-.024),at(h+.023),.059)
    damper.disk(cyan,[x+.108*a,.583,s*.564],Y,.042,.151,16)
    damper.path(orange,[at(.73),[x+.089*a,.536,s*.6],[x+.108*a,.606,s*.564]],.008)
    const rotor=item(name+' carbon ceramic brake rotor','brakes',[a*.11,.05,s*.928],spinning)
    for(const d of [-.015,.015])rotor.disk(0x73787c,point(d),Z,.206,.012,52)
    rotor.disk(iron,center,Z,.103,.06,32)
    circle(32,b=>{
      rotor.box(iron,point(0,b,.149),[.093,.008,.019],0,rot(Z,b+.18))
      for(const r of [.149,.185])rotor.disk(dark,point(.022,b+r*3,r),Z,.004,.003,6)
    })
    const caliper=item(name+' brake caliper','brakes',[a*.41,.31,s*1.004])
    // Leading front and trailing rear calipers in the supplied U9.
    for(const k of [-1,0,1]){
      const b=(a<0?Math.PI:0)+k*.327
      caliper.box(caliperBlue,point(0,b,.219),[.022,.057,.116],.006,rot(Z,b))
      for(const d of [-.047,.047]){
        caliper.box(caliperBlue,point(d,b,.178),[.077,.094,.039],.018,rot(Z,b))
        caliper.disk(iron,point(d*1.427,b,.191),Z,.007,.005,8)
      }
    }
    const wheel=item(name+' 21-inch wheel and tire','wheels',[a*.133,-.053,s*1.452],spinning)
    const low=profile?.tier==='Low'||profile?.low
    addFactoryTire(wheel,center,s,axle,fit.tread,low)
    const {B,lip}=axle
    wheel.lathe(dark,center,wire,[
      [B-.018,w-.009],[B-.018,-lip],[B-.01,-lip-.009],[B+.004,-lip-.009],
      [B+.004,-lip],[B,-lip],[B,lip],[B+.004,lip],[B+.004,w-.009],[B-.018,w-.009],
    ],low?40:80)
    u9Alloy(wheel,center,w,s)
  }
  finish()
  return (time,spread,phase)=>spin(wheelAngle(time,phase))
}
