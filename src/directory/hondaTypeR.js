import {ExtrudeGeometry,Group,Shape} from 'three'
import {turbocharger} from '../cars/performanceMotor.js'
import {X,Y,Z,rot,add,axis,circle} from '../cars/castings.js'

// FK8 and FL5 K20C1. Honda powertrain press kits describe the integral
// exhaust ports and low air-to-air cooler. The FL5 rescue sheet (p. 3) shows
// the driver-side battery and filter box, resonator and compressor inlet.
const black=0x17191c,rubber=0x26292c,slate=0x3c4249,iron=0x59616a
const aluminum=0xa4aeb4,steel=0xcbd2d4,heat=0xb69a78,brass=0xc89556
const red=0xc71522,ivory=0xeee6c5,blue=0x2968c2
const turboX=.211,turboY=.19

export function typeRConfig(config){
 const motor={...config.motor,frontExhaust:true,exhaust:[[config.motor.origin[0]+.222,.171,-.066]]}
 return {...config,motor}
}

// Both donors put the inner hood stampings, vents and clip heads in the
// fixed nose or shell. Their original baked engine tops also share that
// material atlas. Keep the hood hardware, remove only the static stand-ins.
export function clearTypeRBay(id,groups,moveIslands){
 const fl5=id==='civictyper'
 const shell=groups.get('shell'),hood=groups.get('hood'),nose=groups.get('nose')
 const rejected=new Group()
 moveIslands(shell,rejected,null,({min:a,max:b})=>{
  if(a.x< -1.89||b.x> -1.27||a.z<-.49||b.z>.49)return false
  if(!fl5)return a.y>.823&&b.y<.903&&a.z>-.329&&b.z<.2&&a.x> -1.66
  return a.y>.65&&b.y<.86&&(b.z<.205&&a.z>-.35||a.z>.22||b.z<-.42)
 })
 for(const mesh of rejected.children)mesh.geometry.dispose()
 moveIslands(shell,hood,null,({min:a,max:b})=>a.x> -1.88&&b.x< -1.26&&
  a.y>(fl5?.808:.884)&&Math.max(-a.z,b.z)<.63)
 moveIslands(nose,hood,null,({min:a,max:b})=>fl5
  ? a.x> -1.98&&b.x< -1.8&&a.y>.82&&Math.max(-a.z,b.z)<.37
  : a.x> -2.01&&b.x< -1.73&&a.y>.72&&Math.max(-a.z,b.z)<.58)
}

// Keep the shared animated shaft and volutes. Rotate their local frame:
// turbine toward the timing chain, compressor toward the gearbox (+Z).
export function typeRPlumbing(rig){
 const make=(system,name,[x,y,z],housing)=>{
  const node=rig.make(system,name,[-x,y,-z],housing)
  node.rotation.y=Math.PI
  return node
 }
 turbocharger({...rig,make},'',1,turboX*1000,turboY*1000,0)
}

// Each short hose terminates in a ferrule perpendicular to the hose axis.
function hose(part,path,r,color=rubber){
 part.path(color,path,r,5*path.length,12)
 for(const [a,b] of [[path[0],path[1]],[path.at(-1),path.at(-2)]]){
  const dir=axis(a,b)
  part.disk(steel,add(a,dir,r*.39),dir,r*1.09,r*.32,16)
  part.disk(slate,add(a,dir,r*.67),dir,r*1.055,r*.12,16)
 }
}

function plate(part,color,points,y,h,bevel=.002){
 const shape=new Shape()
 points.forEach(([x,z],i)=>shape[i?'lineTo':'moveTo'](x,-z))
 shape.closePath()
 part.put(new ExtrudeGeometry(shape,{depth:h,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2}),
  color,[0,y,0],rot(X,-Math.PI/2))
}

function camCover(c,p){
 const lid=c.item('K20C1 red engine cover and oil filler','engine',[.02,.69,-.21],{housing:true})
 const at=(x,z)=>[p(x,0,z)[0],p(x,0,z)[2]]
 const y=p(0,.386,0)[1]
 plate(lid,slate,[[-.124,-.203],[.123,-.203],[.123,.287],[.079,.35],[-.026,.35],
  [-.087,.263],[-.118,.139]].map(v=>at(...v)),y-.017,.013,.004)
 plate(lid,red,[[-.113,-.194],[.115,-.194],[.115,.185],[.096,.212],[-.005,.216],
  [-.037,.197],[-.052,.073],[-.111,-.005]].map(v=>at(...v)),y,.012,.004)
 plate(lid,black,[[.027,-.196],[.084,-.196],[.084,.037],[.056,.166],[.036,.166]]
  .map(v=>at(...v)),y+.016,.003)
 for(let i=0;i<5;i++)lid.box(iron,p(.051,.385,.234+i*.019),[.113,.01,.008],.003)
 // Raised lettering on the black stripe, built in the same casting.
 const glyphs=[
  [[[0,0],[0,1]],[[1,0],[1,1]],[[0,.5],[1,.5]]],
  [[[.16,0],[0,.17],[0,.83],[.16,1],[.84,1],[1,.83],[1,.17],[.84,0],[.16,0]]],
  [[[0,0],[0,1],[1,0],[1,1]]],
  [[[0,0],[0,1],[.63,1],[1,.76],[1,.24],[.63,0],[0,0]]],
  [[[0,0],[.45,1],[.56,1],[1,0]],[[.22,.39],[.78,.39]]]
 ]
 glyphs.forEach((paths,i)=>{
  const point=([u,v])=>p(.041+.029*v,.408,-.171+.038*i+.028*u)
  for(const path of paths)for(let k=1;k<path.length;k++){
   lid.bar(steel,point(path[k-1]),point(path[k]),.005,.005)
  }
 })
 const cap=p(-.064,.409,-.082)
 lid.disk(iron,add(cap,Y,-.008),Y,.033,.019,24)
 lid.disk(black,cap,Y,.03,.019,24)
 lid.box(iron,add(cap,Y,.011),[.013,.009,.049],.003)
 for(const z of [-.17,.181])lid.disk(black,p(.006,.404,z),Y,.009,.009,8)
 const stick=c.item('Dipstick and guide tube','engine',[-.08,.37,-.41])
 stick.path(steel,[p(-.103,-.052,.054),p(-.118,.109,.055),p(-.119,.309,.055),p(-.042,.392,.055)],.004)
 stick.box(black,p(-.042,.402,.055),[.023,.02,.035],.005)
}

function induction(c,p,t,fl5){
 const inlet=c.item('Intake plenum and individual runners','intake',[.31,.36,-.13],{housing:true})
 inlet.disk(rubber,p(.176,.199,0),Z,.052,.386,26)
 for(const z of [-.141,-.047,.047,.141]){
  inlet.disk(aluminum,p(.083,.249,z),X,.031,.017,16)
  inlet.path(black,[p(.079,.249,z),p(.119,.267,z),p(.166,.269,z),p(.193,.24,z),p(.176,.2,z)],.024,22,12)
  inlet.disk(iron,p(.135,.269,z),X,.026,.007,14)
 }
 for(const z of [-.166,-.096,0,.096,.166])inlet.disk(slate,p(.176,.199,z),Z,.055,.006,20)
 const throttle=c.item('Electronic throttle body and MAP sensor','intake',[.33,.24,.32])
 throttle.disk(aluminum,p(.176,.199,.222),Z,.041,.078,24)
 throttle.disk(iron,p(.176,.199,.191),Z,.047,.012,20)
 throttle.box(black,p(.218,.202,.223),[.043,.067,.054],.008)
 throttle.box(iron,p(.177,.253,.09),[.027,.033,.042],.004)
 const filter=c.item('Air cleaner, pleated filter and intake scoop','intake',[-.43,.41,.37],{housing:true})
 const x=p(-.195,0,0)[0],z=.343,y=fl5?.672:.681
 filter.box(rubber,[x,y-.039,z],[.227,.14,.202],.021)
 filter.box(ivory,[x,y+.022,z],[.231,.014,.205],.005)
 filter.box(black,[x,y+.062,z],[.231,.078,.203],.018)
 for(let i=-5;i<=5;i++)filter.box(slate,[x+.016*i,y+.101,z+.028],[.007,.01,.103],.003)
 for(const side of [-1,1]){
  filter.box(iron,[x+.069*side,y+.022,z-.104],[.025,.047,.009],.002)
  filter.bar(iron,[x+.069*side,y-.101,z+.043],[x+.069*side,.434,.445],.022,.013)
 }
 const nose=c.front+.248
 filter.box(black,[nose+.028,.679,.322],[.134,.024,.186],.007)
 for(const side of [-1,1])filter.box(rubber,[nose+.03,.716,.322+side*.087],[.133,.077,.012],.004)
 filter.box(slate,[nose+.023,.752,.322],[.137,.009,.182],.004)
 filter.box(black,[nose+.086,.715,.322],[.016,.066,.17])
 filter.path(rubber,[[nose+.078,.714,.322],[nose+.14,.716,.323],[x-.105,y+.043,z]],.051,15,16)
 const tube=c.item('MAF housing, resonator and turbo inlet duct','intake',[-.435,.49,-.095])
 const boot=[x,y+.052,.235]
 tube.disk(slate,boot,Z,.052,.071,22)
 tube.box(black,add(boot,Y,.053),[.049,.026,.033],.003)
 tube.box(iron,add(boot,Y,.065),[.028,.008,.02])
 for(let i=0;i<10;i++)tube.disk(i%2?black:slate,[x,y+.052,.206-i*.011],Z,.048,.01,20)
 hose(tube,[[x,y+.052,.215],[x,y+.052,.098],t(.008,.15,.189),t(.003,.127,.129),
  t(0,.053,.136),t(0,0,.117),t(0,0,.074)],.039,fl5?rubber:aluminum)
 // The 2023-on resonator is a separate low black chamber over the duct.
 if(fl5){
  tube.box(black,t(0,.196,-.023),[.141,.046,.224],.016)
  tube.box(slate,t(0,.195,-.023),[.143,.007,.226],.003)
  for(const s of [-1,1])tube.disk(iron,t(.037,.219,s*.08-.023),Y,.008,.007,8)
 }else tube.box(slate,t(.007,.192,.24),[.041,.012,.112],.005)
}

function boost(c,p,t,fl5){
 // Exhaust ports converge inside the cylinder head. No external headers.
 const ports=c.item('Integrated exhaust ports and turbine flange','engine',[-.235,.252,-.315])
 for(const z of [-.141,-.047,.047,.141]){
  ports.path(iron,[p(-.044,.242,z),p(-.076,.243,z*.86),p(-.096,.249,z*.47),
   p(-.106,.245,-.036)],.016,12)
 }
 ports.disk(aluminum,p(-.106,.243,-.036),X,.043,.054,16)
 ports.rod(heat,p(-.129,.243,-.036),t(.032,.043,-.036),.032)
 ports.box(iron,p(-.129,.243,-.036),[.009,.084,.086],.005)
 for(const s of [-1,1])for(const k of [-1,1]){
  ports.disk(steel,p(-.138,.243+s*.033,-.036+k*.034),X,.007,.015,6)
 }
 const hot=c.item('Turbine outlet, catalyst shield and oxygen probe','exhaust',[-.496,-.078,-.271])
 const outlet=t(0,0,-.075)
 const can=t(-.003,-.158,-.136)
 hot.path(heat,[outlet,t(0,-.003,-.109),t(-.003,-.047,-.136),add(can,Y,.059)],.032,20,12)
 hot.lathe(steel,can,Y,[[.031,-.112],[.061,-.076],[.062,.057],[.031,.096]],24)
 for(const d of [-.072,-.051,.047])hot.disk(iron,add(can,Y,d),Y,.064,.005,22)
 hot.disk(steel,t(-.05,-.051,-.136),X,.012,.063,6)
 const bottom=add(can,Y,-.109)
 const x=p(0,0,0)[0]
 hot.path(heat,[bottom,[x-.218,.203,-.261],[x-.139,.171,-.204],[x,.171,-.125],
  [x+.153,.171,-.068],c.motor.exhaust[0]],.028,32,12)
 hot.disk(steel,c.motor.exhaust[0],X,.036,.011,16)
 const shield=c.item('Turbo heat shield and electronic wastegate','boost',[-.54,.254,-.39])
 shield.box(aluminum,t(-.063,.018,-.054),[.023,.109,.127],.009)
 shield.box(steel,t(-.011,.07,-.054),[.127,.016,.128],.007)
 for(let i=0;i<4;i++)shield.box(iron,t(-.075,-.017+i*.018,-.054),[.005,.005,.088],.002)
 shield.box(black,t(-.054,-.016,.039),[.057,.056,.073],.011)
 shield.rod(brass,t(-.065,-.017,.026),t(-.064,-.035,-.048),.004)
 shield.disk(steel,t(-.064,-.035,-.048),Z,.009,.008,8)
 const lube=c.item('Turbo oil feed, gravity drain and coolant pipes','boost',[-.161,.085,-.392])
 hose(lube,[p(-.104,.154,-.093),t(.065,.044,-.083),t(.023,.043,0),t(0,.018,0)],.004,brass)
 hose(lube,[t(0,-.018,0),t(.013,-.09,0),p(-.116,-.052,0),p(-.084,-.093,0)],.009)
 for(const s of [-1,1]){
  hose(lube,[t(.021,.008*s,0),t(.052,.031*s,.018),p(-.122,.184+s*.036,.065),
   p(-.083,.184+s*.036,.065)],.007,aluminum)
 }
 const intercooler=c.item('Front air-to-air intercooler','boost',[-.75,.047,.13])
 const ix=c.front+.144,iy=fl5?.31:.319
 intercooler.box(slate,[ix,iy,0],[.059,.148,.584],.004)
 for(let j=-8;j<=8;j++)intercooler.box(aluminum,[ix-.031,iy+j*.008,0],[.005,.004,.579])
 for(const side of [-1,1]){
  intercooler.box(iron,[ix,iy,side*.312],[.065,.153,.052],.011)
  intercooler.disk(aluminum,[ix,iy,side*.342],Z,.036,.035,16)
  intercooler.bar(steel,[ix,iy+.052,side*.321],[ix+.099,iy+.146,side*.41],.022,.012)
  intercooler.disk(black,[ix,iy+.052,side*.321],X,.009,.071,6)
  const line=c.item(side<0?'Compressor discharge and hot-side hose':'Intercooler outlet and throttle hose',
   'boost',[-.46,.146,side*.546])
  const route=[[ix,iy,side*.346],[ix,iy,side*.461],[ix+.03,iy+.011,side*.559],
   [ix+.143,iy+.054,side*.569],[ix+.223,iy+.077,side*.516]]
  if(side<0)route.push(t(-.082,-.189,-.218),t(-.105,-.148,-.139),t(-.093,-.099,.034),t(-.09,-.032,.036),t(-.047,0,.036))
  else route.push(p(-.261,.076,.493),p(-.185,.171,.322),p(-.051,.217,.287),
   p(.094,.214,.293),p(.167,.199,.292),p(.176,.199,.258))
  hose(line,route,.029)
  for(let j=1;j<=3;j++){
   const dir=axis(route[j-1],route[j+1])
   line.disk(aluminum,route[j],dir,.032,.013,16)
  }
 }
 const bypass=c.item('Compressor bypass valve and recirculation hose','boost',[-.54,.32,.124])
 bypass.disk(iron,t(-.045,.041,.035),Y,.024,.05,16)
 bypass.disk(black,t(-.045,.065,.035),Y,.022,.021,16)
 hose(bypass,[t(-.045,.064,.035),t(-.041,.091,.083),t(.004,.128,.112),t(.009,.137,.138)],.011)
}

function service(c,p,t,fl5){
 const [x,y]=c.motor.origin
 const battery=c.item('12 V battery, tray and hold-down','engine',[.13,.535,.622])
 const bx=x+.045,bz=.309,by=y+.294
 battery.box(iron,[bx,by-.104,bz],[.234,.017,.184],.006)
 battery.box(black,[bx,by,bz],[.214,.199,.163],.013)
 battery.box(slate,[bx,by+.09,bz],[.221,.027,.167],.008)
 battery.box(iron,[bx,by+.109,bz],[.019,.015,.188],.002)
 for(const s of [-1,1]){
  const z=bz+s*.087
  battery.disk(steel,[bx,by,z],Y,.004,.226)
  battery.disk(aluminum,[bx,by+.117,z],Y,.008,.008,6)
  battery.bar(iron,[bx+.079*s,by-.107,bz],[bx+.079*s,y+.108,bz],.02,.022)
  battery.disk(steel,[bx+s*.078,by+.113,bz-.048],Y,.015,.027)
 }
 battery.box(red,[bx-.078,by+.117,bz-.048],[.066,.034,.061],.004)
 battery.box(ivory,[bx+.054,by+.105,bz+.029],[.067,.002,.055])
 for(let i=-2;i<=2;i++)battery.box(iron,[bx+.054,by+.107,bz+.008*i+.029],[.052,.002,.002])
 const electrical=c.item('Fuse box, ECM and battery cables','engine',[-.152,.47,.764])
 const fuse=[x-.131,by+.005,.503]
 electrical.box(black,fuse,[.226,.134,.11],.009)
 electrical.box(slate,add(fuse,Y,.067),[.238,.024,.119],.009)
 for(let i=-3;i<=3;i++)electrical.box(iron,add(add(fuse,Y,.08),X,.022*i),[.005,.004,.078])
 for(const s of [-1,1])electrical.bar(iron,add(fuse,X,s*.076),[fuse[0]+s*.076,.429,.447],.014,.024)
 electrical.box(aluminum,[bx,by,.423],[.136,.146,.022],.004)
 for(let i=-5;i<=5;i++)electrical.box(iron,[bx+i*.011,by,.436],[.005,.123,.008])
 electrical.path(rubber,[[bx+.078,by+.118,bz-.048],[bx+.121,by+.102,.249],
  [bx+.149,by+.005,.284],[bx+.138,.497,.318]],.009)
 electrical.path(black,[[bx-.081,by+.115,bz-.048],[bx-.106,by+.11,.31],
  [bx-.108,by+.087,.43],[fuse[0],fuse[1],.475]],.012)
 const harness=c.item('Engine harness, coil leads and turbine sensor loom','engine',[.228,.42,.455])
 const backbone=p(.111,.325,.016)
 harness.path(black,[[bx,by+.057,.422],[bx+.116,by+.058,.399],[bx+.178,by+.049,.172],
  [bx+.175,by+.067,.03],backbone,p(.106,.326,-.154)],.012)
 for(const z of [-.141,-.047,.047,.141]){
  harness.path(rubber,[p(.11,.325,z),p(.066,.337,z),p(0,.346,z)],.006)
  harness.box(iron,p(.019,.346,z),[.024,.014,.025],.002)
 }
 harness.path(black,[p(.106,.326,-.154),p(.089,.338,-.241),p(-.119,.312,-.273),
  t(-.091,.128,-.227),t(-.113,-.03,-.153),t(-.077,-.05,-.136)],.004)
 harness.path(rubber,[backbone,p(.115,.296,.159),p(-.078,.304,.281),
  [x-.195,by+.098,.235]],.006)
 const starter=c.item('Starter motor and solenoid','engine',[.24,.067,.45])
 starter.disk(iron,p(.133,.067,.203),Z,.036,.121,18)
 starter.disk(aluminum,p(.133,.067,.254),Z,.04,.023,18)
 starter.disk(slate,p(.17,.088,.192),Z,.02,.079)
 starter.path(black,[p(.17,.088,.213),p(.186,.139,.286),[bx-.085,.541,.166],
  [bx-.113,by+.045,.196],[bx-.081,by+.114,bz-.048]],.009)
 const fuel=c.item('Cam-driven high pressure fuel pump and steel rail supply','intake',[.284,.398,.178])
 const pump=p(.043,.285,.227)
 fuel.disk(iron,pump,Z,.036,.064,16)
 fuel.disk(aluminum,add(pump,Y,.018),Y,.026,.078,18)
 fuel.box(black,add(pump,Y,.055),[.045,.028,.045],.004)
 hose(fuel,[add(pump,X,.019),p(.096,.31,.228),p(.103,.292,.207),p(.076,.292,.191)],.004,steel)
 const feed=c.item('Low pressure fuel supply and line clips','frame',[.075,-.25,.438])
 const tank=[c.axis-.698,c.floor+.096,.311]
 feed.path(rubber,[tank,add(tank,Y,.038),[.495,.349,.318],[.39,.209,.306],[.331,.162,.292],
  [.137,.162,.292],[-.689,.162,.292],[-.913,.162,.292],[-1.027,.263,.255],[-1.1,.51,.191],
  p(.307,.349,.293),add(pump,Y,.049)],.005)
 for(const x of [.208,-.155,-.518,-.884])feed.box(iron,[x,.165,.292],[.017,.016,.037],.003)
 const coolant=c.item('Coolant reserve tank, vent and return','cooling',[-.27,.415,-.569])
 const z=-.507,rx=x-.145,ry=y+.309
 coolant.box(ivory,[rx,ry,z],[.166,.116,.138],.033)
 coolant.box(0xb6b59c,[rx,ry,z],[.174,.009,.144],.004)
 coolant.disk(black,[rx+.038,ry+.066,z+.01],Y,.023,.027,16)
 coolant.disk(steel,[rx+.038,ry+.081,z+.01],Y,.02,.005,16)
 coolant.disk(red,[rx+.038,ry+.085,z+.01],Y,.011,.004,14)
 coolant.bar(iron,[rx+.052,ry-.047,z],[rx+.091,.466,z+.057],.025,.019)
 hose(coolant,[[rx-.067,ry+.021,z],[rx-.13,ry+.012,z],[c.front+.299,.626,-.505],
  [c.front+.255,y+.196,-.506]],.006)
 hose(coolant,[[rx,ry-.055,z],[rx-.08,ry-.114,-.45],[x-.158,y+.175,-.289],c.motor.coolant[0]],.008)
 const washer=c.item('Washer reservoir and filler neck','frame',[-.398,.219,-.64])
 const neck=[rx-.143,.707,-.526]
 washer.box(0xc8d6d4,[rx-.151,.48,-.546],[.098,.168,.092],.02)
 washer.path(ivory,[[rx-.151,.53,-.546],[rx-.144,.614,-.544],neck],.022)
 washer.disk(blue,neck,Y,.029,.016,16)
 washer.box(blue,add(neck,Z,.027),[.02,.012,.026],.004)
 const belt=c.item('Accessory belt, alternator and compressor drive','engine',[-.13,.153,-.618])
 const sizes=[[0,0,.061],[-.138,.035,.04],[-.114,.144,.028],[.022,.169,.026],[.087,.082,.029]]
 for(const [dx,dy,r] of sizes){
  belt.disk(iron,p(dx,dy,-.256),Z,r,.027,24)
  belt.disk(black,p(dx,dy,-.257),Z,r+.002,.019,24)
  belt.disk(steel,p(dx,dy,-.273),Z,r*.59,.008,16)
  belt.disk(slate,p(dx,dy,-.28),Z,.01,.009,6)
  belt.disk(aluminum,p(dx,dy,-.218),Z,.014,.057)
 }
 for(let i=0;i<sizes.length;i++){
  const [a,b,r]=sizes[i],[u,v,s]=sizes[(i+1)%sizes.length]
  const angle=Math.atan2(v-b,u-a)+Math.acos((r-s)/Math.hypot(u-a,v-b))
  const edge=(x,y,k)=>p(x+k*Math.cos(angle),y+k*Math.sin(angle),-.257)
  belt.bar(black,edge(a,b,r),edge(u,v,s),.006,.019)
 }
 const alt=c.item('Alternator, cooling slots and charge lead','engine',[-.277,.22,-.534])
 const center=p(-.114,.144,-.202)
 alt.disk(aluminum,center,Z,.053,.091,24)
 circle(12,a=>{
  const point=add(add(center,X,.036*Math.cos(a)),Y,.036*Math.sin(a))
  alt.disk(iron,add(point,Z,-.046),Z,.007,.006,8)
  alt.bar(brass,add(point,Z,-.021),add(point,Z,.031),.012,.037)
 })
 alt.path(black,[center,p(-.162,.218,-.182),p(-.143,.312,-.239),p(.097,.338,-.215)],.007)
 const ac=c.item('A/C compressor, condenser lines and service valves','cooling',[-.358,-.061,-.498])
 ac.disk(aluminum,p(-.138,.035,-.185),Z,.052,.119,22)
 for(const s of [-1,1]){
  const start=p(-.16,.035+s*.024,-.184)
  const service=[x-.295,.416+s*.054,-.421]
  const end=[c.front+.212,.418+s*.112,-.448]
  hose(ac,[start,p(-.225,.035+s*.028,-.224),service,
   [c.front+.323,.415+s*.111,-.564],[c.front+.213,.415+s*.111,-.559],end],s>0?.006:.008,aluminum)
  ac.disk(iron,service,Y,.008,.031)
  ac.disk(blue,add(service,Y,.018),Y,.009,.01)
 }
}

function mounting(c,p){
 const mounts=c.item('Hydraulic engine mounts and lower torque link','frame',[.064,-.061,-.542])
 for(const s of [-1,1]){
  const bush=p(.027,.117,.162+s*.445)
  mounts.disk(iron,bush,Y,.046,.057,20)
  mounts.disk(black,add(bush,Y,.019),Y,.034,.045,20)
  mounts.disk(steel,add(bush,Y,.046),Y,.012,.014,6)
  mounts.bar(iron,bush,[bush[0],.378,s*.443],.042,.034)
  const attach=s>0?p(.051,.055,.571):p(.051,.102,-.193)
  mounts.bar(aluminum,attach,add(bush,Y,.029),.058,.02)
  mounts.disk(steel,attach,Y,.011,.039,6)
 }
 const rear=p(.292,-.117,.217),bridge=p(.395,-.131,.224)
 mounts.disk(rubber,rear,Z,.043,.047,14)
 mounts.disk(steel,rear,Z,.012,.056,6)
 mounts.bar(aluminum,rear,bridge,.024,.049)
 mounts.disk(rubber,bridge,Z,.03,.046,14)
 const clutch=c.item('Clutch master, hydraulic line and slave cylinder','gearbox',[.305,.309,.556])
 const master=[c.base-.05,c.floor+.344,.542]
 clutch.disk(aluminum,master,X,.018,.104,16)
 clutch.rod(steel,master,[c.base+.078,c.floor+.347,.51],.006)
 clutch.disk(ivory,add(master,Y,.055),Y,.027,.082,18)
 clutch.disk(black,add(master,Y,.1),Y,.029,.013,18)
 const slave=p(-.103,.104,.268)
 clutch.disk(iron,slave,X,.019,.105,18)
 clutch.rod(steel,add(slave,X,.044),p(0,.093,.269),.007)
 clutch.box(aluminum,add(slave,Y,-.017),[.058,.026,.042],.003)
 hose(clutch,[add(master,X,-.041),[c.base-.151,.66,.528],[c.base-.216,.702,.306],
  [c.base-.247,.684,.146],p(.178,.31,.305),p(-.06,.193,.282),add(slave,Y,.016)],.005,steel)
 const shift=c.item('Gear selector tower and twin shift cables','gearbox',[.414,.227,.476])
 const selector=p(.119,.139,.503)
 shift.box(aluminum,selector,[.082,.05,.081],.009)
 shift.disk(iron,selector,Y,.013,.107)
 for(const s of [-1,1]){
  const lug=add(add(selector,Y,.018*s),Z,.045*s)
  shift.bar(iron,add(selector,Y,.018*s),lug,.014,.009)
  shift.disk(steel,lug,Y,.012,.016,12)
  hose(shift,[lug,add(lug,X,.076),p(.327,.16,.433+s*.035),[-1.08,.482,.163+s*.027],
   [-.923,.425,s*.022],[-.612,.389,s*.022],[-.436,.369,s*.022]],.008)
 }
}

export function hondaTypeR(c){
 if(c.id!=='civictyper'&&c.id!=='fk8')return
 const fl5=c.id==='civictyper'
 const [x,y,z]=c.motor.origin
 const p=(u,v,w)=>[x+u,y+v,z+w]
 const t=(u,v,w)=>p(u-turboX,v+turboY,w)
 camCover(c,p)
 induction(c,p,t,fl5)
 boost(c,p,t,fl5)
 service(c,p,t,fl5)
 mounting(c,p)
}
