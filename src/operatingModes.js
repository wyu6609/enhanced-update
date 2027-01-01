import {specs} from './specs/index.js'
import {hasLaunch} from './cars/iceDrive.js'

// These are teaching states, independent of the manufacturer's drive-mode selector.
// The power paths and references for each family are listed in docs/operating-modes.md.
const special={
  rav4:['ev','assist','awd','charge','regen','brake'],
  crv:['ev','series','low','high','regen','brake'],
  grgt:['assist','regen','brake'],
  g90:['ev','assist','regen','charge','brake'],
  x6:['assist','cruise','regen','brake'],
  rs7r:['cruise','regen','brake'],
}
const rearMotor=new Set(['sienna','nx350h'])
const launchClutch=new Set(['corolla','corollahatch'])
const names={
  idle:'Idle',launch:'Launch',handoff:'Gear to belt',cruise:'Cruise',
  ev:'Electric drive',assist:'Combined drive',awd:'Rear motor',charge:'Charging',
  high:'High lock-up',low:'Low lock-up',series:'Series hybrid',regen:'Regeneration',brake:'Friction brakes',
}
const phases={assist:'combined',high:'direct',cruise:'direct',brake:'brakes'}
const modes=new Map()
export function operatingModes(id){
  if(modes.has(id))return modes.get(id)
  const spec=specs[id]
  if(!spec)return []
  const ev=spec.fuel==='ev',mild=spec.fuel==='mild'||id==='rs7r'
  const hybrid=spec.fuel==='hybrid'||spec.fuel==='phev'
  const keys=special[id]??(ev?['ev','regen','charge','brake']
    : hybrid?['ev','assist',...(rearMotor.has(id)?['awd']:[]),'regen','brake']
    : ['idle',...(hasLaunch(id)?['launch']:[]),...(launchClutch.has(id)?['handoff']:[]),'cruise','brake'])
  const list=keys.map(key=>{
    const overrun=(key==='brake'||key==='regen')&&(mild||!ev&&!hybrid)
    const combustion=!ev&&!(id==='g90'&&key==='charge')&&!overrun&&!['ev','brake','regen'].includes(key)
    const kind=key==='brake'?'hydraulic':key==='regen'?'recovery':
      ['assist','series','awd'].includes(key)?'combined':ev||key==='ev'||key==='charge'?'electric':'mechanical'
    const label=key==='charge'&&id==='rav4'?'Engine charging':
      key==='launch'&&launchClutch.has(id)?'Launch gear':
      key==='cruise'&&launchClutch.has(id)?'Belt drive':names[key]
    return {key,label,kind,combustion,overrun,phase:phases[key]??key,
      path:powerPath(id,key,ev,mild),stationary:key==='charge'||key==='idle'}
  })
  const brake=list.find(mode=>mode.key==='brake')
  list.push({...brake,abs:true,label:'ABS intervention',path:['Pedal','ABS valves','Left front brake']})
  modes.set(id,list)
  return list
}

function powerPath(id,key,ev,mild){
  switch(key){
    case 'ev':return ['Battery','Inverter','Motor','Wheels']
    case 'charge':return ev||id==='g90'?['Charge port','Battery']:['Engine','Generator','Battery']
    case 'regen':return ['Wheels',mild?'Generator':'Motor','Battery']
    case 'series':return ['Engine','Generator','Motor','Wheels']
    case 'assist':return ['Engine + motor','Transmission','Wheels']
    case 'awd':return ['Battery','Rear motor','Rear wheels']
    case 'brake':return ['Pedal','Hydraulics','Wheel brakes']
    case 'low':case 'high':return ['Engine',names[key],'Wheels']
    case 'idle':return ['Engine','Accessories']
    case 'launch':return ['Engine',launchClutch.has(id)?'Launch gear':'Transmission','Wheels']
    case 'handoff':return ['Launch gear','Clutches','Belt drive']
    default:return ['Engine',launchClutch.has(id)?'Belt drive':'Transmission','Wheels']
  }
}

export function startOperation(id,key,paused=false){
  const mode=operatingModes(id).find(m=>(m.abs?'abs':m.key)===key)
  return mode?{...mode,id:key,time:0,paused}:null
}

// Repeated slowing and release on a teaching clock. Integrate the speed
// analytically so the drivetrain never reverses when braking or seeking.
export function mechanismRate(op){
  return (op.key==='brake'||op.key==='regen') ? .64+.36*Math.cos(op.time) : 1
}
export function mechanismTime(op){
  if(op.key==='brake'||op.key==='regen')return .64*op.time+.36*Math.sin(op.time)
  return op.time
}
