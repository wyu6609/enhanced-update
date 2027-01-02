import {Box3,DoubleSide,MeshStandardMaterial,Vector3} from 'three'
import {Casting,X,Y,Z,rot} from './castings.js'
import {projectTrim} from './trimProjection.js'

const rubber=0x14191f,graphite=0x303841,trim=0x78818b,aluminum=0xb1bcc6
const night=0x101b2b,white=0xe0ebf5,blue=0x3d95c5
const sides=[-1,1]
const frontSeat=name=>/seat/i.test(name)&&!/belt|rear|row [23]|bench|second|third|seatback/i.test(name)

// These cars use the dimensions in directory/interior.js. The other cars
// already have their own dashboards. Leave their display meshes intact.
// Diagonals in inches, referring to the trims in directory/{vehicles,additions}.js
// and their linked manufacturer specifications (not the optional displays).
const screens={
  altima:7,kicks:7,versa:7,murano:8,pathfinder:8,rogue:8,
  cx30:8.8,mazda3:8.8,cx5:10.25,cx50:10.25,cx9:10.25,
  forester:6.5,impreza:11.6,legacy:7,outback:7,
  forte:8,k4:12.3,seltos:8,sorento:12.3,soul:8,sportage:8,telluride:12.3,
  grandhighlander:12.3,highlander:8,
}
const plainSeats=new Set([...Object.keys(screens),'explorer','ls500h','nx350h','sienna','bz4x'])
const reds=new Set(['impreza','wrx','brz','gr86','gt86','m3','m2','grcorolla','gryaris','rs3','rs5',
  'rs7r','fk8','civictyper','camry','durango','miata','gt3rs','mustang'])
function thread(id){
  if(id==='amggt3')return 0x00aeab
  if(reds.has(id))return 0xb7353b
  if(['ioniq5n','elantran','velostern','divo'].includes(id))return 0x77a7c8
  if(['4runner','camryhybrid','crosstrek','cx50','gx550'].includes(id))return 0xb98b64
  return 0x717a86
}

// Trace a pair of seams over the actual seat back. Each bucket has its
// own rake, bolster width, harness holes and upholstery. Only join samples
// on continuous sections. All projection happens once, in the installed pose.
function fittedSeams(c,group,id,low){
  const bounds=new Box3().setFromObject(group)
  const {min,max}=bounds,h=max.y-min.y,w=Math.min(max.z-min.z,.57)
  const center=(min.z+max.z)/2
  const rows=low?13:22
  const lower=[],back=[],sheets=[]
  group.traverse(m=>{if(m.isMesh)sheets.push(m)})
  for(const s of sides)for(let i=0;i<=rows;i++){
    const t=i/rows
    const z=center+s*w*(id==='amggt3'?.306:.186+.024*Math.cos(Math.PI*2*t))
    back.push(new Vector3(min.x-.01,min.y+h*(.335+t*.414),z))
  }
  const backHits=projectTrim(sheets,back,new Vector3(1,0,0))
  let sample=0
  for(const s of sides){
    let last
    for(let i=0;i<=rows;i++){
      const v=backHits[sample++]?.point
      if(v){
        if(i<=2)lower.push(v.x)
        v.x-=.0011
        if(last&&Math.abs(v.x-last.x)<1.08*(v.y-last.y)){
          c.bar(thread(id),last.toArray(),v.toArray(),.0027,.0035)
          if(!low){
            const a=last.clone(),b=v.clone()
            a.z+=s*.005
            b.z+=s*.005
            c.bar(graphite,a.toArray(),b.toArray(),.0024,.0025)
          }
        }
      }
      last=v
    }
  }
  // Continue the piping around the cushion. Use the lumbar samples for
  // the rear edge, since belts and extended runners distort the seat box.
  if(!lower.length)return
  if(id==='amggt3'){
    // Keep the harness webbing clear. Fit the adjuster buckles over the
    // shoulder straps and connect the lap ends to the central release.
    for(const s of sides){
      const z=.406+s*.0765
      c.box(aluminum,[.563,.61,z],[.014,.048,.066],.005,rot(Z,-.105))
      c.box(graphite,[.554,.61,z],[.006,.031,.056],.002,rot(Z,-.105))
      c.box(0x00aeab,[.548,.61,z],[.004,.017,.054],0,rot(Z,-.105))
      c.bar(trim,[.386,.352,z],[.376,.361,.406+s*.034],.029,.008)
      c.box(graphite,[.383,.355,z],[.034,.01,.055],.004)
    }
    c.disk(rubber,[.379,.37,.406],Y,.036,.018,16)
    c.disk(trim,[.379,.381,.406],Y,.031,.008,16)
    c.box(0xd42b35,[.379,.39,.406],[.042,.008,.017],.004)
  }
  const rear=lower.sort((a,b)=>a-b)[Math.floor(lower.length/2)]-.06
  const travel=Math.min(.282,rear-min.x-.052)
  if(travel<.105)return
  const n=low?7:13
  const cushion=[]
  for(const s of sides)for(let j=0;j<=n;j++){
    const t=j/n
    cushion.push(new Vector3(rear-t*travel,min.y+h*.444,center+s*w*(id==='amggt3'?.286:.19+.021*t)))
  }
  const cushionHits=projectTrim(sheets,cushion,new Vector3(0,-1,0))
  for(let start=0;start<cushion.length;start+=n+1){
    let prev
    for(let j=0;j<=n;j++){
      const next=cushionHits[start+j]?.point
      if(next&&next.y>min.y+.087){
        next.y+=.0011
        if(prev&&Math.abs(next.y-prev.y)<.65*travel/n){
          c.bar(thread(id),prev.toArray(),next.toArray(),.0036,.0031)
        }
        prev=next
      }else prev=null
    }
  }
}

// A separately upholstered centre, raised outer wings, waterfall bolster
// and head-restraint guides within the original rail and roof clearances.
function cushions(c,group,id,front){
  const insert=group.children.find(m=>/^(Seat leather|Woven fabric)$/.test(m.material?.name))
  if(!insert)return
  const shell=new Box3().setFromObject(insert)
  const x=shell.min.x+.227,y=shell.min.y+.1505
  const z=(shell.min.z+shell.max.z)/2,w=shell.max.z-shell.min.z+.012
  const height=shell.max.y-.077-y
  const accent=thread(id)
  const luxury=id==='ls500h'||id==='nx350h'
  const side=luxury?0x84222b:id==='impreza'?0x902432:0x272d34
  const panel=luxury?0x5a262f:0x424b55
  const span=w*.565,mid=y+height*.406,back=height-.199
  c.box(panel,[x+.098,mid,z],[.044,back,span],.021)
  c.box(panel,[x-.038,y+.038,z],[.332,.028,span],.014)
  for(let i=1;i<=4;i++){
    const yy=mid+back*(i/5-.5),xx=x-.199+.063*i
    c.box(graphite,[x+.076,yy,z],[.003,.006,span-.028])
    c.box(graphite,[xx,y+.052,z],[.005,.003,span-.024])
  }
  for(const s of sides){
    const edge=z+s*w*.376
    c.box(side,[x+.098,mid,edge],[.133,back+.019,w*.166],.036)
    c.box(side,[x-.037,y+.011,edge],[.375,.113,w*.178],.041)
    const welt=z+s*(span/2-.014)
    c.box(accent,[x+.075,mid,welt],[.003,back-.04,.004])
    c.box(accent,[x-.038,y+.052,welt],[.295,.003,.004])
    c.disk(graphite,[x+.185,y+height-.115,z+s*.067],Y,.014,.016,10)
  }
  // The existing utility detailing already supplies the front belt latch.
  if(front){
    const s=Math.sign(z)
    c.box(rubber,[x-.018,y-.079,z+s*(w*.5-.006)],[.212,.067,.019],.008)
    c.box(trim,[x-.043,y-.073,z+s*(w*.5+.005)],[.091,.018,.008],.003)
    c.disk(graphite,[x+.046,y-.077,z+s*(w*.5+.005)],Z,.021,.012,12)
    if(!['sienna','bz4x','highlander','grandhighlander'].includes(id)){
      const mount=z-s*(w*.5-.005)
      c.bar(rubber,[x+.088,y-.062,mount],[x+.056,y+.071,mount],.033,.024)
      c.box(rubber,[x+.054,y+.071,mount],[.044,.058,.025],.009)
      c.box(0xd62b31,[x+.054,y+.101,mount],[.031,.009,.018],.004)
    }
  }
}

// Static display inlays: 16:9 centre touchpanel, the wide Mazda screen,
// Subaru's stacked pair or the Impreza RS portrait screen. The short
// secondary panel is a climate panel in the stacked layout.
function face(c,x,y,inches,aspect,climate=false){
  const height=.0254*inches/Math.hypot(aspect,1),width=aspect*height
  const top=y+height*.5,bottom=y-height*.5,left=width*.5
  c.box(rubber,[x,y,0],[.017,height+.022,width+.023],.008)
  c.box(night,[x+.009,y,0],[.003,height,width],.001)
  c.box(blue,[x+.011,top-.008,0],[.002,.003,width-.016])
  for(let i=0;i<3;i++){
    const z=(1-i)*width*.3
    c.disk(climate?blue:[0x2d87c5,0x647196,0x51958b][i],[x+.011,y+.002,z],X,
      Math.min(.018,width*.101),.003,12)
    c.box(white,[x+.013,y+.002,z],[.002,.004,.011])
    c.box(trim,[x+.011,bottom+.012,z],[.002,.003,width*.173])
  }
  if(aspect<1)for(let j=0;j<3;j++){
    c.box(trim,[x+.011,y+.051+.017*j,0],[.002,.005,width*.705])
    c.box(graphite,[x+.011,y-.051-.017*j,0],[.002,.008,width*.705])
  }
}

function instrumentPanel(c,id,dash,h,w){
  const wide=['cx30','cx5','cx50','cx9','mazda3'].includes(id)
  const twin=id==='legacy'||id==='outback',vertical=id==='impreza'
  const px=dash+.133
  // Back plate over the supplier display housing. Do not shift the
  // windshield-side edge when the selected model has a larger screen.
  c.box(rubber,[dash+.114,h+.011,0],[.017,.176,.284],.007)
  if(twin){
    face(c,px,h+.041,7,1.65)
    face(c,px,h-.079,7,1.65,true)
    c.box(graphite,[dash+.094,h-.103,0],[.059,.114,.188],.01)
  }else if(vertical){
    c.box(graphite,[dash+.095,h-.105,0],[.059,.166,.18],.01)
    face(c,px,h-.054,11.6,.6667)
  }else{
    face(c,px,h+.011,screens[id],wide?2.57:screens[id]>11?2.41:16/9)
  }
  // Cluster rings, tick marks and a small rectangular driver display.
  for(const z of [.319,.445]){
    c.disk(trim,[dash+.151,h-.016,z],X,.057,.006,24)
    c.disk(night,[dash+.155,h-.016,z],X,.053,.005,24)
    for(let j=0;j<11;j++){
      const a=Math.PI*(.22+j*.156)
      c.box(j>8?0xcd584a:white,[dash+.159,h-.016+.044*Math.sin(a),z+.044*Math.cos(a)],
        [.003,.003,.008],0,rot(X,-a))
    }
    c.rod(0xd5574c,[dash+.16,h-.016,z],[dash+.16,h-.046,z+.024],.002,.001,5)
    c.disk(aluminum,[dash+.16,h-.016,z],X,.006,.004,8)
  }
  c.box(night,[dash+.151,h-.032,.382],[.012,.047,.036],.005)
  for(let j=0;j<3;j++)c.box(white,[dash+.158,h-.045+j*.011,.382],[.002,.003,.02])
  // Glove-box shutline, latch and end vents.
  c.box(rubber,[dash+.096,h-.191,-.39],[.005,.091,.415],.002)
  c.box(graphite,[dash+.099,h-.191,-.39],[.006,.083,.405],.002)
  c.box(trim,[dash+.104,h-.172,-.391],[.011,.015,.117],.005)
  for(const s of sides){
    const z=s*(w-.081)
    c.box(rubber,[dash+.12,h-.1,z],[.03,.081,.116],.012)
    for(let j=-2;j<=2;j++)c.box(trim,[dash+.136,h-.1+.011*j,z],[.004,.003,.089])
    c.box(aluminum,[dash+.139,h-.1,z],[.01,.009,.032],.004)
    c.box(trim,[dash+.104,h-.146,s*(w*.5+.077)],[.012,.006,w-.206])
  }
  if(vertical||twin)return
  c.box(graphite,[dash+.101,h-.201,0],[.055,.122,.305],.023)
  for(const s of sides){
    c.disk(aluminum,[px,h-.201,s*.11],X,.033,.019,20)
    c.disk(rubber,[px+.01,h-.201,s*.11],X,.029,.014,18)
    c.box(blue,[px+.018,h-.182,s*.11],[.003,.009,.003])
  }
  for(let j=-2;j<=2;j++){
    c.box(rubber,[px,h-.217,.027*j],[.014,.021,.024],.004)
    c.box(white,[px+.008,h-.217,.027*j],[.002,.003,.012])
  }
  c.box(night,[px,h-.179,0],[.01,.027,.132],.004)
  c.box(blue,[px+.006,h-.179,0],[.003,.006,.096])
}

function multifunction(c,x,y){
  const p=(u,v,d=0)=>[x-.31*v+d,y+v,.391+u]
  const axis=[.955,.296,0]
  c.disk(graphite,p(0,0,.011),axis,.077,.076,28)
  c.disk(trim,p(0,0,.05),axis,.061,.009,24)
  c.disk(rubber,p(0,0,.056),axis,.057,.013,24)
  c.box(trim,p(0,0,.066),[.004,.009,.049],0,rot(Z,.3))
  for(const s of sides){
    c.bar(graphite,p(.058*s,-.023),p(.16*s,.012),.038,.056)
    c.box(rubber,p(.113*s,.003,.033),[.021,.057,.071],.009,rot(Z,.3))
    c.disk(trim,p(.104*s,.005,.047),Z,.012,.02)
    for(let j=-1;j<=1;j++)c.box(white,p(.136*s,.005+j*.012,.046),[.003,.003,.012])
    c.rod(aluminum,p(.065*s,-.035,.03),p(.149*s,-.019,.036),.003,.003,6)
    c.bar(trim,p(.054*s,-.054,.026),p(.024*s,-.15,.026),.014,.015)
    c.rod(graphite,p(0,-.036,-.102),p(.178*s,.01,-.109),.011,.008,8)
    c.rod(rubber,p(.116*s,-.002,-.108),p(.178*s,.01,-.109),.015,.016,8)
  }
}

// The full-depth rectangle originally used for the parcel shelf passed
// through second-row shoulders. Keep its outer edge fixed beneath the glass.
function clearBench(floor,seat){
  if(!floor||!seat)return
  const shelf=floor.children.find(m=>m.material?.name==='Woven fabric')
  if(!shelf)return
  const {geometry}=shelf
  geometry.computeBoundingBox()
  const {min,max}=geometry.boundingBox
  const rear=new Box3().setFromObject(seat).max.x
  if(min.x>=rear||max.x-rear<.055)return
  const end=max.x,scale=(end-rear)/(end-min.x)
  geometry.translate(-end,0,0).scale(scale,1,1).translate(end,0,0)
}

function footwell(c,x,y,h,w){
  // Complete the toe board behind the formerly suspended fascia. Do not
  // extend the carpet through the front arch or cover the seat tracks.
  c.box(graphite,[x-.112,(h+y-.17)*.5,0],[.078,h-y-.145,1.8*w],.032)
  c.box(rubber,[x+.105,y+.002,0],[.494,.035,w*1.82],.016)
  for(const s of sides){
    const z=s*.399
    c.box(graphite,[x+.177,y+.024,z],[.419,.012,.397],.006)
    for(let j=-3;j<=3;j++)c.box(rubber,[x+.184+.04*j,y+.031,z],[.011,.004,.321])
  }
  for(const [z,width,height,up] of [[.553,.066,.156,.09],[.412,.111,.056,.14],[.263,.055,.132,.094]]){
    c.bar(rubber,[x-.113,h-.232,z],[x+.065,y+up,z],.022,.024)
    c.box(rubber,[x+.065,y+up,z],[.026,height,width],.008,rot(Z,.298))
    for(let j=-1;j<=1;j++)c.box(trim,[x+.078,y+up,z+width*.239*j],[.004,height*.74,.006],0,rot(Z,.298))
  }
}

function selector(c,x,y,h,rotary){
  const height=h-y-.255
  c.box(rubber,[x+.086,y+.042+height*.5,0],[.154,height,.223],.023)
  c.box(graphite,[x+.168,y+.367,0],[.092,.094,.223],.027)
  c.box(graphite,[x+.324,y+.307,0],[.305,.027,.205],.013)
  c.box(rubber,[x+.323,y+.32,0],[.121,.021,.121],.01)
  for(let j=0;j<4;j++)c.box(j===0?blue:white,[x+.275+.028*j,y+.322,.077],[.014,.003,.008])
  c.disk(trim,[x+.446,y+.324,0],Y,.045,.013,16)
  c.disk(rubber,[x+.446,y+.333,0],Y,.041,.009,16)
  if(rotary){
    c.disk(aluminum,[x+.432,y+.34,0],Y,.037,.023,20)
    c.disk(rubber,[x+.432,y+.353,0],Y,.033,.01,20)
  }
}


// The stock moulding extends up to 114 mm under the closed lid on the
// directory cars. Roll its forward surface down into a cowl below the
// windshield. Preserve the occupant side, gauge plane and glove box.
function cowl(c,mesh,ascent){
  const g=mesh.geometry
  g.computeBoundingBox()
  const {min,max}=g.boundingBox
  const x=min.x,h=max.y,w=max.z
  const setback=ascent?.038:.105
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const dx=p.getX(i)-x,dy=h-p.getY(i)
    if(dx>=.235||dy>.301)continue
    const f=1-dx/.235
    p.setX(i,p.getX(i)+setback*f)
    p.setY(i,p.getY(i)-.121*f*Math.max(0,1-dy/.29))
  }
  g.computeVertexNormals()
  g.computeBoundingBox()
  g.computeBoundingSphere()

  // Across the bay a shallow plenum carries two louvred inlets, the
  // continuous hood seal and the forward return into the toe board.
  const start=x+setback-(ascent?.121:.049),top=h-(ascent?.095:.129)
  const length=x+.201-start
  const tilt=Math.atan2(h-.022-top,length)
  const pitch=rot(Z,tilt)
  const position=(u,z,offset=0)=>[start+length*u,top+(h-.022-top)*u+offset,z]
  c.box(graphite,position(.5,0,-.019),[length/Math.cos(tilt)+.005,.041,w*1.91],.016,pitch)
  c.box(rubber,position(.043,0,.004),[.015,.015,w*1.9],.006,pitch)
  c.box(rubber,position(.944,0,.003),[.018,.01,w*1.91],.004,pitch)
  const depth=ascent?.142:.065
  c.box(0x252a30,[start+depth*.5+.007,top-.082,0],[depth,.151,w*1.846],.021)
  c.box(rubber,[start+.006,top-.039,0],[.012,.012,w*1.82],.004)
  for(const s of sides){
    c.box(rubber,position(.518,s*w*.463,.002),[length*.65,.006,.725*w],.003,pitch)
    for(let j=0;j<14;j++){
      c.box(0x3e4750,position(.523,s*w*(.133+j*.05),.006),[length*.56,.005,.01],0,pitch)
    }
    for(const z of [.067,.524,.87]){
      c.disk(trim,[start-.002,top-.039,w*z*s],X,.009,.009,6)
      c.disk(rubber,[start-.008,top-.039,w*z*s],X,.004,.003,6)
    }
    for(let j=0;j<5;j++){
      const z=s*w*(.235+j*.138)
      c.box(graphite,[start+.006,top-.093,z],[.018,.071,.028],.009)
    }
  }
}

export function finishFleetCabin({parts,profile,id}){
  // U9 and Seal have integral seat embroidery and their own cockpit kits.
  if(id==='u9'||id==='seal')return
  const low=profile?.tier==='Low'
  const cab=parts.filter(p=>p.system==='cab')
  const get=name=>cab.find(p=>p.name===name)?.group
  let material
  function fit(group,name,build){
    if(!group)return
    const c=new Casting()
    build(c)
    if(!c.parts.length)return
    material??=new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.53,metalness:.14})
    c.bake(group,material).name=name
  }
  for(const {name,group} of cab){
    const front=frontSeat(name)
    if(plainSeats.has(id)&&/^Row [123] seat \d$/.test(name)){
      fit(group,'Seat inserts and bolster piping',c=>cushions(c,group,id,front))
    }else if(front)fit(group,'Fitted bolster seams',c=>fittedSeams(c,group,id,low))
  }
  clearBench(get('Cabin carpet and rear shelf'),get('Row 2 seat 1'))
  if(id==='ascent'||id==='corollahatch'){
    const dash=get(id==='ascent'?'Dashboard and STARLINK portrait display':'Dashboard and climate controls')
    fit(dash,'Cowl vents and bulkhead return',c=>cowl(c,dash.children[0],id==='ascent'))
  }
  if(id==='ascent')fit(get('Stepped cabin floor and cargo deck'),'Ascent toe board and pedals',
    c=>footwell(c,-.86,.46,1.144,.772))
  if(!Object.hasOwn(screens,id))return
  const dashboard=get('Dashboard and climate controls'),consoleGroup=get('Console and selector')
  if(!dashboard||!consoleGroup)return
  const dash=new Box3().setFromObject(dashboard.children[0])
  const x=dash.min.x+.2545,h=dash.max.y-.003,w=dash.max.z
  const y=new Box3().setFromObject(consoleGroup.children[0]).min.y-.0215
  fit(dashboard,'Cluster, vents and centre controls',c=>{
    instrumentPanel(c,id,x,h,w)
    if(!id.endsWith('highlander'))cowl(c,dashboard.children[0],false)
  })
  fit(get('Steering wheel and tilt column'),'Steering switches, wheel boss and stalks',c=>multifunction(c,x+.327,h-.087))
  if(id!=='highlander'&&id!=='grandhighlander'){
    fit(get('Cabin carpet and rear shelf'),'Toe board, pedal box and floor mats',c=>footwell(c,x,y,h,w))
  }
  const rotary=['cx5','cx9','cx30','cx50','mazda3'].includes(id)
  fit(consoleGroup,'Selector surround and console trim',c=>selector(c,x,y,h,rotary))
}
