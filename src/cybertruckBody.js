import {BufferGeometry,BufferAttribute,Mesh,Vector3} from 'three'
import {builder,material,seq,mix} from './cars/bodyKit.js'
import {createPanelMotion} from './cars/panelMotion.js'
import {addWindowPanes} from './cars/panelMotionGlass.js'

// The artist mesh provides the exterior, glass and cargo deck. Keep these
// names aligned with the viewer's headlight, tail lamp and cockpit filters.
const locations={
  hood:['Faceted stainless hood',[-.57,.81,0]],
  facade:['Stainless front fascia',[-.87,.16,0]],
  bumper:['Front lower bumper',[-.98,-.16,0]],
  grille:['Front lower cooling intake',[-1.24,-.31,0]],
  windshield:['Laminated windshield',[-.15,1.09,0]],
  roof:['Panoramic glass roof',[.15,1.31,0]],
  rearview:['Rearview mirror and forward cameras',[-.16,.63,0]],
  wiper:['Windshield wiper',[-.45,1.24,.48]],
  fender:['front stainless fender',[-.49,.40,1.26]],
  quarter:['rear stainless quarter panel',[.60,.40,1.29]],
  frontDoor:['front door',[-.27,.03,1.50]],
  rearDoor:['rear door',[.23,.03,1.49]],
  mirror:['side mirror',[-.43,.32,1.79]],
  frontGlass:['front angular side glass',[-.21,.63,1.35]],
  rearGlass:['rear angular side glass',[.18,.62,1.35]],
  pillar:['roof rail and window pillars',[0,.86,.85]],
  sill:['rocker trim',[0,-.31,1.32]],
  frontArch:['front wheel arch trim',[-.56,.07,1.65]],
  rearArch:['rear wheel arch trim',[.61,.04,1.68]],
  undertray:['Lower aerodynamic shield',[0,-.99,0]],
  backlight:['Rear cab glass',[.58,.74,0]],
  bed:['Cargo bed liner and tie-down rails',[.49,.32,0]],
  cover:['Cargo bed power tonneau cover',[.83,1.03,0]],
  gate:['Stainless tailgate',[1.03,.19,0]],
  rearBumper:['Rear lower bumper',[.87,-.20,0]],
  drl:['White daytime light bar headlight',[-1.14,.41,0]],
  lowBeam:['low beam headlight',[-1.17,.02,.35]],
  tail:['Full width rear LED tail light',[1.28,.49,0]],
  stop:['rear bumper tail light',[1.13,-.06,.25]]
}

function finishes(environment){
  const result={
    steel:material('Brushed stainless steel',0xb6b7b8,.79,.315),
    trim:material('Graphite bumper cladding',0x282b30,.14,.52),
    chrome:material('Polished mirror',0xb8c2d0,.92,.11),
    liner:material('Dark rubber liner',0x131519,.04,.76),
    gloss:material('Gloss black trim',0x111419,.36,.22),
    glass:material('Laminated windshield',0x1e2b37,.28,.11,0,.68),
    privacy:material('Tinted glass',0x101b25,.29,.12,0,.80),
    panorama:material('Panoramic glass',0x101d2b,.30,.15,0,.89),
    cover:material('Tonneau cover',0x25282e,.28,.53),
    rail:material('Cargo attachment rail',0x66696c,.68,.33),
    lamp:material('Projector lens',0x5d7289,.48,.16,0x1e2938),
    white:material('Daytime LED',0xf0f9ff,.16,.2,0xc7e3ff),
    red:material('Red reflector',0x8b0513,.3,.19,0x41010a),
    lens:material('Smoked tail light',0x40131c,.36,.20),
    led:material('Rear LED',0xd70c24,.27,.18,0x70010c)
  }
  result.steel.userData.bodyPaint=true
  if(environment)for(const glass of [result.glass,result.privacy,result.panorama]){
    glass.envMap=environment
    glass.envMapIntensity=.41
  }
  return result
}

// Register the reference in the production axle frame. Use a single
// continuous displacement across seams, so moving doors keep their seals.
// The measured cowl and peak sit at -2.05 and -.35 m. The cargo rails
// rise toward the cab, from a 1.36 m tailgate to the 1.61 m rear header.
const ramp=(x,a,b)=>Math.min(1,Math.max(0,(x-a)/(b-a)))
function register(x,y,z,role){
  const nose=ramp(-x,1.82,2.47)
  const cowl=ramp(y,.97,1.23)*ramp(-x,0,.33)*(.010+.016*ramp(-x,.35,2))
  const tail=ramp(x,2.38,2.94)
  const bed=ramp(x,1.18,2.85)*ramp(y,.4,.71)
  const dome=ramp(y,1.55,1.72)*ramp(x,-.34,.05)*(1-ramp(x,.05,1.15))
  const mirror=role==='mirror'?ramp(Math.abs(z),.90,1.16):0
  return [x-Math.max(.031*nose,cowl)+.011*tail-.012*mirror,
    y+.019*bed+.011*dome+.005*nose, z+Math.sign(z)*.016*mirror]
}

// The front apron lifts with the hood. Keep the tub on the body so the
// electrical assemblies remain independently visible in X-ray and explode.
function frunk(part,m){
  const b=builder(part)
  b.begin('Front trunk liner',[-.82,.54,0])
  // Approximate the curved threshold above the fixed projector housings.
  const nose=z=>-2.625+.215*z*z+.46*Math.max(0,Math.abs(z)-.62)
  const floor=.747
  const stations=[-.9,-.77,-.62,-.45,-.3,-.15,0,.15,.3,.45,.62,.77,.9]
  b.skin(m.trim,stations.map(z=>[
    [nose(z),.681,z],[nose(z),.726,z],[nose(z)+.021,floor,z],[-2.06,floor,z]
  ]))
  const mat=[[-2.558,-.38],[-2.513,-.568],[-2.184,-.568],[-2.14,-.52],
    [-2.14,.52],[-2.184,.568],[-2.513,.568],[-2.558,.38]]
  b.panel(m.liner,mat,(x,z,d)=>[x,floor+d,z],.009)
  for(let k=-7;k<=7;k++)b.box(m.trim,-2.345,.757,k*.07,.324,.004,.014)
  // A sloping rear wall meets the windshield maintenance panel.
  b.skin(m.trim,stations.map(z=>[
    [-2.125,floor,z],[-2.094,.792,z],[-2.076,1.116,z],
    [-2.113,1.138,z],[-2.113,1.164,z],[-2.046+.089*z*z,1.206,z]
  ]))
  b.box(m.liner,-2.098,.953,0,.025,.268,1.132,.012)
  b.box(m.white,-2.114,1.07,0,.009,.015,.15,.004)
  for(const s of [-1,1]){
    // Taper the shoulders around the wheelhouses and return to the fenders.
    const rows=[.59,.62,.77,.9,.924].map(z=>{
      const x=nose(z)+.033
      return [[x,.683,s*z],[x,.964,s*z],[x+.029,.989,s*z],
        [-2.321,1.053,s*z],[-2.066,1.159,s*z],[-2.014,.683,s*z]]
    })
    b.skin(m.trim,rows)
    for(const row of [rows[0],rows.at(-1)]){
      b.panel(m.trim,row.map(([x,y])=>[x,y]),(x,y)=>[x,y,row[0][2]])
    }
    b.bead(m.liner,rows[1].slice(1,5),.012)
    b.box(m.liner,-2.366,.89,s*.59,.255,.105,.014,.006)
  }
  b.finish()
}

// Batch the armrests and inner skins directly into their moving doors.
function doorCards({begin,box,skin,rod},{trim,liner}){
  const base=.547
  for(const s of [-1,1]){
    begin('frontDoor'+s)
    const lo=-1.15,hi=-.105,top=1.153
    const z=.856,span=hi-lo
    box(trim,(lo+hi)/2,(top+base)/2,s*z,span,top-base,.082,.026)
    box(liner,(lo+hi)/2,top-.108,s*(z-.042),span-.06,.128,.017,.008)
    const sill=(t,h,d)=>[mix(lo,hi,t),1.201+.083*t+h,s*(z+d)]
    const crown=[[-.059,-.054],[-.052,-.056],[-.011,-.044],[0,-.023],[0,.025]]
    skin(trim,seq(10,t=>crown.map(([h,d])=>sill(t,h,d))))
    skin(liner,seq(10,t=>[sill(t,-.049,-.054),sill(t,-.105,-.049)]))
    box(trim,hi-.334,top-.224,s*(z-.067),.59,.06,.115,.022)
    rod(trim,[hi-.52,top-.218,s*(z-.106)],[hi-.607,top-.05,s*(z-.059)],.024)
  }
}

function exteriorDetails(groups,m){
  // Detail batches belong to their moving parent, including the tailgate
  // light, the slatted cover and each projector, even when disassembled.
  const b=builder(key=>groups.get(key))
  doorCards(b,m)
  // A narrow seal closes the joint between the windshield and roof glass.
  b.begin('windshield0')
  b.box(m.trim,-.35,1.779,0,.042,.017,.291,.006)
  const amber=material('Side reflector',0xe7892a,.22,.32,0x622609)
  const optic=material('Projector optics',0x91a9b9,.53,.17,0x344e61)
  for(const side of [-1,1]){
    b.begin('lowBeam'+side)
    // Follow the two folds of the front fascia. Clear projector lenses
    // are inset under the hood and separated from the amber corner marker.
    const beam=(z,y,d)=>register(-2.581+.197*(z-.398)+.39*Math.max(0,z-.623)-d,y,side*z)
    b.panel(m.gloss,[[.398,.633],[.628,.633],[.628,.677],[.398,.677]],beam,.004)
    for(let i=0;i<6;i++){
      const z=.408+i*.036
      b.panel(optic,[[z,.641],[z+.03,.641],[z+.03,.67],[z,.67]],(u,v,d)=>beam(u,v,d+.004),.002)
      b.panel(m.white,[[z+.003,.649],[z+.027,.649],[z+.027,.659],[z+.003,.659]],(u,v)=>beam(u,v,.007))
    }
    b.panel(amber,[[.641,.652],[.846,.652],[.846,.666],[.641,.666]],beam,.003)
  }
  // Put the lowered liner flush with the 852 mm deck.
  const gate=groups.get('gate0')
  gate.userData.doorHinge=new Vector3(2.884,.808,0)
  gate.userData.doorAngle=-Math.PI/2
  bedOpening(b,m)
  const rear=(z,y,d=0)=>register(2.938-.007*z*z+d,y,z)
  b.begin('tail0')
  for(const s of [-1,1]){
    b.panel(m.gloss,[[s*.776,1.214],[s*.789,1.214],[s*.789,1.299],[s*.776,1.299]],rear,.003)
  }
  b.panel(m.led,[[-.34,1.231],[.34,1.231],[.34,1.241],[-.34,1.241]],rear,.003)
  b.rod(m.gloss,rear(0,1.218),rear(0,1.218,.008),.013,16)
  b.rod(optic,rear(0,1.218,.008),rear(0,1.218,.011),.007,12)
  b.begin('bumper0')
  const lens=register(-2.67,.553,.176)
  b.rod(m.gloss,lens,[lens[0]-.006,lens[1],lens[2]],.019,20)
  b.rod(optic,[lens[0]-.006,lens[1],lens[2]],[lens[0]-.009,lens[1],lens[2]],.011,16)
  b.begin('bed0')
  for(const s of [-1,1]){
    const at=(x,z,h)=>register(x,1.610-.156*(x-1.153)+h,s*z)
    b.skin(m.liner,[1.17,1.72,2.24,2.8].map(x=>[at(x,.766,.007),at(x,.78,.007)]))
    b.skin(m.rail,[1.17,1.72,2.24,2.8].map(x=>[at(x,.768,.008),at(x,.772,.008)]))
    if(s===1){
      b.panel(m.gloss,[[2.694,.842],[2.812,.842],[2.812,.888],[2.694,.888]],(x,z,d)=>at(x,z,d+.006),.005)
      for(let i=0;i<3;i++){
        const x=2.701+i*.036
        b.panel(m.trim,[[x,.847],[x+.032,.847],[x+.032,.883],[x,.883]],(u,v)=>at(u,v,.012))
      }
    }
  }
  tonneau(b,m)
  b.finish()

  // Keep a single light bar for inspection, but hinge only its middle.
  const lamps=groups.get('tail0')
  for(const mesh of lamps.children)mesh.userData.door='hatch'
  const corners=builder(()=>lamps)
  corners.begin('corners')
  for(const s of [-1,1]){
    corners.panel(m.lens,[[s*.792,1.201],[s*.906,1.201],[s*.906,1.3],[s*.792,1.3]],
      (z,y,d)=>rear(z,y,d-.055),.055)
    corners.panel(m.led,[[s*.794,1.278],[s*.894,1.278],[s*.901,1.29],[s*.794,1.29]],rear,.003)
    for(let i=0;i<4;i++){
      const z=s*(.8+.026*i)
      corners.panel(m.red,[[z,1.215],[z+s*.021,1.215],[z+s*.021,1.238],[z,1.238]],rear,.002)
    }
  }
  corners.finish()
}

// The outer skin wraps across the rear posts, but only the central lens
// travels with it. Return the inner liner to the skin on both sides.
function bedOpening(b,m){
  b.begin('gate0')
  for(let k=-8;k<=8;k++)b.box(m.trim,2.839,1.046,.074*k,.009,.487,.031,.003)
  const end=[[2.842,.754],[2.875,.721],[2.9,.755],[2.918,1.218],[2.918,1.319],[2.842,1.346]]
  b.panel(m.liner,end,(x,y,d)=>[x,y,d-.783],1.566)
  for(const s of [-1,1]){
    b.begin('quarter'+s)
    // Jamb behind the steel quarter panel, under the fixed corner lamp.
    const post=[[2.77,.721],[2.87,.721],[2.889,.772],[2.926,1.216],[2.885,1.32],[2.77,1.33]]
    b.panel(m.trim,post,(x,y,d)=>[x,y,s*(.792+d)],.112)
    b.box(m.liner,2.792,1.023,s*.726,.082,.604,.135)
    b.box(m.liner,1.966,.83,s*.649,1.72,.062,.014)
    b.box(m.gloss,2.913,1.095,s*.848,.015,.045,.067)
    b.rod(m.rail,[2.911,1.095,s*.848],[2.925,1.095,s*.848],.012)
  }
}

// The curtain follows the rails into the existing header above the rear
// glass. Each folded slat is opaque underneath, so there is no fixed sheet
// left across the opening. Keep both finish batches in cab-to-gate order.
const slatCount=28, header=1.291, run=2.838-header, pitch=run/slatCount, rise=.151
function tonneau(b,m){
  const at=(x,z,h)=>[x,1.590-rise*(x-header)-.003*z*z+h,z]
  for(const s of [-1,1])b.bead(m.gloss,[at(header,s*.735,.002),at(header+run,s*.735,.002)],.008)
  b.begin('cover0')
  for(let i=0;i<slatCount;i++){
    const x=header+pitch*i
    const surface=(material,profile)=>b.skin(material,[-.735,-.37,0,.37,.735].map(z=>
      profile.map(([dx,h])=>at(x+dx,z,h))))
    surface(m.cover,[[0,-.004],[.003,0],[pitch-.003,0]])
    surface(m.liner,[[pitch-.003,0],[pitch,-.004],[pitch,-.011],[0,-.011],[0,-.004]])
  }
}

export function truckPanels(parts,id,chapters){
  const hinges=createPanelMotion(parts,id,chapters)
  const curtain=parts.find(p=>p.name===locations.cover[0]).group
  // Each slat disappears only once its trailing edge enters the header.
  // Advance the batches together without scaling the ribs or adding calls
  // per blade. The absolute hatch pose handles reversals and Open all.
  function slide(amount){
    const travel=run*amount
    const stowed=Math.floor(slatCount*amount)
    // Move only the visible mesh batches. Translating the closed part
    // bounds would raise the camera as hidden slats pass above the cab.
    for(const {position,geometry} of curtain.children){
      position.set(-travel,travel*rise,0)
      const total=geometry.index.count
      const start=stowed*(total/slatCount)
      geometry.setDrawRange(start,total-start)
    }
  }
  return {...hinges,set(values){
    hinges.set(values)
    slide(values?.hatch??0)
  },restore(){
    hinges.restore()
    if(curtain.children[0].position.x!==0)slide(0)
  }}
}

async function readBody(){
  const path='./cybertruck/geometry.dat'
  // Offline Node test and capture jobs have no document base URL.
  const response=typeof document==='undefined'
    ? new Response(process.getBuiltinModule('fs').readFileSync('public/'+path))
    : await fetch(path)
  if(!response.ok)throw Error('Unable to load Cybertruck body')
  return new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).json()
}

export async function truckBody({part},environment){
  const pieces=await readBody()
  const groups=new Map(),materials=finishes(environment)
  for(const {role,side,finish,points,normals,index} of pieces){
    const key=role+side
    if(!groups.has(key)){
      const [name,[x,y,z]]=locations[role]
      const prefix=side>0?'Driver ':side<0?'Passenger ':''
      groups.set(key,part(prefix+name,'body',[x,y,side?side*z:z]))
    }
    if(role==='cover')continue // Replaced by the articulated curtain.
    const group=groups.get(key)
    const geometry=new BufferGeometry()
    const positions=new Float32Array(points.length)
    for(let i=0;i<points.length;i+=3){
      positions.set(register(points[i]*.0001,points[i+1]*.0001,points[i+2]*.0001,role),i)
    }
    // The imported lenses span the full truck. Stop them at the gate
    // seams so the lights at the ends can stay on the fixed bedsides.
    if(role==='tail'){
      for(let i=2;i<positions.length;i+=3)positions[i]*=.86
    }
    geometry.setAttribute('position',new BufferAttribute(positions,3))
    geometry.setAttribute('normal',new BufferAttribute(new Int16Array(normals),3,true))
    geometry.setIndex(index)
    const mesh=new Mesh(geometry,materials[finish])
    mesh.name=group.name
    // The triangular light ahead of the front door is fixed to the A pillar.
    if(role==='frontGlass'&&finish==='privacy')addWindowPanes(group,mesh,-.955,'fixed','front')
    else group.add(mesh)
  }
  exteriorDetails(groups,materials)
  groups.get('hood0').userData.doorAngle=-1.28
  groups.get('facade0').userData.door='hood'
  groups.get('drl0').userData.door='hood'
  frunk(part,materials)
  // The access flap follows the slope of the imported driver-side flare.
  const door=builder(part)
  door.begin('Driver side charge door',[.22,.18,1.12])
  const corners=[[2.12,1.019],[2.176,1.005],[2.267,.868],[2.211,.878]]
  const face=(x,y)=>[x,y,1.000-.44*(x-2.14)-.28*(y-1)]
  door.panel(materials.trim,corners,face)
  door.bead(materials.liner,[...corners,corners[0]].map(([x,y])=>face(x,y)),.0028)
  door.finish()
  // The source has open inboard wheel wells. Add a dark backing between
  // the tyre and the axle so the body never shows daylight above the wheel.
  for(const side of [-1,1])for(const [role,x] of [['frontArch',-1.8175],['rearArch',1.8175]]){
    const plate=new BufferGeometry()
    const profile=[[-.55,.27],[-.55,.59],[-.28,1.02],[.28,1.02],[.55,.59],[.55,.27]]
    plate.setAttribute('position',new BufferAttribute(new Float32Array(profile.flatMap(([u,v])=>[x+u,v,side*.688])),3))
    plate.setIndex([0,1,2,0,2,3,0,3,4,0,4,5])
    plate.computeVertexNormals()
    groups.get(role+side).add(new Mesh(plate,materials.liner))
  }
}
