import {panelValues} from '../model/panelValues.js'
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
    g.setAttribute('position',new T.BufferAttribute(panelValues(xyz),3))
    offset+=count*6
    g.setIndex(new T.BufferAttribute(new Uint16Array(bytes,offset,length).slice(),1))
    offset+=length*2
    g.setAttribute('normal',new T.BufferAttribute(new Int8Array(bytes,offset,count*3).slice(),3,true))
    offset+=count*3+count%2
    if(finish==='amber')continue // Replace the donor's unsupported wheel-arch lenses.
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
    b.begin('fender'+side)
    marker(b,p,s)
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

  cockpit(b,p)
}

// Recess the North American amber lens into the leading edge of the arch.
// Stations sample the painted bumper and the arch molding at the belt seam.
// The last point tapers toward the tire but stays ahead of the opening.
function marker(b,p,s){
  const stations=[
    // x, height at center, half height, lateral surface
    [-1.895,.688,.008,.928],[-1.889,.691,.015,.931],
    [-1.854,.693,.015,.945],[-1.82,.695,.015,.958],
    [-1.785,.697,.015,.971],[-1.766,.698,.015,.978],
    [-1.749,.702,.012,.982],[-1.723,.709,.007,.985],[-1.704,.716,.001,.986],
  ]
  function strip(mat,inset,lift,depth){
    const rows=stations.map(([x,y,r,z],i)=>{
      const edge=i===0||i===stations.length-1
      const h=Math.max(.0005,r-inset)
      const u=x+(edge?(i===0?inset:-inset):0)
      const at=(v,d)=>[u,y+h*v,s*(z-.33*h*v+lift+d)]
      return [at(-1,-depth),at(-1,-.001),at(-.89,0),at(.89,0),at(1,-.001),
        at(1,-depth),at(-1,-depth)]
    })
    b.skin(mat,rows)
    for(const row of [rows[0],rows.at(-1)])b.skin(mat,row.map(a=>[a,row[0]]))
  }
  strip(p.black,0,0,.021)
  strip(p.amber,.002,.002,.004)
}

function cockpit(b,p){
  const lcd=material('Anti-glare display',0x0c1926,.18,.26,0x07111e)
  const accent=material('Electric blue display',0x47c4ff,.13,.26,0x1262ac)
  const ink=material('Instrument graphics',0xe0f2ff,.1,.25,0x506781)
  const pad=material('Bordeaux fascia',0x71232b,.02,.52)
  const ring=(mat,pt,r,width)=>b.bead(mat,Array.from({length:33},(_,i)=>{
    const a=i*Math.PI/16
    return pt(r*Math.cos(a),r*Math.sin(a))
  }),width,5)
  b.begin('dash')
  // A single piano-black surround joins the two 10.9-inch screens.
  b.box(p.black,-.514,.834,-.266,.076,.14,.762,.014)
  b.box(p.trim,-.517,.9,-.265,.078,.019,.77,.008)
  b.box(pad,-.49,.754,-.275,.092,.055,.757,.014)
  b.box(p.metal,-.462,.782,-.268,.036,.004,.757)
  for(const z of [0,-.276]){
    b.box(lcd,-.474,.835,z,.006,.105,.256,.003)
    for(const row of [-1,1])for(let i=0;i<5;i++){
      const u=z+.087-i*.043,v=.835+row*.023
      b.box(i===1?accent:p.trim,-.470,v,u,.003,.025,.026,.001)
      b.box(ink,-.468,v,u,.001,.003,.012)
      b.box(ink,-.47,v-.017,u,.002,.002,.017)
    }
  }
  function vent(x,y,z,width){
    b.box(p.black,x,y,z,.046,.071,width,.007)
    for(let j=-2;j<=2;j++)b.box(p.trim,x+.022,y+j*.011,z,.009,.004,width-.009)
    b.box(p.metal,x+.027,y,z,.005,.006,.024)
  }
  vent(-.502,.837,-.542,.152)
  vent(-.526,.837,.643,.106)

  // Curved 16.8-inch cluster, including the padded foot behind the
  // steering column and the end returns into the original instrument hood.
  b.box(p.black,-.531,.878,.366,.111,.095,.32,.018)
  const cluster=(z,y,d=0)=>[-.502+.039*(z/.207)**2+d,.92+y,.366+z]
  const columns=Array.from({length:33},(_,i)=>(i/16-1)*.207)
  b.skin(p.black,columns.map(z=>[cluster(z,-.066,-.053),cluster(z,-.066),
    cluster(z,.066),cluster(z,.066,-.053),cluster(z,-.066,-.053)]))
  for(const z of [-.207,.207])b.skin(p.black,[-.066,.066].map(y=>[cluster(z,y),cluster(z,y,-.053)]))
  b.skin(lcd,columns.map(z=>[cluster(z,-.059,.001),cluster(z,.059,.001)]))
  for(const z of [-.119,0,.119]){
    const pt=(u,v)=>cluster(z+u,v,.003)
    const r=z===0?.053:.044
    ring(accent,pt,r,.0017)
    for(let i=0;i<=12;i++){
      const a=-.76+i*4.66/12
      b.rod(ink,pt((r-.003)*Math.cos(a),(r-.003)*Math.sin(a)),
        pt((r-.009)*Math.cos(a),(r-.009)*Math.sin(a)),.0013,5)
    }
    b.bead(ink,[pt(0,0),pt(-.026,.018)],.0015)
  }
  // Face of the Sport Chrono clock on the donor's molded instrument pod.
  b.rod(p.black,[-.754,.979,0],[-.698,.979,0],.041,28)
  b.rod(p.metal,[-.7,.979,0],[-.695,.979,0],.037,28)
  b.rod(lcd,[-.697,.979,0],[-.694,.979,0],.034,28)
  const clock=(a,r)=>[-.693,.979+Math.sin(a)*r,Math.cos(a)*r]
  for(let i=0;i<12;i++)b.rod(ink,clock(i*Math.PI/6,.026),clock(i*Math.PI/6,.031),.001,5)
  for(const a of [.48,2.58])b.rod(ink,clock(0,0),clock(a,a<1?.025:.019),.0012,5)

  b.begin('steering')
  // Seat the crest and the switches inside the wheel hub and spokes.
  b.panel(p.gold,[[-.012,.013],[.012,.013],[.01,-.006],[0,-.015],[-.01,-.006]],
    (z,y,d)=>[-.347+d,.861+y,.366+z],.013)
  for(const s of [-1,1]){
    b.box(p.black,-.368,.853,.366+s*.101,.038,.049,.037,.009)
    for(let i=0;i<3;i++)b.box(p.metal,-.349,.864-.012*i,.366+s*.101,.006,.006,.021,.002)
  }

  // The lower 8.4-inch panel sits on a continuous sloping leather bridge.
  // All surfaces share the same slope, including the twin vent plinth.
  b.begin('console')
  const top=(x,z,h=0)=>[x,.639-.668*(x+.24)+h,z]
  const slab=(mat,x,z,w,d,level,thickness)=>{
    const row=u=>[top(u,z-d/2,level),top(u,z+d/2,level),
      top(u,z+d/2,level-thickness),top(u,z-d/2,level-thickness),top(u,z-d/2,level)]
    const ends=[row(x-w/2),row(x+w/2)]
    b.skin(mat,ends)
    for(const r of ends)b.skin(mat,[[r[0],r[1]],[r[3],r[2]]])
  }
  slab(pad,-.33,0,.222,.225,0,.061)
  slab(p.black,-.329,0,.214,.178,.003,.018)
  slab(lcd,-.303,0,.142,.129,.005,.007)
  for(const s of [-1,1]){
    slab(p.trim,-.404,s*.043,.044,.079,.006,.008)
    for(let i=-1;i<=1;i++)slab(p.black,-.404+i*.012,s*.043,.007,.075,.008,.005)
    slab(p.metal,-.404,s*.043,.006,.02,.011,.004)
    for(let i=0;i<5;i++)slab(i===2?accent:ink,-.35+i*.022,s*.034,.005,.035,.006,.002)
  }
  // Tandem cup recesses run down the centerline ahead of the armrest.
  b.box(pad,-.001,.602,0,.45,.087,.199,.021)
  b.box(p.black,-.113,.643,0,.221,.012,.15,.006)
  for(const x of [-.165,-.061]){
    b.rod(p.metal,[x,.646,0],[x,.651,0],.047,26)
    b.rod(p.black,[x,.65,0],[x,.652,0],.043,26)
    ring(p.trim,(u,v)=>[x+u,.652,v],.036,.0015)
  }
  b.box(pad,.132,.646,0,.252,.067,.19,.027)
  for(const s of [-1,1])b.bead(p.leather,[[.04,.679,.072*s],[.223,.679,.072*s]],.0014)
}
