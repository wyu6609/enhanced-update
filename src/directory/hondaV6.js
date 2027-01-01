import {ExtrudeGeometry, Shape, TorusGeometry} from 'three'
import {X,Y,Z,add,axis,circle,lerp,rot} from '../cars/castings.js'

// The two J-series installations already have their own cylinder heads,
// manifold, lower intake, battery, radiator and transmission. The service
// hardware below picks up their existing ports in vehicle coordinates.
const rubber=0x1c2024,plastic=0x30363d,rib=0x515861,iron=0x616972,cast=0x9ca7b0
const alloy=0xc2cbd0,brass=0xc19858,orange=0xee741a,poly=0xd4d9ce,blue=0x267dc3
const sides=[-1,1]

function line(part,color,points,r){
  part.path(color,points,r)
  for(const k of [0,points.length-1]){
    const a=points[k],b=points[k? k-1 : 1]
    part.disk(alloy,lerp(a,b,.16),axis(a,b),r+.003,.014)
  }
}

function mould(part,color,pos,outline,height,bevel=.007){
  const face=new Shape()
  outline.forEach(([x,z],i)=>i?face.lineTo(x,-z):face.moveTo(x,-z))
  face.closePath()
  part.put(new ExtrudeGeometry(face,{depth:height,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2}),
    color,pos,rot(X,-Math.PI/2))
}

// Raised lettering, scaled to each mould, follows the cover when separated.
function lettering(part,p,color){
  const letters=[
    [[0,0,0,1],[.8,0,.8,1],[0,.5,.8,.5]],
    [[0,.2,0,.8],[0,.8,.15,1],[.15,1,.65,1],[.65,1,.8,.8],[.8,.8,.8,.2],
      [.8,.2,.65,0],[.65,0,.15,0],[.15,0,0,.2]],
    [[0,0,0,1],[0,1,.8,0],[.8,0,.8,1]],
    [[0,0,0,1],[0,1,.56,1],[.56,1,.8,.75],[.8,.75,.8,.25],[.8,.25,.56,0],[.56,0,0,0]],
    [[0,0,.37,1],[.37,1,.51,1],[.51,1,.89,0],[.18,.36,.71,.36]]
  ]
  letters.forEach((strokes,i)=>{
    const pt=(u,v)=>[p[0]+.029*(v-.5),p[1],p[2]+.036*(u-.4+(i-2)*1.15)]
    for(const [a,b,c,d] of strokes)part.rod(color,pt(a,b),pt(c,d),.0035,.0035,6)
  })
}

function induction(c,pilot){
  const [x,,z]=c.motor.origin,rx=c.running.radiatorX
  if(pilot){
    // The YG2 cleaner has a detachable centre panel with four spring clips.
    const lid=c.item('Air cleaner clips and Honda moulding','intake',[-.119,.541,.075],{housing:true})
    lid.box(plastic,[x-.014,1.081,z],[.196,.008,.294],.004)
    lettering(lid,[x-.016,1.085,z],0xa1a6a9)
    for(const s of sides){
      lid.box(rubber,[x+.05,1.086,z+s*.098],[.014,.005,.051],.002)
      for(const k of [-.087,.075]){
        lid.box(rib,[x+k,1.056,z+s*.193],[.031,.04,.012],.004)
        lid.box(iron,[x+k,1.076,z+s*.168],[.019,.008,.055],.002)
      }
    }
    const pipe=c.item('Fresh air funnel and resonator neck','intake',[-.483,.319,.396])
    const bell=[x-.381,.975,z+.453]
    pipe.box(plastic,[bell[0],.938,bell[2]],[.123,.086,.147],.019)
    pipe.lathe(plastic,bell,Y,[[.053,-.009],[.058,.028],[.069,.045],[.075,.048],
      [.076,.056],[.068,.057],[.052,.045],[.041,.02],[.041,-.009]],28)
    pipe.disk(0x0f1114,add(bell,Y,.007),Y,.051,.002,26)
    mould(pipe,plastic,[x,.989,z],[[-.498,.19],[-.468,.171],[-.368,.218],[-.335,.294],
      [-.323,.413],[-.43,.42],[-.451,.323],[-.498,.315]],.034)
    pipe.box(rubber,[x-.507,1.004,z+.249],[.006,.026,.109],.002)
    for(let i=0;i<5;i++)pipe.box(rib,[x-.462+.016*i,1.03,z+.27+i*.012],[.005,.004,.091])
    const silencer=c.item('Intake silencer service lid','intake',[.095,.446,.402])
    silencer.box(rubber,[x+.022,.996,z+.421],[.145,.012,.153],.006)
    for(let i=-2;i<=2;i++)silencer.box(rib,[x+.022+i*.025,1.004,z+.421],[.005,.005,.126])
  }else{
    // YF8: the SOHC engine has a separate sculpted acoustic cover. Leave
    // clearance for the front bank oil filler and the electronic throttle.
    const cover=c.item('3.5 i-VTEC acoustic engine cover','engine',[.027,.601,-.128],{housing:true})
    const shape=[[-.218,-.061],[-.185,-.067],[-.146,-.058],[-.107,-.08],[-.104,-.142],
      [-.157,-.154],[-.162,-.198],[-.115,-.231],[.109,-.231],[.157,-.194],
      [.173,-.09],[.151,.163],[.086,.2],[.044,.203],[.01,.158],[-.087,.145],[-.206,.086]]
    mould(cover,0x767d81,[x,1.007,z],shape,.025,.01)
    mould(cover,0x93999b,[x,1.043,z],[[-.056,-.192],[.101,-.19],[.138,-.138],
      [.132,.119],[.092,.16],[.033,.148],[-.021,.104],[-.069,-.121]],.009)
    lettering(cover,[x+.05,1.059,z-.026],0x3e4449)
    for(let i=0;i<3;i++){
      const a=z-.052+.044*i
      cover.bar(iron,[x-.135,1.044,a],[x-.049,1.044,a+.054],.01,.012)
    }
    for(const s of sides){
      cover.disk(rubber,[x+.11*s,.974,z+.072],Y,.018,.056)
      cover.bar(rubber,[x+.11*s,.954,z+.072],[x+.115*s,.903,z+.04],.02,.019)
    }
    const pipe=c.item('Ribbed air inlet duct and silencer','intake',[-.427,.347,.456])
    const end=[x-.406,.857,z+.459]
    pipe.path(rubber,[end,add(end,X,.062),[rx+.196,.968,.363],[rx+.18,1.035,.379]],.038)
    mould(pipe,iron,[rx,1.048,.371],[[-.02,-.153],[.111,-.167],[.194,-.101],
      [.225,.035],[.199,.083],[.081,.078],[.047,.012],[-.016,-.008]],.031,.008)
    for(let i=0;i<3;i++){
      pipe.box(rib,[rx+.105+.035*i,1.09,.31+.04*i],[.018,.013,.121],.006,rot(Y,-.51))
    }
    pipe.box(rubber,[rx-.028,1.064,.296],[.007,.027,.121],.003)
  }
  const meter=c.item('Mass air sensor and throttle connectors','intake',[.098,.382,.264])
  const p=pilot?[x,.975,z+.275]:[x+.049,.95,z+.331]
  meter.disk(iron,p,Z,.039,.018,24)
  meter.box(plastic,add(p,Y,.045),[.05,.028,.04],.004)
  meter.box(rubber,add(add(p,Y,.045),X,.03),[.022,.023,.027],.003)
  for(const s of sides)meter.disk(alloy,add(add(add(p,Y,.06),Z,.013*s),X,-.012),Y,.003,.004,6)
  line(meter,rubber,[add(add(p,Y,.045),X,.04),add(add(p,X,.079),Y,.039),
    [x+.097,.978,z+.208],[x+.048,pilot?.978:.95,z+.182]],.005)
}

// Pass above the alternator and below the A/C pulley respectively.
export function passportCoolantPath(start,mount,hot){
  return hot ? [start,add(start,X,.061),[-2.018,.865,-.41],[-1.942,.813,-.371],
    [-1.893,.779,-.335],mount] : [start,add(start,X,.056),[-2.015,.569,-.418],
    [-1.969,.573,-.377],[-1.929,.576,-.265],[-1.779,.574,-.271],mount]
}

// The Pilot has a driven accessory train in pilotRunning. Fit the missing
// Passport compressor, alternator and auto-tensioner to its crank nose.
function passportBelt(c){
  const [x,y,z]=c.motor.origin,plane=z-.217
  const belt=c.item('Accessory belt and automatic tensioner','engine',[-.042,.014,-.481])
  const a=[x-.223,y+.108,plane],b=[x-.195,y+.017,plane],crank=[x,y,plane]
  const idler=[x-.102,y+.069,plane]
  const wheels=[[crank,.062],[b,.042],[a,.027],[idler,.033]]
  // External common tangent at each transition along the clockwise belt.
  const tangent=wheels.map(([p,r],i)=>{
    const [q,s]=wheels[(i+1)%wheels.length]
    const dx=q[0]-p[0],dy=q[1]-p[1]
    return Math.atan2(dy,dx)+Math.acos((r-s)/Math.hypot(dx,dy))
  })
  const path=[]
  for(const [i,[p,r]] of wheels.entries()){
    if(i){ // The first pulley is part of the forged crankshaft.
      const wheel=c.item(['Compressor pulley','Alternator pulley','Accessory tensioner pulley'][i-1],
        'engine',[.05-i*.072,.122,-.55],{pivot:p,dir:Z,speed:.062/r})
      wheel.disk(iron,p,Z,r,.021,28)
      wheel.disk(rubber,add(p,Z,-.011),Z,r*.82,.005,24)
      wheel.disk(alloy,add(p,Z,-.015),Z,r*.43,.009,16)
      wheel.disk(iron,add(p,Z,-.021),Z,.009,.006,6)
    }
    const start=tangent.at(i-1),end=tangent[i]-(tangent[i]>start?2*Math.PI:0)
    for(let j=0;j<=12;j++){
      const t=start+(end-start)*j/12
      path.push([p[0]+(r+.002)*Math.cos(t),p[1]+(r+.002)*Math.sin(t),plane])
    }
  }
  path.push(path[0])
  for(let i=1;i<path.length;i++)belt.bar(rubber,path[i-1],path[i],.005,.02)
  belt.bar(cast,add(idler,Z,.016),[x-.055,y+.063,z-.205],.027,.015)
  belt.disk(iron,[x-.055,y+.063,z-.205],Z,.027,.009)
  const ac=c.item('Air conditioning compressor and clutch','cooling',[-.31,-.135,-.336])
  const gen=c.item('Alternator and rectifier','engine',[-.26,.198,-.354])
  for(const [part,p,r] of [[ac,b,.042],[gen,a,.038]]){
    part.disk(cast,add(p,Z,-.075),Z,r,.102,24)
    for(const d of [-.119,-.031]){
      part.disk(alloy,add(p,Z,d),Z,r+.003,.012,24)
      circle(4,t=>part.disk(iron,add(add(add(p,X,r*.89*Math.cos(t)),Y,r*.89*Math.sin(t)),Z,d-.006),Z,.005,.009,6))
    }
    part.disk(iron,add(p,Z,-.015),Z,.017,.027)
    part.bar(cast,add(p,Z,-.02),[x-.154,p[1]-.02,z-.204],.03,.02)
  }
  circle(14,t=>{
    const p=add(add(add(a,X,.031*Math.cos(t)),Y,.031*Math.sin(t)),Z,-.126)
    gen.box(rubber,p,[.018,.009,.004],.002,rot(Z,t))
    gen.box(0xb86e3d,add(p,Z,-.002),[.011,.005,.003],0,rot(Z,t))
  })
  gen.disk(iron,add(a,Z,-.129),Z,.017,.006,18)
  return add(b,Z,-.114)
}

function injection(c,pilot){
  const [x,,z]=c.motor.origin
  const fuel=c.item('High-pressure fuel pump and rail crossover','intake',[.236,.299,.168])
  const p=[x+.169,pilot?.899:.866,z+.194]
  fuel.disk(cast,add(p,Z,-.019),Z,.041,.026,16)
  fuel.disk(iron,p,Z,.029,.037,20)
  fuel.disk(alloy,add(p,Z,.02),Z,.022,.012,16)
  fuel.disk(brass,add(p,Y,.029),Y,.015,.027,6)
  fuel.box(rubber,add(p,X,.035),[.039,.031,.029],.004)
  for(const s of sides)fuel.disk(alloy,add(add(p,X,.032*s),Z,-.005),Z,.005,.013,6)
  const inlet=[x+.095,p[1]-.021,z+.217]
  line(fuel,alloy,[add(p,Z,.024),add(p,Z,.052),add(inlet,Z,.021),inlet],.005)
  for(const s of sides){
    const rail=[x+s*(pilot?.077:.089),pilot?.922:.894,z+.155]
    const bend=add(rail,Z,.031)
    line(fuel,alloy,[rail,bend,[bend[0],inlet[1],bend[2]+.01],inlet],.005)
    fuel.disk(brass,add(rail,Z,.01),Z,.01,.013,6)
  }
  fuel.disk(iron,inlet,Z,.012,.031)
  line(fuel,rubber,[add(p,Y,.04),add(add(p,Y,.06),Z,.02),[x+.295,.871,.135],
    [x+.375,.864,.207],[-.885,.847,.225]],.007)

  const loom=c.item('Six coil connectors and engine wiring harness','engine',[.16,.399,-.297])
  const reach=pilot?.185:.226,high=pilot?.928:.864
  for(const s of sides){
    const spine=[x+s*(reach+.026),high+.043,z]
    const ends=[add(spine,Z,-.14),add(spine,Z,.14)]
    loom.rod(rubber,...ends,.009)
    for(const n of [-1,0,1]){
      const q=[x+s*reach,high,z+n*.099-s*.012]
      loom.box(plastic,add(q,Y,.01),[.022,.021,.022],.002)
      loom.box(0xad4936,add(q,Y,.021),[.014,.004,.012])
      loom.path(rubber,[add(q,Y,.017),add(add(q,Y,.036),X,s*.002),[spine[0],spine[1],q[2]]],.005)
      loom.disk(rib,[spine[0],spine[1],q[2]+.014],Z,.011,.01)
    }
    const lead=s<0&&pilot?[[x-.229,1.058,.071],[x-.206,1.076,.211]]:
      [[x+s*.251,.987,.156],[x+s*.206,1.017,.219]]
    loom.path(rubber,[ends[1],...lead,[x+.108,1.016,.32],[x+.195,.965,.331]],.009)
  }
  const dip=c.item('Oil level dipstick and guide tube','engine',[-.246,.332,-.162])
  const handle=[x-.275,1.013,z-.097]
  dip.path(iron,[[x-.095,.544,z-.091],[x-.237,.586,z-.09],[x-.275,.743,z-.088],
    [x-.275,.897,z-.097],add(handle,Y,-.027)],.006)
  dip.disk(orange,add(handle,Y,-.024),Y,.011,.025)
  dip.put(new TorusGeometry(.015,.005,7,18),orange,handle,rot(Y,Math.PI/2))
}

function supply(c,pilot){
  const [x,y,z]=c.motor.origin
  const starter=c.item('Starter motor and engagement solenoid','engine',[-.089,-.085,.357])
  const p=[x-.111,y+.153,z+.227]
  starter.disk(rubber,p,Z,.036,.1,18)
  for(const s of sides)starter.disk(cast,add(p,Z,.046*s),Z,.039,.016,18)
  starter.disk(iron,add(p,Y,.049),Z,.019,.069,16)
  starter.disk(cast,add(p,Z,-.06),Z,.027,.024,12)
  starter.disk(brass,add(add(p,Y,.049),Z,.038),Z,.008,.014,6)
  const loom=c.item('Starter cable and battery ground strap','engine',[-.353,.157,.411])
  const plus=pilot?[-2.021,.753,.277]:[-2,.777,.305]
  const minus=add(plus,Z,pilot?-.128:-.124)
  line(loom,0x8c3a33,[plus,add(plus,Y,.038),add(add(plus,Y,.053),X,.137),
    add(add(p,Y,.071),Z,.046),add(add(p,Y,.049),Z,.042)],.007)
  line(loom,rubber,[minus,add(minus,Y,.046),[x-.307,.804,.103],[x-.169,.803,.081],
    [x-.135,y+.153,z+.227]],.009)
  const pcm=c.item('Powertrain control module and connectors','engine',[.261,.289,.457])
  const body=[x+.263,.965,.375]
  pcm.box(iron,add(body,Y,-.033),[.159,.013,.207],.006)
  pcm.box(cast,body,[.139,.067,.199],.01)
  for(let i=-6;i<=6;i++)pcm.box(alloy,add(add(body,Y,.036),Z,.013*i),[.113,.009,.005])
  for(const s of sides){
    const a=add(add(body,X,-.073),Z,s*.044)
    pcm.box(plastic,a,[.041,.042,.067],.004)
    pcm.box(rib,add(a,Y,.022),[.031,.007,.051],.002)
    pcm.path(rubber,[a,add(a,X,-.041),add(add(a,X,-.056),Y,.041),[x+.265,1,.347]],.009)
    pcm.bar(iron,add(add(body,Z,.073*s),Y,-.039),[-.899,.889,.375+s*.073],.026,.009)
  }
}

function climate(c,pilot){
  const [x,,z]=c.motor.origin,rx=c.running.radiatorX
  const pump=pilot?[x-.173,.607,-.394]:passportBelt(c)
  const ac=c.item('Condenser pipes and A/C suction hose','cooling',[-.213,.347,-.506])
  const outlet=[rx-.044,.72,pilot?-.37:-.416]
  const valve=[-.965,.999,-.343]
  ac.box(cast,valve,[.053,.056,.061],.007)
  ac.box(rubber,add(valve,X,.03),[.021,.065,.079],.005)
  line(ac,rubber,[add(pump,Y,.016),add(add(pump,Y,.034),Z,-.064),[x-.151,.831,-.488],
    [x-.067,.977,-.461],[x+.121,1.017,-.438],[x+.274,1.037,-.419],
    add(add(valve,X,-.11),Y,.011),add(valve,Y,.011)],.012)
  line(ac,alloy,[add(pump,Y,-.017),add(add(pump,X,-.055),Z,-.022),
    [x-.269,.654,-.465],[rx+.037,.635,-.491],[rx-.043,.662,-.465],outlet],.008)
  line(ac,alloy,[add(outlet,Y,.143),[rx-.042,.897,-.49],[rx+.037,.944,-.49],
    [x-.146,.968,-.509],[x+.023,1.018,-.487],[x+.243,1.049,-.468],
    add(add(valve,X,-.142),Y,-.015),add(valve,Y,-.015)],.006)
  for(const p of [[x+.12,1.018,-.438],[x+.025,1.018,-.487]]){
    ac.disk(alloy,p,X,.016,.057,14)
    ac.disk(alloy,add(p,Y,.014),Y,.009,.035)
    ac.disk(rubber,add(p,Y,.034),Y,.012,.014,12)
  }
  const hot=c.item('Heater core hoses and firewall fittings','cooling',[.304,.257,-.22])
  for(const s of sides){
    const end=[-.941,.906,-.13+s*.025]
    const start=[x+.237,.844,z+.037*s]
    hot.disk(brass,end,X,.015,.089)
    hot.disk(rubber,add(end,X,.031),X,.022,.017,16)
    line(hot,rubber,[start,add(start,X,.062),[x+.311,.922,-.129+s*.028],
      add(end,X,-.089),add(end,X,-.036)],.012)
  }
}

function tanks(c,pilot){
  const rx=c.running.radiatorX
  const tank=c.item('Coolant reserve tank and overflow return','cooling',[-.45,.259,.537])
  const p=[rx+.233,.851,.496]
  tank.box(poly,p,[.143,.162,.103],.023)
  tank.box(0x769ebc,add(p,Y,-.035),[.145,.082,.105],.019)
  tank.box(0xb7c5c9,add(p,Y,.007),[.151,.009,.111],.004)
  tank.disk(poly,add(p,Y,.091),Y,.023,.036)
  tank.disk(rubber,add(p,Y,.11),Y,.028,.015,20)
  tank.bar(iron,add(p,Z,.051),add(p,Z,.205),.02,.008)
  const cap=[rx,pilot?.997:1.042,c.running.radiatorWidth*.505]
  line(tank,rubber,[cap,add(add(cap,X,.049),Y,-.011),[rx+.093,.966,.489],add(p,Y,.107)],.005)
  const washer=c.item('Washer reservoir, pump and filler neck','frame',[-.139,.292,-.585])
  const base=pilot?[-1.629,.876,-.623]:[-2.001,.808,-.606]
  const lid=pilot?[-1.487,1.075,-.554]:[-2.076,1.051,-.592]
  washer.box(poly,base,[.129,.153,.094],.026)
  washer.bar(rib,add(base,Z,-.039),add(base,Z,-.079),.057,.017)
  washer.disk(plastic,add(add(base,X,.066),Y,-.029),Y,.018,.077)
  washer.path(poly,[add(base,Y,.051),add(base,Y,.109),add(lid,Y,-.06),lid],.023,16,12)
  washer.disk(blue,lid,Y,.038,.015,24)
  washer.box(blue,add(lid,X,-.037),[.025,.011,.019],.004)
  washer.path(0x9ed0e2,[add(add(lid,Z,-.016),Y,.009),add(add(lid,X,-.009),Y,.009),
    add(add(lid,Z,.016),Y,.009)],.002)
  washer.path(rubber,[add(add(base,X,.066),Y,.008),add(add(base,X,.071),Y,.045),
    [-1.679,.985,-.692],[-1.321,1.063,-.677],[-1.202,1.159,-.649]],.004)
}

function panels(c,pilot){
  const rx=c.running.radiatorX
  const nose=c.item('Radiator air guide and latch surround','frame',[-.621,.357,-.039])
  const h=pilot?1.053:1.044
  // The forward shelf turns down over the fan stay between the snorkel
  // and the passenger-side hose. Slots leave the radiator outlets clear.
  const flange=pilot?.196:.167
  nose.box(plastic,[rx+.053,h-.011,-.136],[flange,.023,.405],.011)
  nose.box(rubber,[rx+flange*.5+.046,h-.025,-.136],[.015,.041,.385],.006)
  for(let i=-2;i<=2;i++)nose.box(rib,[rx+.078,h+.001,-.135+i*.066],[.082,.007,.009],.003)
  // Notch the inboard edge for the radiator cap and the cold air inlet.
  mould(nose,plastic,[rx,h,0],[[-.077,-.548],[.044,-.546],[.064,-.451],
    [.066,.046],[.006,.095],[-.04,.114],[-.04,.48],[.039,.5],[.039,.544],[-.077,.544]],.009,.004)
  nose.box(rubber,[rx-.024,h+.014,0],[.076,.011,.113],.005)
  nose.box(iron,[rx-.024,h+.022,0],[.052,.008,.082],.004)
  nose.box(rubber,[rx-.024,h+.026,0],[.027,.004,.053],.002)
  for(const s of sides){
    nose.disk(alloy,[rx-.024,h+.029,.033*s],Y,.005,.006,6)
    for(let i=0;i<4;i++)nose.disk(rubber,[rx-.057,h+.015,(.133+i*.126)*s],Y,.009,.006,12)
    nose.box(rubber,[rx-.007,h-.063,.533*s],[.06,.137,.037],.007)
    const skirt=c.item((s>0?'Left':'Right')+' strut dome and fender apron','frame',[.095,.291,s*.645])
    const u=-c.axis+.045,v=(pilot?.647:.632)*s,lower=pilot?.851:.885
    const top=[u,1.013,v]
    skirt.rod(plastic,[u,lower,v],top,.108,.089,24)
    skirt.disk(iron,top,Y,.09,.016,24)
    skirt.disk(rubber,add(top,Y,.011),Y,.054,.021,24)
    skirt.disk(cast,add(top,Y,.024),Y,.023,.009,16)
    skirt.disk(rubber,add(top,Y,.032),Y,.014,.012,12)
    circle(3,t=>skirt.disk(alloy,[u+.071*Math.cos(t),1.025,v+.071*Math.sin(t)],Y,.008,.012,6))
    skirt.box(plastic,[(rx+u)/2,.877,s*.708],[u-rx+.073,.246,.03],.009)
    skirt.box(rubber,[(rx+u)/2,1.012,s*.709],[u-rx+.055,.026,.07],.008)
    const shelf=p=>p.map(([u,v])=>[u,v*s])
    // Folded wheelhouse closeouts leave the washer neck free at the
    // front on the Passport and next to the cowl on the Pilot.
    const front=s<0&&!pilot?.149:.013
    const back=u-rx-(s<0&&pilot?.299:.098)
    mould(skirt,plastic,[rx,.967,0],shelf([[front,.549],[front+.067,.529],
      [back-.077,.537],[back,.577],[back,.69],[front,.69]]),.017)
    for(let i=0;i<4;i++){
      const k=rx+front+.046+i*(back-front-.085)/3
      skirt.box(rib,[k,.991,.616*s],[.012,.011,.114],.004)
    }
    if(s>0){
      // Inboard pressing above the transmission mount and below the PCM.
      skirt.box(rubber,[u-.268,.86,.483],[.297,.124,.129],.022)
      skirt.box(plastic,[u-.268,.931,.483],[.307,.021,.132],.009)
      for(const k of [-.37,-.199])skirt.bar(iron,[u+k,.829,.527],[u+k,.819,.703],.036,.025)
      for(const k of [-.37,-.199])skirt.disk(alloy,[u+k,.946,.49],Y,.009,.014,6)
    }
    for(let i=0;i<5;i++){
      const point=[rx+.1+i*.143,1.028,s*.706]
      skirt.disk(iron,point,Y,.01,.008,12)
      skirt.bar(rib,add(point,Y,-.021),add(add(point,Y,-.19),Z,-.032*s),.021,.012)
    }
  }
  const rear=c.item('Cowl seal and harness supports','frame',[.233,.433,.11])
  rear.box(plastic,[-1.092,1.128,0],[.272,.019,1.279],.006)
  rear.box(plastic,[-1.261,1.119,0],[.093,.058,1.378],.016)
  rear.rod(rubber,[-1.299,1.143,-.687],[-1.299,1.143,.687],.013)
  rear.rod(rubber,[-1.302,1.091,-.626],[-1.302,1.091,.626],.012)
  rear.box(rubber,[-1.26,.923,-.035],[.021,.347,.969],.009)
  for(const v of [-.44,-.35,-.258,.02,.127,.273,.385]){
    rear.box(plastic,[-1.274,.941,v],[.015,.251,.035],.006)
    rear.disk(iron,[-1.284,1.049,v],X,.009,.009,6)
  }
  for(let i=-4;i<=4;i++){
    rear.disk(rib,[-1.302,1.091,i*.14],Z,.015,.027)
    rear.box(rib,[-1.305,1.11,i*.14],[.017,.041,.025],.004)
  }
}

export function hondaV6(c){
  const pilot=c.id==='pilot'
  induction(c,pilot)
  injection(c,pilot)
  supply(c,pilot)
  climate(c,pilot)
  tanks(c,pilot)
  panels(c,pilot)
}
