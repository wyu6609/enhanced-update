import {panelValues} from '../model/panelValues.js'
import {interior} from './interior.js'
import * as T from 'three'
import {builder,material} from '../cars/bodyKit.js'

// ItsDiyor's 2020 Corolla sedan, registered at the axle centers (±1.35 m).
// The car keeps the working powertrain, brake hardware and rotating wheels.
const labels={
  rearview:['Rearview mirror',[-.12,.88,0]],
  hood:['Hood',[-.42,1.05,0]],
  windshield:['Laminated windshield',[-.25,1.25,0]],
  wiper:['Windshield wipers',[-.53,.87,0]],
  front:['Front bumper and grille',[-1.15,-.09,0]],
  rear:['Rear bumper and diffuser',[1.15,-.14,0]],
  roof:['Roof and sunroof',[0,1.56,0]],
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

export async function corollaExterior({part,vehicle,config,signal}){
  const response=typeof document==='undefined'
    ? new Response(process.getBuiltinModule('fs').readFileSync(new URL('../../public/corolla/body.bin',import.meta.url)))
    : await fetch((import.meta.env?.BASE_URL??'/')+'corolla/body.bin',{signal})
  if(!response.ok)throw Error('Corolla body '+response.status)
  const bytes=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  signal?.throwIfAborted()
  const size=new DataView(bytes).getUint32(0,true)
  const batches=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,size)))
  const groups=new Map(),palette=finishes()
  let offset=4+size+size%2
  // Each aligned batch stores 0.1 mm positions, triangle indices and
  // normalized signed normals. Copy the attributes to release the archive.
  for(const [key,finish,count,length] of batches){
    if(!groups.has(key)){
      const [name,travel]=labels[key]
      groups.set(key,part(name,'body',travel))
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
  groups.get('gate').userData.doorHinge=new T.Vector3(1.855,1.071,0)
  const b=builder(key=>groups.get(key))
  // Close the wheel wells, cargo bay and firewall without covering the
  // mechanical assemblies in a cutaway.
  b.begin('rear')
  b.box(palette.trim,1.782,.505,0,.735,.052,1.179,.023)
  b.box(palette.black,2.133,.557,0,.054,.115,1.075,.014)
  b.box(palette.trim,1.467,.736,0,.064,.45,1.304,.021)
  b.begin('front')
  b.box(palette.trim,-1.052,.583,0,.064,.615,1.411,.024)
  b.box(palette.black,-1.483,.221,0,.86,.024,1.196,.009)
  for(const s of [-1,1]){
    const side=s>0?'L':'R'
    for(const rear of [false,true]){
      b.begin((rear?'quarter':'fender')+side)
      const axle=rear?1.35:-1.35
      const arc=Array.from({length:29},(_,i)=>{
        const t=-.285+(Math.PI+.57)*i/28
        return [axle+.359*Math.cos(t),.317+.378*Math.sin(t)]
      })
      b.skin(palette.trim,arc.map(([x,y])=>[[x,y,s*.622],[x,y,s*.849]]))
      b.panel(palette.black,arc,(x,y)=>[x,y,s*.622])
      if(rear){
        b.panel(palette.trim,[[1.407,.49],[2.066,.49],[2.066,.78],[2.024,.941],[1.407,.963]],
          (x,y,d)=>[x,y,s*(.614+d)],.023)
        b.box(palette.trim,.221,.615,s*.706,.078,.699,.108,.013)
        b.skin(palette.trim,[[[.174,.957,s*.751],[.265,.957,s*.751]],
          [[.171,1.326,s*.557],[.261,1.326,s*.557]]])
        b.box(palette.trim,0,.256,s*.655,1.842,.042,.246,.01)
      }else{
        b.panel(palette.trim,[[-2.041,.319],[-.991,.319],[-.991,.831],[-1.35,.845],[-2.041,.668]],
          (x,y,d)=>[x,y,s*(.597+d)],.017)
      }
      b.begin((rear?'doorR':'doorF')+side)
      const path=rear?[[.248,.318],[.81,.318],[1.004,.625],[1.215,.958],[1.174,1.018],[.259,.972]]:
        [[-.799,.301],[.189,.301],[.184,.839],[.226,.969],[-.806,.906]]
      b.panel(palette.trim,path,(x,y,d)=>[x,y,s*(.715+d)],.053)
      const x=rear?.63:-.281
      b.box(palette.black,x,.627,s*.708,rear?.47:.67,.073,.096,.019)
      b.box(palette.metal,x,.809,s*.713,rear?.56:.75,.011,.012,.003)
      b.box(palette.black,x-.133,.752,s*.692,.129,.045,.045,.009)
    }
  }
  b.finish()
  const kit=builder(part)
  interior({...kit,black:palette.black,seal:palette.trim,trim:palette.metal,
    ground:config.clearance,base:-1.009,axis:config.axis,deck:1.86,belt:x=>.928+.048*x,
    rail:x=>1.409-.124*x*x,v:vehicle,suv:false,coupe:false,W:config.width*.5,H:config.height})
  kit.finish()
}
