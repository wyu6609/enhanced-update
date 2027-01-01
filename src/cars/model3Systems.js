import {wheelAngle} from './evOperation.js'
import {electricHardware} from './electricHardware.js'
import {tractionAssembly} from './teslaTraction.js'
import {teslaDiscs} from './teslaDiscs.js'
import {castingKit,Z,Y} from './castings.js'

// US Long Range AWD, metres. The car faces -X, the driver's side is +Z.
// https://service.tesla.com/docs/Public/OwnersManual/model3/en_us/GUID-56562137-FC31-4110-A13C-9A9FC6657BF0.html
// Component envelopes and cell groupings are schematic, not service CAD.
export const highland={axle:1.4375,track:.792,radius:.33435,base:.138,front:.868,rear:.977,width:1.85,height:1.44,mirrors:2.089}
const {axle,track,radius}=highland
const steel=0xb7bfc5,cast=0x829098,dark=0x363e49,black=0x191b20,
  hv=0xf0711b,blue=0x3882aa
const signs=[-1,1],end=k=>k<0?'Front':'Rear'
const side=(k,s)=>end(k)+(s>0?' left':' right')
export function highlandMotor(options){
  return tractionAssembly({...options,id:'model3'},{wheelbase:2*axle,tire:[radius,radius]})
}

export function highlandChassis({part,profile}){
  const {item,finish,spin}=castingKit(part)
  const frame=item('Underbody crash rails and crossmembers','frame',[0,-.31,0])
  for(const s of signs)frame.box(cast,[0,.236,s*.751],[2.145,.14,.073],.011)
  for(const x of [-.98,-.28,.44,.994])frame.box(steel,[x,.297,0],[.094,.058,1.493],.008)
  const rack=item('Front steering rack and tie rods','suspension',[-.23,.16,0])
  rack.disk(cast,[-axle+.12,.324,0],Z,.028,.82,18)
  rack.box(dark,[-axle+.128,.355,.206],[.098,.095,.235],.012)
  for(const s of signs)rack.rod(steel,[-axle+.12,.324,s*.406],[-axle+.074,radius,s*.702],.012)
  for(const k of signs){
    const ax=k*axle,label=end(k)
    const cradle=item(label+' axle subframe','frame',[k*.43,-.36,0])
    const bar=item(label+' anti-roll bar and end links','suspension',[k*.23,-.21,0])
    cradle.box(cast,[ax+k*.47,.34,0],[.094,.101,1.268],.013)
    bar.path(steel,[[ax,.26,-.68],[ax-k*.234,.23,-.48],[ax-k*.234,.23,.48],[ax,.26,.68]],.014,18,9)
    for(const s of signs){
      const name=side(k,s),z=s*track
      cradle.bar(cast,[ax-k*.39,.24,s*.74],[ax,.31,s*.414],.078,.1)
      cradle.bar(cast,[ax,.31,s*.414],[ax+k*.47,.34,s*.528],.094,.093)
      bar.rod(steel,[ax,.26,.68*s],[ax+.047,.407,.651*s],.011)
      const shaft=item(name+' CV half shaft','drive',[k*.21,-.14,s*.51],{pivot:[ax,radius,0],dir:Z,speed:1})
      shaft.rod(steel,[ax,radius,s*.23],[ax,radius,s*.717],.022,.022,14)
      for(const pos of [.23,.646]){
        shaft.disk(dark,[ax,radius,s*pos],Z,.047,.078,14)
        for(let i=-2;i<=2;i++)shaft.disk(black,[ax,radius,s*pos+i*.013],Z,.055,.008,16)
      }
      const lower=item(name+' lower control links','suspension',[k*.26,-.21,s*.47])
      for(const x of [ax-.205,ax+.195])lower.bar(cast,[x,.274,s*.44],[ax,.248,z-s*.085],.051,.041)
      const upright=item(name+(k<0?' upper wishbone and upright':' upper links and upright'),'suspension',[k*.24,.26,s*.47])
      upright.bar(cast,[ax,.23,z-s*.083],[ax,.471,z-s*.097],.056,.05)
      for(const x of [ax-.151,ax+.151])upright.bar(cast,[x,.51,s*.521],[ax,.46,z-s*.097],.035,.032)
      if(k>0)upright.bar(steel,[ax-.21,.375,.48*s],[ax-.121,.35,z-s*.096],.025,.022)
      const spring=item(name+' damper and coil spring','suspension',[k*.13,.55,s*.434])
      const point=t=>[ax+.036-.092*t,.283+.382*t,z-s*(.136+.099*t)]
      spring.rod(steel,point(0),point(1),.022,.022,16)
      spring.rod(dark,point(.04),point(.61),.036,.036,16)
      spring.disk(cast,point(1),Y,.073,.021,20)
      const turns=profile?.tier==='Low'?42:85
      spring.path(black,Array.from({length:turns+1},(_,i)=>{
        const t=i/turns,[x,y,z]=point(.38+.59*t),theta=t*Math.PI*10.8
        return [x+.057*Math.cos(theta),y,z+.057*Math.sin(theta)]
      }),.0085,turns,7)
    }
  }
  const thermal=item('Radiator, heat pump and coolant manifold','cooling',[-.79,.17,0])
  thermal.box(dark,[-1.955,.463,0],[.097,.254,.975],.014)
  for(let i=-7;i<=7;i++)thermal.box(steel,[-2.011,.463+i*.016,0],[.009,.006,.928])
  thermal.disk(cast,[-1.844,.516,.35],[1,0,0],.098,.147,22)
  thermal.box(cast,[-1.839,.472,-.359],[.185,.16,.214],.015)
  for(const s of signs){
    const line=item((s>0?'Left':'Right')+' glycol cooling loop','cooling',[0,-.36,s*.41])
    line.path(dark,[[-1.105,.192,s*.372],[-1.158,.192,s*.372],[-1.222,.266,s*.445],
      [-1.28,.337,s*.523]],.011,16,7)
    line.path(blue,[[-1.87,.485,s*.346],[-1.28,.337,s*.523],[-.93,.296,s*.653],[.97,.299,s*.653],[1.38,.47,s*.259]],.014,28,7)
  }
  const charge=item('Rear left charging socket and onboard charger','charging',[.51,.36,.68])
  charge.box(black,[2.026,.854,.704],[.131,.133,.09],.017)
  for(const s of signs)for(const [x,y,r] of [[.028,.867,.012],[.017,.832,.008]])charge.disk(steel,[2.026+s*x,y,.752],Z,r,.008,14)
  charge.box(cast,[1.004,.379,.36],[.255,.122,.25],.015)
  const path=[[.933,.345,.217],[1.004,.38,.486],[1.819,.657,.563],[2.026,.854,.671]]
  charge.userData.chargePath=path
  charge.path(hv,path,.013,20,7)
  electricHardware('model3',item)
  finish()
  return (time,spread,phase)=>spin(wheelAngle(time,phase))
}

// The exterior asset has wheels but no mechanical brake stack.
export function highlandBrakes({part,profile}){
  const {item,finish,spin}=castingKit(part)
  for(const k of signs)for(const s of signs){
    teslaDiscs(item,{hub:[k*axle,radius,s*(track-.024)],s,front:k<0,name:side(k,s),profile})
  }
  finish()
  return (time,spread,phase)=>spin(wheelAngle(time,phase))
}
