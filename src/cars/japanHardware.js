import {Box3,Vector3} from 'three'
import {castingKit,X,Y,Z,add,axis,circle,lerp,rot} from './castings.js'

// Engine family, upper radiator stay height, service tray centre X/Z and
// upper mounting plane (vehicle mm). These are fits to each supplied shell,
// not factory service dimensions. See docs/japan-hardware.md.
const fit={
  ascent:['FA24 turbo',935,-1940,457,943],
  wrx:['FA24 turbo',667,-1810,445,735],
  brz:['FA24 D-4S',645,-1030,-409,749],
  gr86:['FA24 D-4S',574,-1020,-405,733],
  gt86:['FA20 D-4S',599,-1018,-407,743],
  crosstrek:['FB20',855,-1832,451,878],
  forester:['FB25',816,-1784,455,834],
  impreza:['FB25',748,-1795,454,802],
  legacy:['FB25',761,-1875,463,807],
  outback:['FB25',799,-1866,465,844],
  camry:['2GR-FKS',692,-1550,388,773],
  camry2020:['2GR-FKS',725,-1555,390,805],
  camryhybrid:['A25A-FXS',752,-1821,383,798],
  corolla:['M20A-FKS',692,-1745,352,783],
  corollahatch:['M20A-FKS',689,-1710,353,772],
  grcorolla:['G16E-GTS',687,-1740,355,779],
  gryaris:['G16E-GTS',698,-1550,352,806],
  grandhighlander:['T24A-FTS',962,-1909,382,987],
  highlander:['T24A-FTS',898,-1840,360,909],
  '4runner':['T24A-FTS MAX',1105,-1578,-437,1050],
  gx550:['V35A-FTS',1013,-1808,-424,1073],
  is350:['2GR-FKS',668,-1135,-406,788],
  is500:['2UR-GSE',676,-1152,351,784],
  ls500h:['8GR-FXS',678,-1850,-378,781],
  nx350h:['A25A-FXS',872,-1805,368,917],
  sienna:['A25A-FXS',899,-1992,399,954],
  supra:['B58',611,-1467,-366,711],
  grgt:['GR GT V8',571,-1665,-382,661],
}
const black=0x1a1e24,matte=0x323840,rib=0x525e69,iron=0x717b80,cast=0x96a3ad
const alloy=0xb8c3cb,brass=0xc7a364,copper=0xb66d40,red=0xc33426,poly=0xd3d9ce,blue=0x257abc
const sides=[-1,1],mid=b=>b.getCenter(new Vector3()).toArray()
const point=(p,x=0,y=0,z=0)=>[p[0]+x,p[1]+y,p[2]+z]

function hose(piece,tint,points,r){
  piece.path(tint,points,r)
  for(const i of [0,points.length-1]){
    const a=points[i],b=points[i===0?1:i-1]
    piece.disk(iron,lerp(a,b,.18),axis(a,b),r+.003,.014)
    piece.disk(alloy,lerp(a,b,.22),axis(a,b),r+.004,.003)
  }
}

function bay(id,parts){
  const [name,h,u,v,t]=fit[id]
  const find=re=>parts.filter(p=>re.test(p.name)).map(p=>new Box3().setFromObject(p.group,true))
  const crank=find(/crankshaft/i)[0]
  const rad=find(/^radiator(, end| and pressure| core)/i)[0]
  const covers=find(/valve cover and coil packs/i)
  if(!crank||!rad||!covers.length)return
  const [x,y,z]=mid(crank)
  // On the IS 500 the remote filler neck extends well behind the core.
  const rx=id==='is500'?rad.min.x+.025:mid(rad)[0],ry=mid(rad)[1]
  const boxer=name.startsWith('F')
  const hybrid=/FXS|MAX|GR GT/.test(name)
  const transverse=crank.max.z-crank.min.z>crank.max.x-crank.min.x
  const tray=[u*.001,t*.001,v*.001]
  return {id,name,x,y,z,rx,ry,rad,crank,find,covers,boxer,hybrid,transverse,tray,stay:h*.001}
}

function electrical(c){
  const {id,item,tray,hybrid,x,y,boxer}=c
  const auxiliary=!hybrid&&!['grcorolla','gryaris','is500','supra','highlander'].includes(id)
  const s=Math.sign(tray[2])
  const box=item(auxiliary?'12 V battery, tray and retaining bridge':'Powertrain junction and relay carrier',
    'engine',[-.17,.289,s*.442],{housing:true})
  const local=(dx,dy,dz)=>point(tray,dx,dy,s*dz)
  const depth=auxiliary?.166:.121
  box.box(rib,local(0,-depth-.005,0),[.236,.016,.162],.006)
  box.box(black,local(0,-depth*.5,0),[.216,depth,.144],.008)
  box.box(matte,tray,[.222,.021,.15],.006)
  for(const k of sides){
    box.bar(iron,local(.073*k,-depth,.045),local(.073*k,-depth-.056,.092),.021,.016)
    box.disk(alloy,local(.092*k,-depth+.005,.073),Y,.006,.007,6)
  }
  const support=c.find(/Front .*suspension tower|Front .*strut and coil/i).find(b=>mid(b)[2]*s>0)
  if(support){
    const foot=mid(support)
    foot[1]=support.max.y-.026
    foot[2]-=.074*s
    box.bar(rib,local(.073,-depth-.051,.091),foot,.028,.029)
  }
  let feed
  if(auxiliary){
    box.box(iron,local(0,.018,0),[.021,.009,.173])
    for(const k of sides){
      box.rod(iron,local(0,-depth,.082*k),local(0,.031,.082*k),.004)
      box.disk(alloy,local(0,.025,.082*k),Y,.007,.009,6)
      box.disk(alloy,local(.081*k,.013,-.041),Y,.012,.021)
    }
    feed=local(-.081,.018,-.041)
    box.box(red,point(feed,0,.008),[.048,.022,.039],.004)
    box.box(poly,local(.059,.011,.027),[.061,.002,.042])
    box.box(poly,point(feed,0,.02),[.023,.002,.004])
    box.box(poly,point(feed,0,.02),[.004,.002,.023])
    hose(box,black,[local(.081,.022,-.041),local(.13,.023,-.052),
      local(.132,-.089,.054),local(.068,-depth,.071)],.006)
  }else{
    for(let i=0;i<8;i++)box.box(rib,local(i*.024-.084,.011,0),[.006,.005,.127])
    feed=local(-.084,-.025,-.074)
    box.box(black,feed,[.045,.05,.027],.005)
    box.box(iron,local(-.084,-.025,-.089),[.032,.029,.007])
  }
  const loom=item('Powertrain control module and engine loom','engine',[.194,.344,s*.461])
  const p=local(.038,-.056,-.104)
  loom.box(cast,p,[.142,.112,.043],.005)
  loom.box(iron,point(p,0,-.045,.019*s),[.169,.023,.055],.004)
  for(let i=-4;i<=4;i++)loom.box(alloy,point(p,i*.014,0,-.023*s),[.005,.084,.006])
  const plug=point(p,0,.067,0)
  for(const k of sides)loom.box(matte,point(plug,k*.032),[.057,.036,.037],.005)
  hose(loom,auxiliary?0x952c24:black,[feed,local(-.089,.037,-.09),
    local(-.029,.044,-.102),point(plug,-.034)],.006)
  const cover=c.covers[boxer&&s>0?1:0]
  const anchor=mid(cover)
  anchor[1]=cover.max.y-.022
  if(!boxer)anchor[2]=s>0?cover.max.z-.015:cover.min.z+.015
  const yHigh=Math.max(cover.max.y+.048,tray[1]+.044)
  const end=[x+.103,yHigh,s*.225]
  hose(loom,black,[point(plug,.032),local(.081,.046,-.136),end,
    [anchor[0]+.036,yHigh,anchor[2]],anchor],.009)
  loom.box(matte,anchor,[.029,.041,.031],.004)
  if(!hybrid){
    const starter=item('Starter drive and magnetic switch','engine',[.192,-.045,.247])
    const p=c.transverse?[x-.105,y+.146,c.crank.max.z+.053]:[c.crank.max.x+.049,y+(boxer?.101:.146),.114]
    const dir=c.transverse?Z:X
    starter.disk(black,p,dir,.037,.119,18)
    for(const k of sides)starter.disk(cast,add(p,dir,.056*k),dir,.041,.015,18)
    starter.disk(iron,point(p,0,.052),dir,.02,.072,16)
    starter.disk(alloy,add(p,dir,-.07),dir,.02,.026,12)
    const terminal=point(p,0,.073)
    starter.disk(brass,terminal,Y,.007,.013,6)
    hose(starter,black,[terminal,point(terminal,.01,.019,.078),[p[0],yHigh-.051,.248],end],.006)
  }
}

function fuel(c){
  const {id,item,find,boxer,transverse,x,name}=c
  const rails=find(/port and direct injectors|direct injection rail/i)
  if(!rails.length||id==='is500')return
  const pump=item(name+' high-pressure fuel pump and delivery pipes','intake',[.213,.238,-.173])
  const end=(b,k)=>transverse?[b.min.x+.023,b.max.y-.009,b.max.z-.004]:
    [b.max.x-.004,b.max.y-.009,k*(Math.max(Math.abs(b.min.z),Math.abs(b.max.z))-.016)]
  const rail=end(rails[0],-1)
  const p=point(rail,transverse?.052:.028,boxer?.052:.033,transverse?.037:-.061)
  const drive=transverse?Z:X
  pump.disk(cast,add(p,drive,-.024),drive,.036,.039,16)
  pump.disk(iron,p,Y,.026,.046,16)
  pump.disk(alloy,add(p,Y,.026),Y,.023,.014,20)
  pump.disk(brass,add(p,Y,.036),Y,.011,.009,6)
  pump.box(black,point(p,.027,.014),[.029,.021,.021],.003)
  for(const k of sides)pump.disk(alloy,add(point(p,0,.025*k),drive,-.002),drive,.005,.009,6)
  for(const [i,b] of rails.entries()){
    const q=end(b,i?1:-1)
    const start=add(p,drive,.031)
    hose(pump,alloy,[p,start,add(point(q,0,.012),drive,.052),q],.0045)
    pump.disk(brass,q,drive,.01,.016,6)
  }
  const returnPort=add(p,Y,.04)
  const elbow=[Math.max(x+.241,p[0]+.097),p[1]+.051,p[2]-(boxer?.025:.13)]
  pump.disk(iron,elbow,Z,.014,.045,14)
  hose(pump,black,[returnPort,point(p,.048,.053),elbow,point(elbow,.015,-.165),
    point(elbow,.061,-.288,.037)],.006)
}

function intake(c){
  const {id,x,y,z,boxer,transverse,stay,rx,item,find,crank}=c
  if(id==='4runner'||id==='is500')return
  const filter=find(/duct and panel air cleaner|air cleaner and electronic throttle/i)[0]
  let port
  if(boxer)port=[x+.052,y+.161,.302]
  else if(id==='camry'||id==='camry2020')port=[filter.min.x+.02,.694,.314]
  else if(transverse)port=[x-.172,filter.max.y-.055,id==='corolla'?-.221:filter.max.z-.081]
  else if(id==='grgt')port=[-1.238,.49,.288]
  else port=[crank.min.x+.123,filter.min.y+.064,filter.max.z-.056]
  const air=item('Fresh air snorkel, flow sensor and resonator','intake',[-.419,.226,.328])
  const s=Math.sign(port[2])
  const mouth=[rx+(id==='gr86'?.136:.056),stay+.026,s*(boxer?.172:id==='corolla'?.166:.253)]
  const shoulder=[lerp(mouth,port,.49)[0],Math.max(stay+.038,port[1]+.059),
    boxer?.206:id==='corolla'?-.188:port[2]]
  const neck=lerp(shoulder,port,.56)
  const approach=axis(shoulder,port)
  air.box(matte,mouth,[.081,.054,.148],.011)
  air.box(black,point(mouth,-.041),[.005,.034,.128],.002)
  air.box(black,point(shoulder,0,-.008),[.123,.074,.112],.019)
  if(id==='gr86')air.bar(rib,point(mouth,-.023),[rx,stay,.154],.018,.043)
  air.path(matte,[mouth,lerp(mouth,shoulder,.51),shoulder,neck,port],.034,22,12)
  for(let i=-3;i<=3;i++)air.disk(rib,add(neck,approach,.009*i),approach,.037,.004,14)
  for(const k of sides)air.disk(alloy,add(neck,approach,.036*k),approach,.037,.006,14)
  const maf=point(shoulder,0,.037)
  air.box(black,maf,[.044,.029,.061],.004)
  air.box(rib,point(maf,0,.014),[.029,.006,.041])
  air.box(black,point(maf,0,0,s*.038),[.027,.021,.024],.002)
  for(const k of sides)air.disk(alloy,point(maf,0,.016,.024*k),Y,.004,.006,6)
  const lead=id==='corolla'?-s:s
  air.path(black,[point(maf,0,0,s*.043),point(maf,.048,.006,.067*lead),
    point(port,.009,.039,.068*lead),port],.004)
}

function heat(c){
  const {id,item,rad,rx,ry,stay,boxer,tray}=c
  const left=tray[2]<0
  if(!['highlander','is500'].includes(id)){
    const bar=item('Radiator upper stay and hood lock','frame',[-.574,.318,0])
    const w=Math.min(rad.max.z+.044,id==='corolla'?.273:id==='camry'?.444:.529)
    bar.box(matte,[rx,stay-.015,0],[id==='gr86'?.059:.092,.025,w*2],.007)
    bar.box(black,[rx+(id==='gr86'?.018:.03),stay-.002,0],[.019,.012,1.85*w],.004)
    bar.box(iron,[rx,stay,0],[.075,.015,.116],.004)
    bar.box(black,[rx,stay+.009,0],[.031,.007,.067])
    for(const k of sides){
      bar.disk(alloy,[rx,stay+.011,.049*k],Y,.006,.008,6)
      bar.bar(rib,[rx,stay-.016,k*(w-.033)],[rx,ry,k*Math.min(w,rad.max.z-.018)],.028,.029)
      for(let i=1;i<=3;i++)bar.disk(rib,[rx-.012,stay,k*(w-.019)*i/3],Y,.009,.006,12)
    }
  }
  if(!['highlander','camry','camry2020','is500'].includes(id)){
    const side=left||id==='corolla'?1:-1
    const tank=item('Coolant recovery tank and overflow hose','cooling',[-.335,.218,.528*side])
    const p=id==='corolla'?[rx+.135,.575,.163]:[rx+.17,stay-.034,.428*side]
    tank.box(poly,p,[.112,.144,.083],.021)
    tank.box(0x9aaec3,point(p,0,-.031),[.114,.071,.085],.019)
    tank.box(0xb5bfbf,point(p,0,.004),[.12,.009,.092],.003)
    tank.disk(poly,point(p,0,.074),Y,.023,.027,16)
    tank.disk(black,point(p,0,.09),Y,.028,.012,20)
    tank.bar(iron,point(p,-.049),[rx,stay-.021,p[2]*.89],.02,.011)
    const cap=[rx,rad.max.y-.02,rad.max.z-.032]
    const returnBend=side<0?[[rx+.055,stay+.009,-.341],[rx+.064,stay+.007,0]]:[]
    hose(tank,black,[point(p,0,.089),point(p,-.07,.081),...returnBend,
      [rx+.055,stay-.038,.299],cap],.005)
  }
  if(id==='is500')return
  const s=boxer?-1:left?1:-1
  const washer=item('Washer pump and extended filler neck','frame',[-.18,.221,s*.562])
  const base=id==='corolla'?[-1.536,.667,-.491]:id==='highlander'?[-1.43,.834,-.439]:
    id==='gr86'?[-1.459,.531,-.459]:[rx+.219,stay-.115,s*.544]
  const cap=point(base,-.069,.154)
  washer.box(poly,base,[.116,.145,.067],.017)
  washer.disk(black,point(base,.052,-.022),Y,.017,.069,14)
  washer.path(poly,[point(base,0,.062),point(base,-.014,.102),point(cap,0,-.032),cap],.019,15,12)
  washer.disk(blue,cap,Y,.029,.014,18)
  washer.box(blue,point(cap,-.027),[.019,.01,.015],.003)
  washer.bar(rib,point(base,-.05),[base[0]-.081,base[1]-.057,.586*s],.02,.017)
}

// All shaft endpoints are taken from the crank nose, preserving the different
// engine axes of the transverse four, longitudinal six, V and flat layouts.
function accessories(c){
  const {x,y,z,item,crank,id,name,boxer,transverse,hybrid,stay,rad,rx,ry}=c
  const dir=transverse?Z:X
  const drive=transverse?[x,y,crank.min.z+.018]:[crank.min.x+.018,y,z]
  const at=(u,v)=>point(drive,transverse?u:0,v,transverse?0:u)
  const inline=name.startsWith('B58')||name==='T24A-FTS MAX'
  const wide=!transverse&&!inline&&!boxer
  const gen=boxer?at(-.109,.147):at(wide?-.187:-.139,.088)
  const ac=boxer?at(.117,.124):id==='supra'?at(.179,.084):at(wide?.169:.124,.05)
  const fittings=item('A/C receiver, service valves and return pipes','cooling',[-.247,.209,-.503])
  const originalReceiver=id==='camry'||id==='camry2020'
  const dryer=[rx-.042,ry,originalReceiver?-.383:-rad.max.z+.041]
  if(!originalReceiver){
    fittings.disk(iron,dryer,Y,.027,.199,14)
    for(const s of sides)fittings.disk(alloy,point(dryer,0,.084*s),Y,.029,.011,16)
  }
  if(id!=='is500'){
    const compressor=item(hybrid?'High-voltage electric scroll compressor':'A/C compressor and electromagnetic clutch',
      'cooling',[-.276,-.094,.261])
    const units=[[compressor,ac,.044]]
    if(!hybrid)units.push([item('Alternator, rectifier and field windings',
      'engine',[-.201,.099,-.239]),gen,.048])
    for(const [part,p,r] of units){
      const centre=add(p,dir,.067)
      part.disk(cast,centre,dir,r,.089,20)
      for(const s of sides){
        part.disk(alloy,add(centre,dir,.041*s),dir,r+.003,.011,20)
        part.disk(iron,add(centre,dir,.05*s),dir,r*.72,.008,18)
      }
      part.bar(iron,add(centre,dir,-.013),add(drive,dir,.068),.025,.016)
      if(hybrid){
        part.box(matte,point(centre,0,.046),[.079,.032,.071],.006)
        part.box(0xf27a1e,point(centre,.029,.063),[.021,.018,.024],.003)
        c.compressorPort=point(centre,.029,.063)
      }else{
        part.disk(iron,p,dir,r*.71,.036,22)
        part.disk(black,add(p,dir,-.019),dir,r*.55,.005,18)
        part.disk(alloy,add(p,dir,-.024),dir,.009,.008,6)
        if(p===gen)circle(12,t=>{
          const u=Math.cos(t)*.04
          const bolt=point(p,transverse?u:.018,Math.sin(t)*.04,transverse?.018:u)
          part.disk(black,bolt,dir,.007,.013,10)
          part.disk(copper,add(bolt,dir,-.007),dir,.004,.002,8)
        })
      }
    }
    if(!hybrid){
      const belt=item('Alternator belt and accessory tensioner','engine',[-.354,.079,-.31])
      const wheels=[[drive,.062],[gen,.034],[ac,.031]]
      const tangents=wheels.map(([p,r],i)=>{
        const [q,s]=wheels[(i+1)%3]
        const du=q[transverse?0:2]-p[transverse?0:2],dv=q[1]-p[1]
        return Math.atan2(dv,du)+Math.acos((r-s)/Math.hypot(du,dv))
      })
      const path=[]
      for(const [i,[p,r]] of wheels.entries()){
        const start=tangents[(i+2)%3],stop=tangents[i]-(tangents[i]>start?Math.PI*2:0)
        for(let j=0;j<=10;j++){
          const t=start+(stop-start)*j/10,u=(r+.002)*Math.cos(t)
          path.push(point(p,transverse?u:0,(r+.002)*Math.sin(t),transverse?0:u))
        }
      }
      path.push(path[0])
      for(let i=1;i<path.length;i++)belt.bar(black,path[i-1],path[i],transverse?.005:.018,transverse?.018:.005)
      const pivot=point(lerp(gen,ac,.5),0,.01)
      belt.disk(iron,pivot,dir,.023,.023)
      belt.disk(alloy,add(pivot,dir,-.014),dir,.007,.009,6)
      belt.bar(cast,add(pivot,dir,.021),add(drive,dir,.044),.02,.015)
    }
  }
  const service=[rx+.204,stay-.037,id==='corolla'?-.181:originalReceiver?-.393:-rad.max.z+.06]
  const outlet=id==='is500'?[-1.574,.442,.183]:add(ac,dir,.113)
  const bypass=id==='4runner'?.298:.156
  hose(fittings,alloy,[outlet,point(outlet,-.083,-.01),[rx+bypass,ry-.043,-.289],
    [rx+.093,ry+.031,dryer[2]-.088],[rx+.023,ry+.063,dryer[2]-.077],point(dryer,0,.081)],.007)
  const flank=transverse?-.444:-.371
  hose(fittings,alloy,[point(dryer,0,-.081),point(dryer,-.017,-.08,-.065),
    [rx+.109,ry+.024,dryer[2]-.084],
    ...id==='corolla'?[[rx+.168,.539,-.217]]:[],service,
    ...id==='corolla'?[[rx+.228,.557,-.278],[rx+.309,.539,-.426]]:[],
    [x+.025,stay-(id==='corolla'?.127:.006),-.423],
    [x+.221,stay-.102,-.424]],.007)
  fittings.disk(cast,service,Y,.013,.04)
  fittings.disk(black,point(service,0,.024),Y,.012,.014,12)
  const expansion=[x+.221,stay-.102,-.437]
  fittings.box(cast,expansion,[.057,.061,.044],.007)
  hose(fittings,black,[point(expansion,0,.016),[x+.054,stay-(id==='corolla'?.125:.009),flank],
    [drive[0]-.052,y+.206,flank],[drive[0]-.061,y+.098,flank],
    point(outlet,-.136,.016),point(outlet,0,.018)],.011)
}

function hybridCooling(c){
  const {id,x,y,item,find,rx,ry,stay}=c
  const inv=find(/traction inverter and converter/i)[0]
  const p=id==='4runner'?[-1.198,.802,-.325]:id==='grgt'?[1.229,.59,.135]:point(mid(inv),0,.024)
  const end=[rx+(id==='4runner'?.282:.223),stay-.09,id==='4runner'?.153:.242]
  const unit=item('Inverter coolant pump and de-aeration tank','cooling',[-.303,.41,.281])
  unit.box(poly,point(end,0,.067),[.098,.098,.076],.016)
  unit.box(0xc87988,point(end,0,.042),[.099,.044,.078],.014)
  unit.disk(black,point(end,0,.125),Y,.021,.019,16)
  unit.disk(rib,point(end,0,-.039),X,.039,.092,16)
  unit.disk(alloy,point(end,-.04,-.039),X,.047,.028,20)
  unit.rod(black,point(end,0,.046),point(end,0,-.025),.013)
  const circuit=item('Inverter cold plate and low-temperature loop','cooling',[-.443,.119,.291])
  const core=[rx-.077,ry+.041,.075]
  circuit.box(iron,core,[.019,.102,.361])
  for(let i=-4;i<=4;i++)circuit.box(alloy,point(core,-.012,i*.011),[.007,.004,.36])
  for(const s of sides)circuit.box(matte,point(core,0,0,s*.184),[.029,.111,.023],.006)
  circuit.box(cast,p,[.113,.036,.095],.006)
  if(id!=='grgt'){
    const cable=item('Electric compressor power lead','hybrid',[-.197,.195,.388])
    const plug=point(p,-.033,.021)
    cable.box(black,plug,[.028,.03,.041],.004)
    const a=c.compressorPort
    hose(cable,0xef701d,[a,point(a,.051,.041),[x+.243,y+.109,-.243],
      [x+.231,y+.136,p[2]],[p[0]+.112,p[1]+.067,p[2]],plug],.009)
  }
  for(const s of sides){
    const q=point(core,.008,s*.038,s*.184),v=point(p,0,.019,.028*s)
    circuit.disk(brass,v,Y,.012,.023,6)
    const route=id==='grgt'?[[x-.316,.249,s*.322],[x+.457,.231,s*.322],[.559,.249,s*.322]]:
      [[x-.155,y+.083,s*.208]]
    const lateral=(id==='4runner'?.334:.459)*s
    hose(circuit,black,[q,point(q,-.009,0,s*.069),[rx-.086,ry+.071,lateral],
      [rx+.068,ry+.058,lateral],[rx+(id==='4runner'?.24:.16),ry+.039,lateral],...route,v],.008)
  }
  hose(circuit,black,[point(end,-.04,-.039),point(end,-.098,-.023),
    [rx+.093,stay-.056,.237],[rx-.086,stay-.042,.227],point(core,0,.041,.184)],.008)
}

function boxerHardware(c){
  const {x,y,crank,item,find,name}=c
  const filter=item('Top-service oil filter, adapter and oil galleries','engine',[-.231,.326,-.192])
  const q=[crank.min.x+.096,y+.162,-.221]
  filter.disk(cast,point(q,0,-.041),Y,.047,.075,20)
  filter.disk(iron,q,Y,.051,.012,24)
  filter.disk(black,point(q,0,.046),Y,.038,.087,24)
  filter.disk(rib,point(q,0,.09),Y,.032,.006,18)
  circle(10,t=>filter.disk(matte,point(q,.036*Math.cos(t),.077,.036*Math.sin(t)),Y,.004,.021,8))
  filter.bar(cast,point(q,0,-.066),[x,y+.098,-.111],.056,.047)
  const loom=item(name+' ignition loom and cam control valves','engine',[.088,.401,-.234])
  const joint=[x+.129,y+.222,-.152]
  for(const s of sides){
    const a=[x-.066,y+.078,s*.353],b=point(a,.183)
    loom.rod(black,a,b,.009)
    for(const u of [.04,.137]){
      const p=point(a,u)
      loom.box(rib,p,[.03,.026,.031],.003)
      loom.disk(iron,point(p,0,-.024),Y,.011,.036,12)
      loom.box(red,point(p,0,.014),[.009,.005,.02])
    }
    hose(loom,black,[b,point(b,.064,.059),[x+.143,y+.198,s*.21],joint],.008)
    const p=point(a,-.037,-.032,-.072*s)
    loom.disk(alloy,p,X,.016,.064,14)
    loom.disk(black,point(p,-.034),X,.018,.022,12)
    loom.path(black,[a,point(a,-.063),point(p,-.039)],.005)
  }
  loom.box(matte,joint,[.035,.042,.053],.004)
  const cooler=find(/Top-mounted charge air intercooler/)[0]
  if(cooler){
    const guide=item('Intercooler air guide and perimeter seal','intake',[.162,.522,.114])
    const [u,,v]=mid(cooler)
    const h=cooler.max.y+.019
    for(const s of sides){
      guide.box(matte,[u+s*.072,h,v],[.016,.045,.352],.005)
      guide.box(black,[u,h,v+s*.171],[.146,.045,.016],.005)
      guide.box(rib,[u+s*.072,h+.025,v],[.019,.009,.364],.003)
      guide.disk(alloy,[u+s*.072,h+.029,v+s*.16],Y,.006,.006,6)
    }
    for(let i=-6;i<=6;i++)guide.box(iron,[u,h-.011,v+i*.023],[.136,.007,.005])
  }
}

function camHarness(c){
  const {id,name,item,covers,transverse}=c
  const cylinders=covers.length>1?['is500','grgt'].includes(id)?4:3:
    name==='B58'?6:name==='G16E-GTS'?3:4
  const long=transverse?Z:X
  const side=transverse?X:Z
  for(const [i,b] of covers.entries()){
    const base=mid(b)
    const s=covers.length===1?1:i?1:-1
    const width=transverse?b.max.z-b.min.z:b.max.x-b.min.x
    const lead=item((covers.length===1?'Inline':transverse?i?'Front':'Rear':i?'Left':'Right')+
      ' ignition coil harness and cam sensor','engine',[i?-.105:.105,.319,.393*s])
    const pitch=(width-.034)/cylinders
    base[1]=b.max.y-.015
    const loom=add(point(base,0,.028),side,s*.044)
    lead.disk(black,loom,long,.009,width-.02,12)
    for(let j=0;j<cylinders;j++){
      const shift=pitch*(j-(cylinders-1)/2)
      const p=add(base,long,shift)
      lead.box(black,p,[.026,.021,.026],.003)
      lead.box(rib,point(p,0,.014),[.022,.009,.022],.003)
      lead.box(red,point(p,0,.019),[.013,.003,.008])
      lead.path(black,[point(p,0,.017),point(add(p,side,.022*s),0,.032),add(loom,long,shift)],.005)
      lead.disk(iron,add(loom,long,shift-.011),long,.011,.006,12)
    }
    const cam=add(base,long,width*.5-.021)
    const pickup=point(cam,0,-.036)
    lead.disk(iron,pickup,long,.014,.051,14)
    lead.box(black,add(pickup,long,.029),[.023,.028,.026],.003)
    lead.path(black,[add(pickup,long,.031),add(loom,long,width*.5+.023),
      add(loom,long,width*.5-.012)],.005)
  }
}

function dress(c){
  const {id,name,item,covers,find,boxer,transverse}=c
  if(boxer)return
  camHarness(c)
  if(id==='grgt'||id==='camry'||id==='camry2020'||id==='is500')return
  const banked=covers.length===2
  const intake=find(/Intake plenum/)[0]
  const block=covers[0]
  const p=mid(banked?intake:block)
  p[1]=Math.max(block.max.y+.039,intake.max.y+.017)
  const span=transverse?block.max.z-block.min.z:block.max.x-block.min.x
  const w=transverse?.193:span-.018,d=transverse?span-.01:banked?.309:.187
  const shell=item(name+' acoustic shroud and mounting sleeves','engine',[.019,.593,-.113],{housing:true})
  const sport=name==='G16E-GTS'||name==='B58'
  shell.box(matte,p,[w,.027,d],.013)
  shell.box(black,point(p,0,.014),[w*.94,.011,d*.91],.005)
  shell.box(sport?rib:iron,point(p,-w*.14,.02),[w*.51,.006,d*.42],.003)
  for(const s of sides){
    const band=point(p,0,.023,d*.306*s)
    shell.box(sport?red:rib,band,[w*.832,.011,.013],.004)
    for(let j=-2;j<=2;j++)shell.box(rib,point(p,j*w*.137,.02,s*d*.391),
      [w*.043,.01,d*.116],.003,rot(Y,s*.23))
    for(const k of sides){
      const q=point(p,k*w*.392,0,d*.212*s)
      shell.disk(black,q,Y,.012,.049,14)
      shell.disk(alloy,point(q,0,.024),Y,.006,.005,6)
      const v=banked?mid(covers[s>0?1:0]):mid(block)
      v[1]=block.max.y-.023
      if(transverse)v[2]=q[2]
      else v[0]=q[0]
      shell.bar(iron,point(q,0,-.015),v,.019,.02)
    }
  }
  for(let i=0;i<4;i++){
    shell.box(rib,point(p,w*(.21+.055*i),.023),[w*.024,.009,d*(.47-.04*i)],.003)
  }
  // The removable cap belongs to the filler neck on the head, separately
  // from the sound insulation. Keep it outside the forward shroud lip.
  const oil=item('Engine oil filler neck and screw cap','engine',[-.211,.455,-.172])
  const cap=point(p,-w*.5-.039,0,banked?-.132:-d*.261)
  const root=mid(block)
  root[1]=block.max.y-.026
  if(transverse)root[2]=cap[2]
  else root[0]=block.min.x+.025
  oil.path(black,[root,point(cap,.011,-.056),cap],.018,12,12)
  oil.disk(black,cap,Y,.028,.022,20)
  oil.box(iron,point(cap,0,.013),[.034,.008,.009],.003)
}

function manifoldControls(c){
  const {id,item,find,covers}=c
  if(!['is350','is500','camry','camry2020','ls500h'].includes(id))return
  const intake=find(/ACIS intake manifold|Intake plenum/)[0]
  const p=mid(intake)
  const valve=item('Intake switching valve and linkage','intake',[.281,.187,.362])
  const u=c.transverse?X:Z
  const q=add(p,u,(c.transverse?intake.max.x-p[0]:intake.max.z-p[2])+.024)
  q[1]=intake.max.y-.059
  valve.disk(iron,q,u,.031,.051,20)
  valve.disk(black,add(q,u,.027),u,.029,.019,18)
  valve.disk(cast,add(q,u,.039),u,.012,.01,12)
  const link=point(add(q,u,.044),.018,-.033)
  valve.rod(iron,add(q,u,.044),link,.006)
  valve.rod(alloy,link,point(link,.049,-.03,.022),.004)
  valve.box(black,point(link,.049,-.03,.022),[.032,.021,.026],.004)
  hose(valve,black,[point(q,0,-.024),point(q,.029,-.082),mid(covers[1])],.005)
  const vent=item('Crankcase ventilation valves and breather pipes','intake',[-.234,.337,-.253])
  for(const [i,cover] of covers.entries()){
    const endpoint=mid(cover)
    endpoint[1]=cover.max.y-.047
    const stub=add(endpoint,c.transverse?Z:X,.093)
    vent.disk(iron,stub,Y,.013,.042,14)
    vent.disk(brass,point(stub,0,.023),Y,.011,.011,6)
    hose(vent,black,[point(stub,0,.028),point(stub,.023,.046),point(p,.089,-.023,i?.047:-.047)],.008)
  }
}

function boost(c){
  const {find,item,name}=c
  for(const [i,b] of find(/turbocharger housings/i).entries()){
    const p=mid(b),s=i?1:-1
    if(c.boxer)p[0]+=.068
    const waste=item(name+' wastegate actuator '+(i+1),'intake',[.217,.211,s*.33])
    const can=point(p,0,.063,.045*s)
    waste.disk(iron,can,X,.031,.065,16)
    waste.disk(alloy,point(can,.019),X,.033,.007,20)
    waste.disk(brass,point(can,-.034),X,.013,.014,6)
    waste.bar(cast,point(can,.021),point(p,.019,.031),.019,.016)
    waste.rod(alloy,can,point(can,-.069),.004)
    waste.rod(iron,point(can,-.069),point(p,-.047,.02,.015*s),.006)
    waste.path(black,[point(can,.026),point(can,.068,.018),point(p,.053,0,-.02*s)],.006)
    hose(waste,alloy,[point(p,0,.051),point(p,-.051,.108),point(p,-.118,.067),
      point(p,-.128,-.038,-.07*s)],.005)
  }
  if(c.id==='grgt'){
    const sump=item('Dry-sump reservoir and scavenge hoses','engine',[-.279,.178,.436])
    const tank=[-1.466,.515,.347]
    sump.disk(iron,tank,Y,.074,.203,24)
    for(const s of sides){
      sump.disk(alloy,point(tank,0,.077*s),Y,.077,.018,24)
      hose(sump,black,[point(tank,0,.075*s),point(tank,.087,.063*s),
        [-1.29,.265,.222+.031*s],[-1.174,.207,.086]],.013)
    }
    sump.disk(black,point(tank,0,.112),Y,.028,.021,14)
  }
}

export function installJapanHardware(id,part,parts){
  if(!Object.hasOwn(fit,id))return
  const c=bay(id,parts)
  if(!c)return
  Object.assign(c,castingKit(part))
  if(!['highlander','is500','4runner'].includes(id))electrical(c)
  fuel(c)
  intake(c)
  heat(c)
  accessories(c)
  if(c.hybrid)hybridCooling(c)
  if(c.boxer)boxerHardware(c)
  boost(c)
  dress(c)
  manifoldControls(c)
  c.finish()
}
