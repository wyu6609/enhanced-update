import {toyotaCorners,label,steelTone} from './toyotaCorners.js'
import * as T from 'three'
import {Casting,X,Y,Z,add,rot,circle} from './castings.js'

// Vehicle axes in metres, -X forward and +Z left. Hard points below are
// fitted to these six body archives. Trim, wire paths and cover contours
// are visual estimates. Brake sizes come from the host axle geometry.
// GR GT prototype layout: global.toyota/en/newsroom/toyota/43622107.html
// GR hatchbacks: pressroom.toyota.com/first-ever-gr-corolla-rockets-out-this-fall/
// newsroom.toyota.eu/gr-yaris-born-from-the-world-rally-championship/
// 86s: Toyota UK GT86 press pack, US 2022 GR86 brochure pp.12-13.
// Supra: pressroom.toyota.com/take-a-victory-lap-in-the-2025-toyota-gr-supra/
const fit={
  grgt:{motor:'V8',deck:[1.732,.547,.468,.416],tray:[-1.096,.143,.685,.476],
    fuse:[-1.665,.661,-.382],screen:[.161,1.16,.584,.17,.078],door:[-.08,.728,.714,.706],accent:0xbf3330},
  gt86:{motor:'FA20',deck:[1.672,.53,.409,.452],tray:[-1.279,.139,.552,.403],
    fuse:[-1.474,.634,-.408],screen:[-.153,1.265,.565,.228,.113],door:[.024,.728,.741,.728],accent:0xbe302c},
  gr86:{motor:'FA24',deck:[1.77,.593,.314,.362],tray:[-1.301,.149,.549,.399],
    fuse:[-1.314,.665,-.446],screen:[-.172,1.237,.555,.224,.102],door:[-.056,.677,.692,.691],accent:0x999fa9},
  grcorolla:{motor:'G16E',deck:[1.526,.737,.727,.478],tray:[-1.486,.163,.688,.422],
    fuse:[-1.74,.779,.355],screen:[-.355,1.341,.557,.332,.082],door:[-.025,.671,.703,.699],accent:0xd71a21},
  gryaris:{motor:'G16E',deck:[1.366,.73,.576,.424],tray:[-1.43,.161,.585,.394],
    fuse:[-1.55,.806,.352],screen:[-.438,1.367,.515,.218,.089],door:[.011,.741,.758,.758],accent:0xdd3038},
  supra:{motor:'B58',deck:[1.484,.593,.85,.508],tray:[-1.151,.136,.806,.439],
    fuse:[-1.467,.711,-.366],screen:[-.072,1.216,.507,.22,.107],door:[.145,.694,.722,.724],accent:0xbdb2a4},
}
const black=0x141618,soft=0x24272c,matte=0x33373b,carbon=0x292e32,slate=0x525960
const cast=0x808990,bright=0xb8bfc2,white=0xe3e5e6,red=0xd51f24,brass=0xab8552
const both=[-1,1]

// FA20 has the earlier aluminium induction bridge and cabin sound tube.
// FA24 uses a black composite manifold, a shorter inlet and an oil cooler.
function boxer({id,service,low}){
  const fa24=id==='gr86',x=fa24?-1.255:-1.229,h=fa24 ? .552:.546
  const alloy=fa24?carbon:0x858c92
  const g=service((fa24?'FA24':'FA20')+' D-4S runner flanges and throttle coupler','intake',[-.24,.59,0])
  for(const s of both){
    for(const d of both){
      const u=x+d*.056
      g.path(alloy,[[u,h-.061,s*.088],[u,h-.012,s*.147],[u,h-.017,s*.217],[u,h-.096,s*.255]],.032,low?6:11,8)
      g.disk(slate,[u,h-.094,s*.255],Y,.04,.013,12)
      g.disk(bright,[u,h-.085,s*.255],Y,.038,.004,12)
    }
    g.box(black,[x,h-.069,s*.278],[.228,.021,.022],.005)
    for(let i=0;i<3;i++)g.disk(bright,[x+(i-1)*.101,h-.056,s*.278],Y,.006,.008,6)
  }
  g.box(alloy,[x+.009,h+.007,0],[.201,.038,.206],.016)
  for(let i=-3;i<=3;i++)g.box(fa24?matte:cast,[x+.009,h+.027,.022*i],[.172,.005,.009])
  g.box(black,[x,h+.03,0],[.076,.007,.184],.003)
  for(let j=0;j<3;j++)g.box(bright,[x-.021+.012*j,h+.034,.005],[.004,.002,.125-j*.015])
  g.disk(cast,[x-.126,h-.033,0],X,.05,.062,16)
  g.path(black,[[x-.15,h-.033,0],[x-.24,h+.03,.013],[x-.313,h+.038,.089],[x-.338,h+.029,.195]],.042,12,9)
  for(const d of [-.132,-.148])g.disk(bright,[x+d,h-.033,0],X,.053,.005,16)
  if(!fa24){
    g.path(matte,[[x-.276,.589,.07],[x-.272,.635,-.149],[x-.207,.661,-.301],[x-.083,.68,-.343],[-.89,.738,-.302]],.02,14,8)
    g.disk(black,[x-.148,.671,-.322],X,.036,.081,12)
  }else{
    const cooler=service('FA24 coolant to oil heat exchanger','cooling',[-.34,.184,-.273])
    for(let i=0;i<5;i++)cooler.disk(i%2?slate:cast,[-1.333,.429+i*.007,-.195],Y,.055,.007,16)
    for(const d of both)cooler.path(matte,[[-1.34,.44,-.194+d*.028],[-1.485,.412,-.195+d*.042],[-1.517,.39,.056+d*.045],[-1.414,.435,.066+d*.03]],.009,10,7)
  }
}

// Keep the turbo, three moving ignition stations, alternator, plenum,
// intercooler and the separate 3rd outlet on the Corolla unchanged.
function threeCylinder({id,service,find,attach,low}){
  const yaris=id==='gryaris',x=yaris?-1.493:-1.5325,y=yaris ? .818:.822
  // Use the acoustic cover and wastegate already fitted by japanHardware.
  const g=attach(find('G16E-GTS acoustic shroud and mounting sleeves'))
  if(g){
    g.box(soft,[x-.028,y-.003,-.142],[.082,.006,.136],.003)
    label(g,[x-.028,y+.001,-.142],Z,X,1.28)
    for(const s of both)g.box(cast,[x-.028,y+.001,-.142+s*.054],[.065,.002,.004])
  }
  const shield=service('G16E formed turbine heat shield','intake',[.184,.247,-.401])
  shield.box(0x9d9384,[x+.224,.647,-.138],[.145,.015,.212],.006)
  for(const s of both){
    shield.box(0x867e71,[x+.224,.612,-.138+s*.102],[.145,.071,.007])
    shield.disk(bright,[x+.227,.658,-.138+s*.079],Y,.008,.01,6)
  }
  const coupling=service('GR-FOUR clutch temperature lead and connector','drive',[.182,-.183,.295])
  const a=yaris?1.032:1.071
  coupling.box(matte,[a,.386,.065],[.052,.043,.044],.005)
  coupling.path(black,[[a,.392,.08],[a+.043,.44,.123],[a+.149,.461,.202],[a+.183,.477,.342]],.006,low?6:12,7)
  for(const u of [-.031,.031])coupling.disk(bright,[a+u,.396,.034],Y,.005,.01,6)
}

function inlineSix({service,attach,find}){
  const badge=attach(find('B58 acoustic shroud and mounting sleeves'))
  if(badge){
    badge.box(black,[-1.215,.801,0],[.227,.008,.093],.004)
    label(badge,[-1.282,.806,0],Z,X,1.37)
    for(let i=0;i<6;i++){
      const x=-1.251+i*.022
      badge.bar(matte,[x,.805,-.033],[x+.018,.805,.033],.007,.004)
    }
  }
  const g=service('B58 upper strut tower braces','frame',[.11,.657,0])
  for(const s of both){
    const a=[-1.21,.748,s*.602],b=[-1.719,.657,s*.36]
    g.bar(black,a,b,.043,.022)
    for(const p of [a,b]){
      g.disk(matte,p,Y,.035,.025,16)
      g.disk(bright,add(p,Y,.014),Y,.009,.007,6)
    }
  }
  const charge=service('B58 low temperature charge cooler circuit','cooling',[-.422,.26,.296])
  for(let j=0;j<6;j++)charge.box(j%2?cast:slate,[-1.154,.564,.211+j*.006],[.427,.118,.005])
  for(const v of both)charge.path(matte,[[-1.327,.571+v*.034,.231],[-1.428,.521+v*.054,.33],
    [-1.573,.489+v*.084,.377],[-1.775,.441+v*.094,.352]],.012,12,8)
}

function prototype({service,low}){
  const g=service('Hot-V turbine shields and pressure lines','boost',[-.12,.58,0],true)
  const pipe=service('Twin compressor intake tubes and side resonators','intake',[-.35,.447,.112])
  for(const s of both){
    const p=(x,y,z)=>[x,y,z*s]
    g.box(0x95897b,p(-1.006,.748,.089),[.279,.011,.139],.005)
    for(let i=-2;i<=2;i++)g.box(bright,p(-1.012+i*.047,.755,.094),[.018,.004,.092])
    for(const x of [-1.128,-.89])g.disk(brass,p(x,.755,.089),Y,.008,.009,6)
    g.path(steelTone('grgt'),[p(-1.002,.635,.065),p(-.914,.66,.158),p(-.883,.583,.24)],.007,9,7)
    pipe.box(carbon,p(-1.793,.607,.285),[.289,.135,.202],.032)
    for(let i=0;i<5;i++)pipe.box(matte,p(-1.793,.678,.212+i*.035),[.233,.009,.009])
    pipe.path(black,[p(-1.651,.621,.274),p(-1.529,.695,.232),p(-1.367,.71,.199),p(-1.2,.683,.112),p(-1.08,.62,.079)],.047,low?8:16,10)
    for(const x of [-1.563,-1.519])pipe.disk(slate,p(x,.69,.236),X,.055,.011,15)
  }
  const hv=service('Hybrid transaxle resolver and three-phase terminal housing','gearbox',[.38,.234,.31])
  hv.box(cast,[1.313,.467,.116],[.216,.052,.087],.009)
  for(let i=-1;i<=1;i++){
    const x=1.319+i*.05
    hv.disk(black,[x,.491,.128],Y,.017,.022)
    hv.path(0xe57225,[[x,.495,.128],[x,.525,.142],[x-.038,.546,.133],[x-.068,.561,.193]],.009,7,7)
  }
  const ends=service('Carbon torque tube attachment flanges','drive',[.04,-.198,.257])
  for(const x of [-.769,1.086]){
    ends.lathe(cast,[x,.32,0],X,[[.066,-.015],[.088,-.015],[.088,.015],[.066,.015]],24)
    circle(8,a=>ends.disk(slate,[x,.32+.077*Math.sin(a),.077*Math.cos(a)],X,.005,.044,6))
  }
}

function electrics({id,c,service,find,attach,low}){
  const [x,y,z]=c.fuse
  // GR hatchbacks, Supra and GR GT already have the relay housing and ECU
  // feed. Extend the upper service tray and keep its original separation.
  const tray=attach(find('Powertrain junction and relay carrier'))
  const g=tray||service(c.motor+' fuse box and supply loom','frame',[-.167,.335,z])
  const h=tray?y+.017:y+.034
  if(!tray){
    g.box(black,[x,y,z],[.172,.072,.132],.01)
    const joint=[x+.086,y-.021,z]
    g.path(black,[joint,[x+.113,y-.075,z],[x+.131,y-.098,.294*Math.sign(z)],
      [x+.18,y-.116,.212*Math.sign(z)]],.011,10,8)
  }
  g.box(matte,[x,h,z],[.158,.011,.117])
  for(let i=0;i<4;i++)g.box(i===2?0x636973:soft,[x-.059+i*.038,h+.017,z-.034],[.03,.029,.028],.004)
  const colors=[0xa3272c,0x246197,0xd9b24e,0xc3563f,0x528163]
  for(let j=0;j<2;j++)for(let i=0;i<9;i++){
    const p=[x-.064+i*.016,h+.015,z+.003+j*.029]
    g.box(colors[(i+j)%5],p,[.011,.02,.021])
    if(!low)g.box(bright,add(p,Y,.0105),[.006,.002,.003])
  }
  for(const s of both)g.box(slate,[x+s*.083,h-.006,z],[.009,.028,.044])
  const rear=id==='gryaris'||id==='grcorolla'||id==='supra'
  if(!rear)return
  const [cx,cy]=c.deck
  const p=(u,v,w)=>[cx+u,cy+v,(id==='supra'?-.214:0)+w]
  const b=service('12 V luggage well battery and hold-down','frame',[.23,.416,-.333])
  b.box(matte,p(0,-.224,0),[.211,.012,.314],.005)
  b.box(black,p(0,-.137,0),[.172,.169,.272],.01)
  b.box(slate,p(0,-.054,0),[.18,.017,.276],.005)
  b.box(matte,p(0,-.041,0),[.196,.011,.025])
  for(const s of both){
    b.rod(cast,p(s*.097,-.225,0),p(s*.097,-.031,0),.004)
    b.disk(bright,p(s*.097,-.04,0),Y,.008,.008,6)
    b.disk(bright,p(.055,-.036,s*.106),Y,.012,.02)
    b.box(s>0?red:soft,p(.057,-.028,s*.107),[.041,.019,.045],.005)
    b.path(s>0?red:black,[p(.069,-.035,s*.105),p(.077,-.058,s*.16),p(.056,-.153,s*.18),p(-.134,-.166,s*.197)],.006,11,7)
  }
}

function shell({id,c,find,attach,low}){
  const [x,y,w,curvature,fall]=c.screen
  const glass=find(/^(Laminated )?windshield$/i)
  const g=attach(glass)
  if(g){
    // Form a shallow return under the crown. Do not move the glazing or
    // change its transparency during X-ray or a windshield separation.
    const pt=z=>[x+curvature*z*z,y-fall*z*z,z]
    const n=low?10:18
    for(let i=0;i<n;i++){
      const z=(i/n*2-1)*w,next=((i+1)/n*2-1)*w
      const a=pt(z),b=pt(next)
      g.bar(black,[a[0]+.006,a[1]-.013,z],[b[0]+.006,b[1]-.013,next],.043,.017)
      g.bar(soft,[a[0]+.039,a[1]-.027,z],[b[0]+.039,b[1]-.027,next],.046,.028)
    }
    if(id==='supra'){
      g.box(black,[-.135,1.166,0],[.141,.024,.196],.011,rot(Z,.389))
      g.box(soft,[-.11,1.141,0],[.112,.043,.164],.016)
    }
  }
  const colors=c.accent
  const [dx,dy,z0,z1]=c.door
  for(const s of both){
    const side=s>0?'Left':'Right'
    // The RHD Yaris has the driver's seat at -Z in the cabin archive
    // and its front door parts are named by the shell convention.
    const chair=(id==='gr86'||id==='grcorolla'||id==='gryaris')?
      ((id==='gryaris'?s<0:s>0)?'Driver':'Passenger'):side
    const name=id==='gr86'?chair+' front interior door panel':id==='supra'?side+' door card':
      id==='gryaris'||id==='grcorolla'?(s>0?'Driver':'Passenger')+' front door':side+' front door card'
    const trim=attach(find(name))
    if(trim){
      const at=(u,v,h)=>[dx+u,dy+v,(z0+(u+.15)/.3*(z1-z0)+h)*s]
      trim.bar(matte,at(-.157,0,-.005),at(.151,0,-.005),.021,.018)
      trim.rod(colors,at(-.146,-.009,-.016),at(.147,-.009,-.016),.0018,.0018,5)
      trim.box(black,at(-.047,-.068,-.015),[.137,.022,.039],.006)
      for(let i=0;i<(chair==='Driver'||chair==='Left'?2:1);i++){
        const p=at(-.078+i*.054,-.055,-.02)
        trim.box(slate,p,[.042,.012,.02],.003)
        trim.box(bright,add(p,Y,.006),[.008,.002,.017])
      }
      trim.rod(cast,at(-.119,-.048,-.008),at(-.102,-.005,-.003),.01)
    }
    const seat=attach(find(new RegExp('^'+chair+' (?:front|sport|GR sport) seat$')))
    if(!seat)continue
    // Shoulder welt paths measured against the inboard/outboard bolsters
    // of each imported seat, not a replacement generic seat.
    const row={
      grgt:[.405,.643,[754,766,775],[755,768,777]],
      gr86:[.365,.682,[414,430,446,462,481],[419,434,448,458,473]],
      gt86:[.377,.745,[396,410,422,435],[384,397,411,423]],
      supra:s>0?[.382,.718,[602,631,653,681,704],[597,627,653,680,696]]:
        [.382,.753,[631,648,662,678,692],[626,645,662,678,684]],
      grcorolla:[.37,.874,[50,70,90],[63,82,102]],
      gryaris:[.394,.878,[86,106,125],[74,94,113]],
    }[id]
    for(const v of both){
      const path=row[v>0?3:2].map((u,i)=>[u*.001-.0015,row[1]+.05*i,s*(row[0]+.123*v)])
      seat.path(colors,path,.002,low?4:9,5)
    }
    const x0=row[2][0]*.001-.01,z=s*row[0]
    const bottom=id==='grgt' ? .258:id==='gr86' ? .303:.27
    for(const t of both){
      seat.box(black,[x0-.155,bottom,z+.152*t],[.442,.026,.027],.005)
      for(const u of [-.34,.03])seat.disk(cast,[x0+u,bottom+.016,z+t*.152],Y,.008,.008,6)
    }
  }
}

function floor({id,c,service,low}){
  const [x,y,w,d]=c.tray
  const g=service(c.motor+' lower splash guard and removable oil access panel','frame',[-.252,-.473,0])
  g.box(soft,[x,y,0],[w,.012,d*2],.005)
  for(const s of both){
    for(let j=0;j<4;j++)g.disk(slate,[x+(j-1.5)*w*.266,y-.007,s*(d-.029)],Y,.011,.006,7)
    g.box(matte,[x,y-.008,s*d*.78],[w*.817,.007,.014])
    for(let i=0;i<(low?3:5);i++){
      const u=x-.174+i*.053
      g.bar(black,[u,y-.009,s*.177],[u+.025,y-.01,s*d*.69],.012,.008)
    }
  }
  g.box(matte,[x+.033,y-.011,0],[.208,.011,.25],.005)
  for(const u of both)for(const v of both)g.disk(cast,[x+.033+u*.087,y-.018,v*.106],Y,.006,.004,6)
  const [a,b,l,z]=c.deck
  const luggage=service('Luggage floor, corner anchors and edge binding','cab',[.216,.633,0])
  luggage.box(soft,[a,b,0],[l,.01,2*z],.004)
  for(const s of both){
    luggage.box(black,[a,b+.007,s*(z-.014)],[l-.018,.009,.011])
    for(const u of both){
      const cx=a+(l*.5-.051)*u,cz=s*(z-.046)
      luggage.box(black,[cx,b+.007,cz],[.057,.011,.043],.005)
      luggage.path(cast,[[cx-.017,b+.009,cz],[cx-.017,b+.024,cz],[cx+.017,b+.024,cz],[cx+.017,b+.009,cz]],.003,8,6)
    }
  }
  luggage.box(black,[a+l*.38,b+.008,0],[.046,.009,.101],.004)
  luggage.box(slate,[a+l*.38,b+.013,0],[.012,.004,.065])
}

function transmission({id,find,attach,service,low}){
  const hatch=id==='gryaris'||id==='grcorolla',gt=id==='grgt',automatic=id==='supra'
  const box=find(/^(TL70 six-speed case|8HP51 bellhousing|GR-FOUR six-speed transaxle case|Eight-speed transaxle housing)/)
  const body=attach(box)
  if(body){
    const [x,y,z,r,length]={
      gt86:[-.862,.328,0,.129,.357],gr86:[-.888,.334,0,.129,.357],
      grgt:[1.51,.32,0,.144,.415],supra:[-.581,.339,0,.134,.382],
      grcorolla:[-1.5325,.3786,.213,.131,.26],gryaris:[-1.493,.3746,.213,.131,.26],
    }[id]
    const dir=hatch?Z:X
    const at=(a,b,t)=>hatch?[x+a,y+b,z+t]:[x+t,y+b,z+a]
    const n=low?12:24
    for(const t of [-.45,0,.45]){
      body.lathe(cast,at(0,0,length*t),dir,[[r-.028,-.006],[r,-.006],[r,.006],[r-.028,.006]],n)
    }
    for(const s of both){
      for(let i=-1;i<=1;i++){
        const a=(r-.006)*s*Math.cos(.4*i),b=(r-.006)*Math.sin(.4*i)
        body.rod(slate,at(a,b,-length*.46),at(a,b,length*.46),.005,.005,6)
        body.disk(bright,at(a,b,length*.47),dir,.007,.008,6)
      }
    }
    if(gt||automatic)for(let i=-4;i<=4;i++)body.box(slate,[x,gt ? .164:.158,z+.018*i],[gt ? .303:.259,.008,.009])
  }
  const [x,y,z]={
    gt86:[1.727,.425,.342],gr86:[1.665,.366,.333],grgt:[1.979,.38,.32],
    grcorolla:[1.764,.391,.393],gryaris:[1.51,.38,.394],supra:[1.757,.398,.429]
  }[id]
  const g=service('Silencer heat shields and rear rubber isolators','exhaust',[.194,-.25,.147])
  for(const s of both){
    const p=(u,v,w)=>[x+u,y+v,(z+w)*s]
    g.box(0x888983,p(0,.067,0),[.312,.006,.197],.002)
    for(let i=-2;i<=2;i++)g.box(0x777773,p(0,.062,i*.034),[.257,.006,.007])
    g.rod(steelTone(id),p(.04,-.045,.034),p(.104,.055,.08),.007)
    g.disk(black,p(.104,.05,.08),X,.023,.029)
    g.disk(cast,p(.104,.05,.08),X,.007,.047,7)
  }
}

export function toyotaSportDetail({id,parts,part,profile}){
  const c=fit[id]
  if(!c)return
  const low=profile?.tier==='Low'
  const find=key=>parts.find(p=>typeof key==='string'?p.name===key:key.test(p.name))?.group
  const queue=new Map()
  const attach=group=>{
    if(!group)return
    if(!queue.has(group))queue.set(group,new Casting())
    return queue.get(group)
  }
  const service=(name,system,offset,housing=false)=>{
    const group=part(name,system,offset)
    if(housing)group.userData.housing=true
    return attach(group)
  }
  const ctx={id,c,find,attach,service,low}
  if(c.motor==='FA20'||c.motor==='FA24')boxer(ctx)
  else if(c.motor==='G16E')threeCylinder(ctx)
  else if(c.motor==='B58')inlineSix(ctx)
  else prototype(ctx)
  electrics(ctx)
  shell(ctx)
  floor(ctx)
  transmission(ctx)
  toyotaCorners(ctx)
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.53,metalness:.29})
  for(const [group,g] of queue){
    if(!g.parts.length)continue
    g.bake(group,mat)
  }
}
