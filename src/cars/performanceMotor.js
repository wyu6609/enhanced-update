import {utilityLayout,utilityIntake} from './utilityService.js'
import {iceDrive} from './iceDrive.js'
import {CatmullRomCurve3,Vector3,Mesh,MeshBasicMaterial,SphereGeometry} from 'three'
import {joint,tooling,combustionCore} from './motorCore.js'

const {PI,sin,cos}=Math, TAU=PI*2
const iron=0x505a63, cast=0x8e979e, steel=0xabb7c1, silver=0xdde5e8
const black=0x191c22, rubber=0x363b43, bronze=0xb27445, brass=0xe0b269
const orange=0xf76824, blue=0x2681be, red=0xcc2631, copper=0xd28a44
const signs=[-1,1]
const orders={
  H4:[1,3,2,4], H6:[1,6,2,4,3,5],
  I3:[1,3,2], I4:[1,3,4,2], I5:[1,2,4,5,3], I6:[1,5,3,6,2,4],
  V6:[1,2,3,4,5,6], V8:[1,2,6,3,4,5,7,8]
}

// Shared attachment points for the chassis builder. The crank half-length
// is in millimetres. All attachment points are world coordinates in metres.
export function motorMounts(spec){
  const {layout,origin,transverse=false,bore,electric,turbos=0}=spec
  const inline=layout[0]==='I',rows=Number(layout[1])/(inline?1:2)
  const crankEnd=rows*(spec.spacing??bore+10)/2+6
  const world=point=>bodyAxes(spec,point).map((n,i)=>origin[i]+n*.001)
  const output=spec.output??world(transverse?[213,-56,crankEnd+139]:[0,0,crankEnd+570])
  const coolant=spec.coolant??(transverse?[
    [-90,235,-120],[-95,0,-130]
  ]:[[-74,225,-crankEnd-60],[-101,54,-crankEnd-67]]).map(world)
  const exhaust=spec.exhaust??(inline||turbos===1?[world([inline?235:242,-111,crankEnd+96])]:
    [world([242,-111,crankEnd+96]),world([-242,-111,crankEnd+96])])
  const battery=spec.battery??(electric==='phev'?[.18,.285,0]:[1.15,.47,0])
  const mounts={crankEnd,output,coolant,exhaust,battery}
  if(spec.fordBay){
    // Keep the Edge downpipe on the passenger side of the AWD takeoff.
    if(transverse&&!spec.exhaust)mounts.exhaust=[world([339,-111,12])]
    // The charge pipes must meet the same throttle and turbo ports even if the chassis loads first.
    const deck=deckHeight(spec,spec.rod??Math.max(125,spec.stroke*1.7),spec.stroke/2)
    mounts.plenumY=deck+(transverse?37:104)
    mounts.throttle=world([-183,mounts.plenumY,-crankEnd-38])
    mounts.compressor=world([201,deck-63,-64])
    mounts.discharge=world([251,deck-63,-36])
    mounts.coverY=origin[1]+(deck+124)*.001
  }
  return mounts
}

// World coordinates are metres. Component dimensions and the internal crank
// frame are millimetres. Local +Z points from the crank pulley to the gearbox.
// In a rear-engined 911 the gearbox faces the front of the car.
function bodyAxes(spec,[x,y,z]){
  if(spec.transverse)return [x,y,z]
  return spec.rearEngine?[-z,y,x]:[z,y,-x]
}

function deckHeight(spec,rodLength,throwR){
  return rodLength+throwR+19+(spec.chamberHeight??12)
}

export function performanceMotor({part,profile,id,config}){
  const spec=config.motor??config
  const {layout,origin,transverse=false,bore,stroke,turbos=0,electric,hotV=false,
    transmission='automatic',gears=8,accent=0x3b4652,firing=orders[layout]}=spec
  const validPoint=p=>Array.isArray(p) && p.length===3 && p.every(Number.isFinite)
  const validOrder=orders[layout] && Array.isArray(firing) &&
    firing.length===orders[layout].length && orders[layout].every(n=>firing.includes(n))
  if(!validOrder || !validPoint(origin) || ![bore,stroke].every(n=>Number.isFinite(n)&&n>0) ||
    ![0,1,2].includes(turbos) || !(['manual','dct','automatic'].includes(transmission) ||
      (['cvt','sequential'].includes(transmission) && config.design?.transmission)) ||
    !Number.isInteger(gears) || gears<1 || gears>12 ||
    (electric && !['48v','phev'].includes(electric)) ||
    (spec.output && !validPoint(spec.output)) || (spec.battery && !validPoint(spec.battery)))
    throw Error('Invalid powertrain dimensions or layout for '+id)
  const inline=layout[0]==='I'
  const linkage=config.design?.linkage
  const throwR=linkage?.throwR??stroke/2, rodLength=spec.rod??Math.max(125,throwR*3.4)
  const stride=spec.spacing??bore+10, rows=firing.length/(inline?1:2)
  const halfAngle=inline?0:layout.startsWith('H')?PI/2:(spec.angle??(layout==='V8'?90:60))*PI/360
  if(!(rodLength>throwR && stride>bore && halfAngle>=0 && (halfAngle<PI/2 || layout.startsWith('H'))))
    throw Error('Invalid bank angle, rod length or bore spacing for '+id)
  const mounts=motorMounts(spec)
  // The charge extends from the 30 mm piston crown to the valve seat
  // 11 mm above the deck. Match a specified equivalent clearance volume.
  const deck=linkage?.deck??deckHeight(spec,rodLength,throwR)
  const {crankEnd}=mounts
  const output=local(mounts.output)
  const [x,y,z]=output
  if((transverse?Math.hypot(x,y)<88:z<crankEnd+(electric?310:220)) ||
    !Array.isArray(mounts.exhaust) || !mounts.exhaust.length || !mounts.exhaust.every(validPoint) ||
    !Array.isArray(mounts.coolant) || !mounts.coolant.every(validPoint) || (inline&&hotV))
    throw Error('Invalid attachment points or boost routing for '+id)
  const centers=Array.from({length:rows},(_,i)=>(i-(rows-1)/2)*stride)
  const surface=tooling(profile?.tier==='Low')
  const moving=[]
  function local([x,y,z]){
    const u=(x-origin[0])*1000,v=(y-origin[1])*1000,w=(z-origin[2])*1000
    return transverse?[u,v,w]:spec.rearEngine?[w,v,-u]:[-w,v,u]
  }
  function make(system,name,[x,y,z],housing=false){
    const owner=part(name,system,bodyAxes(spec,[x,y,z]))
    if(housing)owner.userData.housing=true
    const node=joint(owner,...origin)
    if(!transverse)node.rotation.y=spec.rearEngine?-PI/2:PI/2
    node.scale.setScalar(.001)
    return node
  }
  const unit=make.bind(null,'engine')
  const intake=make.bind(null,'intake')
  const crank=unit(layout+' forged crankshaft',[0,-.18,0])
  const block=unit(layout+' cylinder block and liners',[0,-.025,0],true)
  const banksNamed=transverse?['Rear','Front']:spec.rearEngine?['Left','Right']:['Right','Left']
  const journals=combustionCore({
    surface,unit,intake,moving,block,crank,bore,throwR,rodLength,deck,crankEnd,
    centers,firing,stride,inline,halfAngle,banksNamed,accent,hotV,linkage,valvetrain:config.design?.timing,
    frontExhaust:spec.frontExhaust,byBank:spec.numbering==='bank',oddLeft:spec.numbering==='oddLeft',diesel:spec.diesel,dualInjection:spec.dualInjection,portOnly:spec.portOnly,atkinson:spec.atkinson
  })
  const coolant=mounts.coolant.map(local)
  surface(unit('Water pump and thermostat necks',[-.22,.06,-.18]),({disk,tube})=>{
    for(const [x,y,z] of coolant){
      const left=transverse?x+44:x,end=transverse?z:z+48
      tube(cast,18,[[x,y,z],[left,y,end],[left*.52,y*.9,end*.76]])
      disk(silver,x,y,z,21,9,transverse?'x':'z')
    }
  })
  const s63=id==='f90' || spec.engine==='S63B44T4'
  const crossBank=s63 || id==='g90' || id==='x6'
  const rig={id,spec,mounts,s63,crossBank,surface,make,local,moving,transverse,inline,hotV,turbos,accent,crankEnd,deck,
    halfAngle,journals,output,electric,transmission,gears}
  const manifolds=config.design?.plumbing??plumbing
  const gearbox=config.design?.transmission??transmissionRig
  manifolds(rig)
  const gearStart=moving.length
  if(spec.fordBay&&!transverse){
    // Pitch the complete 10R60 from the crank flange down to the transfer
    // case. Keep all planetary stages and their animation on the same axis.
    const rise=-output[1],run=output[2]-crankEnd
    const angle=Math.atan2(rise,run)
    const fit=(...args)=>{
      const flange=joint(make(...args),0,0,crankEnd)
      flange.rotation.x=angle
      return joint(flange,0,0,-crankEnd)
    }
    gearbox({...rig,make:fit,output:[0,0,crankEnd+Math.hypot(run,rise)]})
  }else gearbox(rig)
  const gearEnd=moving.length
  if(electric)(config.design?.electrification??electrification)(rig)
  // Fixed demonstration speeds. No integration step, so seeking, reversing
  // and switching chapters reproduce exactly the same physical pose.
  function animate(seconds,spread=0,phase='powered',combustion,operation){
    const disconnected=(electric==='phev'||spec.parallelHybrid)&&(phase==='ev'||phase==='regen')
    const launch=spec.parallelHybrid&&(phase==='hybrid'||phase==='pack'||(phase==='all'&&seconds<10))
    const running=combustion??(!disconnected&&!launch)
    const drive=operation?.key==='charge'?0:
      iceDrive(id,seconds,operation?.key,spec)??seconds*TAU*(spec.wheelRate??.33)
    // The crank keeps turning with fuel cut on a mechanically connected overrun.
    const theta=running||operation?.overrun?seconds*TAU:0
    const state={seconds,theta,drive,shaft:drive*(spec.finalDrive??3),spread,phase,running,operation}
    if(id==='g90'&&running&&operation)state.theta=state.shaft
    // A held turbine does not stop the crank-driven pump or impeller.
    const held=operation?.key==='idle'&&transmission==='automatic'
      ? {...state,theta:0,seconds:0,crank:theta} : null
    for(let i=0;i<moving.length;i++)moving[i](held&&i>=gearStart&&i<gearEnd?held:state)
  }
  animate(0)
  return animate
}

// Ports are transformed from each bank's individual deck, so all runners
// follow the correct head when changing the included angle or cylinder pitch.
// Illustrative G80 dual intake upgrade. Engine-local millimetres, with
// separate ducts to the front and rear compressors of the inline six.
function s58Intakes({make,surface,deck,crankEnd}){
  for(const s of signs){
    const x=s*350,y=266,carbon=0x262d36
    const filter=make('intake',(s>0?'Right':'Left')+' carbon intake and filter housing',[s*.54,.4,-.36],true)
    surface(filter,({disk,box,tube})=>{
      disk(carbon,x,y,-425,80,186)
      disk(black,x,y,-519,73,14)
      disk(iron,x,y,-334,76,9)
      disk(carbon,x,y,-319,61,24)
      disk(rubber,x,y,-294,47,32)
      for(const z of [-503,-350,-298]){
        disk(z===-298?steel:black,x,y,z,z===-298?49:83,7)
        box(steel,x,y+(z===-298?49:82),z,19,7,9)
      }
      tube(black,52,[[x,y,-519],[x-s*28,240,-566],[s*245,209,-596]])
      box(iron,x,y+79,-415,31,5,77)
      for(let k=0;k<3;k++)box([0x46b5ed,0x255599,red][k],x+8*(k-1),y+82,-435,6,2,24)
    })
    const inlet=make('boost',(s>0?'Front':'Rear')+' compressor inlet',[s*.39,.48,-.18],true)
    surface(inlet,({tube,disk})=>{
      const end=[201,deck-63,-s*crankEnd*.49-64]
      const route=s>0?[[307,251,-225],[245,deck-51,-239]]:
        [[-318,302,-238],[-237,325,-329],[0,328,-392],[264,319,-357],[319,258,-152],[302,207,39],[225,deck-63,39]]
      tube(carbon,36,[[x,y,-299],[x,y,-268],...route,end])
      for(const z of [-277,-267])disk(steel,x,y,z,39,4)
      disk(rubber,201,deck-63,end[2]-8,38,26)
      disk(steel,201,deck-63,end[2]-16,40,6)
    })
  }
}

function plumbing(rig){
  const {spec,mounts,surface,make,local,inline,hotV,turbos,accent,crankEnd,deck,halfAngle,journals}=rig
  const boosted=turbos>0
  const branches=Math.max(turbos,inline?1:2)
  const sideOf=n=>spec.numbering==='bank'?(n<=journals.length/2?1:-1):(n%2?1:-1)
  const ports=journals.map(({z,number})=>{
    const side=inline?1:sideOf(number)
    const a=side*halfAngle
    const port=d=>[cos(a)*d+sin(a)*(deck+32),cos(a)*(deck+32)-sin(a)*d,z]
    const d=side*(hotV?-76:76)
    return {side,z,inlet:port(-d),exhaust:port(d),number}
  })
  if(rig.crossBank)return crossBankInduction(rig,ports)
  const ford=spec.fordBay
  const plenumX=ford?-183:inline?-157:0,plenumY=ford?mounts.plenumY:inline?deck-46:deck+132
  const inlet=make('intake',ford?'Composite intake manifold and four runners':'Intake plenum and individual runners',[-.09,.48,-.05],true)
  surface(inlet,({tube,disk,box})=>{
    if(!hotV){
      disk(black,plenumX,plenumY,0,45,crankEnd*2)
      for(const s of signs)box(accent,plenumX+s*23,plenumY+38,0,7,9,crankEnd*1.77)
    }
    for(const {side,z,inlet:[x,y]} of ports){
      if(ford){
        tube(black,28,[[x,y,z],[-112,y+8,z],[-138,plenumY+29,z],[-185,plenumY+32,z],[plenumX,plenumY,z]])
        disk(iron,-150,plenumY+31,z,30,6,'x')
      }else if(inline)tube(rubber,21,[[x,y,z],[-133,y+4,z],[-184,y-16,z],[plenumX,plenumY,z]])
      else if(hotV)tube(rubber,22,[[x,y,z],[x+side*55,y+20,z],[side*259,deck+39,z]])
      else tube(rubber,21,[[x,y,z],[x*.75,y+34,z],[side*64,plenumY-9,z],[0,plenumY,z]])
      disk(iron,x,y,z,26,12,'x')
    }
    if(hotV)for(const s of signs){
      disk(black,s*259,deck+39,0,42,crankEnd*2)
      box(accent,s*259,deck+79,0,11,6,crankEnd*1.8)
    }
  },true)
  const dualIntake=rig.spec.engine==='S58B30T0'&&inline&&turbos===2
  if(dualIntake)s58Intakes(rig)
  const feed=make('intake',ford?'Electronic throttle body':spec.detailed?'Air cleaner, MAF, intake boot and throttle body':dualIntake?'Electronic throttle':'Air cleaner and electronic throttle',[-.38,.21,-.24],true)
  const utility=utilityLayout[rig.id]
  const [ax,ay,az]=utility?local(utility.filter):spec.airbox??[inline?-208:-286,inline?deck+44:deck-78,-crankEnd+44]
  surface(feed,({box,disk,tube,sleeve})=>{
    if(!dualIntake&&!ford){
      box(black,ax,ay,az,108,94,149)
      box(rubber,ax,ay+19,az,113,8,155)
      for(let i=-4;i<=4;i++)box(iron,ax,ay+49,az+14*i,91,7,6)
    }
    const x=hotV?-259:plenumX,y=hotV?deck+39:plenumY
    if(spec.detailed&&!ford){
      box(iron,ax,ay+31,az-71,51,34,37)
      for(let j=0;j<7;j++)disk(iron,ax,ay,-crankEnd-7-j*9,30,4)
    }
    if(!boosted)tube(rubber,28,[[ax,ay,az],[ax,ay,-crankEnd-76],[x,y,-crankEnd-85],[x,y,-crankEnd-36]])
    for(const u of (hotV?[-259,259]:[x])){
      sleeve(cast,u,y,-crankEnd-23,36,29,49)
      disk(brass,u,y,-crankEnd-25,27,4,0)
      box(iron,u-39,y,-crankEnd-24,21,46,45)
    }
  })
  const outlets=mounts.exhaust.map(local)
  for(let i=0;i<branches;i++){
    const side=inline?1:i===0?1:-1
    const row=ports.filter(p=>inline?(branches===1||((p.z<0?0:1)===i)):p.side===side)
    const tx=inline?201:hotV?side*75:side*319
    const ty=inline?deck-63:hotV?deck+81:deck-105
    const tz=inline&&branches===2?(i?1:-1)*crankEnd*.49:0
    const label=branches===1?'':(i+1)+' '
    const outlet=outlets[i]??outlets[0]
    const collector=make('engine',rig.id==='mazda3hatch'?'4-2-1 stainless exhaust collector':label+'Exhaust collector',[side*.38,-.11,.18*(i?1:-1)])
    const turbo=boosted&&i<turbos
    const end=turbo?[tx,ty,tz+36]:[tx,ty,tz]
    surface(collector,({tube,disk})=>{
      if(rig.id==='mazda3hatch'){
        // Pair the outer and inner cylinders separately before the final collector.
        for(const {exhaust:[x,y,z],number} of row){
          const bank=number===1||number===4?-1:1
          disk(cast,x,y,z,21,14,'x')
          tube(0xbc9471,17,[[x,y,z],[x+65,y+17,z],[201+bank*31,y-21,z*.85],[261,ty,bank*66]])
        }
        for(const bank of [-1,1])tube(0xa78165,21,[[261,ty,bank*66],[287,ty-57,bank*66],[266,ty-93,94],[235,ty-108,172]])
        tube(0xb8a18c,29,[[235,ty-108,172],[235,ty-146,231],outlet])
        disk(silver,...outlet,33,12)
        return
      }
      for(const {exhaust:[x,y,z]} of row){
        tube(0xa67554,17,[[x,y,z],[x+side*(hotV?-35:47),y+12,z],[tx,ty+42,tz+z*.54],end])
        disk(cast,x,y,z,21,14,'x')
      }
      if(ford&&spec.transverse){
        tube(iron,27,[end,[tx,ty,tz+84],[262,ty-23,85],[299,26,32],
          [outlet[0]-24,outlet[1]+21,outlet[2]],outlet])
        disk(silver,...outlet,33,12,'x')
      }else if(!inline&&turbos===1&&i===1){
        tube(iron,25,[end,[tx,ty,crankEnd+68],[0,ty,crankEnd+78],[-tx,ty,crankEnd+68],[-tx,ty,36]])
      }else{
        tube(iron,27,[end,[tx,ty,tz+114],[outlet[0],outlet[1]+47,outlet[2]-51],outlet])
        disk(silver,...outlet,33,12)
      }
    })
    if(!turbo)continue
    turbocharger(rig,label,side,tx,ty,tz)
    if(spec.detailed)surface(make('boost','Compressor bypass valve and return hose',[.38,.37,-.29]),({disk,tube})=>{
      disk(cast,tx+50,ty,tz-36,28,29)
      tube(rubber,11,[[tx+50,ty,tz-36],[tx+52,ty+42,tz-72],[tx,ty,tz-64]])
    })
    if(utility){
      utilityIntake(rig,tx,ty,tz,plenumX,plenumY)
      continue
    }
    const lines=make('boost',ford?'Front air-to-air intercooler':label+'Compressor inlet and charge cooler',[side*.16,.35,-.26],true)
    surface(lines,({box,tube})=>{
      const x=hotV?side*259:plenumX,y=hotV?deck+39:plenumY
      const z=-crankEnd-77
      if(!dualIntake&&!ford)tube(rubber,24,[[ax,ay,az],[ax,ay+38,z+5],[0,ty+78,z],[tx,ty,z+5],[tx,ty,tz-64]])
      if(spec.frontIntercooler&&spec.detailed){
        const coolerY=spec.coolerY??spec.origin[1]+.015
        const port=s=>local([spec.coolerX,coolerY,s*.308])
        const mid=local([spec.coolerX,coolerY,0])
        const [cx,cy,cz]=mid
        box(cast,cx,cy,cz,...(spec.transverse?[54,149,620]:[620,149,54]))
        for(let n=-6;n<=6;n++)box(iron,cx-(spec.transverse?28:0),cy+n*10,cz-(spec.transverse?0:28),...(spec.transverse?[4,3,602]:[602,3,4]))
        if(ford)return // Contoured pipes are separate assemblies in fordEngineBay.
      const hot=port(-1),cold=port(1)
        const bend=(p,h)=>[p[0]+(spec.transverse?135:0),p[1]+h,p[2]+(spec.transverse?0:135)]
        tube(rubber,26,[[tx+50,ty,tz-36],[tx+92,ty+54,z],[0,ty+83,z-71],bend(hot,90),hot])
        tube(iron,26,[cold,bend(cold,75),[x-97,y+53,z+140],[x,y,z],[x,y,-crankEnd-38]])
        return
      }
      if(spec.frontIntercooler)return
      const ix=(tx+x)/2
      tube(iron,23,[[tx+50,ty,tz-36],[tx+67,ty+73,tz-36],[tx,ty+75,z],[ix,y,z]])
      box(cast,ix,y,z,148,83,56)
      for(let q=-4;q<=4;q++)box(iron,ix,y+q*8,z-30,129,3,6)
      tube(rubber,24,[[ix,y,z],[x,y,z],[x,y,-crankEnd-38]])
    })
  }
}

export function turbocharger({id,spec,make,moving,surface},label,side,tx,ty,tz){
  const boost=(n,o,h)=>joint(make('boost',label+n,o,h),tx,ty,tz)
  const body=boost((spec.twinScroll?'Twin-scroll ':'')+'Turbocharger housings',[side*.38,.25,.23],true)
  surface(body,({sleeve,tube,disk,box})=>{
    for(const s of signs){
      const color=s>0?0x90644f:steel
      const scroll=Array.from({length:14},(_,j)=>{
        const t=j*TAU/13,r=38+j*1.5
        return [r*cos(t),r*sin(t),s*36]
      })
      tube(color,15,scroll)
      sleeve(color,0,0,s*36,45,31,36)
      sleeve(color,0,0,s*64,34,28,29)
    }
    if(spec.engine==='S58B30T0'){
      // Retaining bands, compressor fasteners and actuator linkage.
      for(const s of signs)sleeve(steel,0,0,s*17,46,40,5)
      for(let j=0;j<6;j++){
        const a=TAU*j/6
        disk(silver,39*cos(a),39*sin(a),-56,4,7,'z',6)
      }
      disk(steel,54,23,0,16,56)
      disk(black,54,23,-29,13,6)
      disk(brass,54,23,39,4,26)
      box(iron,46,23,51,22,7,5)
    }
    disk(iron,0,0,0,26,32)
    disk(cast,side*53,-19,0,19,51)
    box(brass,side*53,-19,42,6,5,51)
    if(spec.twinScroll){
      sleeve(iron,0,0,36,58,32,4)
      for(const s of signs)sleeve(0xab785b,0,0,36+s*12,52,32,19)
    }
  })
  const shaft=boost('Turbine, shaft and compressor',[side*.26,.19,-.19])
  surface(shaft,({disk,box})=>{
    disk(silver,0,0,0,7,113)
    for(const s of signs){
      disk(s>0?bronze:silver,0,0,s*36,12,32)
      for(let j=0;j<11;j++){
        const a=TAU*j/11
        box(s>0?bronze:steel,19*cos(a),19*sin(a),s*36,22,4,21,a+s*.42)
      }
      disk(brass,0,0,s*55,8,9,'z',6)
    }
  })
  moving.push(({theta})=>{shaft.rotation.z=theta*4.3})
}

// BMW ST1916 S63TU4, sections 5.5, 6 and 10.1.
// https://bmwtechinfo.bmwgroup.com/tech_training_manual/ST1916%20S63TU4%20Engine.pdf
// On this hot V the four runners per turbo cross between banks. Each scroll
// pairs cylinders 360 crank degrees apart, so a turbine sees a pulse every
// 180 degrees. Amber represents that firing sequence, not gas temperature.
// S68 also crosses banks. Individual duct bends and heat shields are schematic.
// https://newsroom.bmwgroup.com/americas/the-2024-bmw-x5-and-x6
function crossBankInduction(rig,ports){
  const {make,moving,surface,spec,local,mounts,crankEnd,deck}=rig
  const ty=deck+90, tz=-6
  const byNumber=new Map(ports.map(p=>[p.number,p]))
  for(let i=0;i<2;i++){
    const s=i===0?1:-1,tx=s*76
    const label='Turbo '+(i+1)+' '
    const bank=i===0?'Right ':'Left '
    turbocharger(rig,label,s,tx,ty,tz)
    for(let j=0;j<2;j++){
      const index=i+2*j
      const pair=[spec.firing[index],spec.firing[index+4]]
      const lane=j?1:-1
      const name=label+'scroll '+(j?'B':'A')+' - cylinders '+pair.join(' and ')
      const runner=make('boost',name,[s*.15,.19,lane*.18])
      const merge=[s*48,ty-114,j?112:-68]
      surface(runner,({disk,tube})=>{
        for(const number of pair){
          const {exhaust:[x,y,z],side}=byNumber.get(number)
          const bend=side===s?ty-68:ty-138
          tube(0x986c51,15,[[x,y,z],[side*92,y-16,z],[side*75,bend,z*.8],merge])
          disk(steel,x,y,z,20,11,'x')
        }
        const a=tz+36+lane*12
        tube(bronze,18,[merge,[s*65,ty-99,(merge[2]+a)/2],[s*76,ty-75,a],[tx,ty-47,a]])
        disk(iron,tx,ty-66,a,21,7,0)
      })
      const mesh=runner.children[0]
      const finish=mesh.material=mesh.material.clone()
      finish.emissive.setHex(0xf25817)
      moving.push(({theta,running,spread})=>{
        const pulse=Math.max(0,cos(theta-index*PI/2-1.45*PI))
        finish.emissiveIntensity=running?.75*pulse**6*(1-spread):0
      })
    }
    const outlet=local(mounts.exhaust[i])
    surface(make('engine',bank+'exhaust collector and downpipe',[s*.28,-.13,.37]),({tube,disk})=>{
      tube(iron,29,[[tx,ty,tz+70],[tx,ty,148],[s*112,ty-22,223],
        [s*186,ty-102,274],[outlet[0],outlet[1]+83,outlet[2]],outlet])
      disk(cast,tx,ty,136,40,77)
      for(const z of [96,113,156,176])disk(steel,tx,ty,z,43,6)
      disk(silver,...outlet,35,12,0)
    })
    surface(make('boost',label+'electric wastegate and linkage',[s*.39,.32,.04]),({disk,box})=>{
      const x=tx+s*64
      box(black,x,ty+22,3,35,39,66)
      box(iron,x,ty+22,-13,40,43,7)
      box(rubber,x,ty+22,-39,23,17,23)
      disk(steel,x,ty+22,61,4,56)
      box(brass,x-s*15,ty+15,86,36,8,6,s*.46)
      disk(cast,x-s*30,ty+8,86,9,10)
    })
    const feed=make('intake',bank+'air filter and compressor duct',[s*.46,.13,-.32],true)
    surface(feed,({tube,box,disk})=>{
      const x=s*349,z=-crankEnd-48
      box(black,x,213,z,127,111,155)
      box(rubber,x,248,z,134,6,162)
      for(let j=-4;j<=4;j++)box(iron,x,270,z+15*j,114,7,6)
      tube(black,31,[[x,217,z],[s*263,213,z-63],[s*112,229,z-68],[tx,ty,z-33],[tx,ty,tz-70]])
      for(let j=0;j<6;j++)disk(rubber,tx,ty,-114-8*j,34,3)
    },true)
    surface(make('boost',bank+'liquid charge cooler and outlet',[s*.26,.45,-.21]),({box,tube,disk})=>{
      const x=s*194,z=-crankEnd-27
      tube(cast,24,[[tx+s*45,ty+24,tz-36],[s*139,ty+49,-74],[x,ty+44,-148],[x,337,z]])
      box(cast,x,327,z,144,94,136)
      for(let k=-4;k<=4;k++)box(iron,x,374,z+13*k,132,6,6)
      for(const q of signs){
        box(rubber,x,327,z+69*q,149,97,9)
        disk(silver,x+q*64,378,z+66*q,6,8,0,6)
      }
      tube(rubber,27,[[x,327,z-59],[s*279,304,z-67],[s*331,221,z-61],[s*331,189,z-15]])
      tube(0x4c606e,9,[[x+s*52,292,z],[s*253,252,z-46],[s*192,172,z-44],[s*126,152,z-26]])
    })
    surface(make('intake',bank+'throttle and outboard plenum',[s*.48,.24,.15],true),({tube,disk,sleeve,box})=>{
      const x=s*331
      disk(black,x,189,0,45,2*crankEnd)
      sleeve(steel,x,189,-crankEnd-27,39,30,56)
      disk(brass,x,189,-crankEnd-27,29,3,0)
      box(iron,x+s*42,189,-crankEnd-27,22,52,47)
      for(const port of ports.filter(p=>p.side===s)){
        const [,y,z]=port.inlet
        tube(rubber,23,[port.inlet,[s*291,y+6,z],[s*322,y+18,z],[x,189,z]])
        disk(cast,...port.inlet,26,12,'x')
      }
    })
  }
  surface(make('boost','Charge cooler pressure balance pipe',[0,.52,-.35]),({tube,disk})=>{
    const z=-crankEnd-27
    tube(iron,16,[[-132,329,z],[-78,366,z],[78,366,z],[132,329,z]])
    for(const side of signs)disk(silver,side*46,370,z,19,8,'x')
  })
  surface(make('engine','Valley heat shield and insulated V8 cover',[0,.68,.15],true),({box,disk})=>{
    box(iron,0,ty+66,10,309,6,306)
    box(black,0,ty+74,10,312,15,313)
    box(rubber,0,ty+82,15,174,7,268)
    for(const s of signs){
      for(let i=0;i<4;i++)box(cast,s*(100+i*12),ty+83,8,4,5,237)
      for(const t of signs)disk(steel,s*144,ty+84,10+t*143,6,6,0,6)
    }
    for(const [i,color] of [0x53a8db,0x2351a0,red].entries())box(color,-12+i*12,ty+86,-70,9,4,46)
  },true)
  const pickup=make('engine','Front scavenge and rear oil pickup',[0,-.24,.11])
  surface(pickup,({disk,tube})=>{
    for(const s of signs)disk(iron,0,-141,s*128,29,12,0)
    tube(brass,8,[[0,-136,-129],[31,-117,-116],[31,-118,102],[0,-136,128]])
  })
  for(const s of signs){
    const pump=joint(pickup,s*17,-111,-141)
    surface(pump,({gear})=>gear(steel,0,17,12))
    moving.push(({theta})=>{pump.rotation.z=s*theta})
  }
}

// Sectioned gearbox. A fixed demonstration gear illustrates meshing and
// counter-rotation. Gear count describes the unit, not a simulated shift map.
function transmissionRig({spec,s63,crossBank,surface,make,moving,crankEnd,transverse,output,transmission,gears,electric}){
  const [x,y,z]=output
  const start=crankEnd+17, stop=transverse?crankEnd+321:z
  const face=start+(electric||spec.bellhousingMotor?88:0)
  const first=face+76,last=stop-41
  const auto=transmission==='automatic',dual=transmission==='dct'
  const label=gears+'-speed '+(dual?'dual-clutch':transmission)
  const gear=(name,offset,housing)=>make('gearbox',name,offset,housing)
  const shell=gear(label+' case and bellhousing',[.24,.12,.62],true)
  surface(shell,({disk,circle,box})=>{
    disk(cast,0,0,start,143,21)
    circle(steel,0,0,start,134,9,9,29,17)
    disk(iron,0,0,face+33,121,66)
    disk(cast,0,0,(first+last)/2,90,last-first+32)
    disk(iron,0,0,last+19,62,45)
    for(const s of signs)for(let i=-3;i<=3;i++)
      box(steel,s*83,i*12,(first+last)/2,14,5,last-first+16)
    if(!auto)disk(cast,103,0,(first+last)/2,69,last-first+25)
  })
  const clutch=gear(electric==='phev'?'Engine disconnect clutch':auto?'Torque converter and lock-up clutch':dual?'Concentric odd and even clutches':
    'Flywheel, friction disc and diaphragm spring',[-.26,.14,.22])
  surface(clutch,({disk,circle,sleeve})=>{
    disk(steel,0,0,face+10,108,12)
    if(auto && electric!=='phev'){
      sleeve(cast,0,0,face+34,106,96,46)
      circle(brass,0,0,face+26,66,59,6,15,23)
    }else{
      for(let i=0;i<(dual?8:3);i++)disk(i%2?bronze:steel,0,0,face+19+4*i,90,4)
      if(dual)for(let i=0;i<5;i++)sleeve(i%2?iron:bronze,0,0,face+19+6*i,105,93,6)
      circle(iron,0,0,face+53,61,62,8,5,18)
    }
    circle(silver,0,0,face+3,96,10,10,5,12)
  })
  const input=gear(label+' input shaft',[0,.25,.31])
  surface(input,({disk,circle})=>{
    disk(steel,0,0,(face+last)/2,16,last-face+23)
    if(auto){
      disk(iron,0,0,face+57,92,6)
      circle(silver,0,0,face+46,65,57,5,17,23)
    }
  })
  moving.push(({theta,shaft,operation})=>{
    // With the truck's K0 open the motor still drives the whole converter.
    // Use a coupled transmission section for a consistent teaching ratio.
    const coupled=operation&&spec.bellhousingMotor
    clutch.rotation.z=coupled?shaft:theta
    input.rotation.z=coupled||electric==='phev'?shaft:theta*(auto?.92:1)
  })
  if(auto){
    // The F90 uses the four planetary sets and five shift elements of the ZF 8HP.
    // https://www.zf.com/products/en/cars/products_64238.html
    const stages=spec.gearbox==='A750F'?3:crossBank || gears===8 || electric==='phev'?4:Math.min(4,Math.ceil(gears/3))
    for(let j=0;j<stages;j++){
      const at=first+(last-first)*(j+.5)/stages
      const stage=gear('Planetary gearset '+(j+1),[(j%2-.5)*.48,-.27,.09+j*.16])
      const sun=joint(stage,0,0,at)
      const carrier=joint(stage,0,0,at)
      surface(stage,({sleeve})=>sleeve(iron,0,0,at,84,74,18))
      surface(sun,({gear})=>gear(brass,0,26,20,11))
      surface(carrier,({disk,beam})=>{
        for(let i=0;i<3;i++){
          const a=i*TAU/3,u=50*cos(a),v=50*sin(a)
          beam(cast,-10,[0,0],[u,v],14,5)
          disk(iron,u,v,0,7,27)
        }
        disk(cast,0,0,-10,23,6)
      })
      moving.push(()=>{
        sun.rotation.z=input.rotation.z/(1+.25*j)
        carrier.rotation.z=sun.rotation.z*20/76
      })
      for(let i=0;i<3;i++){
        const a=i*TAU/3
        const planet=joint(carrier,50*cos(a),50*sin(a))
        surface(planet,({gear})=>gear(steel,0,24,18,11))
        moving.push(()=>{planet.rotation.z=-(sun.rotation.z-carrier.rotation.z)*20/18})
      }
    }
    const packs=gear('Hydraulic shift valves and friction packs',[.04,-.36,.34])
    surface(packs,({box,disk,sleeve})=>{
      box(cast,0,-95,(first+last)/2,132,29,last-first)
      for(let j=0;j<stages+(s63?1:0);j++){
        const at=first+(last-first)*j/stages
        const brake=s63&&j<2
        for(let i=0;i<4;i++)sleeve(i%2?bronze:steel,0,0,at+3*i-5,brake?87:75,54,3)
        disk(iron,48,-93,at,10,74,'x')
        disk(brass,85,-93,at,9,12,'x')
      }
    })
  }else{
    const cluster=joint(gear('Countershaft and driven gears',[.33,-.23,.41]),103)
    surface(cluster,({disk})=>disk(iron,0,0,(first+last)/2,12,last-first+23))
    surface(gear('Selector forks and synchronizer sleeves',[-.24,-.21,.34]),({disk,sleeve,box})=>{
      disk(steel,41,75,(first+last)/2,7,last-first+28)
      for(let i=1;i<gears;i+=2){
        const at=first+(last-first)*i/gears
        sleeve(brass,0,0,at,33,17,9)
        box(cast,25,51,at,12,63,7,-.45)
      }
    })
    moving.push(()=>{cluster.rotation.z=-input.rotation.z})
    for(let j=0;j<gears;j++){
      const at=first+(last-first)*(j+.5)/gears
      const teeth=13+Math.round(15*j/Math.max(gears-1,1)),r=teeth*103/42
      const pin=joint(input,0,0,at)
      surface(pin,({gear})=>gear(j%2?steel:cast,0,r,teeth,11))
      surface(cluster,({gear})=>gear(steel,at,103-r,42-teeth,11))
      moving.push(()=>{pin.rotation.z=input.rotation.z*((42-teeth)/teeth-1)})
    }
  }
  if(transverse){
    const diff=joint(gear('Front differential and output stubs',[.38,-.18,.17]),x,y,z)
    surface(diff,({disk,gear,circle})=>{
      gear(steel,0,74,44,19)
      disk(iron,0,0,0,19,300)
      disk(cast,0,0,0,55,89)
      for(const s of signs){
        disk(steel,0,0,s*133,29,34)
        circle(silver,0,0,s*44,42,9,9,11,10)
      }
    })
    surface(shell,({disk,beam})=>{
      disk(cast,x,y,z,86,120)
      beam(cast,z,[0,0],[x,y],114,111)
    })
    const distance=Math.hypot(x,y),r=(distance-74)/3
    const middle=joint(gear('Final reduction idler',[.31,-.11,.29]),x*2*r/distance,y*2*r/distance,z)
    surface(middle,({gear})=>gear(brass,0,r,Math.round(r*.6),14))
    surface(input,({gear})=>gear(steel,z,r,Math.round(r*.6),14))
    moving.push(({drive})=>{diff.rotation.z=drive;middle.rotation.z=-drive*74/r})
  }else{
    const outputNode=gear('Output shaft and drive flange',[0,0,.78])
    const flange=joint(outputNode,x,y,z)
    surface(outputNode,({tube})=>tube(steel,20,[[0,0,z-65],[x/2,y/2,z-34],[x,y,z-8]]))
    surface(flange,({disk,circle})=>{
      disk(cast,0,0,-7,46,14)
      circle(silver,0,0,-7,35,10,10,17,6)
    })
    moving.push(({shaft})=>{flange.rotation.z=shaft})
  }
}

// P2 demonstration module. The storage pack stays in the chassis frame,
// independent of whether the crank is mounted transversely or longitudinally.
function electrification({mounts,surface,make,local,moving,crankEnd,transverse,electric}){
  const plug=electric==='phev', type=plug?'High-voltage':'48 V'
  const center=local(mounts.battery)
  const [cx,cy,cz]=center
  const depth=plug?910:318,width=plug?1030:231,height=plug?118:146
  const dx=transverse?depth:width,dz=transverse?width:depth,modules=plug?8:3
  const battery=(name,offset,housing)=>joint(make('battery',type+' '+name,offset,housing),...center)
  surface(battery('battery enclosure',[0,-.34,.11],true),({box,disk})=>{
    for(const s of plug && !transverse?signs:[0]) {
      const w=s?dx/2-191:dx,x=s*(dx-w)/2
      box(cast,x,0,0,w,height,dz)
      box(iron,x,height/2,0,w+11,8,dz+11)
      box(steel,x,height/2+6,0,w,7,dz)
    }
    for(const s of signs)for(let j=-3;j<=3;j++)
      disk(silver,s*(dx/2-13),height/2+12,j*dz*.15,6,6,0,6)
  })
  const pitch=(dz-20)/modules
  for(let i=0;i<modules;i++){
    const z=(i-(modules-1)/2)*pitch
    surface(battery('cell module '+(i+1),[0,.075,z*.00068]),({box})=>{
      for(const s of plug && !transverse?signs:[0]) {
        const w=s?dx/2-191:dx
        box(black,s*(dx-w)/2,-9,z,w-21,height-42,pitch-6)
      }
      const n=plug?18:6
      for(let k=0;k<n;k++){
        const x=(k-(n-1)/2)*(dx-36)/n
        if(plug && !transverse && Math.abs(x)<220)continue
        box(k%2?iron:cast,x,8,z,(dx-36)/n-3,height-47,pitch-11)
        box(k%2?copper:brass,x,height/2-12,z,(dx-36)/n,6,11)
      }
    })
  }
  const rotorZ=crankEnd+60
  const module=(label,offset,housing)=>joint(make('hybrid',label,offset,housing),0,0,rotorZ)
  const rotor=module(plug?'Traction motor rotor':'Starter-generator rotor',[.1,-.25,.16])
  surface(rotor,({disk,circle})=>{
    disk(steel,0,0,0,65,55)
    disk(iron,0,0,0,24,92)
    for(const s of signs){
      circle(s<0?blue:red,0,0,0,66,6,22,53,7,s*PI/14)
      circle(cast,0,0,s*29,47,13,18,6,14)
    }
  })
  // The motor turns faster than the transmission input. This illustrative
  // planetary reduction locks the sun and drives the carrier from the ring.
  if(plug) {
    const reducer=module('Motor reduction gear and carrier',[.212,.139,.244])
    const ring=joint(reducer,0,0,36),carrier=joint(reducer,0,0,36)
    surface(reducer,({gear})=>gear(brass,36,24,24,9))
    surface(ring,({sleeve})=>sleeve(steel,0,0,0,86,80,10))
    for(let i=0;i<4;i++){
      const a=i*PI/2,x=52*cos(a),y=52*sin(a)
      const planet=joint(carrier,x,y)
      surface(planet,({gear})=>gear(silver,0,28,28,9))
      surface(carrier,({beam})=>beam(iron,7,[0,0],[x,y],9,4))
      moving.push(({shaft})=>{planet.rotation.z=shaft*24/28})
    }
    moving.push(({shaft})=>{carrier.rotation.z=shaft;ring.rotation.z=shaft*1.3})
  }
  moving.push(({theta,shaft})=>{rotor.rotation.z=plug?shaft*1.3:theta})
  surface(module(type+' stator windings',[-.12,.28,.18]),({sleeve,circle})=>{
    sleeve(iron,0,0,0,108,92,61)
    circle(copper,0,0,0,83,19,15,73,27)
    for(const s of signs)circle(brass,0,0,s*36,85,21,16,6,27)
  })
  surface(module(type+' cooling jacket',[-.26,.12,.3],true),({disk,circle})=>{
    disk(cast,0,0,0,124,84)
    circle(steel,0,0,0,122,12,11,79,26)
  })
  const power=module(type+' inverter and power cables',[.12,.26,.31])
  let lead
  surface(power,({box,tube})=>{
    box(iron,0,184,67,183,78,160)
    for(let i=-5;i<=5;i++)box(steel,15*i,228,67,7,14,134)
    for(let j=-1;j<=1;j++)tube(orange,7,[[22*j,102,0],[22*j,127,9],[22*j,159,21]])
    const underHood=!plug && !transverse && cz<rotorZ+159
    const pack=transverse?[cx-dx/2,cy,cz-rotorZ]:[cx+(plug?259:0),cy,cz+(underHood?1:-1)*dz/2-rotorZ]
    for(const s of signs){
      const [x,y,z]=pack
      // Keep the mild hybrid leads outside the powertrain and land them on
      // the aft edge of the under-hood battery, clear of the cylinder bank.
      lead=underHood?[[94,186,92+s*16],[202,170,118+s*16],
        [x*.72,146,146+s*16],[x,y-56,115+s*16],[x,y,z+s*16]]
        :[[94,186,92+s*16],[161,120,126+s*16],
        [177,-98,169+s*16],[(177+x)/2,y+14,(z+169)/2+s*16],[x,y,z+s*16]]
      tube(plug?orange:rubber,10,lead)
    }
    box(orange,...pack,51,41,65)
  })
  // Use the cable's own spline in millimetres. Reversing its parameter
  // during regeneration keeps the pulses attached when the model rotates.
  if(plug || electric==='48v')batteryFlow(power,lead,moving,plug)
}

export function batteryFlow(power,lead,moving,plug,operationOnly=false){
  const path=new CatmullRomCurve3(lead.map(p=>new Vector3(...p)))
  // A screen-readable overlay keeps energy direction visible from both sides of the tunnel.
  const material=new MeshBasicMaterial({color:0xffab17,toneMapped:false,transparent:true,depthTest:false,depthWrite:false})
  const geometry=new SphereGeometry(28,10,8)
  const pulses=Array.from({length:4},()=>{
    const bead=new Mesh(geometry,material)
    bead.name='Energy pulse'
    bead.renderOrder=10
    power.add(bead)
    return bead
  })
  moving.push(({seconds,phase,spread,operation})=>{
    const reverse=phase==='regen'
    const active=reverse||phase==='combined'||phase==='ev'||phase==='awd'||phase==='pack'||(!plug&&phase==='hybrid')
    material.color.setHex(reverse?0x00b47e:0xffab17)
    for(const [i,bead] of pulses.entries()){
      bead.visible=active&&(!operationOnly||!!operation)&&(!operation||!spread)
      if(!bead.visible){bead.position.copy(path.points[0]);continue}
      const t=(i/pulses.length+seconds*.68)%1
      path.getPointAt(reverse?t:1-t,bead.position)
    }
  })
}
