import {ExtrudeGeometry,Path,Shape} from 'three'
import {X,Y,Z,add,circle,lerp} from '../cars/castings.js'

const black=0x171b20,rubber=0x11161b,poly=0x303940,iron=0x485661,steel=0x86969d,alloy=0xb8c3c8
const copper=0xba7c46,red=0xbb3223,white=0xd0dcd9,blue=0x246cc5
const pair=[-1,1]

// The dimensions locate the battery midpoint relative to the front axle
// and the outboard edge of the fuse box. See asia-hardware.md.
// On models with an existing battery use its actual terminal locations.
const fits={
  altima:['PR25DD',-.078,.693,.288,.554],
  sentra:['MR20DD',-.084,.669,.268,.523],
  rogue:['KR15DDT',-.126,.747,.291,.57],
  murano:['VQ35DE',-.147,.718,.278,.551],
  pathfinder:['VQ35DD',-.153,.74,.289,.579],
  kicks:['HR16DE',-.073,.663,.277,.513],
  versa:['HR16DE',-.081,.647,.277,.515],
  mazda3:['SKYACTIV-G 2.5',-.071,.693,.287,.562],
  cx30:['SKYACTIV-G 2.5',-.053,.715,.285,.578],
  cx5:['SKYACTIV-G 2.5',-.047,.733,.302,.59],
  cx50:['SKYACTIV-G 2.5',-.068,.757,.309,.607],
  cx9:['SKYACTIV-G 2.5T',-.089,.785,.314,.616],
  miata:['SKYACTIV-G 2.0',-.181,.481,.34,.563],
  elantran:['Theta 2.0 T-GDI',-.164,.659,.271,.553],
  velostern:['Theta 2.0 T-GDI',-.156,.645,.279,.55],
  elantra:['Smartstream 2.0 MPI',-.049,.612,.278,.508],
  kona:['Smartstream 2.0 MPI',-.009,.656,.287,.527],
  venue:['Gamma 1.6 DPFI',-.037,.674,.275,.525],
  tucson:['Smartstream 2.5',-.061,.681,.296,.584],
  sonata:['Smartstream 2.5',-.062,.612,.296,.584],
  santafe:['Smartstream 2.5T',-.042,.754,.367,.582],
  palisade:['Lambda 3.8',-.464,.683,.213,.456],
  sonatahybrid:['Smartstream 2.0 HEV',-.092,.676,.261,.557],
  telluride:['Lambda 3.8',-.146,.762,.283,.591],
  k5:['Smartstream 2.5T',-.136,.714,.278,.552],
  sportage:['Smartstream 2.5',-.139,.738,.28,.569],
  sorento:['Smartstream 2.5',-.122,.759,.284,.575],
  forte:['Nu 2.0 MPI',-.133,.673,.262,.517],
  k4:['2.0 MPI',-.154,.696,.268,.528],
  soul:['Nu 2.0 MPI',-.113,.697,.261,.513],
  seltos:['Nu 2.0 MPI',-.145,.711,.264,.523],
}

// Retain the assemblies already supplied by the dedicated model builders.
const existingBattery=new Set(['elantra','kona','venue','tucson','sonata','santafe','palisade'])
const existingDrive=new Set(['miata','kona','venue','tucson','sonata','santafe','palisade','sonatahybrid'])
const existingTanks=new Set(['venue','tucson','sonata','santafe','palisade'])
const fuseTerminals={
  elantra:[-1.61,.647,.441],kona:[-1.558,.672,.472],venue:[-1.401,.688,.465],
  tucson:[-1.579,.716,.509],sonata:[-1.621,.638,.509],santafe:[-1.593,.746,.528],
  palisade:[-1.333,.72,.385],
}

export function asiaHardware(c){
  const {id,axis:a,running:r,motor:m,item}=c
  if(!Object.hasOwn(fits,id))return
  const [family,dx,by,bz,edge]=fits[id],[x,y,z]=m.origin
  const mx=id==='miata',hybrid=id==='sonatahybrid',v6=m.layout==='V6'
  const deck=((m.rod??Math.max(125,m.stroke*1.7))+m.stroke/2+31)*.001
  const end=m.crankEnd*.001,top=deck+.124
  const local=(u,h,l)=>mx?[x+l,y+h,z-u]:[x+u,y+h,z+l]
  const rx=r.radiatorX??Math.min(c.front+.255,Math.min(...m.coolant.map(p=>p[0]))-.139)
  const ry=r.radiatorY??y+.038,w=r.radiatorWidth??c.width*.529
  const h=Math.min(.469,c.height*.271)
  const bay={id,m,item,low:c.low,family,x,y,z,local,deck,top,end,v6,mx,hybrid,rx,ry,w,h,
    fw:c.base-.079,bx:-a+dx,by,bz,edge}
  fuelAndIgnition(bay)
  distribution(bay)
  thermal(bay)
  if(c.design?.accessoryDrive)c.design.accessoryDrive(bay)
  else if(!existingDrive.has(id))beltDrive(bay)
  if(!hybrid)starter(bay)
  if(!existingBattery.has(id))freshAir(bay)
  if(m.turbos)boostControl(bay)
  if(hybrid)hybridCooling(bay)
}

// Match the bank transform, rod stagger and rail heights in motorCore.
function fuelAndIgnition({id,item,family,m,local,deck,end,top,v6,mx,fw,y}){
  const count=Number(m.layout[1])/(v6?2:1)
  const feed=item(family+(m.portOnly?' fuel pressure damper and supply':' high-pressure fuel pump and delivery pipe'),
    'engine',[.29,.44,.31])
  const ecu=item(family+' powertrain module, coil and injector harnesses','engine',[.31,.67,-.16])
  const controller=[fw-.044,y+(mx?.195:.235),mx?-.325:-.361]
  ecu.box(iron,controller,[.045,.121,.133],.007)
  for(let j=-3;j<=3;j++)ecu.box(steel,[controller[0]-.026,controller[1],controller[2]+j*.016],[.009,.105,.006])
  const socket=add(controller,Y,.063)
  ecu.box(black,socket,[.052,.029,.086],.004)
  const pump=local(v6?.193:.065,top-(v6?.102:.048),end+.043)
  const line=[fw,.517,mx?.21:.131]
  if(m.portOnly){
    feed.disk(steel,pump,Y,.022,.032,18)
    feed.disk(poly,add(pump,Y,.018),Y,.019,.008,16)
  }else{
    feed.disk(alloy,pump,Y,.03,.076,22)
    feed.disk(iron,add(pump,Y,.036),Y,.031,.014,20)
    feed.disk(steel,add(pump,Y,.046),Y,.017,.008,6)
    feed.box(black,add(pump,X,.034),[.027,.034,.025],.004)
    feed.rod(alloy,add(pump,Y,-.024),local(v6?.178:.049,top-(v6?.128:.072),end),.028,.021)
  }
  const tee=[fw-.076,y+.191,line[2]]
  feed.path(rubber,[line,tee,[pump[0]+.083,pump[1]+.011,pump[2]+.053],pump],.007,21)
  feed.disk(steel,line,X,.011,.026,6)
  for(const side of v6?pair:[0]){
    const t=-side*(m.angle??60)*Math.PI/360,co=Math.cos(t),si=Math.sin(t)
    const point=(u,v,l)=>local(u*co-v*si,v*co+u*si,l)
    const inlet=v6?-side:m.frontExhaust?1:-1
    const type=m.dualInjection?[true,false]:[!m.portOnly]
    const coil=point(.032,top+.019,-end)
    ecu.path(black,[socket,[socket[0]-.079,socket[1]+.016,socket[2]],
      add(coil,Y,.025),coil,point(.032,top+.019,0),point(.032,top+.019,end)],.007,28)
    for(const direct of type){
      const u=(direct?.076:.102)*inlet,v=deck+(direct?.075:.048)
      const port=point(u,v,end)
      const source=direct||m.portOnly?pump:tee
      feed.path(direct?steel:rubber,[source,add(source,Y,.032),
        point(u+.022*inlet,v+.035,end+.028),port],direct?.004:.006,18)
      feed.disk(alloy,port,mx?X:Z,.014,.018,6)
      ecu.rod(poly,point(u,v+.021,-end),point(u,v+.021,end),.006)
      for(let j=0;j<count;j++){
        const l=(j-(count-1)/2)*m.spacing*.001-side*.0125
        const branch=point(u,v+.021,l)
        if(direct||m.portOnly){
          ecu.path(black,[point(.032,top+.019,l),point(.082*inlet,top+.017,l),branch],.004,10)
          ecu.box(poly,point(.031,top+.017,l),[.019,.016,.022],.003)
        }
        ecu.rod(rubber,branch,point((direct?.065:.112)*inlet,v-.006,l),.004)
        ecu.box(iron,branch,[.016,.014,.019],.002)
        feed.disk(alloy,point(u,v,l+.019),mx?X:Z,.011,.005,12)
      }
    }
    const solenoid=item((v6?(side>0?'Rear':'Front'):family)+' cam oil-control valves and sensor leads','valves',
      [side*.48,.49,side*.21-.24])
    for(const s of m.electricIntakeVTC?[1]:pair){
      const p=point(s*.054,deck+.076,-end-.061)
      solenoid.disk(alloy,p,mx?X:Z,.014,.051,16)
      solenoid.disk(copper,p,mx?X:Z,.016,.011,6)
      const plug=point(s*.054,deck+.076,-end-.088)
      solenoid.box(black,plug,[.022,.024,.024],.004)
      solenoid.path(rubber,[plug,point(s*.054,top+.011,-end-.088),coil],.004,14)
    }
  }
}

function distribution({item,id,bx,by,bz,edge,hybrid,x,local,end,fw,mx}){
  const p=(u,h,l)=>[bx+u,by+h,bz+l]
  const pos=p(-.071,.102,-.052),neg=p(.071,.102,-.052)
  const fuse=fuseTerminals[id]??[bx-.116,by-.002,edge-.065]
  if(!existingBattery.has(id)){
    if(!hybrid){
      const kit=item('12 V battery, hold-down clamp and tray','engine',[-.23,.49,.76])
      kit.box(iron,p(0,-.093,0),[.239,.022,.157],.007)
      kit.box(black,p(0,0,0),[.214,.173,.143],.011)
      kit.box(poly,p(0,.086,0),[.22,.016,.146],.004)
      kit.box(steel,p(0,.1,0),[.021,.008,.167])
      kit.box(white,p(.055,.096,.032),[.062,.004,.034],.001)
      for(const s of pair){
        kit.disk(steel,p(0,.01,s*.081),Y,.004,.201)
        kit.disk(alloy,p(0,.111,s*.081),Y,.008,.007,6)
        kit.disk(steel,p(s*.071,.103,-.052),Y,.012,.022,16)
      }
      kit.box(red,pos,[.049,.033,.034],.004)
    }
    const box=item('Underhood junction box, relays and fusible links','engine',[-.39,.28,.93])
    box.box(black,fuse,[.196,.108,.125],.009)
    box.box(poly,add(fuse,Y,.053),[.201,.024,.131],.007)
    for(const s of pair)box.box(steel,add(add(fuse,Y,.044),X,s*.069),[.016,.022,.134],.003)
  }
  const cables=item(hybrid?'DC-DC converter output and low-voltage distribution':'Battery cables, chassis ground and starter feed','engine',[.17,.38,.61])
  if(hybrid){
    cables.path(red,[[x+.032,.59,.338],[x+.036,.665,.409],fuse],.009,16)
  }else{
    cables.path(black,[neg,p(.117,.113,.049),p(.132,.042,.129),p(.122,-.056,.146)],.009,20)
    cables.path(0x882f28,[pos,p(-.112,.115,.038),[fuse[0]-.016,fuse[1]+.028,fuse[2]-.083],fuse],.009,20)
    cables.path(black,[pos,p(-.11,.089,-.096),[x-.029,by-.056,bz-.152],local(.139,.066,end-.087)],.01,24)
  }
  cables.path(poly,[fuse,[fuse[0]+.076,by+.07,fuse[2]-.082],[fw-.12,by+.048,mx?.324:.371],[fw,by-.001,.214]],.011,25)
}

function thermal({item,id,x,y,z,rx,ry,w,h,fw,m,mx,hybrid,by}){
  if(!existingTanks.has(id)){
    const tank=item('Coolant recovery bottle, overflow and washer filler','cooling',[-.37,.23,-.72])
    const p=[rx+(mx?.29:.214),by-.057,mx?-.323:-.512]
    tank.box(white,p,[.126,.128,.096],.021)
    tank.box(0x9fbec1,add(p,Y,-.015),[.128,.008,.098],.003)
    tank.disk(black,add(p,Y,.072),Y,.024,.025,22)
    tank.path(rubber,[p,[rx+.096,p[1]+.036,p[2]],[rx+.029,ry+h/2+.018,-.257],
      [rx+.023,ry+h/2+.024,.15],[rx,ry+h/2+.023,w*.505]],.006,30)
    const q=[p[0]+.146,p[1]-.045,p[2]-.077],cap=[q[0]+.05,q[1]+.159,q[2]-.009]
    tank.box(0xc8d3d5,q,[.115,.14,.069],.016)
    tank.path(white,[q,add(q,Y,.087),cap],.019,14)
    tank.disk(blue,cap,Y,.028,.013,20)
    tank.path(black,[q,[q[0]+.092,q[1]+.06,q[2]],[x+.13,q[1]+.117,q[2]],[fw,by,-.49]],.004,20)
  }
  const kit=item('Heater supply, return and firewall bulkhead unions','cooling',[.27,.31,-.57])
  for(const s of pair){
    const p=[fw,y+.22+s*.022,-.18],q=m.coolant[s>0?0:1]
    kit.path(black,[p,[fw-.07,p[1],p[2]],[x+.23,y+.24+s*.019,-.351],
      [x+.054,y+.239+s*.021,z-.208],q],.009,27)
    kit.disk(alloy,p,X,.014,.029,14)
    kit.disk(steel,q,X,.018,.029)
  }
  if(m.transmission==='manual')return
  const cvt=m.transmission==='cvt',name=cvt?'CVT':hybrid?'Hybrid automatic':m.transmission==='dct'?'Dual-clutch':'Automatic'
  const cooler=item(m.warmerPort?'CVT warmer supply and return lines':name+' fluid heat exchanger and return lines','gearbox',[-.449,.02,.428])
  const oil=[x-.106,y+.086,.24]
  if(!m.warmerPort){
    cooler.box(iron,oil,[.059,.094,.118],.009)
    for(let j=-4;j<=4;j++)cooler.box(steel,add(oil,Y,j*.009),[.063,.005,.122],.002)
  }
  for(const s of pair){
    const from=m.warmerPort?m.warmerPort(s).map((v,i)=>m.origin[i]+v*.001):add(oil,Z,.031*s)
    const to=[rx+.019,ry+.087*s,w*.51]
    cooler.path(s>0?rubber:alloy,[from,[x-.208,y+.142,.28+s*.026],
      [rx+.115,ry+.068*s,w*.441],to],.006,20)
    cooler.disk(steel,to,X,.011,.028,6)
  }
}

function freshAir({item,m,v6,mx,rx,ry,h,local,deck,end,x,z,y}){
  const filter=local(...(m.airbox??[v6?-286:-208,(deck+(v6?-.078:.044))*1000,-end*1000+44]).map(v=>v*.001))
  const [u,v,l]=filter
  const kit=item('Fresh air snorkel, intake resonator and airflow sensor','intake',[-.49,.284,-.35])
  const mouth=[rx+.075,ry+h*.39,mx?.151:l+.034]
  kit.path(poly,[mouth,lerp(mouth,filter,.37),[u-.079,v,l],filter],.031,22)
  kit.box(poly,mouth,[.051,.074,.131],.008)
  kit.box(black,add(mouth,X,-.024),[.007,.049,.113],.003)
  const sensor=add(filter,Y,.053)
  kit.box(iron,sensor,[.043,.026,.036],.004)
  kit.path(black,[sensor,[u+.047,v+.078,l],[x-.084,y+deck+.101,z-end],[x,y+deck+.129,z-end]],.005,19)
  for(const s of pair)kit.box(steel,[u-.022,v+.024,l+s*.079],[.017,.032,.005],.002)
}

function starter({item,local,end,mx}){
  const unit=item('Starter motor, solenoid and reduction drive','engine',[.262,-.253,.39])
  const n=mx?X:Z
  unit.disk(iron,local(.139,.012,end-.052),n,.039,.119,20)
  unit.disk(steel,local(.139,.066,end-.036),n,.021,.087,15)
  unit.rod(alloy,local(.139,.012,end+.001),local(.102,.012,end+.039),.044,.022,18)
  unit.disk(copper,local(.139,.066,end-.087),n,.009,.016,6)
}

function beltDrive({item,local,end,y,x,rx,ry,w,v6}){
  const face=(u,v,d=0)=>local(u,v,d-end-.058)
  const drive=item('Crank accessory belt, spring arm and idler','engine',[-.145,-.12,-.672])
  const alternator=[.166,.079,.031],ac=[-.16,.035,.046],idler=[-.016,.143,.035]
  const wheels=[[0,0,.062],alternator,idler,ac]
  const theta=wheels.map(([u,v,r],i)=>{
    const [a,b,s]=wheels[(i+1)%4]
    return Math.atan2(b-v,a-u)-Math.acos((r-s)/Math.hypot(a-u,b-v))
  })
  const shape=new Shape(),inside=new Path()
  for(const [path,t] of [[shape,.005],[inside,0]]){
    wheels.forEach(([u,v,r],i)=>path.absarc(u,v,r+t,theta.at(i-1),theta[i],false))
    path.closePath()
  }
  shape.holes.push(inside)
  drive.put(new ExtrudeGeometry(shape,{depth:.017,bevelEnabled:false,curveSegments:8}),rubber,face(0,0,-.0085))
  drive.rod(steel,face(-.016,.143,.019),face(.043,.095,.019),.014)
  drive.disk(steel,face(.043,.095,.014),Z,.024,.022)
  const gen=item('Alternator and rectifier assembly','engine',[.29,-.02,-.54])
  const compressor=item('A/C compressor, clutch and discharge hose','cooling',[-.392,-.115,-.51])
  for(const [kit,[u,v,r]] of [[drive,idler],[gen,alternator],[compressor,ac]]){
    kit.disk(iron,face(u,v),Z,r,.024,24)
    kit.disk(steel,face(u,v,-.013),Z,r-.004,.006,24)
    kit.disk(black,face(u,v,-.017),Z,r*.62,.004,18)
    kit.disk(alloy,face(u,v,-.022),Z,.009,.008,6)
    if(kit===drive)continue
    kit.disk(iron,face(u,v,.021),Z,.021,.026)
    kit.disk(kit===gen?copper:alloy,face(u,v,.079),Z,.045,.084,20)
    for(const d of [.039,.116]){
      kit.disk(kit===gen?alloy:steel,face(u,v,d),Z,.052,.012,20)
      kit.rod(iron,face(u,v,d),face(.092*Math.sign(u),.037,d),.014)
    }
    circle(10,t=>{
      const p=d=>face(u+.046*Math.cos(t),v+.046*Math.sin(t),d)
      kit.rod(alloy,p(.041),p(.115),.005)
    })
  }
  gen.path(black,[face(.166,.091,.125),face(.128,.133,.157),local(.089,.176,-end+.061)],.008,15)
  const out=face(-.16,.077,.094)
  compressor.disk(alloy,out,Y,.012,.026,6)
  compressor.path(steel,[out,[x-.257,y+.111,-.372],[rx+.069,ry+.045,-w*.51],[rx-.043,ry+.075,-w*.468]],.008,24)
}

function boostControl({item,id,deck,x,y,z,end,rx,ry}){
  const t=id==='santafe'?[x+.214,.729,-.064]:[x+.201,y+deck-.063,z]
  const kit=item('Turbo oil circuit, wastegate actuator and linkage','boost',[.53,.29,-.14])
  kit.disk(steel,add(t,X,.087),Z,.024,.074,20)
  kit.disk(black,add(add(t,X,.087),Z,-.036),Z,.026,.011,18)
  kit.rod(alloy,add(add(t,X,.087),Z,.037),add(add(t,X,.057),Z,.084),.005)
  kit.rod(iron,add(add(t,X,.057),Z,.084),add(add(t,X,.042),Z,.047),.01)
  for(const s of pair){
    const p=add(t,Y,.034*s)
    kit.path(s>0?copper:iron,[p,add(p,Y,.044*s),[x+.14,y+(s>0?deck+.041:.018),z],
      [x+.087,y+(s>0?deck+.039:-.092),z]],s>0?.005:.009,19)
    kit.disk(alloy,p,Y,.012,.017,6)
  }
  if(!['elantran','velostern'].includes(id))return
  const cooler=item('N front intercooler, alloy end tanks and charge pipes','boost',[-.677,-.021,.085])
  const center=[rx-.091,ry-.091,0]
  cooler.box(iron,center,[.046,.142,.577])
  for(let j=-6;j<=6;j++)cooler.box(steel,[center[0]-.026,center[1]+j*.01,0],[.006,.004,.546])
  for(const s of pair){
    const port=add(center,Z,s*.305)
    cooler.box(alloy,port,[.062,.151,.054],.009)
    const hot=s<0
    const path=hot?[[x-.106,y+.145,-.505],[x+.235,y+.208,-.419],[t[0]+.05,t[1],z-.036]]:
      [[x-.314,y+.156,.19],[x-.316,y+.164,-.289],[x-.208,y+.178,-.436],[x-.157,y+deck-.046,z-end-.045]]
    cooler.path(hot?iron:black,[port,add(port,Z,s*.114),[rx+.041,ry-.011,s*.46],...path],.025,37,11)
    cooler.disk(steel,add(port,Z,s*.072),Z,.028,.013,18)
  }
}

function hybridCooling({item,x,rx,ry}){
  const kit=item('Hybrid electronics reservoir, electric pump and coolant loop','cooling',[-.26,.25,.87])
  const bottle=[x-.136,.656,.425],pump=[rx+.195,.463,.382],plate=[-1.62,.561,.349]
  kit.box(white,bottle,[.139,.105,.09],.019)
  kit.disk(black,add(bottle,Y,.059),Y,.025,.021,18)
  kit.disk(iron,pump,X,.034,.069,18)
  kit.disk(alloy,add(pump,X,.039),X,.037,.018,18)
  const radiator=[rx-.082,ry-.073,.144]
  kit.box(iron,radiator,[.022,.103,.352])
  for(let i=-3;i<=3;i++)kit.box(steel,add(add(radiator,Y,i*.013),X,-.014),[.006,.004,.327])
  kit.path(rubber,[bottle,add(bottle,Y,-.086),pump,add(pump,Z,.075),add(radiator,Z,.248),add(radiator,Z,.166)],.011,30)
  kit.path(rubber,[add(radiator,Z,-.166),add(radiator,Z,-.261),[rx+.086,.327,-.443],
    [x-.317,.611,.071],plate,bottle],.011,37)
}
