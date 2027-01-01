import config from "./x6.json" with {type:"json"}
import * as T from 'three'
import {builder,material} from './bodyKit.js'

// The donor is a 2022 X6 M Competition exterior. Keep the M60i cabin,
// suspension, wheels, S68 and 48 V system in the app's 2.975 m axle frame.
const labels={
  hood:['Hood',[-.42,1.05,0]],
  windshield:['Laminated windshield',[-.25,1.25,0]],
  wipers:['Windshield wipers',[-.53,.87,0]],
  front:['Front bumper and kidney grille',[-1.15,-.09,0]],
  rear:['Rear bumper and diffuser',[1.15,-.14,0]],
  roof:['Panoramic glass roof',[0,1.56,0]],
  gate:['Liftgate',[.99,.84,0]],
  backlight:['Rear windshield',[.62,1.22,0]]
}
for(const [suffix,s,name] of [['L',1,'Driver '],['R',-1,'Passenger ']]){
  for(const [key,label,x,y,z] of [
    ['doorF','front door',-.28,.03,1.48],['doorR','rear door',.29,.06,1.48],
    ['glassF','front door glass',-.22,.71,1.35],['glassR','rear door glass',.24,.74,1.36],
    ['fixed','fixed quarter glass',.58,.62,.96],['mirror','side mirror',-.43,.43,1.75],
    ['head','LED headlamp',-1.27,.35,.62],['tail','L-shaped rear lamp',1.13,.42,.85],
    ['sill','rocker trim',0,-.37,1.13],['fender','front fender',-.5,.35,1.2],
    ['quarter','rear quarter panel',.54,.36,1.16]
  ])labels[key+suffix]=[name+label,[x,y,s*z]]
}

function finishes(){
  const paint=material('Metallic pearl',0x8793a1,.61,.29)
  paint.userData.bodyPaint=true
  return {paint,
    black:material('Shadowline trim',0x191b20,.36,.28),
    rubber:material('Graphite trim',0x24272c,.12,.56),
    dark:material('Smoked reflector',0x401015,.24,.3),
    metal:material('Satin chrome',0xafb6bf,.87,.23),
    glass:material('Tinted glass',0x1b2835,.22,.12,0,.54),
    lens:material('Clear lens',0x8693a0,.18,.11,0,.22),
    red:material('Red reflector',0x9e0510,.32,.2,0x320206),
    brake:material('Rear LED',0xe60a17,.22,.19,0x82000a),
    optic:material('Projector optics',0x547288,.46,.18),
    led:material('Daytime LED',0xe4f6ff,.2,.16,0x7896b2),
    blue:material('BMW blue',0x1568be,.38,.26),
    white:material('Enamel',0xf3f5f8,.26,.25)
  }
}

export async function loadX6({signal}={}){
  const response=typeof document==='undefined'
    ? new Response(process.getBuiltinModule('fs').readFileSync(new URL('../../public/x6/body.bin',import.meta.url)))
    : await fetch((import.meta.env?.BASE_URL??'/')+'x6/body.bin',{signal})
  if(!response.ok)throw Error('X6 body '+response.status)
  const bytes=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  signal?.throwIfAborted()
  const size=new DataView(bytes).getUint32(0,true)
  const batches=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,size)))
  // Recenter only the exhaust outlets to match the donor diffuser.
  const running={...config.running,tip:[2.497,.398,.679],tipRadius:.043,outerTipInset:.064}
  return {runningConfig:{running},install(part){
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
      g.setAttribute('position',new T.BufferAttribute(Float32Array.from(xyz,v=>v*.0001),3))
      offset+=count*6
      g.setIndex(new T.BufferAttribute(new Uint16Array(bytes,offset,length).slice(),1))
      offset+=length*2
      g.setAttribute('normal',new T.BufferAttribute(new Int8Array(bytes,offset,count*3).slice(),3,true))
      offset+=count*3+count%2
      const mesh=new T.Mesh(g,palette[finish])
      mesh.name=group.name
      group.add(mesh)
    }
    groups.get('gate').userData.doorHinge=new T.Vector3(1.46,1.56,0)
    trimCabin(groups,palette)
  },dispose(){}}
}

function trimCabin(groups,m){
  const b=builder(key=>groups.get(key))
  // Close the lower liftgate aperture against the existing 828 mm deck.
  b.begin('rear')
  for(const s of [-1,1])b.box(m.black,2.339,.398,s*.679,.035,.172,.322,.022)
  b.box(m.rubber,2.345,.719,0,.19,.222,1.286,.022)
  b.box(m.black,2.364,.832,0,.16,.012,1.117,.005)
  for(let i=-7;i<=7;i++)b.box(m.rubber,2.37,.84,.07*i,.105,.006,.025)
  b.box(m.metal,2.418,.85,0,.027,.014,.089,.005)
  b.begin('front')
  b.box(m.rubber,-1.599,.229,0,1.213,.021,1.342,.009)
  b.box(m.black,-2.205,.663,0,.042,.458,1.02,.019)
  b.box(m.rubber,-2.154,.876,0,.125,.043,1.07,.014)
  for(const s of [-1,1]){
    const side=s>0?'L':'R'
    b.begin('quarter'+side)
    b.panel(m.rubber,[[1.08,.8],[2.419,.78],[2.421,1.047],[2.29,1.226],[1.29,1.208]],
      (x,y,d)=>[x,y,s*(.612+d)],.117)
    b.box(m.black,2.383,.938,s*.609,.064,.219,.039,.014)
    b.box(m.rubber,.025,.365,s*.85,1.94,.079,.095,.015)
    for(const rear of [false,true]){
      // Sweep the wheelhouse outside the retained 755.5 mm tyre.
      b.begin((rear?'quarter':'fender')+side)
      const axle=rear?1.4875:-1.4875
      const arc=Array.from({length:29},(_,i)=>{
        const t=-.22+(Math.PI+.44)*i/28
        return [axle+.426*Math.cos(t),.378+.442*Math.sin(t)]
      })
      b.skin(m.rubber,arc.map(([x,y])=>[[x,y,s*.66],[x,y,s*.941]]))
      b.panel(m.black,arc,(x,y)=>[x,y,s*.66])
      // Glazing and its perimeter seal share the door hinge. Trace the
      // imported window edges so the upper frame travels with the panel.
      b.begin((rear?'glassR':'glassF')+side)
      const outline=rear?[
        [.361,1.194,.844],[.398,1.369,.773],[.448,1.599,.644],
        [.694,1.579,.652],[.916,1.553,.659],[1.183,1.51,.67],[1.259,1.263,.794]
      ]:[
        [-.8,1.11,.852],[-.52,1.352,.767],[-.395,1.436,.732],
        [-.224,1.516,.691],[-.11,1.551,.673],[.01,1.576,.658],
        [.128,1.591,.649],[.237,1.599,.644],[.386,1.601,.643],
        [.345,1.404,.756],[.3,1.19,.845]
      ]
      b.bead(m.black,outline.map(([x,y,z])=>[x,y,s*z]),.012)
      b.begin((rear?'doorR':'doorF')+side)
      const rail=rear?[[.314,1.147,.848],[.75,1.185,.842],[1.27,1.242,.81]]:
        [[-.797,1.088,.86],[-.26,1.129,.863],[.304,1.165,.85]]
      b.bead(m.black,rail.map(([x,y,z])=>[x,y,s*z]),.026)
      const path=rear?[[.33,.44],[.905,.44],[1.045,.72],[1.26,.88],[1.23,1.21],[.33,1.16]]:
        [[-.83,.41],[.27,.41],[.29,1.16],[-.81,1.1]]
      b.panel(m.rubber,path,(x,y,d)=>[x,y,s*(.821+d)],.048)
      const x=rear?.716:-.235
      b.box(m.black,x,.82,s*.824,rear?.59:.78,.086,.104,.018)
      b.box(m.metal,x,.98,s*.834,rear?.62:.85,.013,.014,.004)
      b.box(m.black,x-.14,.918,s*.811,.136,.044,.047,.009)
    }
  }
  b.finish()
}
