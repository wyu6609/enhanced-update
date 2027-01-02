import {panelValues} from '../model/panelValues.js'
import * as T from 'three'
import {builder,material} from '../cars/bodyKit.js'

// Ddiaz Design, 2021 Honda Accord. See public/accord/CREDITS.txt.
// The car keeps the working powertrain, brake hardware and rotating wheels.
const labels={
  cargo:['Trunk carpet',[.87,.35,0],'cab'],
  seatL:['Driver seat',[-.1,.81,.68],'cab'],
  seatR:['Passenger seat',[-.1,.81,-.68],'cab'],
  bench:['Rear seats',[.44,.79,0],'cab'],
  dash:['Instrument panel and displays',[-.46,1.03,0],'cab'],
  steering:['Multifunction steering wheel',[-.29,1.18,.67],'cab'],
  floor:['Cabin carpet',[0,.48,0],'cab'],
  console:['Center console and climate controls',[0,.67,0],'cab'],
  mirror:['Rearview mirror',[-.12,.88,0]],
  hood:['Hood',[-.42,1.05,0]],
  windshield:['Laminated windshield',[-.25,1.25,0]],
  wiper:['Windshield wipers',[-.53,.87,0]],
  front:['Front bumper and grille',[-1.15,-.09,0]],
  rear:['Rear bumper and diffuser',[1.15,-.14,0]],
  roof:['Roof panel',[0,1.56,0]],
  gate:['Trunk lid',[.99,.84,0]],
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
  const paint=material('Metallic pearl',0x8793a1,.61,.29)
  paint.userData.bodyPaint=true
  return {paint,
    leather:material('Graphite leather',0x323337,.04,.53),
    wood:material('Walnut trim',0x573c28,.13,.44),
    lcd:material('Instrument panel',0x17283a,.23,.18,0x0b1932),
    fabric:material('Woven textile',0x24272a,.06,.72),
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

export async function loadAccordBody({signal}={}){
  const response=typeof document==='undefined'
    ? new Response(process.getBuiltinModule('fs').readFileSync(new URL('../../public/accord/body.bin',import.meta.url)))
    : await fetch((import.meta.env?.BASE_URL??'/')+'accord/body.bin',{signal})
  if(!response.ok)throw Error('Accord body '+response.status)
  const bytes=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  signal?.throwIfAborted()
  const size=new DataView(bytes).getUint32(0,true)
  const batches=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,size)))
  return {
    includesCabin:true,
    install(part,parts){installAccord(part,batches,bytes,4+size+size%2)},
    dispose(){} // All geometry and materials belong to the viewer.
  }
}

function installAccord(part,batches,bytes,offset){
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
    const mesh=new T.Mesh(g,palette[finish])
    mesh.name=group.name
    group.add(mesh)
  }
  groups.get('gate').userData.doorHinge=new T.Vector3(2.012,1.071,0)
  // Close the wheel houses around the operating suspension and driveline.
  const b=builder(key=>groups.get(key))
  for(const s of [-1,1]){
    const side=s>0?'L':'R'
    for(const axle of [-1.41478,1.41478]){
      b.begin((axle<0?'fender':'quarter')+side)
      const arc=Array.from({length:33},(_,i)=>{
        const t=-.346+(Math.PI+.692)*i/32
        return [axle+.412*Math.cos(t),.3284+.412*Math.sin(t)]
      })
      b.skin(palette.trim,arc.map(([x,y])=>[[x,y,s*.642],[x,y,s*.886]]))
      b.panel(palette.black,arc,(x,y)=>[x,y,s*.642])
      if(axle<0)b.panel(palette.trim,[[-2.18,.357],[-.986,.357],[-.986,.855],[-1.462,.816],[-2.18,.641]],
        (x,y,d)=>[x,y,s*(.622+d)],.015)
    }
  }
  b.begin('front')
  b.box(palette.trim,-1.039,.563,0,.053,.586,1.365,.018)
  b.box(palette.black,-1.561,.223,0,1.09,.019,1.288,.007)
  b.finish()
}
