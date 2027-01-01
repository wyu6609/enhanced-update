import {CatmullRomCurve3,ExtrudeGeometry,Path,Shape} from 'three'
import {X,Y,Z,circle,vec} from '../cars/castings.js'

const black=0x191d21,poly=0x31383d,satin=0x444c52,alloy=0xb6bfc5,steel=0x84949d
const rubber=0x11161a,white=0xd6dfdb,brass=0xb78347,red=0xb32822,orange=0xf67518,blue=0x1979ce
const sides=[-1,1]

// US Accord 1.5T owner's manual p. 550 and 2024 Civic Sedan / HR-V
// Maintenance Items Under the Hood, T2016002 and 3V016001. Measurements
// are scaled to the viewer's existing motor, radiator and bulkhead.
export function hondaFour(c){
  const {id,motor:m,item,running:r}=c
  const turbo=id==='accord',tall=id==='hrv'
  const [x,y,z]=m.origin
  const rx=r.radiatorX,ry=r.radiatorY,w=r.radiatorWidth
  const deck=y+(m.stroke*2.2+31)*.001,top=deck+.124
  const local=(u,v,l)=>[x+u,y+v,z+l]
  const bay={item,m,x,y,z,local,turbo,tall,deck,top,rx,ry,w,fw:c.base-.108}
  // Radiator stays leave the pressure cap accessible on the outboard end.
  const stay=item('Radiator upper stay, lock and side air guides','frame',[-.57,.36,-.11])
  const sy=turbo?.705:tall?.814:.709
  stay.box(poly,[rx+.024,sy,0],[.077,.032,.572],.008)
  stay.box(rubber,[rx+.056,sy+.017,0],[.012,.012,.57],.004)
  stay.box(steel,[rx+.016,sy+.021,0],[.042,.013,.084],.003)
  stay.box(rubber,[rx+.012,sy+.028,0],[.029,.004,.04])
  for(const s of sides){
    stay.box(black,[rx+.103,ry+.012,s*(w/2+.036)],[.267,.308,.018],.006)
    for(let i=1;i<4;i++)stay.disk(satin,[rx+.004,sy+.019,s*i*.08],Y,.011,.008,8)
  }
  const guard=item('Lower engine tray and lamp splash returns','frame',[-.27,-.51,-.24])
  if(!tall){
    const start=rx-.028,end=x+.529,floor=turbo?.159:.146
    guard.box(poly,[(start+end)/2,floor,0],[end-start,.013,1.176],.006)
    for(const s of sides){
      for(let j=1;j<=4;j++)guard.box(satin,[x,floor-.009,s*j*.117],[.641,.007,.021],.003)
      guard.box(black,[x+.078,floor+.059,s*.581],[.902,.118,.014],.005)
    }
  }
  for(const s of sides){
    const z=s*(tall?.509:.518)
    guard.box(poly,[rx+.195,tall?.301:.245,z],[.391,.014,.295],.006)
    guard.box(black,[rx+.373,tall?.468:.359,z],[.016,tall?.337:.229,.294],.005)
  }
  controls(bay)
  induction(bay)
  electrical(bay)
  accessories(bay)
  fluids(bay,Math.min(.469,c.height*.271))
}

function controls({item,m,x,y,z,turbo,deck,top,fw}){
  const end=m.crankEnd*.001,side=turbo?.076:.102
  // motorCore owns the actual rail, injectors, COP packs and filler cap.
  // End the feed and four branch connectors at those same hard points.
  const rail=deck+(turbo?.075:.048)
  const fuel=item(turbo?'High-pressure fuel pump and direct injection supply':'Port injection fuel line, damper and injector wiring',
    'engine',[.36,.47,.12])
  const start=[fw,.58,.119],port=[x+side,rail,z+end]
  const outlet=turbo?[x+.066,top-.022,z+end+.058]:port
  if(turbo){
    fuel.disk(alloy,outlet,Y,.034,.078,18)
    fuel.disk(satin,[outlet[0],outlet[1]+.04,outlet[2]],Y,.032,.018,20)
    fuel.box(alloy,[x+.058,top-.045,z+end+.019],[.065,.047,.059],.008)
    fuel.path(steel,[outlet,[x+.028,top-.009,outlet[2]],[x+.022,rail,z+end+.021],port],.006,21)
  }else{
    fuel.disk(alloy,port,Z,.019,.027,20)
    fuel.disk(steel,[port[0],port[1],port[2]+.017],Z,.014,.012)
  }
  fuel.path(rubber,[start,[fw-.063,.671,.121],[x+.267,top-.023,.105],[x+.168,top,.098],outlet],.007,28)
  fuel.disk(steel,start,X,.012,.035,6)
  const loom=item('Ignition harness, injector branches and cam sensors','engine',[.23,.68,-.21])
  const railX=x+side+.015
  loom.path(black,[[fw,.715,-.307],[fw-.065,.731,-.317],[x+.235,top+.011,z-end],
    [x+.127,top+.016,z-end],[x+.04,top+.016,z-end],[x+.037,top+.016,z+end]],.009,35)
  loom.rod(poly,[railX,rail+.024,z-end],[railX,rail+.024,z+end],.008)
  for(let i=0;i<4;i++){
    const l=z+(i-1.5)*m.spacing*.001
    loom.box(poly,[x+.034,top+.017,l],[.024,.015,.024],.003)
    loom.path(black,[[x+.037,top+.016,l],[x+.081,top+.008,l],[railX,rail+.024,l],
      [x+(turbo?.066:.112),rail-.004,l]],.0045,13)
    loom.box(satin,[railX,rail+.01,l],[.019,.022,.017],.003)
    fuel.disk(brass,[x+side,rail,l-.018],Z,.012,.006,12)
  }
  for(const s of sides){
    loom.disk(steel,[x+s*.048,top-.027,z-end-.016],Z,.015,.032)
    loom.box(black,[x+s*.048,top-.027,z-end-.036],[.034,.024,.024],.004)
    loom.path(rubber,[[x+s*.048,top-.027,z-end-.04],[x+s*.045,top+.018,z-end-.041],
      [x+.037,top+.016,z-end]],.005)
  }
  // The L15 leaves its individual coils exposed. K20 has a separate
  // textured cover relieved for the filler neck and dipstick.
  if(!turbo){
    const lid=item('Moulded ignition coil cover and isolators','engine',[-.042,.86,-.055],{housing:true})
    const shape=new Shape()
    shape.moveTo(-.069,-.199)
    shape.lineTo(.068,-.199)
    shape.quadraticCurveTo(.093,-.199,.093,-.172)
    shape.lineTo(.093,.173)
    shape.quadraticCurveTo(.093,.199,.063,.199)
    shape.lineTo(-.071,.199)
    shape.quadraticCurveTo(-.092,.199,-.092,.181)
    shape.lineTo(-.092,-.177)
    shape.quadraticCurveTo(-.092,-.199,-.069,-.199)
    for(const [u,v,r] of [[-.053,end-.043,.03],[-.025,-.003,.024]]){
      const hole=new Path()
      hole.absarc(u,v,r,0,2*Math.PI,true)
      shape.holes.push(hole)
    }
    const geo=new ExtrudeGeometry(shape,{depth:.016,bevelSize:.003,bevelThickness:.004,bevelSegments:2,curveSegments:16})
    geo.rotateX(Math.PI/2)
    lid.put(geo,poly,[x,top+.049,z])
    for(const s of sides)for(const f of sides){
      lid.disk(black,[x+s*.069,top+.021,z+f*.11],Y,.012,.032)
      lid.disk(satin,[x+s*.069,top+.053,z+f*.11],Y,.008,.006,6)
    }
    for(let j=0;j<3;j++)lid.box(satin,[x+.023+j*.011,top+.054,z],[.005,.003,.286],.001)
  }
  const stick=item('Oil dipstick, guide tube and sump seal','engine',[-.18,.59,-.22])
  const dx=x-(turbo?.089:.025),dz=z+(turbo?.084:.003)
  stick.path(steel,[[x-.094,y-.092,dz],[x-.115,y+.109,dz],[x-.106,top-.046,dz],[dx,top+.046,dz]],.005,21)
  stick.disk(black,[dx,top+.046,dz],Y,.013,.017)
  stick.path(orange,Array.from({length:17},(_,i)=>[dx,top+.067-.014*Math.cos(i*Math.PI/8),dz+.013*Math.sin(i*Math.PI/8)]),.005,24)
}

function induction({item,local,turbo,tall,rx,ry,x,top}){
  const duct=item('Intake silencer, airbox clips and MAF connector','intake',[-.46,.39,.58])
  const [u,v,l,width]=turbo?[-.151,.231,.425,.157]:tall?[-.124,.256,.422,.172]:[-.116,.241,.414,.165]
  const a=local(u,v,l)
  for(const s of sides){
    duct.box(steel,[a[0]-.018,a[1]+.027,a[2]+s*(width/2+.002)],[.026,.037,.006],.002)
    duct.disk(alloy,[a[0]-.018,a[1]+.046,a[2]+s*(width/2+.002)],X,.005,.032)
  }
  if(turbo){
    const inlet=[rx+.049,ry+.171,.236]
    duct.path(poly,[inlet,[rx+.147,ry+.169,.246],[a[0]-.126,a[1],a[2]],a],.043,24)
    duct.box(poly,inlet,[.087,.084,.159],.014)
    duct.box(black,[inlet[0]-.042,inlet[1],inlet[2]],[.008,.059,.136],.003)
    const points=[[-.151,.231,.38],[-.182,.285,.282],[-.182,.308,-.053],[-.21,.275,-.119],[-.165,.194,-.043]]
    const axisLine=new CatmullRomCurve3(points.map(p=>vec(local(...p))))
    for(let j=0;j<12;j++){
      const t=.3+j*.018
      duct.disk(black,axisLine.getPoint(t).toArray(),axisLine.getTangent(t).toArray(),.033,.006,20)
    }
    for(const t of [.281,.521])duct.disk(steel,axisLine.getPoint(t).toArray(),axisLine.getTangent(t).toArray(),.034,.011,20)
    const shield=item('Turbo heat shield and manifold fasteners','boost',[-.53,.45,-.19],{housing:true})
    shield.box(alloy,local(-.202,.262,.022),[.108,.009,.163],.004)
    shield.box(steel,local(-.252,.229,.022),[.009,.072,.163],.004)
    for(const s of sides)shield.disk(steel,local(-.224,.269,.022+s*.059),Y,.008,.009,6)
  }
  const sensor=turbo?local(-.18,.308,.304):local(-.017,v+.045,l-.012)
  duct.box(poly,sensor,[.052,.036,.047],.007)
  duct.box(black,[sensor[0]+.031,sensor[1],sensor[2]],[.024,.021,.031],.004)
  duct.path(rubber,[sensor,[sensor[0]+.054,sensor[1]+.026,sensor[2]],[x+.024,top-.008,.128],[x+.053,top-.061,.085]],.005,21)
  const throttle=turbo?local(.165,.198,.19):local(tall?.152:.161,.189,tall?.206:.214)
  duct.disk(steel,throttle,Z,.038,.009,20)
  duct.path(rubber,[throttle,[throttle[0]+.052,throttle[1]+.036,.071],[x+.185,top-.01,.108]],.005,14)
}

function electrical({item,turbo,tall,x,y,fw}){
  // Civic and HR-V already have batteries. HR-V also has the fuse block.
  const [bx,by,bz]=turbo?[-1.359,.689,.265]:tall?[-1.303,.649,.297]:[-1.279,.601,.304]
  const [fx,fy,fz]=turbo?[-1.781,.706,.501]:tall?[-1.712,.648,.493]:[-1.664,.64,.495]
  if(turbo){
    const battery=item('12-volt battery and hold-down bracket','frame',[-.215,.341,.496])
    battery.box(black,[bx,by,bz],[.235,.179,.163],.012)
    battery.box(poly,[bx,by+.088,bz],[.239,.019,.17],.006)
    battery.box(steel,[bx,by+.105,bz],[.024,.009,.186])
    battery.box(red,[bx-.068,by+.118,bz-.05],[.062,.039,.042],.005)
    for(const s of sides){
      battery.disk(steel,[bx,by,bz+s*.091],Y,.005,.223)
      battery.disk(alloy,[bx+s*.068,by+.106,bz-.05],Y,.012,.022)
    }
  }
  if(!tall){
    const box=item('Engine bay fuse and relay box','frame',[-.294,.183,.546])
    box.box(black,[fx,fy,fz],[.245,.125,.146],.012)
    box.box(poly,[fx,fy+.062,fz],[.256,.029,.155],.007)
    for(const s of sides)box.box(satin,[fx+s*.083,fy+.052,fz-.075],[.034,.021,.012],.002)
  }
  const cables=item('Battery tray, ground strap and power distribution cables','engine',[.11,.54,.73])
  const pos=[bx-.068,by+(turbo?.118:.114),bz-.05],neg=[bx+.068,by+.106,bz-.05]
  if(turbo)cables.box(satin,[bx,by-.098,bz],[.263,.025,.177],.008)
  else for(const s of sides)cables.box(satin,[bx,by-.074,bz+s*.085],[.209,.026,.014],.005)
  cables.path(black,[neg,[bx+.104,by+.128,bz+.026],[bx+.116,by+.093,bz+.135],[bx+.052,by+.024,.431]],.01,23)
  cables.path(0x812f23,[pos,[bx-.105,by+.123,bz+.043],[bx-.149,by+.055,bz+.109],[fx+.068,fy+.021,fz-.07]],.01,23)
  cables.path(black,[pos,[bx-.088,by+.121,bz-.087],[x+.138,by-.019,.128],[x+.141,y+.073,.039]],.011,19)
  const ecu=item('Powertrain control module and firewall loom','engine',[.42,.46,-.62])
  ecu.box(steel,[bx-.165,by,.366],[.043,.169,.131],.007)
  for(let i=0;i<7;i++)ecu.box(alloy,[bx-.189,by,.316+i*.017],[.007,.141,.006])
  for(const s of sides){
    const p=[bx-.165,by+.092,.366+.032*s]
    ecu.box(black,p,[.047,.031,.051],.005)
    ecu.path(black,[p,[p[0]+.045,p[1]+.044,p[2]+.032],[bx,by+.154,.441+s*.027],
      [fw-.095,by+.152,.464+s*.037],[fw,by+.128,.259+s*.027]],.012,26)
  }
  ecu.path(rubber,[[fw,.715,-.307],[fw-.034,.732,-.087],[fw-.036,.761,.148],[fw,.763,.268]],.015,24)
}

function accessories({item,m,local,rx,ry,w,x,y,fw}){
  const face=(u,v,d=0)=>local(u,v,d-(m.crankEnd+58)*.001)
  const drive=item('Serpentine belt, tensioner and water pump pulley','engine',[-.15,-.049,-.63])
  const compressor=[-.212,.078,.049],alternator=[.167,.088,.032],idler=[.008,.174,.034],pump=[-.123,.165,.042]
  const wheels=[[0,0,.062],alternator,idler,pump,compressor]
  const angles=wheels.map(([u,v,r],i)=>{
    const [a,b,s]=wheels[(i+1)%wheels.length]
    return Math.atan2(b-v,a-u)-Math.acos((r-s)/Math.hypot(a-u,b-v))
  })
  const outer=new Shape(),inner=new Path()
  for(const [path,t] of [[outer,.005],[inner,0]]){
    wheels.forEach(([u,v,r],i)=>path.absarc(u,v,r+t,angles.at(i-1),angles[i],false))
    path.closePath()
  }
  outer.holes.push(inner)
  drive.put(new ExtrudeGeometry(outer,{depth:.018,curveSegments:8,bevelEnabled:false}),black,face(0,0,-.009))
  function pulley(kit,[u,v,r]){
    kit.disk(black,face(u,v),Z,r,.025,28)
    kit.disk(steel,face(u,v,-.013),Z,r-.003,.005,24)
    kit.disk(satin,face(u,v,-.017),Z,r*.71,.005,24)
    kit.disk(alloy,face(u,v,-.02),Z,.011,.009,6)
    kit.disk(steel,face(u,v,.029),Z,.016,.041,16)
  }
  for(const wheel of [idler,pump])pulley(drive,wheel)
  drive.rod(steel,face(.008,.174,.021),face(.055,.106,.021),.015)
  drive.disk(alloy,face(.055,.106,.018),Z,.028,.038)
  drive.rod(steel,face(-.123,.165,.034),m.coolant[0],.019)
  const gen=item('Alternator, copper stator and voltage regulator','engine',[.34,-.12,-.46])
  const ac=item('A/C compressor, clutch and refrigerant lines','cooling',[-.39,-.19,-.44])
  for(const [kit,wheel] of [[gen,alternator],[ac,compressor]]){
    const [u,v]=wheel
    pulley(kit,wheel)
    kit.disk(kit===gen?brass:alloy,face(u,v,.085),Z,.05,.09,24)
    for(const d of [.041,.125]){
      kit.disk(kit===gen?alloy:satin,face(u,v,d),Z,.057,.014,24)
      kit.rod(steel,face(u,v,d),face(.09*Math.sign(u),.059,d),.015)
    }
    circle(10,a=>{
      const q=d=>face(u+.052*Math.cos(a),v+.052*Math.sin(a),d)
      kit.rod(steel,q(.039),q(.128),.006)
      kit.disk(alloy,q(.031),Z,.006,.006,6)
    })
  }
  gen.disk(poly,face(.167,.088,.139),Z,.045,.021,18)
  gen.path(black,[face(.167,.112,.145),local(.221,.106,-.071),local(.24,.174,-.021),local(.239,.27,-.102),local(.117,.334,-.16)],.007,25)
  const starter=item('Starter motor, drive pinion and solenoid','engine',[.29,-.22,.33])
  const end=m.crankEnd*.001
  starter.disk(satin,local(.141,.016,end-.063),Z,.04,.125,20)
  starter.disk(steel,local(.141,.071,end-.042),Z,.022,.083,16)
  starter.rod(alloy,local(.141,.016,end-.012),local(.113,.016,end+.034),.044,.02,20)
  starter.disk(brass,local(.141,.071,end-.089),Z,.009,.015,6)
  const evaporator=item('Evaporator case, blower motor and expansion valve','cooling',[.36,.14,-.57])
  const hy=y+.258
  evaporator.box(poly,[fw+.105,hy,-.21],[.136,.147,.337],.024)
  evaporator.disk(satin,[fw+.114,hy,-.409],Y,.068,.112,22)
  evaporator.box(alloy,[fw+.019,hy,-.273],[.052,.049,.092],.009)
  for(const s of sides){
    const p=face(compressor[0],compressor[1]+.049,.082+s*.023)
    const q=[rx-.043,ry+.083*s,-w*.47],h=[fw,hy,-.273+s*.023]
    ac.disk(steel,q,Z,.013,.031,6)
    ac.disk(alloy,p,Y,.014,.022,6)
    ac.disk(steel,h,X,.013,.033,6)
    const start=s>0?p:q
    ac.path(s>0?black:alloy,[start,[start[0],start[1]+.028,-.389],[x-.161,y+.162,-.425],
      [x+.041,y+.265,-.424+s*.013],[fw-.117,hy+.075,-.398+s*.027],h],s>0?.01:.006,33)
    if(s<0)ac.path(steel,[p,[p[0]-.05,p[1]+.041,p[2]],[rx+.073,ry+.039,-.391],[rx-.043,ry+.083,-w*.47]],.008,24)
  }
}

function fluids({item,turbo,tall,x,y,z,top,rx,ry,w,fw},height){
  const bottle=item('Coolant reserve tank, pressure return and heater hoses','cooling',[-.45,.36,-.61])
  const cx=rx+(turbo?.34:.354),cy=ry+.126
  bottle.box(white,[cx,cy,-.484],[.132,.178,.109],.023)
  bottle.box(0xbed0d5,[cx,cy-.016,-.484],[.139,.011,.115],.004)
  bottle.disk(black,[cx,cy+.099,-.484],Y,.024,.032,20)
  const h=ry+height/2
  bottle.path(rubber,[[cx,cy+.068,-.439],[cx-.065,h+.016,-.4],[rx+.068,h+.016,-.326],
    [rx+.048,h+.019,.078],[rx,h+.023,w*.505]],.006,29)
  for(const s of sides){
    const p=[fw,y+.228+s*.025,-.143]
    bottle.path(black,[p,[fw-.091,p[1],p[2]],[x+.264,y+.122,z+s*.083],[x+.214,y+.093,z+s*.134],[x+.075,y+.114,z+s*.148]],.011,24)
    bottle.disk(steel,p,X,.014,.027)
  }
  const wash=item('Washer tank, filler neck, pump and blue cap','cooling',[-.18,.47,-.89])
  const wx=turbo?rx+.266:x+.252,wz=turbo?-.569:-.651,wy=turbo?.751:tall?.913:.824
  const tank=[rx+(turbo?.27:.401),ry+.04,turbo?-.57:-.593]
  wash.box(white,tank,[.124,.157,.078],.025)
  wash.disk(poly,[tank[0]+.059,tank[1]-.034,tank[2]],Y,.019,.077,18)
  wash.path(white,[tank,[tank[0],tank[1]+.105,-.581],...(turbo?[]:[[x+.012,wy-.035,-.56]]),
    [wx-.039,wy-.032,wz],[wx,wy,wz]],.024,24)
  wash.disk(blue,[wx,wy,wz],Y,.034,.016,24)
  wash.box(blue,[wx-.031,wy,wz],[.029,.011,.017],.004)
  wash.path(black,[tank,[tank[0]+.061,tank[1]+.013,-.591],[x-.11,wy-.034,-.59],[fw,.728,-.58]],.0045,27)
}
