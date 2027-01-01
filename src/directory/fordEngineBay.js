import {fordAccessories} from './fordAccessories.js'
import {X,Y,Z,axis,lerp,rot,Casting} from '../cars/castings.js'
import {MeshStandardMaterial,Shape,Path,ExtrudeGeometry} from 'three'

const rubber=0x191d22,black=0x24282e,poly=0x343940,edge=0x464d54,steel=0xa6b1ba,alloy=0xc3cace
const yellow=0xf8c32b,red=0xc72425,white=0xdee2d6,blue=0x2274c9

export function fordCoolantPath(start,end,upper){
 const [x,y,z]=start
 const lift=upper?.036:-.034
 return [start,[x+.061,y,z],[x+.134,y+lift,z*.76],[end[0]-.064,y+lift,z*.48],
  [end[0]-.05,end[1]+lift,end[2]],end]
}

// Ford owner guides, Bronco 2.3L p.71 and Edge 2.0L p.282.
// Vehicle +Z is the driver's side. Use the front axle as the shared T6 datum.
export function fordEngineBay(c,pack){
 const {axis:a,item}=c,truck=c.id.startsWith('bronco')
 const {rx,ry,w,fw}=pack
 const sx=truck?-a+.285:-a-.105,sy=truck?1.048:.948,sz=truck?-.554:-.545
 const tank=item('Expansion reservoir, pressure cap and bleed hoses','cooling',[-.13,.61,-.68])
 tank.box(0xe08b46,[sx,sy-.04,sz],[.218,.092,.155],.034)
 tank.box(white,[sx,sy+.027,sz],[.23,.082,.169],.032)
 tank.box(0xbec5bd,[sx,sy,sz],[.236,.009,.175],.004)
 tank.disk(white,[sx-.038,sy+.068,sz],Y,.038,.041,20)
 tank.disk(black,[sx-.038,sy+.092,sz],Y,.036,.023,24)
 tank.disk(yellow,[sx-.038,sy+.104,sz],Y,.014,.002)
 tank.path(rubber,[[sx,sy-.05,sz],[sx-.07,sy-.132,sz+.08],[rx+.17,ry+.078,-.436],[rx,ry+.132,-w/2]],.014,26)
 tank.path(black,[[sx,sy+.04,sz+.072],[sx+.09,sy+.044,sz+.147],[fw-.06,sy-.065,-.208],[c.motor.origin[0],c.motor.coverY,-.08]],.008,26)
 const p={...pack,a,truck,fw,m:c.motor,item,part:c.part,id:c.id}
 distribution(p)
 induction(p)
 fordAccessories(c,pack)
 surround(p)
 harness(p)
}

function distribution({a,truck,fw,item,m}){
 const bx=-a-(truck?.292:.022),by=truck?.987:.918,bz=truck?.518:.42
 const tray=item('AGM battery, tray, clamp and positive terminal','engine',[-.52,.49,.79])
 const pos=(x,y,z)=>[bx+x,by+y,bz+z]
 const w=truck?.278:.186,l=truck?.185:.262
 tray.box(edge,pos(0,-.106,0),[l+.028,.029,w+.03],.011)
 tray.box(rubber,pos(0,0,0),[l,.194,w],.012)
 tray.box(black,pos(0,.091,0),[l+.005,.021,w+.005],.006)
 for(let j=-2;j<=2;j++)tray.box(poly,pos(0,.103,j*w*.152),[l-.063,.006,.012],.002)
 for(const s of [-1,1]){
  tray.box(black,pos(.003,.002,s*w*.49),[l+.007,.017,.012])
  tray.rod(steel,pos(-l*.515,-.11,s*.017),pos(-l*.515,.118,s*.017),.004)
  tray.disk(alloy,pos(-l*.515,.12,s*.017),Y,.008,.008,6)
  tray.bar(edge,pos(-l*.54,-.102,s*w*.41),pos(-l*.62,-.218,s*w*.41),.018,.034)
 }
 tray.box(edge,pos(0,.112,0),[l+.023,.014,.026],.004)
 const boot=pos(l*.23,.123,-w*.314),ground=pos(l*.23,.123,w*.314)
 tray.disk(steel,ground,Y,.016,.045,16)
 tray.box(red,boot,[.084,.048,.071],.008)
 for(const d of [0,1])tray.box(0xff6057,[boot[0],boot[1]+.024,boot[2]],d?[.004,.003,.026]:[.026,.003,.004])
 tray.box(0xc5ced0,pos(-l*.26,.106,w*.281),[.048,.003,.062])
 for(let j=-2;j<=2;j++)tray.box(poly,pos(-l*.26+j*.006,.108,w*.277),[.002,.001,.045])
 const fx=-a+(truck?.252:-.266),fy=truck?1.082:.907,fz=truck?.575:.545
 const fuse=item('Power distribution box, relays and fuse bank','engine',[.04,.62,.93])
 fuse.box(rubber,[fx,fy,fz],[truck?.237:.216,.139,.141],.013)
 fuse.box(edge,[fx,fy+.061,fz],[truck?.242:.221,.013,.149],.005)
 fuse.box(black,[fx,fy+.078,fz],[truck?.244:.224,.031,.151],.01)
 fuse.box(poly,[fx,fy+.094,fz],[.079,.003,.05],.001)
 for(const s of [-1,1]){
  fuse.box(edge,[fx+.086*s,fy+.067,fz-.078],[.03,.038,.011])
  fuse.box(poly,[fx+.058*s,fy-.058,fz],[.054,.043,.129])
 }
 const cables=item('Battery cables and junction box wiring loom','engine',[-.43,.74,.48])
 cables.path(0x872623,[boot,[bx+.091,by+.128,bz-.131],[bx+.133,by+.043,bz-.126],[fx,fy-.024,fz-.113],[fx,fy-.03,fz]],.012,31)
 cables.path(rubber,[ground,[bx-.039,by+.121,bz+w*.43],[bx-.074,by+.042,.679],[bx-.064,by-.08,.702]],.011,18)
 cables.path(black,[boot,[bx+.009,by+.117,bz-.14],[bx,by,.292],[m.origin[0]+.23,m.origin[1]+.042,.138]],.012,22)
 cables.path(rubber,[[fx,fy-.012,fz],[fx+.1,fy-.07,fz-.056],[fw-.085,.889,.503],[fw-.067,.987,.183],[fw,.941,.087]],.015,24)
}

function ribs(kit,p,q,r,n){
 const v=axis(p,q)
 kit.rod(rubber,p,q,r,r,20)
 for(let j=0;j<n;j++)kit.disk(poly,lerp(p,q,(j+.5)/n),v,r+.004,.006,18)
 for(const f of [0,1])kit.disk(steel,lerp(p,q,f),v,r+.004,.011,20)
}

function induction({a,truck,item,m,rx}){
 const hx=-a-(truck?.289:.374),hy=truck?.993:.924,hz=truck?-.525:.334
 const filter=item('Air cleaner, pleated filter and MAF sensor','intake',[-.61,.52,truck?-.84:.56])
 const w=truck?.272:.222,l=truck?.235:.284
 filter.box(rubber,[hx,hy-.041,hz],[l,.149,w],.022)
 filter.box(edge,[hx,hy+.015,hz],[l+.012,.013,w+.012],.005)
 filter.box(black,[hx,hy+.05,hz],[l+.007,.072,w+.002],.028)
 for(let j=-4;j<=4;j++)filter.box(0x303439,[hx+.012,hy+.086,hz+j*.019],[l-.086,.007,.008],.003)
 for(const s of [-1,1]){
  filter.box(steel,[hx+s*.068,hy+.013,hz-w/2-.005],[.016,.044,.009],.003)
  filter.bar(edge,[hx+s*.081,hy-.089,hz],[hx+s*.099,hy-.203,hz+(truck?-.071:.073)],.041,.028)
 }
 const mouth=item('Cold air snorkel and inlet bell','intake',[-.96,.35,truck?-.51:.24])
 const mx=rx-.026,my=truck?1.076:.962,mz=truck?-.476:.289
 mouth.bar(black,[hx-.072,hy+.003,hz],[mx,my,mz],.088,.167)
 mouth.box(poly,[mx,my,mz],[.043,.106,.188],.019)
 mouth.box(0x080b0f,[mx-.021,my,mz],[.009,.077,.159],.004)
 const air=item('Intake hose, resonator and turbo inlet','intake',[-.29,.99,-.56])
 const [x,y,z]=m.origin
 const p=truck?[hx,hy+.039,-.362]:[hx+.037,hy+.045,.234]
 const q=truck?[hx,hy+.039,-.221]:[hx+.176,hy+.079,.131]
 air.rod(black,[hx,hy+.04,hz],p,.052,.048,20)
 ribs(air,p,q,.046,13)
 air.box(rubber,[p[0],p[1]+.046,p[2]],[.063,.032,.038],.007)
 air.box(edge,[p[0],p[1]+.064,p[2]],[.041,.008,.021],.003)
 air.path(rubber,[p,[p[0]-.046,p[1]+.08,p[2]],[hx-.097,hy+.087,hz],[hx-.105,hy+.02,hz]],.005,17)
 const end=m.compressor
 const bends=truck?[[x-.206,1.058,-.183],[x-.123,1.033,-.227],[x-.117,.947,-.231]]:
  [[x+.314,.993,.028],[x+.368,.934,-.148],[x+.318,.763,-.245]]
 air.path(black,[q,...bends,end],.045,32,16)
 air.box(black,truck?[x-.083,.991,-.277]:[x+.357,.867,-.167],[.143,.11,.119],.022)
 air.disk(steel,end,truck?X:Z,.049,.015,22)
 for(const hot of [true,false]){
  const pipe=item(hot?'Turbo outlet and hot charge pipe':'Cold charge pipe and throttle elbow','intake',[-.73,hot?.19:.67,hot?-.56:.43])
  const port=[m.coolerX,m.coolerY,hot?-.308:.308]
  const target=hot?m.discharge:m.throttle
  const points=truck?(hot?[[rx-.035,.528,-.434],[rx+.095,.571,-.469],[x-.24,.831,-.342],[x-.101,.879,-.325]]:
   [[rx-.033,.534,.427],[rx+.098,.563,.446],[x-.292,.892,.313],[x-.264,1.029,.244],[x-.254,1.037,.18]]):
   (hot?[[rx+.111,.474,-.443],[x-.126,.55,-.477],[x+.226,.616,-.434],[x+.312,.632,-.299]]:
    [[rx+.088,.516,.362],[x-.31,.683,.235],[x-.312,.701,-.281],[x-.193,.709,-.431]])
  pipe.path(hot?poly:rubber,[port,...points,target],.033,42,14)
  pipe.disk(steel,target,truck?X:Z,.037,.014,18)
  pipe.disk(edge,port,Z,.041,.036,18)
  for(const i of [1,2])pipe.disk(steel,points[i],axis(points[i-1],points[i+1]),.0365,.012,18)
 }
}

// Continuous painted return flanges, pressed shock towers and splash protection.
function surround({a,truck,id,rx,fw,item,part,bolts}){
 const paint=new MeshStandardMaterial({color:truck?0x4b7286:0x343a42,metalness:.42,roughness:.34})
 paint.userData.bodyPaint=true
 const tx=-a+.045,ty=truck?.973:.894
 for(const s of [-1,1]){
  const side=s>0?'Driver':'Passenger',z=s*.51
  const mount=part(side+' inner fender apron and shock tower','frame',[-.26,.43,.78*s])
  const press=new Casting()
  const front=rx+(truck?-.032:.163),length=fw-front
  // The painted return ends above the crown of the black wheelhouse.
  press.box(0xffffff,[(fw+front)/2,truck?1.027:.942,s*(truck?.718:.664)],[length,truck?.14:.15,.033],.013)
  press.box(0xffffff,[(fw+front)/2,truck?1.09:1.015,s*(truck?.719:.655)],[length,.03,.115],.014)
  press.box(0xffffff,[tx,.81,s*.54],[.324,.041,.142],.019)
  press.rod(0xffffff,[tx,.748,z],[tx,ty,z],.099,.092,28)
  press.disk(0xffffff,[tx,ty,z],Y,.105,.017,32)
  press.bar(0xffffff,[tx-.086,ty-.025,z],[tx-.334,.86,s*.57],.043,.056)
  press.bar(0xffffff,[tx+.086,ty-.025,z],[tx+.316,.886,s*.57],.043,.056)
  press.bake(mount,paint)
  const studs=Array.from({length:3},(_,n)=>{
   const t=n*2*Math.PI/3
   return [tx+.077*Math.cos(t),ty+.014,z+.077*Math.sin(t)]
  })
  bolts(mount,studs,Y,.011)
 }
 const pan=item('Lower splash shield and inner fender liners','frame',[-.32,-.57,.07])
 for(const s of [-1,1]){
  pan.box(rubber,[(fw+rx)/2+(truck?0:.101),.564,s*.562],[fw-rx-(truck?0:.202),.396,.019],.008)
  pan.box(black,[(fw+rx)/2+(truck?0:.101),.737,s*.574],[fw-rx-(truck?0:.202),.026,truck?.076:.068],.009)
  pan.box(black,[tx,ty+.014,s*.51],[.074,.026,.074],.012)
  pan.disk(steel,[tx,ty+.032,s*.51],Y,.016,.017,8)
 }
 if(truck){
  for(const s of [-1,1])pan.box(rubber,[-a,.301,s*.489],[.946,.012,.185],.005)
 }else pan.box(rubber,[-1.61,.219,0],[1.067,.019,1.17],.009)
 const shroud=item('Upper core support shroud, hood latch and weatherstrip','frame',[-.86,.77,.035])
 const ux=truck?rx-.084:rx+.006,uy=truck?1.107:.951
 const cap=truck?1.348:1.056
 shroud.box(black,[ux,uy,0],[truck?.177:.112,.043,cap],.016)
 shroud.box(poly,[ux+.067,uy-.032,0],[.044,.116,1.008],.014)
 shroud.path(rubber,[[ux+.057,uy+.026,-.51],[ux+.059,uy+.024,-.339],[ux+.022,uy+.024,-.18],
  [ux+.022,uy+.024,.18],[ux+.059,uy+.024,.339],[ux+.057,uy+.026,.51]],.011,35,10)
 for(const s of [-1,1]){
  shroud.box(poly,[ux+.037,uy-.133,s*.49],[.041,.265,.061],.012)
  shroud.box(rubber,[ux-.021,uy+.021,s*.067],[.063,.007,.066],.003)
  shroud.disk(steel,[ux-.017,uy+.029,s*.077],Y,.009,.007,6)
  for(const d of [.186,.328,.481,.597]){
   if(d>cap/2)continue
   shroud.disk(rubber,[ux-.036,uy+.023,s*d],Y,.012,.007,14)
  }
 }
 shroud.box(rubber,[ux-.018,uy+.023,0],[.063,.006,.106])
 shroud.box(edge,[ux-.023,uy+.031,0],[.033,.017,.073],.003)
 shroud.rod(steel,[ux-.018,uy+.037,-.023],[ux-.016,uy+.04,.031],.009)
 shroud.box(yellow,[ux-.041,uy+.035,-.024],[.035,.023,.018],.004)
 for(let i=0;i<8;i++)shroud.box(rubber,[ux+.004,uy+.022,.247+i*.017],[.062,.003,.01],0,rot(Y,-.29))
 const cowl=item('Windshield plenum, cowl grille and firewall insulation','frame',[-.09,.975,.21])
 const cy=truck?1.169:1.03,cx=truck?fw-.068:fw-.13
 cowl.box(rubber,[fw-.022,cy-.186,0],[.029,.381,1.387],.014)
 cowl.box(black,[cx,cy-.021,0],[truck?.144:.264,.076,1.42],.026)
 cowl.rod(rubber,[cx-.071,cy+.017,-.689],[cx-.071,cy+.017,.689],.013,.013,16)
 for(let j=-27;j<=27;j++)cowl.box(0x121519,[cx,cy+.017,j*.023],[.064,.005,.014],.002)
 for(let j=-5;j<=5;j++)cowl.box(poly,[cx-.069,cy-.018,j*.119],[.012,.061,.008])
 if(truck){
  const wash=item('Washer bottle, filler neck and blue cap','cooling',[-.23,.31,-.93])
  const wx=-a+.158
  wash.box(white,[wx,.927,-.657],[.086,.195,.064],.024)
  wash.path(white,[[wx,.942,-.659],[wx-.039,1.027,-.645],[wx-.076,1.083,-.633],[wx-.085,1.09,-.615]],.022,20,14)
  wash.disk(white,[wx-.085,1.09,-.615],Y,.029,.037,24)
  wash.disk(blue,[wx-.085,1.113,-.615],Y,.033,.016,22)
  wash.box(blue,[wx-.113,1.114,-.615],[.03,.009,.019],.004)
 }
}

function harness({a,truck,rx,fw,item,part,bolts,m}){
 const [x,y,z]=m.origin,t=m.coverY
 const local=(u,h,v)=>truck?[x+u,t+h,z-v]:[x+v,t+h,z+u]
 const controls=item('Ignition wiring loom, ECU and coil connectors','engine',[.09,.84,.34])
 const rear=fw-.135
 controls.box(black,[rear,.946,-.314],[.126,.187,.2],.017)
 for(let i=0;i<9;i++)controls.box(edge,[rear-.061,.881+i*.016,-.314],[.014,.007,.17])
 controls.path(rubber,[local(-.173,.032,.063),local(-.044,.054,.06),local(.151,.047,.064),
  [x+.225,.928,-.116],[rear-.108,1.022,-.217],[rear,1.022,-.31]],.013,32,10)
 const centers=Array.from({length:4},(_,i)=>(i-1.5)*m.spacing*.001)
 for(const u of centers){
  controls.box(black,local(u,.022,.031),truck?[.036,.024,.028]:[.028,.024,.036],.005)
  controls.box(0xb26437,local(u,.034,.029),[.009,.004,.011])
  controls.path(black,[local(u,.022,.031),local(u+.009,.035,.051),local(u,.047,.06)],.007,12)
 }
 const cap=item('Oil filler neck, cap and dipstick','engine',[-.34,.936,.126])
 const fill=local(-.158,truck?.064:.146,-.053)
 cap.rod(black,local(-.158,.015,-.053),fill,.024,.032,20)
 cap.disk(rubber,fill,Y,.035,.022,26)
 cap.box(poly,[fill[0],fill[1]+.013,fill[2]],[.052,.009,.016],.004)
 const dx=truck?x-.126:x-.053,dz=truck?.117:z-.077,dy=truck?1.079:.951
 cap.path(steel,[[x,y-.043,z],[x-.088,y+.153,dz],[dx,dy-.128,dz],[dx,dy-.032,dz]],.006,22)
 cap.disk(yellow,[dx,dy-.02,dz],Y,.011,.04,16)
 cap.path(yellow,Array.from({length:17},(_,i)=>[dx,dy+.018-.022*Math.cos(i*Math.PI/8),dz+.013*Math.sin(i*Math.PI/8)]),.005,24)
 bolts(part('Valve cover bolts','engine',[.11,.77,-.11]),[-1,1].flatMap(s=>[-2,-1,0,1,2].map(j=>local(j*.086,.009,s*.08))),Y)
 const rails=item('Fender wiring looms, relays and ground straps','engine',[-.16,.935,-.34])
 const h=truck?1.135:1.012
 for(const s of [-1,1]){
  const w=s*.681
  const start=[rx+.076,h-.055,w],end=[fw-.144,h-.014,w]
  ribs(rails,start,end,.013,35)
  rails.path(rubber,[end,[fw-.066,h,w],[fw-.058,h,.392*s],[fw-.051,h-.047,.184*s],[fw-.043,h-.027,0]],.016,33,9)
  rails.path(black,[start,[rx-.016,h-.081,s*.663],[rx-.024,h-.065,s*.373],[rx-.022,h-.072,0]],.012,24)
  for(const f of [.22,.56,.84]){
   const p=lerp(start,end,f)
   rails.box(black,p,[.029,.041,.046],.004)
   rails.disk(steel,[p[0],p[1]+.021,p[2]],Y,.006,.005,6)
  }
  const u=rear-.01,v=-.313+s*.053
  rails.box(black,[u,1.045,v],[.069,.049,.04],.005)
  rails.box(steel,[u,1.07,v],[.055,.009,.023],.003)
  rails.path(rubber,[[u,1.047,v],[u-.089,1.025,v],[u-.136,1.018,v-.043],[x-.052,t+.096,v],[x-.117,t+.034,-.095]],.012,35)
 }
 const heat=item('Heater core hoses and firewall unions','cooling',[.076,.56,-.49])
 for(const s of [-1,1]){
  const port=[fw,.843+s*.038,-.159],end=local(.168,-.097,s*.081)
  heat.path(black,[port,[fw-.133,port[1],-.159],[fw-.203,.947+s*.028,-.164+s*.034],
   [x+.136,t+.107,s*.107],end],.015,32,10)
  heat.disk(alloy,[fw-.035,port[1],port[2]],X,.023,.046,18)
  heat.disk(edge,end,Y,.021,.018,12)
 }
 if(!truck)edgeCover(item,x,z,fill,dx,dz)
}

function edgeCover(item,x,z,fill,dx,dz){
 const kit=item('EcoBoost ribbed engine shroud','engine',[-.14,1.14,.08],{housing:true})
 const lid=new Shape()
 lid.moveTo(-.192,-.277)
 lid.lineTo(.092,-.277)
 lid.quadraticCurveTo(.177,-.276,.177,-.209)
 lid.lineTo(.177,.199)
 lid.quadraticCurveTo(.165,.29,.102,.29)
 lid.lineTo(-.148,.29)
 lid.quadraticCurveTo(-.224,.288,-.224,.22)
 lid.lineTo(-.224,-.2)
 lid.quadraticCurveTo(-.223,-.277,-.192,-.277)
 for(const [u,v,r] of [[fill[0],fill[2],.045],[dx,dz,.031]]){
  const hole=new Path()
  hole.absarc(u-x,v-z,r,0,Math.PI*2)
  lid.holes.push(hole)
 }
 const geo=new ExtrudeGeometry(lid,{depth:.035,bevelThickness:.008,bevelSize:.006,bevelSegments:2,curveSegments:10})
 geo.rotateX(Math.PI/2)
 kit.put(geo,black,[x,.881,z])
 for(let j=0;j<7;j++)kit.box(poly,[x-.181+j*.016,.891,z],[.007,.008,.489],.003)
 for(const s of [-1,1])for(const f of [-1,1])kit.disk(rubber,[x+.109*s,.817,z+.167*f],Y,.021,.07)
}
