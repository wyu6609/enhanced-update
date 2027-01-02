import {wheelAngle} from './evOperation.js'
import {electricHardware} from './electricHardware.js'
import {bydMotors} from './bydDrive.js'
import {u9DriveDetail} from './u9DriveDetail.js'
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
  const low=options.profile?.tier==='Low'||options.profile?.low
  return bydMotors({...options,id:'u9',e4Detail:unit=>u9DriveDetail(unit,low)})
}

// The left quarter carries DC, the right has DC and a companion AC inlet.
// https://auto.ifeng.com/c/8XMrq4d1tIV
// Illustrative GB/T contact faces, with the power pins larger than signals.
function chargingInlets(g,s){
  const face=(x,y,r)=>{
    g.box(iron,[x,y,s*.834],[2.35*r,2.2*r,.138],.015)
    g.disk(dark,[x,y,s*.91],Z,r,.027,24)
    g.lathe(grey,[x,y,s*.91],[0,0,s],[[r-.005,.011],[r,.011],[r,.022],[r-.005,.022],[r-.005,.011]],24)
    return (a,b,d)=>{
      g.disk(0x0b1017,[x+a,y+b,s*.924],Z,d+.004,.006,10)
      g.disk(copper,[x+a,y+b,s*.928],Z,d,.005,10)
    }
  }
  const dc=face(1.152,.843,.067)
  dc(0,-.042,.007)
  for(const j of sides){
    dc(j*.028,.002,.012)
    dc(j*.011,.041,.003)
    dc(j*.035,.029,.003)
    dc(j*.032,-.03,.004)
    // Keep both DC leads inboard of the rear liner until they clear the arch.
    const z=s*(.502+j*.018)
    const path=[[1.064,.145,z],[1.118,.145,z],[1.136,.234,z],[1.123,.551,z],
      [1.104,.747,s*.609],[1.152+j*.028,.843,s*.777]]
    g.path(orange,path,.011,29)
    g.disk(dark,[1.084,.145,z],X,.016,.033,10)
    if(j===1)g.userData.chargePath=path
  }
  g.box(iron,[1.065,.145,s*.502],[.024,.055,.082],.007)
  if(s<0){
    const ac=face(.994,.843,.048)
    ac(0,0,.005)
    circle(6,a=>ac(Math.cos(a)*.029,Math.sin(a)*.029,Math.sin(a)>.5?.003:.005))
    g.path(dark,[[.994,.843,-.778],[.989,.814,-.727],[1.019,.738,-.696],[1.048,.714,-.675]],.012)
    g.box(iron,[1.048,.714,-.675],[.08,.041,.052],.007)
    g.bar(grey,[1.075,.719,-.68],[1.11,.792,-.811],.018,.014)
  }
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
    // Tee into the four existing jacket taps. The return runs alongside
    // the feed in the sill, then back to the low-temperature radiator.
    for(const ret of [false,true]){
      const h=ret?.193:.159,dz=ret?.034:0
      const front=ret?[-1.569,.581,.352]:[-1.665,.594,.412]
      const rear=ret?[1.737,.581,.352]:[1.638,.563,.385]
      const end=q=>[[q*1.432,.567,.438+dz],[q*1.24,.505,.443+dz],
        [q*1.069,.346,.559+dz],[q*.969,.304,.68+dz],[q*.923,h+.044,.784],[q*.855,h,.795]]
      const path=ret?[[-2.082,.287,.492],[-1.923,.315,.471],[-1.835,.557,.461],[-1.729,.609,.463]]:
        [[-1.866,.344,.119],[-1.862,.478,.272],[-1.811,.574,.388]]
      path.push(front,...end(-1),[-.674,h,.795],[.674,h,.795],...end(1).reverse(),rear)
      plumbing.path(ret?dark:cyan,path.map(([x,y,z])=>[x,y,s*z]),.011,70)
      for(const [x,y,z] of [front,rear]){
        plumbing.disk(grey,[x,y,z*s],Z,.016,.026,12)
        plumbing.disk(iron,[x,y,(z+.012)*s],Z,.018,.007,12)
      }
      for(const x of [-.72,0,.72])plumbing.disk(iron,[x,h,s*.795],X,.014,.017,10)
    }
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
    // Mount each transverse pair on two isolated saddles. Nothing joins
    // their rotating shafts across the centre of the vehicle.
    frame.box(iron,[s*1.653,.191,0],[.086,.045,1.15],.009)
    for(const q of sides){
      frame.disk(dark,[s*1.653,.218,q*.212],Y,.041,.021,16)
      frame.box(grey,[s*1.653,.228,q*.212],[.116,.014,.092],.006)
      for(const j of sides)frame.disk(silver,[s*1.653+j*.048,.219,q*.212],Y,.007,.043,6)
    }
    const name=s>0?'Driver DC charging socket and connection':'Passenger DC and AC charging sockets'
    chargingInlets(item(name,'charging',[.41,.443,s*.724]),s)
  }
  for(const a of sides)for(const s of sides){
    const axle=a<0?fit.front:fit.rear
    const name=side(s)+(a<0?' front':' rear'),x=a*1.45,y=axle.R
    const w=axle.W/2,z=a<0?.848:.835,wire=[0,0,s]
    const center=[x,y,s*z],point=(d,b=0,r=0)=>[x+r*Math.cos(b),y+r*Math.sin(b),s*(z+d)]
    const spinning={pivot:center,dir:Z}
    const shaft=item(name+' CV half shaft','drive',[a*.178,-.13,s*.628],spinning)
    shaft.rod(grey,[x,y,s*.487],center,.024)
    // Folded CV boots, pressed cups, and stainless band clamps. The
    // inner cup slips over the splined output of its own e4 reducer.
    for(const q of sides){
      const start=q===1?.482:z-.04
      const at=t=>[x,y,s*(start+q*t)]
      shaft.disk(iron,at(.019),Z,.046,.038,18)
      shaft.lathe(dark,at(.032),[0,0,s*q],[[.024,0],[.048,0],[.047,.015],
        [.055,.023],[.039,.032],[.051,.041],[.035,.05],[.046,.059],
        [.031,.068],[.039,.077],[.026,.087],[.026,.099],[.024,.099],[.024,0]],18)
      shaft.disk(silver,at(.041),Z,.049,.006,18)
      shaft.disk(silver,at(.126),Z,.028,.006,18)
    }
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
