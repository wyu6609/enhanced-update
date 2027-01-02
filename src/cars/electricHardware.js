import {Casting,X,Y,Z,add,axis,circle,rot} from './castings.js'

// Installed motor end faces, inverter ports and existing coolant line taps
// measured in each chassis. A drive with two motors uses two independent
// end covers and feedback cables, not an extra central differential.
const dark=0x1d252a,poly=0x343e47,steel=0xabb7c1,alloy=0x80939e,bolt=0xd9e2e7
const blue=0x297797,copper=0xb96b38,brass=0xd3aa58,orange=0xef7115,green=0x28675a
const sides=[-1,1]
const units={
 // [shaft X, center height, end face Z, inverter height, inverter edge Z, loop tap]
 model3:[
  [-1.653,.369,-.227,.561,-.204,[-1.87,.485,-.346]],
  [1.653,.369,-.227,.561,-.204,[1.38,.47,-.259]]],
 models:[
  [-1.695,.394,-.227,.586,-.204,[-2.001,.52,-.34]],
  ...sides.map(s=>[1.695,.39,s*.448,.582,s*.425,[1.48,.45,s*.29]])],
 modelx:[
  [-1.698,.408,-.227,.6,-.204,[-2.156,.298,-.34]],
  ...sides.map(s=>[1.698,.413,s*.448,.605,s*.425,[1.4825,.45,s*.29]])],
 cybertruck:[
  [-2.033,.474,-.227,.666,-.204,[-2.255,.52,-.34]],
  [2.033,.474,-.227,.666,-.204,[1.8175,.45,-.29]]],
 taycanct:[
  [-1.185,.411,-.222,.605,-.182,[-1.172,.366,-.64]],
  [1.185,.412,-.222,.625,-.182,[1.452,.45,-.29]]],
 ioniq5n:[
  [-1.752,.363,-.284,.524,-.274,[-1.679,.451,-.207]],
  [1.752,.363,-.284,.524,-.274,[1.404,.441,-.354]]],
 u9:[...sides.map(s=>[-1.653,.379,s*.338,.581,s*.338,[-1.665,.594,s*.412]]),
     ...sides.map(s=>[1.653,.379,s*.338,.581,s*.338,[1.638,.563,s*.385]])],
 seal:[
  [-1.663,.362,-.231,.546,-.2,[-1.905,.52,-.34]],
  [1.663,.362,-.231,.57,-.2,[1.46,.45,-.29]]],
 bz4x:[
  [-1.657,.386,-.207,.591,-.172,[-1.9,.52,-.34]],
  [1.657,.386,-.207,.591,-.172,[1.425,.45,-.29]]]
}

function line(g,path,r=.011,color=dark){
 g.path(color,path,r,path.length*5,10)
 for(const [a,b] of [[path[0],path[1]],[path.at(-1),path.at(-2)]]){
  const v=axis(a,b)
  g.disk(poly,add(a,v,r*.84),v,r*1.31,r*1.78,12)
  g.disk(steel,add(a,v,r*.44),v,r*1.43,r*.32,12)
  g.disk(blue,add(a,v,r*1.54),v,r*1.34,r*.29,12)
 }
}

function pump(g,pos){
 g.disk(poly,pos,Z,.042,.075,22)
 g.disk(alloy,add(pos,Z,.03),Z,.046,.022,22)
 g.disk(dark,add(pos,Z,.044),Z,.023,.015,16)
 g.box(dark,add(pos,Y,.04),[.044,.026,.05],.003)
 for(const s of sides)g.disk(steel,add(add(pos,Z,.043),X,.034*s),Z,.005,.011,6)
}

function exchanger(g,p){
 g.box(poly,p,[.096,.094,.033],.006)
 for(let i=0;i<8;i++)g.box(i%2?alloy:steel,add(p,Z,.019+i*.004),[.09,.086,.003],.002)
 for(const s of sides)for(const k of sides){
  g.disk(bolt,add(add(add(p,Z,.052),X,s*.035),Y,k*.032),Z,.005,.011,6)
 }
}

function positionSensor(g,center,plug,s=Math.sign(center[2])){
 const normal=[0,0,s]
 const point=(angle,r,d)=>[center[0]+r*Math.cos(angle),center[1]+r*Math.sin(angle),center[2]+d*s]
 // Keep the annulus, connector and harness fixed around the rotating shaft.
 g.lathe(alloy,center,normal,[[.022,-.004],[.073,-.004],[.073,.009],[.022,.009],[.022,-.004]],30)
 g.lathe(dark,center,normal,[[.025,.009],[.054,.009],[.054,.023],[.025,.023],[.025,.009]],30)
 circle(12,a=>g.box(copper,point(a,.041,.02),[.019,.01,.012],.002,rot(Z,a)))
 circle(6,a=>g.disk(bolt,point(a,.063,.011),Z,.005,.008,6))
 g.box(poly,add(center,Y,.072),[.053,.029,.034],.004)
 g.box(dark,plug,[.037,.026,.026],.004)
 g.box(brass,add(plug,Y,.014),[.014,.005,.016])
 g.path(dark,[add(center,Y,.071),point(1.47,.097,.031),
  [plug[0],plug[1]-.035,plug[2]+s*.045],plug],.005,20)
}

function driveParts(id,item,[x,y,z,iy,iz,tap]){
 const q=Math.sign(x),s=Math.sign(z),side=id==='u9'||q>0&&units[id].length===3
 const label=(side?(s<0?'Passenger ':'Driver '):'')+(q<0?'front ':'rear ')
 const title=label[0].toUpperCase()+label.slice(1)
 const inspection=q<0?'frontUnit':'rearUnit'
 // On the paired e4 and Plaid motors the reduction pinions face outward.
 // The stationary sensors fit on their inboard, non-drive ends.
 const inner=side?(id==='u9'?.086:.142)*s:z
 const edge=side?(id==='u9'?.086:.165)*s:iz
 const sensor=item(title+'rotor position sensor and signal loom','hybrid',[q*.28,.08,s*.76],{inspection})
 positionSensor(sensor,[x,y,inner],[x+.054,iy+.016,edge],side?-s:s)
 const loop=item(title+'inverter jacket, ports and motor cooling lines','hybrid',[q*.361,.341,s*.407],{inspection})
 const plate=[x,iy,iz+s*.004]
 loop.box(alloy,plate,[.212,.061,.012],.005)
 for(const sign of sides){
  loop.disk(steel,add(add(plate,X,sign*.086),Z,s*.008),Z,.006,.012,6)
  loop.box(steel,add(add(plate,Y,sign*.024),Z,s*.007),[.185,.004,.005])
 }
 const input=[x-.048,iy,iz],output=[x,iy,iz]
 line(loop,[tap,[tap[0],tap[1]+.034,tap[2]+s*.022],
  [x-.092,iy+.021,iz+s*.067],[x-.048,iy,iz+s*.046],input],.01,blue)
 const motorPort=[x-.097,y+.051,z]
 line(loop,[output,add(output,Z,s*.046),[x-.091,y+.124,z+s*.073],
  add(motorPort,Z,s*.038),motorPort],.011)
 // A serviceable oil circuit sits on the end cover. The two Plaid rear
 // machines and both N motors have distinct lubrication branches.
 const oil=id==='model3'||id==='models'||id==='modelx'||id==='cybertruck'||id==='ioniq5n'
 const ret=[x+.098,y+.025,z]
 if(oil){
  const stack=item(title+'drive oil cooler and circulation pump','gearbox',[q*.408,-.223,s*.57],{inspection})
  const cooler=add(ret,X,.025)
  exchanger(stack,cooler)
  const center=[x+.072,y-.086,z]
  pump(stack,center)
  stack.bar(poly,center,add(ret,Y,-.012),.021,.014)
  line(stack,[center,add(center,Z,s*.065),[cooler[0],y-.044,z+s*.072],add(cooler,Y,-.036)],.007)
  line(stack,[add(cooler,Y,.034),[x+.102,y+.118,z+s*.052],[x+.086,iy-.044,iz+s*.046],
   [x+.083,iy-.013,iz]],.009)
 }else{
  loop.disk(alloy,ret,Z,.018,.025)
  line(loop,[ret,add(ret,Z,s*.041),[x+.136,iy-.039,z+s*.064],[x+.084,iy,iz]],.009)
 }
}

function teslaThermal(item,id){
 // The X's front thermal pack is lowered by its existing luggage-tub fit.
 const [x,y,z]={
  model3:[-1.735,.492,-.359],models:[-1.788,.506,-.407],
  modelx:[-1.81,.596,-.407],cybertruck:[-2.028,.603,-.41]
 }[id]
 const g=item('Octovalve, chiller manifold and coolant pumps','cooling',[-.464,.399,-.255])
 const center=[x,y,z]
 g.box(alloy,center,[.048,.119,.214],.012)
 g.disk(steel,add(center,X,.022),X,.061,.032,26)
 g.disk(poly,add(center,X,.048),X,.044,.023,22)
 g.box(dark,add(center,X,.067),[.033,.045,.056],.005)
 circle(8,a=>{
  const port=[x+.036,y+.051*Math.cos(a),z+.051*Math.sin(a)]
  g.disk(poly,port,X,.009,.028)
  g.disk(blue,add(port,X,.014),X,.009,.005)
 })
 for(const s of sides){
  const at=[x+.041,y-.083,z+s*.073]
  pump(g,at)
  line(g,[at,[x+.092,y-.072,z+s*.09],[x+.082,y-.022,z+s*.061],[x+.039,y,z+s*.051]],.009)
 }
 const reservoir=item('Coolant expansion bottle and bleed hose','cooling',[-.372,.581,-.373])
 const tank=[x,y+.111,z]
 reservoir.box(0xd6d7ca,tank,[.092,.088,.176],.025)
 reservoir.box(0x8faeb1,add(tank,Y,-.008),[.095,.006,.18],.002)
 reservoir.disk(poly,add(tank,Y,.047),Y,.025,.021,18)
 reservoir.disk(brass,add(tank,Y,.059),Y,.013,.004,14)
 line(reservoir,[add(tank,Z,-.077),[x+.021,y+.094,z-.113],[x+.041,y+.029,z-.115],
  add(center,Z,-.098)],.006)
}

// Positive Z is vehicle left. The right bank condenses refrigerant.
export function taycanThermal(item){
 const manifold=item('Thermal valve block and three circulation pumps','cooling',[-.26,.35,-.3])
 for(let i=-1;i<=1;i++){
  const pos=[-1.806,.411,.165*i]
  pump(manifold,pos)
  manifold.box(alloy,add(pos,X,.057),[.035,.081,.131],.006)
  for(const s of sides){
   const v=[-1.712,.426,.165*i+s*.034]
   manifold.disk(poly,v,X,.024,.064,16)
   manifold.disk(steel,add(v,X,.03),X,.022,.012,16)
   manifold.box(dark,add(v,Y,.024),[.036,.021,.027],.002)
  }
 }
 for(const s of sides){
  const g=item(s>0?'Left coolant radiator and fan':'Right air conditioning condenser and fan','cooling',[-.784,.126,s*.483])
  const center=[-2.008,.361,s*.432]
  g.box(poly,center,[.056,.299,.398],.009)
  for(let n=-12;n<=12;n++)g.box(steel,add(add(center,X,-.031),Y,.011*n),[.005,.004,.376])
  const hub=add(center,X,.057)
  g.lathe(poly,hub,X,[[.132,-.029],[.141,-.029],[.141,.024],[.132,.024],[.132,-.029]],28)
  g.disk(steel,hub,X,.034,.052,16)
  circle(8,a=>g.bar(dark,[hub[0],hub[1]+.031*Math.sin(a),hub[2]+.031*Math.cos(a)],
   [hub[0],hub[1]+.128*Math.sin(a+.34),hub[2]+.128*Math.cos(a+.34)],.013,.038))
  for(const k of sides){
   const connection=[-1.985,.361+k*.113,s*.29]
   line(g,[connection,[-1.921,.361+k*.112,s*.251],[-1.86,.42+k*.055,s*.214],[-1.806,.412,s*.165]],.011,k>0?dark:blue)
  }
  line(g,[[-2.021,.52,s*.34],[-1.994,.51,s*.364],[-1.987,.474,s*.344]])
 }
 const chiller=item('Battery chiller and HV coolant temperature sensors','cooling',[-.432,.092,.39])
 exchanger(chiller,[-1.808,.423,.298])
 for(const s of sides){
  line(chiller,[[-1.807,.434,.296],[-1.799,.494,.196],[-1.737,.5,.161*s],[-1.716,.429,.132*s]],.009)
  for(let i=-2;i<=2;i++){
   const p=[-1.754,.4,s*.165+i*.025]
   chiller.disk(brass,p,Y,.006,.031,8)
   chiller.box(dark,add(p,Y,-.018),[.014,.015,.012])
  }
 }
}

function nThermal(item){
 // Separate the E-GMP pack branch from the existing motor radiator.
 const core=item('N battery radiator and coolant circulation pump','cooling',[-.649,.24,-.37])
 const mid=[-2.217,.346,0]
 core.box(poly,mid,[.041,.182,.738],.007)
 for(let j=-8;j<=8;j++)core.box(alloy,add(add(mid,X,-.023),Y,.01*j),[.006,.004,.708])
 const chiller=item('N battery chiller and independent supply circuit','cooling',[-.399,.28,.42])
 const pos=[-1.47,.53,.345]
 exchanger(chiller,pos)
 pump(core,[-1.47,.505,-.342])
 for(const s of sides){
  const tap=[-1.463,.533,s*.279]
  const end=[-1.47,.505,s*.342]
  line(core,[[-2.217,.35,s*.353],[-2.218,.374,s*.481],[-2.13,.45,s*.565],
   [-1.924,.48,s*.509],[-1.652,.511,s*.448],end],.012,s<0?blue:dark)
  line(chiller,[tap,[-1.422,.531,s*.297],[-1.421,.513,s*.34],end],.01)
 }
 const end=[1.404,.441,-.354]
 line(chiller,[[-1.679,.451,-.207],[-1.371,.36,-.441],[-1.105,.243,-.591],
  [-.742,.247,-.652],[.812,.247,-.652],[1.11,.256,-.597],end],.011,blue)
 line(chiller,[end,[1.338,.501,-.338],[1.304,.528,-.299],[1.187,.536,-.295]],.009)
}

function sealThermal(item){
 const g=item('8-in-1 power distribution couplers and interlocks','charging',[.521,.34,-.477])
 const h=[1.663,.669,-.203]
 g.box(poly,h,[.17,.061,.034],.006)
 for(const s of sides){
  const port=add(add(h,X,s*.038),Z,-.025)
  g.disk(orange,port,Z,.022,.042,16)
  g.disk(dark,add(port,Z,-.02),Z,.019,.012,16)
  g.path(orange,[port,add(port,Z,-.048),[1.663+s*.063,.575,-.297],[1.663+s*.063,.571,-.194]],.009)
 }
 g.path(dark,[[1.593,.667,-.209],[1.551,.659,-.247],[1.544,.618,-.207],[1.567,.619,-.16]],.004)
 const valve=item('Blade pack refrigerant metering and heat recovery lines','cooling',[-.462,.069,-.387])
 const block=[-1.764,.562,-.45]
 valve.box(steel,block,[.094,.065,.073],.005)
 for(const s of sides){
  const v=add(block,X,s*.024)
  valve.disk(poly,v,Y,.017,.093)
  valve.disk(brass,add(v,Y,.05),Y,.014,.008,8)
  line(valve,[add(v,Y,-.035),[-1.711,.46,-.481+s*.019],[-1.374,.284,-.49+s*.026],
   [-1.223,.192,-.453+s*.033],[-1.139,.163,-.45+s*.033]],.007,alloy)
 }
}

function toyotaThermal(item){
 const g=item('Front and rear eAxle coolant distribution pipes','cooling',[-.17,.286,.496])
 const split=[-1.305,.508,.441]
 g.box(poly,split,[.082,.053,.05],.005)
 line(g,[[-1.276,.52,.477],[-1.264,.52,.432],split])
 line(g,[split,[-1.422,.554,.335],[-1.502,.564,.213],[-1.556,.601,.097],[-1.589,.587,.078]])
 line(g,[split,[-1.179,.472,.522],[-1.054,.414,.625],[.856,.411,.645],[1.349,.45,.427],
  [1.536,.583,.114],[1.606,.589,.078]],.011,blue)
 const junction=item('AC charger branch fuse and battery interlock','charging',[-.28,.204,-.562])
 const p=[-1.046,.348,-.223]
 junction.box(dark,p,[.112,.033,.08],.006)
 junction.disk(orange,p,Z,.019,.087,16)
 for(const side of sides){
  junction.disk(alloy,add(p,Z,.029*side),Z,.021,.012,12)
  junction.disk(brass,add(add(p,Z,.028*side),Y,.02),Y,.008,.011,6)
 }
 junction.path(dark,[p,[-1.107,.363,-.235],[-1.141,.401,-.11],[-1.097,.41,.041]],.005)
}

function e4Control(item){
 // Each wheel drive has its own resolver and two low-voltage branches.
 for(const s of sides){
  const g=item((s>0?'Driver':'Passenger')+' e4 motor command and feedback harness','hybrid',[.075,.44,s*.62])
  const connector=[0,.181,s*.689]
  g.box(poly,connector,[.121,.045,.046],.006)
  g.box(green,add(connector,Y,.022),[.092,.005,.031])
  g.box(dark,add(connector,Y,.028),[.041,.011,.019])
  for(const q of sides){
   const port=[q*1.653,.58,s*.338]
   const branch=add(port,X,q*.079)
   g.box(poly,branch,[.036,.034,.047],.005)
   g.box(brass,add(branch,Y,.018),[.02,.004,.026])
   g.path(dark,[branch,[q*1.721,.566,s*.396],[q*1.279,.478,s*.442],[q*1.051,.295,s*.547],
    [q*.911,.185,s*.684],connector],.007,33)
   g.disk(steel,add(connector,X,q*.051),Y,.005,.049,6)
  }
 }
 const valves=item('Upper and lower Blade plate expansion valves','cooling',[-.322,-.218,.301])
 for(const s of sides){
  // Match both direct-cooling plates of the low U9 battery stack.
  const p=[-1.081,s>0?.194:.1075,s*.31]
  valves.box(alloy,p,[.051,.026,.068],.004)
  valves.disk(poly,p,X,.014,.064,14)
  line(valves,[p,[-1.157,.193,s*.421],[-1.432,.273,s*.376],[-1.677,.306,s*.243],[-1.864,.335,s*.128]],.006,steel)
 }
}

export function electricHardware(id,item){
 if(!Object.hasOwn(units,id))return
 for(const mount of units[id])driveParts(id,item,mount)
 if(['model3','modelx','models','cybertruck'].includes(id))teslaThermal(item,id)
 if(id==='ioniq5n')nThermal(item)
 if(id==='u9')e4Control(item)
 if(id==='seal')sealThermal(item)
 if(id==='bz4x')toyotaThermal(item)
}

// Juniper uses an archived assembly hierarchy with its own selection,
// cutaway and animation keys. Add the details to those owners in place.
export function juniperHardware(parts,finish){
 function detail(key,build){
  const owner=parts.get(key),g=new Casting()
  build(g)
  const mesh=g.bake(owner.node,finish)
  mesh.userData={key,finish:'coupling'}
  mesh.geometry.computeBoundingBox()
  owner.bounds.union(mesh.geometry.boundingBox)
 }
 for(const s of sides){
  const label=s<0?'front':'rear',x=s*1.688
  detail(label+'_case',g=>{
   const z=s<0?.27:.305
   positionSensor(g,[x,.356,z],[x,.467,.144])
   const center=[s*1.529,.392,.205]
   exchanger(g,center)
   line(g,[[s*1.468,.442,.185],[s*1.478,.468,.23],[s*1.518,.46,.247],add(center,Y,.027)],.009)
   if(s>0){
    const hub=[1.572,.302,.195]
    pump(g,hub)
    line(g,[hub,[1.606,.332,.227],[1.569,.346,.238],add(center,Y,-.032)],.008)
   }
  })
  detail(label+'_inverter',g=>{
   const p=[s*1.6,.422,-.319]
   g.box(poly,p,[.174,.067,.019],.005)
   for(let j=-1;j<=1;j++){
    const pin=add(p,X,j*.052)
    g.disk(orange,pin,Z,.018,.032,14)
    g.disk(copper,add(pin,Z,-.019),Z,.012,.009,12)
    g.disk(bolt,add(pin,Z,-.026),Z,.007,.008,6)
   }
   g.path(dark,[p,[s*1.513,.434,-.332],[s*1.465,.41,-.288],[s*1.499,.395,-.264]],.006)
  })
 }
}
