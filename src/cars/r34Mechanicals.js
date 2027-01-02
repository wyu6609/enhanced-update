import {gtrBrakes} from './gtrBrakes.js'
import {bbsLM} from './gtrWheels.js'
import {joint} from './motorCore.js'
import {turbocharger} from './performanceMotor.js'
import {clutch,synchronizer} from './toyotaManual.js'
import {X,Y,Z,add,circle,rot} from './castings.js'

// BNR34 V-spec, Series 1. Dimensions, brakes, powertrain and gearing:
// https://uk.nissannews.com/en-GB/releases/nissan-skyline-gt-r-technical-specifications?lang=en-GB
// https://www.gtrusablog.com/2014/03/nissan-skyline-gt-r-transmissions-and.html
// Internal routing, packaging, tooth profiles and accessory proportions are
// engineering illustrations. Body axes in metres, crank-local geometry in mm.
const iron=0x49525a,alloy=0x9ca7ac,steel=0xc1c9ca,black=0x1c2227,rubber=0x31373c
const red=0xa71d25,bright=0xd83932,bronze=0xa66b46,gold=0xc99843,cream=0xdedbc6
const {sin,cos}=Math
const sides=[-1,1],finalDrive=3.545
const origin=[-1.308,.347,0],tire=.3266,axis=1.3325
const rear=2.3175,front=rear-4.6
const radiatorX=front+.298,intercoolerX=radiatorX-.117
const ratios=[3.827,2.36,1.685,1.312,1,.793]

export const r34Mechanicals={
  id:'r34',axis,front,rear,width:1.785,length:4.6,height:1.36,
  tire,tireRear:tire,trackFront:.74,trackRear:.745,
  floor:.247,base:-.85,clearance:.13,style:'coupe',drive:'awd',
  motor:{
    layout:'I6',engine:'RB26DETT',origin,bore:86,stroke:73.7,rod:121.5,spacing:96,
    compression:8.5,chamberHeight:73.7/7.5,portOnly:true,frontExhaust:true,
    turbos:2,frontIntercooler:true,coolerX:intercoolerX,accent:red,
    firing:[1,5,3,6,2,4],transmission:'manual',gears:6,ratios,finalDrive,
    wheelRate:1/finalDrive,exhaust:[[-.997,.233,.261],[-.928,.244,.201]],
    coolant:[[-1.673,.574,.081],[-1.668,.401,-.101]],
  },
  running:{
    rim:18,rimWidth:9,width:.245,spokes:10,pattern:'split',
    lugs:5,lugRadius:.05715,
    rotor:.162,rotorRear:.15,rotorThickness:.03,rotorRearThickness:.022,pistons:4,pistonsRear:2,ventedRear:true,caliper:0xac853e,
    frontSuspension:'multi',rearSuspension:'multi',rearSteer:true,hydraulic:true,
    rearSteerName:'Super HICAS electric rear steering actuator',tower:.703,
    tips:1,tip:[rear-.042,.269,.525],tipRadius:.053,
    groundClearance:.13,radiatorX,radiatorY:.445,radiatorWidth:.673,pinionTeeth:11,
  },
  design:{alloy:bbsLM,brakes:gtrBrakes,
    timing:{dual:true,phasers:{intake:'fixed pulley',exhaust:'fixed pulley'},
      covers:camCovers,drive:timingBelt,
      crank:({gear,crankEnd})=>gear(iron,-crankEnd-23,15,16,17),
      sprocket:({gear,crankEnd})=>gear(steel,-crankEnd-23,30,32,17)},
    plumbing:rb26Induction,transmission:getrag,transfer:attesa,steering:rightHandRack,
    auxiliaries:service,cooling:coolingPack,exhaust:exhaustLine,
  }
}

function camCovers({surface,head,row,deck,crankEnd:L}){
  const y=deck+116
  const coils=head('RB26 six ignition coils and plug boots',0,.408)
  surface(coils,({disk,box,tube})=>{
    for(const {z} of row){
      disk(black,0,y-39,z,11,69,0,12)
      disk(cream,0,y-78,z,7,25,0,8)
      box(iron,0,y-4,z,32,23,42)
      box(black,0,y+1,z+26,21,15,17)
      box(red,0,y+9,z+28,8,3,7)
    }
    tube(rubber,5,[[0,y+1,L+27],[14,y+1,L],[14,y+1,0],[14,y+1,-L+45]])
  },true)
  for(const side of sides){
    const cap=head((side>0?'Inlet':'Exhaust')+' red cam cover',0,.54,true)
    surface(cap,({box,disk,tube})=>{
      box(black,side*54,y-44,0,71,7,2*L)
      box(red,side*54,y-23,0,68,43,2*L)
      box(bright,side*54,y,0,56,8,2*L-13)
      for(const k of sides)box(red,side*54+k*19,y+4,0,5,4,2*L-29)
      for(const {z} of row)disk(steel,side*82,y-4,z,5,12,0,6)
      disk(alloy,side*53,y+10,104,12,18,0,12)
      if(side<0)tube(black,10,[[-53,y+12,104],[-37,y+36,104],[37,y+36,104],[53,y+12,104]])
      else{
        disk(black,53,y+12,-L+45,23,18,0)
        box(rubber,53,y+23,-L+45,12,7,40)
      }
    })
  }
  surface(head('RB26DETT centre ornament and timing cover',0,.683,true),({box,disk})=>{
    box(black,0,y+12,0,42,7,2*L-11)
    for(const k of sides)box(alloy,17*k,y+16,0,2,2,2*L-36)
    for(let j=0;j<9;j++)box(steel,0,y+16,-219+9*j,22,2,3)
    for(const z of [-108,16,206])disk(steel,0,y+16,z,4,4,0,6)
    box(red,0,y-29,-L-48,169,91,19)
    for(const k of sides){
      disk(red,k*38,y-35,-L-48,46,22)
      disk(iron,k*70,y-14,-L-61,5,7,'z',6)
    }
    disk(alloy,-33,y-35,-L-66,31,22)
    disk(iron,-33,y-35,-L-80,22,7)
    box(black,-68,y-35,-L-69,20,19,18)
  })
}

function timingBelt({unit,surface,deck,crankEnd}){
  const f=-crankEnd-23,h=deck+81
  surface(unit('RB26 timing belt, idler and tensioner',[0,.071,-.234]),({disk,beam})=>{
    beam(black,f,[-33,h+31],[33,h+31],4,18)
    for(const s of sides){
      const y=s<0?128:89
      disk(iron,s*55,y,f,19,20)
      disk(steel,s*55,y,f-12,10,6)
      disk(black,s*55,y,f-16,6,3,'z',6)
      const path=[[0,-16],[s*16,-7],[s*36,y],[s*64,h],[s*56,h+22],[s*33,h+31]]
      for(let i=1;i<path.length;i++)beam(black,f,path[i-1],path[i],5,18)
    }
  },true)
}

// Viewed from the front, vehicle right is engine-local +X. Parallel
// turbos share a charge cooler, not an exhaust manifold. Each turbine
// takes three cylinders. Pair the six butterflies on three bodies.
function rb26Induction(rig){
  const {make,surface,moving,journals,deck,mounts,local}=rig
  const y=deck+28,ty=deck-69,ic=local([intercoolerX,.337,0]),f=ic[2]
  const inlet=(n,o,h)=>make('intake',n,o,h)
  surface(inlet('RB26 six inlet runners and balance tube',[.24,.23,-.11]),({disk,sleeve,box})=>{
    for(const {z} of journals){
      sleeve(alloy,107,y,z,28,21,53,'x')
      box(steel,85,y,z,9,53,66)
      disk(iron,121,y-27,z,6,22,0,8)
    }
    disk(iron,120,y-39,0,7,501)
  })
  for(let i=0;i<3;i++){
    const z=journals[2*i].z+48
    surface(inlet('Throttle pair '+(i+1)+' and linkage',[.29,.345,(i-1)*.211]),({sleeve,box,disk})=>{
      disk(steel,159,y,z,3.5,192)
      for(const s of sides){
        sleeve(iron,159,y,z+s*48,29,23,53,'x')
        disk(gold,159,y,z+s*48,22,2,'x')
        disk(steel,159,y,z+s*48,3,44)
        for(const k of sides)box(steel,159,y+24*k,z+s*48,51,8,50)
      }
      disk(bronze,159,y,z,13,16)
      box(gold,159,y+15,z,6,37,8)
      disk(black,159,y+31,z,4,20)
    })
  }
  surface(inlet('RB26 cast intake plenum and trumpets',[.49,.158,.08],true),({disk,box,sleeve})=>{
    for(const {z} of journals)sleeve(alloy,211,y,z,26,22,57,'x')
    disk(iron,261,y,0,58,555)
    box(iron,244,y,0,55,93,552)
    for(const x of [237,254,271,288])box(alloy,x,y+58-(x-261)**2*.009,0,5,6,511)
    for(const s of sides)disk(alloy,261,y,s*276,52,8)
    sleeve(steel,261,y,-308,39,33,65)
  })
  const tx=-213
  for(const i of [0,1]){
    const z=i?144:-144,tag=i?'Rear ':'Front ',spread=i?.21:-.21
    const offsetMake=(system,name,[x,y,d],housing)=>{
      const label=/turbocharger housings/i.test(name)?name+' and exhaust collector flange':name
      return make(system,label,[x,y,d+spread],housing)
    }
    turbocharger({...rig,make:offsetMake},tag,-1,tx,ty,z)
    surface(make('boost',tag+'exhaust collector, cylinders '+(i?'4 to 6':'1 to 3'),[-.234,.096,spread]),({box,tube,disk})=>{
      for(const port of journals.slice(i*3,i*3+3)){
        box(iron,-85,y,port.z,9,58,67)
        tube(bronze,19,[[-86,y,port.z],[-125,y-4,port.z],[-163,y-31,z+36+(port.z-z)*.48],[tx,ty+49,z+36]])
      }
      box(iron,tx,ty+55,z+36,70,12,61)
      for(const k of sides)disk(steel,tx+26*k,ty+57,z+58,5,22,0,6)
    })
    const out=local(mounts.exhaust[i])
    surface(make('boost',tag+'exhaust collector outlet and oil return',[-.33,-.124,spread]),({tube,disk})=>{
      tube(iron,28,[[tx,ty,z+71],[tx,ty-8,z+113],[out[0],-31,z+156],out])
      disk(steel,tx,ty,z+82,37,8)
      tube(bronze,8,[[tx,ty-12,z],[tx+22,ty-67,z],[-136,-34,z],[-93,-96,z]])
      tube(gold,4,[[-81,y-16,z-41],[-147,y-37,z-35],[tx+8,ty+42,z],[tx,ty+14,z]])
    })
  }
  surface(inlet('Air filter, twin airflow meters and compressor inlets',[-.53,.34,-.31],true),({box,disk,tube})=>{
    box(black,-377,147,-408,193,149,184)
    box(iron,-377,167,-408,198,8,189)
    for(let i=0;i<9;i++)box(rubber,-456+i*20,224,-408,9,9,146)
    for(const i of [0,1]){
      const x=-333-i*83,z=(i?144:-144)-73
      disk(rubber,x,153,-280,36,78)
      for(const d of [-311,-246])disk(alloy,x,153,d,39,6)
      box(iron,x,196,-274,42,27,42)
      box(black,x+24,197,-274,23,16,22)
      tube(black,29,[[x,153,-242],[x,112,-197+i*206],[-296,ty,z-32],[tx,ty,z]])
    }
  },true)
  surface(make('boost','Parallel compressor outlets and Y-pipe',[-.49,.14,-.203]),({tube,disk})=>{
    for(const z of [-144,144]){
      tube(alloy,24,[[tx,ty+48,z-36],[-253,ty+91,z-36],[-331,ty+99,z-67],[-298,ty+98,-222]])
      disk(iron,-331,ty+99,z-67,27,10)
    }
    tube(iron,32,[[-298,ty+98,-222],[-268,213,-351],[-269,64,-487],[-425,12,-622],[-426,ic[1],f],[-347,ic[1],f]])
  })
  surface(make('boost','Front-mount air-to-air intercooler',[-.14,.072,-.48]),({box,disk})=>{
    box(iron,0,ic[1],f,602,260,68)
    for(let i=0;i<22;i++)box(alloy,0,ic[1]-121+i*11.5,f-35,604,4,4)
    for(const s of sides){
      box(alloy,329*s,ic[1],f,57,267,72)
      disk(steel,366*s,ic[1],f,36,35,'x')
      disk(black,385*s,ic[1],f,37,10,'x')
    }
  })
  surface(inlet('Intercooler outlet, charge hose and clamps',[.4,.085,-.49]),({tube,disk})=>{
    tube(alloy,33,[[362,ic[1],f],[432,ic[1],f],[438,3,-641],[423,123,-519],[316,y,-437],[261,y,-393],[261,y,-334]])
    disk(black,261,y,-353,37,52)
    for(const z of [-372,-335])disk(steel,261,y,z,39,6)
  })
}

// FS6R93A. The input and output are coaxial in direct fifth. Other
// forward stations use two meshes and reverse adds an idler. Pitch radii
// reproduce the listed ratios without guessing OEM tooth counts.
function getrag(rig){
  const {make,surface,moving,crankEnd,output}=rig,part=make.bind(null,'gearbox')
  const start=crankEnd+121,end=output[2],span=98,step=.65
  const slots=[5,6,4,3,2,1,0],at=i=>start+i*54
  const last=at(6)+34
  clutch(rig,part,true,'Getrag flywheel and starter ring gear')
  surface(part('Getrag FS6R93A six-speed case and bellhousing',[.46,.34,-.28],true),({sleeve,disk,box,circle})=>{
    sleeve(alloy,0,0,crankEnd+54,139,127,104)
    circle(iron,0,0,crankEnd+15,137,11,9,29,13)
    for(const h of [0,-span]){
      const L=last-start+24
      disk(alloy,0,h,last-L/2,79,L)
      circle(steel,0,h,last-L/2,79,5,9,L-9,10)
      for(const k of [start-21,at(3)-27,last])disk(iron,0,h,k,83,8)
    }
    disk(alloy,0,0,(end+last)/2,56,end-last)
    box(iron,0,79,at(3),81,24,326)
    disk(steel,0,107,at(5),19,45,0)
    box(black,0,138,at(5),48,23,47)
  })
  const input=part('Getrag 6-speed manual input shaft',[.17,.033,-.16])
  const counter=joint(part('Constant mesh countershaft',[.04,-.212,.038]),0,-span)
  const out=part('Output shaft and transfer flange',[.061,.014,.46])
  const r=span*step/(1+step)
  surface(input,({disk,gear,circle})=>{
    disk(steel,0,0,start-46,15,112)
    circle(iron,0,0,start-88,15,4,3,29,14)
    gear(steel,start,r,24,15)
  })
  surface(counter,({disk,gear,circle})=>{
    disk(iron,0,0,(last+start-21)/2,14,last-start+21)
    gear(alloy,start,span-r,37,15)
    for(const z of [start-14,last-14])circle(gold,0,0,z,19,5,5,11,12)
  })
  surface(out,({disk,circle})=>{
    disk(iron,0,0,(start+11+end)/2,14,end-start-11)
    disk(alloy,0,0,end-9,49,18)
    circle(steel,0,0,end-8,37,9,9,22,6)
  })
  moving.push(({theta,shaft})=>{
    input.rotation.z=theta
    counter.rotation.z=-step*theta
    out.rotation.z=shaft
  })
  for(let i=1;i<slots.length;i++){
    const n=slots[i],ratio=n?ratios[n-1]:3.28,pitch=n?span:.8*span
    const u=pitch/(1+ratio*step),v=pitch-u
    const holder=part(n?'Gear '+n+' and needle bearing':'Reverse gear and idler',[-.135,.129,i*.109-.053])
    const fixed=joint(holder,0,-span,at(i)),free=joint(holder,0,0,at(i))
    surface(fixed,({gear})=>gear(alloy,0,u,Math.round(u*.62),15))
    surface(free,({gear,circle})=>{
      gear(steel,0,v,Math.round(v*.62),15)
      circle(gold,0,0,0,17,4,4,23,11)
    })
    if(!n){
      const R=23,h=((v+R)**2+span**2-(u+R)**2)/(2*span)
      const idle=joint(holder,Math.sqrt((v+R)**2-h*h),-h,at(i))
      surface(idle,({gear})=>gear(gold,0,R,14,15))
      moving.push(({theta})=>{idle.rotation.z=theta*step*u/R})
    }
    moving.push(({theta})=>{
      fixed.rotation.z=-theta*step
      free.rotation.z=(n?1:-1)*theta/ratio
    })
  }
  for(let i=0;i<slots.length;i+=2){
    const pair=slots.slice(i,i+2)
    synchronizer(rig,part,pair[0]?pair.join('-'):'Reverse',[0,0],at(i+.5),
      [.08,.218,.024+.081*i],[1,pair.length===2?1:0],s=>s.shaft,pair,5)
  }
}

// https://www.gtrusablog.com/2018/06/transfer-case-internal-parts-r32-r33.html
// https://www.gtrusablog.com/2013/04/r34-gt-r-attesa-ets-pro-hydraulic.html
function attesa({item},pivot,speed){
  const pack=item('ATTESA E-TS Pro transfer clutch and rear through-shaft','drive',[.123,-.172,.189],{pivot,dir:X,speed})
  pack.disk(iron,pivot,X,.025,.20,18)
  for(let i=0;i<15;i++)pack.disk(i%2?bronze:alloy,add(pivot,X,i*.006-.027),X,i%2?.063:.068,.0046,18)
  pack.disk(gold,add(pivot,X,.074),X,.07,.014,20)
  const chain=item('ATTESA silent chain and two guide rails','drive',[-.117,.159,.387])
  for(const s of sides){
    const p=add(add(pivot,X,-.057),Y,s*.05)
    chain.disk(iron,add(p,Z,.08),Z,.008,.167,8)
    for(let i=0;i<=13;i++)chain.disk(alloy,add(p,Z,.0123*i),X,.005,.031,8)
  }
  for(const k of [0,1]){
    const p=add(pivot,Z,k*.16),sprocket=item('ATTESA '+(k?'front take-off':'input')+' sprocket','drive',
      [.15,.062,k?.355:.077],{pivot:p,dir:X,speed})
    const center=add(p,X,-.057)
    sprocket.disk(steel,center,X,.045,.024,20)
    circle(20,a=>sprocket.box(iron,add(add(center,Y,.046*cos(a)),Z,.046*sin(a)),[.023,.01,.009],0,rot(X,a)))
    if(k)sprocket.disk(iron,p,X,.023,.175,14)
  }
  const ram=item('ATTESA transfer piston and hydraulic actuator','drive',[.279,.18,.038])
  ram.disk(alloy,add(pivot,X,.08),X,.071,.012,20)
  ram.disk(iron,add(add(pivot,X,.103),Y,.052),X,.027,.045)
}

function rightHandRack({item,base,floor},{x,radius:y,z,width}){
  const rack=item('Hydraulic steering rack and tie rods','suspension',[.084,.07,-.314])
  const column=item('Right-hand steering intermediate shaft and universal joints','suspension',[-.039,.212,-.477])
  const mid=[x+.182,y+.043,0],pin=[x+.201,y+.106,-.295],joint=[base-.068,floor+.216,-.345]
  rack.disk(alloy,mid,Z,.028,.76)
  rack.disk(iron,mid,Z,.034,.37)
  rack.rod(iron,add(mid,Z,-.286),pin,.023)
  for(const s of sides){
    const inner=add(mid,Z,s*.35),outer=[x+.083,y+.016,s*(z-width/2-.038)]
    rack.rod(steel,inner,outer,.013)
    rack.rod(iron,outer,[x,y,outer[2]],.02)
    for(let j=0;j<8;j++)rack.disk(black,add(add(inner,Z,s*(.012+j*.011)),X,-j*.005),Z,.031-j*.0018,.009)
    rack.path(steel,[add(mid,Z,s*.166),[x+.212,y+.086,s*.14],[x+.205,y+.114,-.182],pin],.004)
  }
  column.rod(steel,pin,joint,.016)
  for(const p of [joint,pin]){
    column.disk(iron,p,Y,.019,.052)
    column.disk(steel,p,Z,.014,.058)
  }
}

function coolingPack({item,low,motor,running}){
  const {radiatorX:x,radiatorY:y,radiatorWidth:w}=running
  const core=item('Radiator and pressure cap','cooling',[-.436,.161,0])
  const ac=item('Air conditioning condenser and receiver','cooling',[-.579,-.095,.085])
  for(const [part,dx,tint] of [[core,0,alloy],[ac,-.046,iron]]){
    part.box(black,[x+dx,y,0],[.025,.365,w])
    const n=low?16:30
    for(let i=0;i<n;i++)part.box(tint,[x+dx-.015,y-.176+.352*i/(n-1),0],[.006,.004,w])
    for(const s of sides){
      part.box(iron,[x+dx,y+.187*s,0],[.033,.012,w+.041])
      part.box(rubber,[x+dx,y,s*(w/2+.014)],[.039,.377,.033])
    }
  }
  core.disk(steel,[x,y+.208,.29],Y,.026,.025)
  core.disk(gold,[x,y+.222,.29],Y,.019,.004)
  ac.disk(alloy,[x-.047,y,.387],Y,.023,.226)
  const hose=item('Upper and lower radiator hoses and thermostat','cooling',[-.155,.149,-.282])
  for(const s of sides){
    const end=motor.coolant[s>0?0:1],start=[x+.013,y+s*.14,s*.348]
    hose.path(black,[start,add(start,X,.081),[x+.206,end[1],s*.252],add(end,X,-.059),end],.016,18,9)
    for(const point of [start,end])hose.disk(steel,point,X,.019,.015)
  }
  hose.disk(iron,motor.coolant[1],X,.034,.047)
  const center=[x+.112,y,0]
  const shroud=item('RB26 fan shroud and viscous coupling','cooling',[-.206,.242,0])
  shroud.lathe(black,center,X,[[.172,-.081],[.181,-.081],[.181,.019],[.172,.019],[.172,-.081]],36)
  shroud.disk(alloy,add(center,X,.041),X,.047,.05,22)
  shroud.rod(iron,center,[origin[0]-.352,y,0],.017)
  for(const s of sides)for(const k of sides)shroud.bar(black,[x+.022,y+.175*s,.31*k],[x+.046,y+.109*s,.141*k],.021,.028)
  const fan=item('Belt-driven viscous cooling fan','cooling',[-.269,-.201,.224],{pivot:center,dir:X,speed:finalDrive})
  fan.userData.radiatorFan=true
  fan.disk(cream,center,X,.055,.038,18)
  circle(7,a=>{
    const p=(r,t)=>add(add(center,Y,r*cos(t)),Z,r*sin(t))
    fan.bar(cream,p(.05,a),p(.158,a+.246),.02,.046)
  })
}

function service({item,axis,tireRear,motor,running}){
  const diff=[axis,tireRear,0],out=add(motor.output,X,.086)
  const lock=item('V-spec rear active limited-slip clutch pack','drive',[.212,.27,-.184],{pivot:diff,dir:Z})
  for(let i=0;i<11;i++)lock.disk(i%2?bronze:alloy,add(diff,Z,-.035-i*.006),Z,.063,.004,18)
  const ecu=item('ATTESA E-TS Pro hydraulic pump, valves and accumulator','drive',[.334,.212,-.403])
  const valve=[axis+.236,.388,-.303]
  ecu.box(alloy,valve,[.105,.086,.114],.008)
  ecu.disk(iron,add(valve,X,.103),X,.042,.119,20)
  ecu.disk(black,add(valve,Y,.086),Y,.036,.094,18)
  for(const s of sides){
    const p=add(valve,Z,s*.039)
    ecu.disk(gold,add(p,Y,.055),Y,.012,.033,8)
    ecu.disk(iron,add(p,X,-.062),X,.019,.038)
  }
  ecu.path(iron,[valve,[axis+.085,.453,-.275],[axis,.439,-.167],add(diff,Z,-.096)],.006)
  ecu.path(steel,[valve,[axis+.056,.37,-.38],[axis-.321,.25,-.197],[.346,.248,-.149],
    [out[0]+.23,.314,-.139],add(add(out,X,.103),Y,.052)],.005,30)
  const sump=item('RB26 cast sump to front final drive carrier','drive',[-.198,-.182,.225])
  const front=[-axis,tire,.16]
  sump.disk(alloy,add(front,Z,-.081),Z,.062,.05,16)
  sump.box(iron,[-axis,.265,.093],[.172,.074,.065],.009)
  for(let j=0;j<5;j++)sump.box(alloy,[-axis-.076+j*.038,.265,.101],[.006,.092,.069])
  const brace=item('Front strut tower brace and end plates','frame',[-.178,.385,.092])
  for(const s of sides){
    const mount=[-axis+.045,running.tower+.018,s*.535]
    brace.disk(iron,mount,Y,.062,.009,18)
    circle(3,a=>brace.disk(steel,add(add(mount,X,.042*cos(a)),Z,.042*sin(a)),Y,.006,.017,6))
    brace.bar(alloy,mount,[-1.225,.737,s*.318],.029,.022)
  }
  brace.box(alloy,[-1.225,.737,0],[.031,.022,.642])
  const fuse=item('Engine bay fuse block and harness','frame',[-.226,.251,.324])
  fuse.box(black,[-1.053,.567,.407],[.184,.104,.121],.009)
  fuse.box(rubber,[-1.053,.625,.407],[.189,.016,.125],.004)
  fuse.path(black,[[-1.05,.529,.411],[-.957,.49,.449],[-.86,.473,.514],[-.752,.392,.534]],.01)
  const services=item('Coolant expansion tank and washer filler','cooling',[-.346,.284,.31])
  for(const s of sides){
    const pos=[-1.837,.491,s*.485]
    services.box(cream,pos,[.132,.177,.087],.019)
    services.disk(cream,add(pos,Y,.102),Y,.021,.039)
    services.disk(s<0?0x366a95:black,add(pos,Y,.126),Y,.026,.011)
  }
  services.path(black,[[-1.837,.563,.485],[-1.903,.601,.472],[-1.952,.636,.373],[radiatorX,.651,.29]],.006)
  const battery=item('Boot-mounted 12 V battery, terminals and hold-down','frame',[.354,.328,-.345])
  battery.box(black,[1.455,.539,-.295],[.171,.186,.241],.012)
  battery.box(iron,[1.455,.639,-.295],[.17,.015,.242])
  battery.box(alloy,[1.455,.652,-.295],[.185,.008,.019])
  for(const s of sides){
    battery.disk(alloy,[1.419,.656,-.295+s*.087],Y,.012,.025,10)
    battery.box(s>0?red:rubber,[1.419,.669,-.295+s*.087],[.04,.019,.039],.004)
  }
  beltDrive(item)
}

function beltDrive(item){
  const front=origin[0]-.36
  const mount=item('Alternator, power steering pump and air-conditioning compressor','engine',[-.378,.088,-.241])
  const belt=item('RB26 accessory belts and pulley flanges','engine',[-.512,.033,-.063])
  for(const [dy,z,r,label] of [[.116,-.171,.029,'Alternator'],[.155,.138,.049,'Power steering'],[-.045,.173,.055,'Air conditioning'],[.098,0,.048,'Water pump']]){
    const p=[front,origin[1]+dy,z],origin2=[front,origin[1],0]
    mount.disk(iron,add(p,X,.079),X,r+.016,.112,16)
    mount.disk(alloy,add(p,X,.021),X,r+.017,.017,18)
    for(let i=0;i<5;i++)mount.disk(alloy,add(p,X,.041+i*.019),X,r+.019,.007,18)
    const pulley=item(label+' pulley','engine',[-.462,dy,z*1.8],{pivot:p,dir:X,speed:finalDrive*.062/r})
    pulley.disk(rubber,p,X,r,.021,20)
    pulley.disk(steel,add(p,X,-.014),X,.012,.012,6)
    circle(5,a=>pulley.disk(iron,add(add(add(p,X,-.011),Y,r*.61*cos(a)),Z,r*.61*sin(a)),X,r*.157,.006,8))
    const L=Math.hypot(dy,z)
    for(const s of sides){
      const edge=(center,d)=>add(add(center,Y,s*z*d/L),Z,-s*dy*d/L)
      belt.bar(black,edge(origin2,.062),edge(p,r),.012,.006)
    }
  }
}

function exhaustLine({item,motor,running}){
  const join=[-.665,.214,.196]
  for(const [index,port] of motor.exhaust.entries()){
    const branch=item((index?'Rear':'Front')+' turbine downpipe and oxygen sensor','exhaust',[-.161,-.136,.192+index*.219])
    branch.path(bronze,[port,add(port,X,.078),[-.764,.217,.224-index*.052],join],.027,13,10)
    branch.disk(steel,port,X,.035,.012)
    branch.disk(iron,add(port,X,.066),Y,.009,.093,6)
  }
  const cat=item('Twin-pipe collector and catalytic converter','exhaust',[-.07,-.153,.336])
  cat.rod(iron,join,[-.56,.211,.145],.035)
  cat.rod(alloy,[-.56,.211,.145],[-.502,.211,.145],.035,.057)
  cat.disk(steel,[-.391,.211,.145],X,.057,.222,20)
  cat.rod(alloy,[-.28,.211,.145],[-.222,.211,.145],.057,.035)
  for(const x of [-.49,-.291])cat.disk(iron,[x,.211,.145],X,.06,.01,20)
  const pipe=item('Centre pipe and resonator','exhaust',[.062,-.167,.334])
  pipe.disk(alloy,[.363,.211,.145],X,.035,1.17,16)
  pipe.disk(steel,[.419,.211,.145],X,.056,.367,20)
  for(const x of [.241,.597])pipe.disk(iron,[x,.211,.145],X,.059,.012,20)
  const [x,y,z]=running.tip
  pipe.path(alloy,[[.946,.211,.145],[1.114,.198,.283],[1.457,.196,.367],[1.613,.239,z],[x-.569,y,z]],.035,21,10)
  const muffler=item('BNR34 rear silencer and isolators','exhaust',[.303,-.105,.271])
  muffler.disk(iron,[x-.364,y,z],X,.105,.419,24)
  for(const dx of [-.56,-.162]){
    muffler.disk(steel,[x+dx,y,z],X,.108,.013,24)
    muffler.path(iron,[[x+dx,y,z+.09],[x+dx,y+.066,z+.117],[x+dx,y+.109,z+.121]],.008)
    muffler.disk(black,[x+dx,y+.119,z+.121],X,.021,.025)
  }
  const tip=item('Exhaust outlet trim','exhaust',[.499,-.025,.221])
  tip.lathe(steel,[x,y,z],X,[[.041,-.161],[.053,-.111],[.053,0],[.049,0],[.049,-.111],[.037,-.161]],26)
  tip.disk(black,[x-.073,y,z],X,.049,.006,22)
}
