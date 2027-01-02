import {panelValues} from '../model/panelValues.js'
import * as T from 'three'
import {builder,material} from '../cars/bodyKit.js'

// Nieve5677, Hyundai Sonata 2024. See public/sonata/CREDITS.txt.
// The car keeps the working powertrain, brake hardware and rotating wheels.
const labels={
  hood:['Hood',[-.42,1.05,0]],
  windshield:['Laminated windshield',[-.25,1.25,0]],
  wiper:['Windshield wipers',[-.53,.87,0]],
  front:['Front bumper and grille',[-1.15,-.09,0]],
  rear:['Rear bumper and diffuser',[1.15,-.14,0]],
  roof:['Roof panel',[0,1.56,0]],
  gate:['Trunk lid',[.99,.84,0]],
  backlight:['Rear windshield',[.62,1.22,0]]
}
for(const [suffix,s,name] of [['L',1,'Left '],['R',-1,'Right ']]){
  for(const [key,label,x,y,z] of [
    ['doorF','front door',-.28,.03,1.48],['doorR','rear door',.29,.06,1.48],
    ['glassF','front door glass',-.22,.71,1.35],['glassR','rear door glass',.24,.74,1.36],
    ['mirror','side mirror',-.43,.43,1.75],
    ['head','LED headlamp',-1.27,.35,.62],['tail','rear lamp',1.13,.42,.85],
    ['fender','front fender',-.5,.35,1.2],
    ['quarter','rear quarter panel',.54,.36,1.16]
  ])labels[key+suffix]=[name+label,[x,y,s*z]]
}

function finishes(hybrid){
  const paint=material('Metallic pearl',hybrid?0x1b3461:0x982234,.53,.185)
  paint.userData.bodyPaint=true
  return {paint,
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

export async function loadSonataBody({signal}={},hybrid=false){
  const response=typeof document==='undefined'
    ? new Response(process.getBuiltinModule('fs').readFileSync(new URL('../../public/sonata/body.bin',import.meta.url)))
    : await fetch((import.meta.env?.BASE_URL??'/')+'sonata/body.bin',{signal})
  if(!response.ok)throw Error('Sonata body '+response.status)
  const bytes=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  signal?.throwIfAborted()
  const size=new DataView(bytes).getUint32(0,true)
  const batches=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,size)))
  return {
    includesCabin:false,
    install(part){installSonata(part,hybrid,batches,bytes,4+size+size%2)},
    dispose(){} // All geometry and materials belong to the viewer.
  }
}

function installSonata(part,hybrid,batches,bytes,offset){
  const groups=new Map(),palette=finishes(hybrid)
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
    const mesh=new T.Mesh(g,key==='roof'&&finish==='glass'?palette.paint:palette[finish])
    mesh.name=group.name
    group.add(mesh)
  }
  groups.get('gate').userData.doorHinge=new T.Vector3(2.035,1.078,0)
  // Keep the posts, arch liners and bay returns on the fixed shell.
  const b=builder(key=>groups.get(key))
  const {trim,black,metal}=palette
  for(const s of [-1,1]){
    const side=s>0?'L':'R'
    b.begin('quarter'+side)
    b.panel(black,[[.189,.29],[.275,.29],[.327,1.01],[.384,1.353],[.299,1.353],[.215,.985]],
      (x,y,d)=>[x,y,s*(.755-.392*Math.max(0,y-.972)+d)],.042)
    for(const axle of [-1.42,1.42]){
      const arc=Array.from({length:33},(_,i)=>{
        const t=-.29+(Math.PI+.58)*i/32
        return [axle+.391*Math.cos(t),.334+.391*Math.sin(t)]
      })
      b.skin(trim,arc.map(([x,y])=>[[x,y,s*.654],[x,y,s*.894]]))
      b.panel(black,arc,(x,y)=>[x,y,s*.654])
    }
    b.panel(trim,[[-2.15,.325],[-.987,.325],[-.987,.929],[-1.47,.856],[-2.15,.675]],
      (x,y,d)=>[x,y,s*(.64+d)],.013)
  }
  b.begin('front')
  b.box(trim,-1.031,.601,0,.041,.649,1.348,.015)
  b.box(black,-1.56,.227,0,1.109,.017,1.298,.006)
  b.finish()

  // The sedan deck and light bar swing together above a fixed lined boot.
  const kit=builder(part)
  const felt=material('Cargo carpet',0x373940,.02,.89)
  kit.begin('Luggage compartment lining',[.888,.477,0])
  kit.box(felt,1.871,.534,0,1.086,.047,1.246,.018)
  kit.box(trim,1.368,.77,0,.042,.466,1.26,.012)
  kit.box(black,2.381,.581,0,.101,.073,1.244,.015)
  kit.box(metal,2.393,.62,0,.025,.006,.689,.002)
  kit.box(trim,2.365,.621,0,.067,.012,.112,.004)
  for(const s of [-1,1]){
    const wall=[[1.34,.526],[2.331,.526],[2.331,.619],[2.219,.925],[2.028,1.011],[1.34,.988]]
    kit.panel(felt,wall,(x,y,d)=>[x,y,s*(.589+d)],.029)
    kit.box(felt,1.544,.63,s*.544,.399,.184,.149,.053)
    for(let i=2;i<5;i++)kit.rod(black,[...wall[i],s*.589],[...wall[i+1],s*.589],.011)
  }
  if(hybrid){
    const badge=kit.begin('Hybrid trunk badge',[1.23,.63,.03])
    badge.userData.door='hatch'
    const enamel=material('Hybrid blue enamel',0x0069a3,.43,.21)
    // Follow the quarter curvature just to the right of the Sonata script.
    const point=(u,v,d)=>[2.433-.106*u-.41*u*u+d,.683+v,-.374-u]
    kit.skin(enamel,Array.from({length:13},(_,i)=>[point(.012*i,-.006,0),point(.012*i,.026,0)]))
    const letters=[
      [[[0,0],[0,1]],[[1,0],[1,1]],[[0,.5],[1,.5]]],
      [[[0,1],[.5,.5],[1,1]],[[.5,.5],[.5,0]]],
      [[[0,0],[0,1],[.78,1],[1,.78],[.78,.5],[0,.5]],[[.78,.5],[1,.23],[.78,0],[0,0]]],
      [[[0,0],[0,1],[.78,1],[1,.78],[.78,.5],[0,.5]],[[.54,.5],[1,0]]],
      [[[.5,0],[.5,1]]],
      [[[0,0],[0,1],[.65,1],[1,.76],[1,.24],[.65,0],[0,0]]]
    ]
    letters.forEach((glyph,i)=>{
      const at=([u,v])=>point(.008+.023*i+.014*u,.02*v,.002)
      for(const line of glyph)for(let j=1;j<line.length;j++)kit.rod(metal,at(line[j-1]),at(line[j]),.0016,6)
    })
  }
  kit.finish()
}
