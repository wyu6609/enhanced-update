import {integratedBrake,racePedalBox} from './brakeControlUnits.js'
import {Box3,Vector3} from 'three'
import {castingKit,X,Y,Z} from './castings.js'

const steel=0xadb8c2,casting=0x82909a,steelLine=0x657786,black=0x1e2430,brass=0xbb9554
const signs=[-1,1],graphite=0x465264

// Explicit fitments only. See docs/fleet-brakes.md for the diagram map.
const assistByModel={
  durango:'vacuum',gt63:'vacuum',velostern:'vacuum',sto:'vacuum',gt86:'vacuum',
  chiron:'vacuum',divo:'vacuum',ioniq5n:'integrated',grgt:'schematic',
  model3:'electric',models:'electric',modelx:'electric',cybertruck:'electric',juniper:'electric',
  civic:'vacuum',fk8:'vacuum',civictyper:'vacuum',passport:'vacuum',
  accord:'electric',hrv:'electric',pilot:'electric',crv:'servo',
  camry:'vacuum',camry2020:'vacuum',corolla:'vacuum',corollahatch:'vacuum',
  grcorolla:'vacuum',gryaris:'vacuum',gr86:'vacuum',supra:'vacuum',highlander:'vacuum',grandhighlander:'vacuum',
  rav4:'accumulator',sienna:'accumulator','4runner':'accumulator',camryhybrid:'electronic',bz4x:'electronic',taycanct:'electric',
  f90:'vacuum',m2:'integrated',m3:'integrated',g90:'integrated',x6:'integrated',
  rs3:'electric',rs5:'vacuum',rs7r:'vacuum',gt3rs:'vacuum',g700:'vacuum',amggt3:'race',
  u9:'integrated',seal:'integrated',ls500h:'accumulator',nx350h:'accumulator',
  gx550:'vacuum',is350:'vacuum',is500:'installed',
  f150:'integrated',raptor:'vacuum',everest:'integrated',mustang:'integrated',
  explorer:'vacuum',edge:'vacuum',bronco2:'vacuum',broncosport:'vacuum',captiva:'vacuum',zr1:'vacuum',
  r34:'vacuum',r35:'vacuum',
  altima:'vacuum',sentra:'vacuum',murano:'vacuum',kicks:'vacuum',versa:'vacuum',pathfinder:'vacuum',rogue:'vacuum',
  miata:'vacuum',mazda3:'vacuum',mazda3hatch:'vacuum',cx30:'vacuum',cx5:'vacuum',cx50:'vacuum',cx9:'vacuum',
  outback:'electric',legacy:'electric',forester:'electric',ascent:'electric',crosstrek:'electric',
  impreza:'electric',brz:'vacuum',wrx:'vacuum',
  elantra:'installed',tucson:'installed',palisade:'installed',santafe:'installed',sonata:'installed',
  kona:'installed',venue:'installed',elantran:'vacuum',sonatahybrid:'integrated',
  k4:'vacuum',k5:'vacuum',seltos:'vacuum',forte:'vacuum',soul:'vacuum',
  sorento:'vacuum',telluride:'vacuum',sportage:'vacuum',
}

// Centres of the existing master barrels in the model-specific *Running
// builders. Do not stack a second reservoir on the original cowl hardware.
const fittedMaster={
  r34:[-1.111,.561,-.403],r35:[-1.01,.538,.429],
  // Firewall-side booster, with the master projecting into the engine bay.
  bronco2:[-.921,1.015,.381],broncosport:[-1.041,1.015,.381],edge:[-1.231,.917,.305],
  elantra:[-1.175,.691,.289],kona:[-1.14,.708,.266],venue:[-1.092,.668,.215],
  tucson:[-1.148,.745,.256],sonata:[-1.181,.641,.233],palisade:[-1.13,.872,.268],
  santafe:[-1.101,.821,.246],is500:[-1.115,.679,.48],
}

// On several cars the flexible hose was already baked into the caliper.
// Join the hard line to its free end instead of adding a second hose.
function existingHose(group,{x,y,z}){
  const v=new Vector3()
  let min=Math.abs(z)-.139,end
  group.traverse(m=>{
    if(!m.isMesh)return
    const p=m.geometry.attributes.position
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld)
      if(v.y<y+.1 || Math.abs(v.x-x)>.15 || Math.abs(v.z)>=min)continue
      min=Math.abs(v.z)
      end=v.toArray()
    }
  })
  return end
}

export function installBrakeCircuit(id,part,parts){
  if(!Object.hasOwn(assistByModel,id))return
  const brake=parts.filter(p=>p.system==='brakes')
  const fitted=brake.find(p=>/^Brake (booster|master cylinder)/.test(p.name))
  if(fitted)fitted.group.userData.inspection='brakeControls'
  const location=g=>new Box3().setFromObject(g,true).getCenter(new Vector3())
  const clamps=brake.filter(p=>/caliper|wheel cylinder/i.test(p.name)).map(({group})=>({group,point:location(group)}))
  const corners=brake.filter(p=>/ (?:rotor|disc)(?: and hub hat)?$| brake drum$/i.test(p.name)).map(({group})=>{
    const {x,y,z}=location(group)
    const target=clamps.find(({point:p})=>p.x*x>0&&p.z*z>0)
    if(!target)return null
    if(/brake drum$/i.test(group.name)){
      // The fluid port is on the inboard face of the cylinder, above the axle.
      const end=target.group.userData.hydraulicPort
      return {x,y,z,clamp:end,drum:true}
    }
    return {x,y,z,clamp:target.point.toArray(),hose:existingHose(target.group,{x,y,z})}
  })
  if(corners.length!==4||!corners.every(Boolean))return
  brakeHydraulics(part,corners,id)
  const {item,finish}=castingKit(part)
  for(const {x,y,z} of corners){
    // The pickup is fixed to the hub carrier. Its lead has a separate flex loop.
    const s=Math.sign(z),front=x<0
    const name=(front?'Front':'Rear')+(s>0?' left':' right')
    const pickup=item(name+' wheel speed sensor and lead','brakes',[front?-.11:.11,.055,s*.28])
    const pin=(u,v,w)=>[x+u,y+v,z-s*w]
    pickup.disk(graphite,pin(-.039,.036,.071),Z,.01,.034,12)
    pickup.box(black,pin(-.039,.036,.089),[.02,.026,.018],.004)
    pickup.bar(casting,pin(-.039,.033,.08),pin(-.054,.015,.08),.012,.006)
    pickup.disk(steel,pin(-.054,.015,.087),Z,.007,.014,6)
    pickup.path(black,[pin(-.039,.042,.095),pin(-.074,.07,.121),pin(-.09,.059,.168),
      pin(-.096,.122,.191),pin(-.083,.171,.166)],.003,19,6)
    pickup.box(graphite,pin(-.083,.176,.166),[.016,.032,.019],.003)
    pickup.box(steel,pin(-.083,.177,.166),[.019,.005,.022])
  }
  finish()
}

export function brakeHydraulics(part,corners,id){
  const type=assistByModel[id]
  let detail
  const {item,finish}=castingKit((name,system,offset)=>part(name,system,offset,detail))
  const build=(name,offset,description,inspection='brakeControls',housing=false)=>{
    detail=description
    return item(name,'brakes',offset,{inspection,housing})
  }
  const front=corners.find(c=>c.x<0)
  const driver=['gryaris','nx350h','everest','r34'].includes(id)?-1:1
  const [x,y,z]=fittedMaster[id]??[front.x+.32,front.y+.248,.391*driver]
  const source=type==='integrated' ? integratedBrake(build,x,y,z,driver)
    : separateModulator(build,id,type,x,y,z,driver)
  const {a,b,c,block}=source
  corners.forEach(({x:ax,y:ay,z:az,clamp,hose,drum})=>{
    const s=Math.sign(az),front=ax<0
    const name=(front?'Front':'Rear')+(s>0?' left':' right')
    const pipe=build('Brake line and flex hose - '+name.toLowerCase(),[front?-.08:.08,-.055,s*.164],
      'Rigid tubing carries pressure along the chassis. A flexible hose allows the knuckle to move with the suspension.',null)
    const dx=a+(front?-.032:.032)+s*.016
    // The flare unions stay with the modulator when the pipes separate.
    block.disk(steel,[dx,b+.056,c],Y,.011,.005,12)
    block.disk(casting,[dx,b+.065,c],Y,.009,.015,6)
    block.disk(black,[dx,b+.073,c],Y,.005,.002,10)
    const tap=hose??[ax+.112,ay+.114,az-s*.178]
    const route=[[dx,b+.07,c],[dx,b+.119,c-.019],[dx,b+.115,c-.092],[dx,b+.053,c-.13]]
    if(s!==driver)route.push([a-.06,b-.055,driver*.16],[a-.06,b-.069,s*.335])
    if(!front){
      // The G-Class hard lines follow the outside of the ladder rails,
      // above the side exhausts, before turning out to the rigid rear axle.
      if(id==='g700')route.push([x+.13,.512,.51*s],[x+.43,.49,.51*s],
        [ax-.49,.49,.51*s],[ax-.21,.511,.594*s])
      // Run inside the Santa Fe's sill, above the underbody deflector.
      else if(id==='santafe')route.push([x+.14,.392,.58*s],[x+.32,.334,.641*s],
        [ax-.68,.334,.641*s],[ax-.48,.397,.6*s],[ax-.21,.429,.594*s])
      // Keep the 4Runner's rear pipes alongside its boxed frame rails.
      else if(id==='4runner'||id==='bronco2'||id==='broncosport')route.push([x+.13,ay+.07,.53*s],[x+.43,ay+.075,.52*s],
        [ax-.49,ay+.075,.52*s],[ax-.21,ay+.075,.57*s])
      else route.push([x+.13,ay+.028,.58*s],[x+.43,ay-.104,.71*s],
        [ax-.49,ay-.102,.71*s],[ax-.21,ay+.031,.594*s])
    }
    const end=drum?clamp:[clamp[0],clamp[1]+.018,clamp[2]-.037*s]
    const hard=[...route,tap]
    pipe.userData.brakePath=hard
    pipe.path(steelLine,hard,.0036,front?26:44,6)
    pipe.disk(steel,tap,Y,.011,.025,6)
    if(hose)return
    const flex=[tap,[ax+.153,ay+.167,az-s*.108],[end[0],end[1]+.086,end[2]-s*.037],end]
    pipe.userData.brakeFlex=flex
    pipe.path(black,flex,.007,15,7)
    pipe.disk(brass,end,Z,.011,.026,8)
    pipe.disk(steel,[end[0],end[1],end[2]-s*.016],Z,.007,.009,6)
  })
  finish()
}

function separateModulator(build,id,type,x,y,z,driver){
  const servo=type==='servo',accumulator=type==='accumulator'
  let ports
  if(type==='race')ports=racePedalBox(build,x,y,z)
  else if(type==='installed'){
    const check=build('Booster check valve and vacuum hose',[.15,.04,-.24],
      'The check valve maintains a vacuum reserve for the booster.')
    check.disk(graphite,[x+.079,y-.035,z-.053],X,.017,.032,14)
    check.path(black,[[x+.078,y-.035,z-.053],[x+.029,y-.031,z-.083],[x-.058,y+.052,z-.124],[x-.17,y+.033,z-.16]],.007,14,7)
  }else conventionalSupply(build,id,type,x,y,z)
  // The Ford hydraulic block sits inboard of the shock tower, below the hardline bends.
  const a=id==='r34'?-1.549:accumulator?x-.012:x-.183,b=y-(accumulator?.105:.086)
  const c=id.startsWith('bronco')?.346:id==='edge'?.259:type==='installed'?z+.123:(accumulator?.433:.472)*driver
  const block=build(servo?'VSA hydraulic modulator':'ABS hydraulic control unit',[0,.27,.46],
    'The valve block controls pressure at each wheel. The pump returns brake fluid during anti-lock operation.')
  block.box(casting,[a,b,c],[.132,.108,.077],.005)
  block.box(black,[a,b,c+.061],[.145,.117,.054],.007)
  block.box(graphite,[a+.078,b,c+.068],[.027,.099,.051],.005)
  block.disk(steel,[a,b,c-.082],Z,.047,.09,26)
  block.disk(graphite,[a,b,c-.13],Z,.043,.008,22)
  block.disk(steel,[a,b,c-.135],Z,.014,.005,14)
  block.box(black,[a,b-.062,c],[.173,.012,.14],.004)
  // Valve block, cylindrical return pump, molded ECU cover and latched plug.
  // See the Model Y service drawing linked in the brake reference map.
  for(const t of signs){
    block.disk(graphite,[a,b,c-.083+t*.032],Z,.048,.005,24)
    block.box(graphite,[a,b+.052*t,c+.087],[.134,.004,.006])
    block.box(graphite,[a+.061*t,b,c+.087],[.005,.103,.006])
    block.box(graphite,[a+.025*t,b,c+.087],[.003,.103,.006])
    block.box(casting,[a+.083*t,b-.061,c+.007],[.034,.011,.047])
    block.disk(black,[a+.091*t,b-.054,c+.007],Y,.012,.012,16)
    block.disk(steel,[a+.091*t,b-.048,c+.007],Y,.008,.008,6)
    for(const u of signs)block.disk(steel,[a+.061*t,b+.047*u,c+.089],Z,.004,.007,6)
  }
  block.box(graphite,[a,b,c+.088],[.121,.005,.006])
  block.box(black,[a+.083,b,c+.081],[.027,.086,.044],.004)
  block.box(steelLine,[a+.087,b+.003,c+.104],[.018,.057,.007])
  for(let i=-2;i<=2;i++)block.box(graphite,[a+.083,b+.016*i,c+.095],[.027,.004,.021])
  const inlet=build(type==='race'?'Front and rear bias circuits':'Primary and secondary brake pipes',[.035,.17,.35],
    'The two pressure feeds connect the master cylinders or booster assembly to the brake modulator.')
  for(const t of signs){
    const dx=t*.038
    const port=ports?ports[t<0?0:1]:servo?[x-.14+dx,y-.09,z-.181]:[x+dx,y,z+(type==='installed'?.022:.029)*driver]
    inlet.path(steelLine,[port,[port[0],port[1],port[2]+.04*driver],[x+dx-.027,y-.055,c+.006],
      [a+.096,b+dx*.52,c],[a+.062,b+dx*.52,c]],.0038,14,7)
    inlet.disk(brass,[a+.07,b+dx*.52,c],X,.008,.014,6)
    inlet.disk(brass,port,Z,.008,.013,6)
  }
  return {a,b,c,block}
}

function conventionalSupply(build,id,type,x,y,z){
  const servo=type==='servo',accumulator=type==='accumulator'
  const driver=Math.sign(z)
  const master=build(servo?'Pedal feel simulator and fluid reservoir':'Brake master cylinder and reservoir',[.11,.32,.22],
    servo?'This simulator supplies pedal resistance while the control system blends regenerative and hydraulic braking.':'The reservoir supplies fluid to the master cylinder. Hydraulic pressure operates the wheel brakes.')
  master.disk(casting,[x,y,z],X,.032,.196,20)
  for(const t of signs){
    master.disk(steel,[x+t*.078,y,z],X,.036,.011,18)
    master.disk(black,[x+t*.044,y+.035,z],Y,.015,.034,14)
  }
  if(id==='crv'){
    // Remote brake-fluid supply on the opposite side of the hybrid cowl.
    master.box(0xd9d6bd,[-1.236,.882,-.361],[.114,.086,.095],.012)
    master.box(0xf4f1e0,[-1.236,.889,-.361],[.119,.008,.1])
    master.disk(black,[-1.252,.939,-.361],Y,.035,.028,24)
    master.disk(0xe8b523,[-1.252,.954,-.361],Y,.019,.004,20)
    for(const t of signs)master.path(black,[[-1.236+t*.026,.849,-.361],[-1.175+t*.015,.805,-.36],
      [-1.138+t*.015,.78,-.247],[-1.131+t*.015,.764,.16],[-1.129+t*.015,.728,.34],[x+t*.044,y+.05,z]],.007,24)
  }else{
    master.box(0xd9d6bd,[x,y+.077,z],[.159,.065,.091],.014)
    master.box(0xf4f1e0,[x,y+.078,z],[.162,.007,.094])
    master.disk(black,[x-.037,y+.118,z],Y,.033,.024,22)
    master.disk(0xe8b523,[x-.037,y+.131,z],Y,.021,.003,18)
  }
  const labels={schematic:'Brake assist unit (schematic)',vacuum:'Vacuum brake booster',electric:'Electric brake booster',servo:'Tandem motor cylinder',
    accumulator:'Hydraulic brake booster',electronic:'Electronically controlled brake booster'}
  const assist=build(labels[type],[.29,.14,.26*driver],
    'Brake assist reduces the pedal force needed to pressurize the hydraulic circuit.')
  if(type==='schematic'){
    // No production assist-unit section has been published for the GR GT.
    assist.box(graphite,[x+.148,y,z],[.113,.119,.111],.012)
    assist.disk(casting,[x+.213,y,z],X,.038,.028,18)
  }else if(type==='vacuum'){
    assist.lathe(black,[x+.15,y,z],X,[[.018,-.057],[.108,-.04],[.127,-.018],[.127,.025],[.1,.046],[.018,.053]],32)
    assist.disk(casting,[x+.15,y,z],X,.129,.006,32)
    assist.path(black,[[x+.107,y+.065,z-.054],[x+.055,y+.077,z-.109],[x-.115,y+.041,z-.134]],.008)
  }else if(servo){
    master.box(graphite,[x+.122,y,z],[.107,.131,.122],.013)
    master.disk(steel,[x+.176,y,z],X,.05,.018,18)
    assist.disk(casting,[x-.108,y-.091,z-.154],X,.038,.236,20)
    assist.disk(black,[x-.033,y-.029,z-.154],X,.047,.133,24)
    assist.box(graphite,[x+.026,y-.065,z-.154],[.05,.16,.116],.012)
    for(const t of signs){
      assist.path(steelLine,[[x+t*.035,y,z-.03],[x+t*.035,y+.012,z-.074],
        [x-.14+t*.034,y-.032,z-.107],[x-.14+t*.034,y-.091,z-.126]],.004,14,7)
      assist.disk(brass,[x-.14+t*.034,y-.091,z-.119],Z,.008,.018,6)
    }
  }else if(accumulator){
    assist.box(casting,[x+.117,y,z],[.114,.107,.14],.011)
    assist.disk(black,[x+.176,y,z],X,.058,.013,22)
    const pump=build('Brake booster pump and pressure accumulator',[-.17,.22,.13],
      'The pump charges the accumulator so hydraulic pressure is available even while the engine is stopped.')
    pump.box(casting,[x-.072,y-.022,z-.115],[.178,.057,.079],.008)
    pump.disk(black,[x-.025,y+.042,z-.115],Y,.04,.115,20)
    pump.disk(steel,[x-.025,y+.101,z-.115],Y,.032,.007,18)
    pump.lathe(graphite,[x-.113,y+.056,z-.115],Y,[[.017,-.055],[.034,-.037],[.039,-.019],[.039,.035],[.03,.052],[.001,.06]],24)
    pump.path(steelLine,[[x-.119,y-.044,z-.102],[x-.082,y-.081,z-.114],[x+.097,y-.075,z-.086],[x+.106,y-.042,z-.057]],.005,16,7)
    pump.path(black,[[x-.045,y+.065,z-.038],[x-.059,y+.063,z-.077],[x-.062,y,z-.101]],.007,10,7)
    if(id!=='4runner'){
      const sim=build('Brake stroke simulator',[.16,.05,-.24],
        'A spring-loaded piston provides pedal travel while brake force is shared with the motor generators.')
      sim.disk(steel,[x+.072,y-.083,z-.048],X,.024,.157,18)
      sim.disk(black,[x+.148,y-.083,z-.048],X,.028,.021,14)
      sim.disk(casting,[x+.067,y-.058,z-.048],Y,.012,.034,12)
    }
  }else{
    assist.box(graphite,[x+.136,y,z],[.09,.147,.157],.018)
    assist.disk(steel,[x+.093,y,z],X,.064,.022,28)
    assist.disk(casting,[x+.119,y-.052,z-.103],X,.05,.133,22)
    assist.disk(black,[x+.052,y-.052,z-.103],X,.046,.019,22)
    assist.box(black,[x+.117,y+.012,z-.118],[.128,.054,.071],.006)
  }
  // The CR-V pushrod belongs to the pedal simulator, separate from the
  // remote electric motor cylinder. Keep each rod seated in its own flange.
  const rod=servo?master:assist
  rod.disk(steel,[x+.224,y,z],X,.012,.124,12)
  for(let i=0;i<4;i++)rod.disk(black,[x+.189+i*.009,y,z],X,.03-.003*i,.007,14)
  rod.bar(casting,[x+.28,y,z],[x+.307,y,z],.017,.031)
  rod.disk(black,[x+.298,y,z],Z,.006,.033,12)
  master.disk(graphite,[x-.101,y,z],X,.026,.009,16)
  for(const t of signs){
    master.disk(steel,[x+.076,y+.026*t,z],X,.009,.018,6)
    master.box(casting,[x+.068,y+.025*t,z],[.017,.015,.06])
    master.box(0xf2efda,[x+.066,y+.074+t*.011,z+.046],[.022,.003,.003])
  }
  master.box(graphite,[x+.073,y+.067,z-.046],[.042,.025,.031],.003)
  master.box(brass,[x+.055,y+.067,z-.046],[.016,.011,.023])
  if(servo){
    for(const t of signs){
      assist.disk(steel,[x-.108+t*.11,y-.091,z-.154],X,.041,.009,20)
      assist.disk(graphite,[x-.033+t*.061,y-.029,z-.154],X,.048,.008,20)
    }
    assist.disk(steel,[x-.228,y-.091,z-.154],X,.025,.01,16)
  }
}
