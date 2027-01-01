import * as T from 'three'
import {builder,material} from './bodyKit.js'
import {installTaycanBadges} from './taycanctBadges.js'

// Ddiaz Design, 2021 Taycan Turbo S Cross Turismo. See public/taycanct/CREDITS.txt.
// The car keeps the working powertrain, brake hardware and rotating wheels.
const labels={
  socketL:['Driver AC charging socket',[-.4,.21,1.1],'charging'],
  socketR:['Passenger CCS charging socket',[-.4,.21,-1.1],'charging'],
  portL:['Driver AC port cover',[-.44,.11,1.33]],
  portR:['Passenger charge door',[-.44,.11,-1.33]],
  seatL:['Driver sport seat',[-.1,.81,.68],'cab'],
  seatR:['Passenger sport seat',[-.1,.81,-.68],'cab'],
  bench:['Rear sport seats',[.44,.79,0],'cab'],
  dash:['Instrument panel and displays',[-.46,1.03,0],'cab'],
  steering:['GT steering wheel',[-.29,1.18,.67],'cab'],
  floor:['Cabin carpet',[0,.48,0],'cab'],
  console:['Center console and climate controls',[0,.67,0],'cab'],
  mirror:['Rearview mirror',[-.12,.88,0]],
  hood:['Hood',[-.42,1.05,0]],
  windshield:['Laminated windshield',[-.25,1.25,0]],
  wiper:['Windshield wipers',[-.53,.87,0]],
  front:['Front bumper and grille',[-1.15,-.09,0]],
  rear:['Rear bumper and diffuser',[1.15,-.14,0]],
  roof:['Roof panel',[0,1.56,0]],
  gate:['Liftgate',[.99,.84,0]],
  backlight:['Rear windshield',[.62,1.22,0]]
}
for(const [suffix,s,name] of [['L',1,'Driver '],['R',-1,'Passenger ']]){
  for(const [key,label,x,y,z] of [
    ['doorF','front door',-.28,.03,1.48],['doorR','rear door',.29,.06,1.48],
    ['glassF','front door glass',-.22,.71,1.35],['glassR','rear door glass',.24,.74,1.36],
    ['mirror','side mirror',-.43,.43,1.75],
    ['head','LED headlamp',-1.27,.35,.62],['tail','rear lamp',1.13,.42,.85],
    ['fender','front fender',-.5,.35,1.2],
    ['quarter','rear quarter panel',.54,.36,1.16]
  ])labels[key+suffix]=[name+label,[x,y,s*z]]
}

function finishes(){
  const paint=material('Metallic blue',0x507f9e,.61,.29)
  paint.userData.bodyPaint=true
  return {paint,
    leather:material('Bordeaux leather',0x702d33,.04,.53),
    carbon:material('Carbon trim',0x202327,.51,.34),
    gold:material('Enamel badge',0xc08b35,.69,.25),
    amber:material('Side marker',0xe37f12,.21,.18,0x713010),
    black:material('Shadowline trim',0x191b20,.36,.28),
    trim:material('Graphite trim',0x24272c,.12,.56),
    darkred:material('Smoked reflector',0x401015,.24,.3),
    metal:material('Satin chrome',0xafb6bf,.87,.23),
    glass:material('Tinted glass',0x1b2835,.22,.12,0,.54),
    lens:material('Clear lens',0x8693a0,.18,.11,0,.22),
    red:material('Red reflector',0x9e0510,.32,.2,0x320206),
    led:material('Daytime LED',0xe4f6ff,.2,.16,0x7896b2),
  }
}

export async function loadTaycanCT({signal}={}){
  const response=typeof document==='undefined'
    ? new Response(process.getBuiltinModule('fs').readFileSync(new URL('../../public/taycanct/body.bin',import.meta.url)))
    : await fetch((import.meta.env?.BASE_URL??'/')+'taycanct/body.bin',{signal})
  if(!response.ok)throw Error('Taycan CT body '+response.status)
  const bytes=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  signal?.throwIfAborted()
  const size=new DataView(bytes).getUint32(0,true)
  const batches=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,size)))
  return {
    includesCabin:true,
    install(part,parts){installTaycan(part,batches,bytes,4+size+size%2)},
    dispose(){} // All geometry and materials belong to the viewer.
  }
}

function installTaycan(part,batches,bytes,offset){
  const groups=new Map(),palette=finishes()
  // Each aligned batch stores 0.1 mm positions, triangle indices and
  // normalized signed normals. Copy the attributes to release the archive.
  for(const [key,finish,count,length] of batches){
    if(!groups.has(key)){
      const [name,travel,system='body']=labels[key]
      groups.set(key,part(name,system,travel))
    }
    const group=groups.get(key),g=new T.BufferGeometry()
    const xyz=new Int16Array(bytes,offset,count*3)
    g.setAttribute('position',new T.BufferAttribute(Float32Array.from(xyz,v=>v*.0001),3))
    offset+=count*6
    g.setIndex(new T.BufferAttribute(new Uint16Array(bytes,offset,length).slice(),1))
    offset+=length*2
    g.setAttribute('normal',new T.BufferAttribute(new Int8Array(bytes,offset,count*3).slice(),3,true))
    offset+=count*3+count%2
    if(key==='hood'&&finish==='gold')continue // Replaced by the shaped enamel crest.
    const mesh=new T.Mesh(g,palette[finish])
    mesh.name=group.name
    group.add(mesh)
  }
  installTaycanBadges(groups.get('hood'),groups.get('gate'))
  groups.get('gate').userData.doorHinge=new T.Vector3(1.602,1.329,0)
  groups.get('portR').userData.chargeHinge={axis:[-1,0,0],point:[-1.056,.812,-.948]}
  for(const key of ['socketL','socketR']){
    const [name,offset,system]=labels[key]
    groups.set(key,part(name,system,offset))
  }
  const b=builder(key=>groups.get(key))
  detailBody(b,palette)
  b.finish()
}

function detailBody(b,p){
  // The front luggage well fits between the axle towers. Its rim follows
  // the hood fall toward the nose, leaving a recessed floor above the motor.
  b.begin('front')
  const lip=[[-2.32,.554,.39],[-2.22,.613,.444],[-2.061,.689,.522],
    [-1.95,.738,.549],[-1.675,.802,.614],[-1.44,.853,.689],[-1.19,.885,.749],[-.95,.873,.75]]
  for(const s of [-1,1]){
    b.skin(p.trim,lip.map(([x,y,w])=>[[x,y,s*(w+.059)],[x,y,s*.359],[x,.554,s*.335]]))
    b.skin(p.black,lip.map(([x,y,w])=>[[x,y,s*(w+.05)],[x,.345,s*(w+.05)]]))
    b.bead(p.black,lip.map(([x,y])=>[x,y+.004,s*.36]),.009)
  }
  b.box(p.trim,-1.627,.539,0,1.325,.037,.777,.014)
  b.skin(p.trim,lip.slice(0,3).map(([x,y])=>[[x,y,-.366],[x,y,.366]]))
  b.skin(p.trim,lip.slice(-3).map(([x,y])=>[[x,y,-.366],[x,y,.366]]))
  for(const [x,y] of [lip[2],lip[5]])b.box(p.black,x,(y+.534)/2,0,.028,y-.534,.726,.009)
  for(let i=-3;i<=3;i++)b.box(p.black,-1.74,.559,i*.076,.486,.007,.016,.003)
  b.box(p.black,-.992,.602,0,.088,.514,1.428,.017)
  b.begin('rear')
  b.box(p.trim,1.73,.593,0,1.107,.058,1.115,.024)
  b.box(p.black,2.275,.59,0,.058,.076,1.045,.018)
  b.box(p.trim,1.285,.771,0,.051,.434,1.174,.021)
  for(const s of [-1,1]){
    // Carpeted wheel housings wrap the rear air spring mounts.
    b.box(p.trim,1.45,.687,s*.523,.318,.196,.246,.050)
    b.box(p.metal,1.82,.622,s*.415,.75,.008,.022,.003)
    b.panel(p.trim,[[1.17,.542],[2.213,.542],[2.177,.862],[2.084,.967],[1.36,1.049],[1.17,.962]],
      (x,y,d)=>[x,y,s*(.527+d)],.04)
    b.box(p.black,1.87,.781,s*.526,.271,.106,.018,.006)
    b.box(p.led,1.87,.814,s*.513,.083,.012,.008,.003)
  }
  b.begin('floor')
  b.box(p.black,.081,.323,0,2.133,.052,1.391,.022)
  b.box(p.leather,.801,.446,0,.441,.148,1.278,.069)
  b.begin('bench')
  b.box(p.leather,.868,.534,0,.372,.113,.232,.042)
  for(const s of [-1,1]){
    const side=s>0?'L':'R'
    b.begin('quarter'+side)
    b.box(p.trim,.018,.234,s*.772,1.823,.083,.236,.026)
    b.box(p.black,.251,.593,s*.742,.084,.697,.107,.021)
    b.box(p.metal,-.314,.277,s*.797,.733,.012,.048,.004)
    for(const axle of [-1.452,1.452]){
      b.begin((axle<0?'fender':'quarter')+side)
      const arc=Array.from({length:35},(_,i)=>{
        const t=-.348+(Math.PI+.696)*i/34
        return [axle+.414*Math.cos(t),.356+.412*Math.sin(t)]
      })
      b.skin(p.trim,arc.map(([x,y])=>[[x,y,s*.66],[x,y,s*.957]]))
      b.panel(p.black,arc,(x,y)=>[x,y,s*.66])
    }
    b.begin('head'+side)
    for(const x of [-2.061,-1.994])for(const z of [.691,.765]){
      b.box(p.led,x,.695+(x+2.061)*.34,s*z,.026,.018,.038,.006)
    }
    b.begin('socket'+side)
    b.box(p.black,-1.056,.735,s*.912,.179,.124,.039,.017)
    b.rod(p.trim,[-1.055,.750,s*.914],[-1.055,.750,s*.934],.036,24)
    for(let i=0;i<5;i++){
      const t=i*Math.PI*.4,x=-1.055+.021*Math.cos(t),y=.750+.021*Math.sin(t)
      b.rod(p.metal,[x,y,s*.933],[x,y,s*.937],.006)
      b.rod(p.black,[x,y,s*.936],[x,y,s*.938],.004)
    }
  }
  b.begin('socketR')
  for(const x of [-1.074,-1.036]){
    b.rod(p.trim,[x,.697,-.927],[x,.697,-.946],.017,18)
    b.rod(p.metal,[x,.697,-.945],[x,.697,-.947],.011,18)
    b.rod(p.black,[x,.697,-.946],[x,.697,-.948],.008,18)
  }

  // Separate screens, controls and vents on the original molded dashboard.
  const lcd=material('Anti-glare display',0x0c1926,.18,.26,0x07111e)
  const accent=material('Electric blue display',0x47c4ff,.13,.26,0x1262ac)
  const ink=material('Instrument graphics',0xe0f2ff,.1,.25,0x506781)
  b.begin('dash')
  b.box(p.black,-.485,.835,-.284,.053,.152,.795,.021)
  for(const z of [-.374,-.065]){
    b.box(lcd,-.456,.835,z,.008,.115,.266,.004)
    for(let j=0;j<5;j++){
      b.box(j===2?accent:ink,-.451,.868-.016*j,z+.049,.002,.003,.087-.011*j)
      b.box(j===2?ink:accent,-.451,.87-.016*j,z-.057,.002,.009,.015)
    }
    for(let j=0;j<5;j++)b.box(p.metal,-.451,.751-j*.008,z,.023,.002,.193)
  }
  b.box(lcd,-.493,.92,.366,.03,.131,.444,.014)
  for(const z of [.236,.366,.496]){
    const pt=(a,r)=>[-.475,.919+r*Math.sin(a),z+r*Math.cos(a)]
    const r=z===.366?.058:.045
    b.bead(accent,Array.from({length:35},(_,i)=>pt(-.76+4.66*i/34,r)),.002)
    for(let i=0;i<=12;i++){
      const a=-.76+i*4.66/12
      b.rod(ink,pt(a,r-.003),pt(a,r-.009),.0015)
    }
    b.rod(ink,pt(0,0),pt(2.56,.035),.002)
  }
  b.begin('steering')
  b.box(p.gold,-.31,.861,.366,.012,.028,.022,.006)
  for(const s of [-1,1]){
    for(let i=0;i<3;i++)b.box(p.metal,-.327,.864-.012*i,.366+s*.101,.012,.007,.021,.003)
  }
  b.begin('console')
  const panel=(mat,x,z,w,h,lift)=>{
    const y=t=>.704-.45*(t+.237)+lift
    b.skin(mat,[x-w/2,x+w/2].map(t=>[[t,y(t),z-h/2],[t,y(t),z+h/2]]))
  }
  panel(lcd,-.237,0,.215,.18,0)
  for(const s of [-1,1]){
    for(let i=0;i<5;i++)panel(i===2?accent:ink,-.301+i*.029,s*.042,.007,.045,.002)
    b.rod(p.metal,[.03,.596,s*.057],[.03,.639,s*.057],.05,22)
    b.rod(p.black,[.03,.641,s*.057],[.03,.643,s*.057],.046,22)
  }
}
