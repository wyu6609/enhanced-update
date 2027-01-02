import * as T from 'three'
import {Casting,X,Y,Z,rot} from '../cars/castings.js'
import {hoodContour} from '../cars/hoodContour.js'
import {hoodFittings} from '../cars/fleetExteriorFinish.js'

// US 2022 RAV4 Hybrid SE, Toyota product brochure p.11 and owner's
// manual p.79. Keep the existing stitched seats, ducted pack, fuses,
// E-Four, 305/281 mm discs and 18 inch alloy castings. All coordinates
// below are in mm, measured on the installed XA50, not service data.
// https://www.toyota.com/content/dam/toyota/brochures/pdf/2022/rav4_ebrochure.pdf
const sides=[-1,1]
const coal=0x121418,trim=0x292c32,cloth=0x36393f,blue=0x3c6aa4
const steel=0x737980,silver=0xb5bdc2,chrome=0xc9ccce,aluminium=0x969da2

function cabin(put,low){
  const roof=put('roofSkin')
  // Header trim bridges the existing front glass and panoramic cassette.
  // Keep the sightline for the monochrome camera clear.
  const rim=(a,b)=>Array.from({length:19},(_,i)=>{
    const u=i/9-1
    return [-288+34*u*u+a,1549-23*u*u+b,528*u]
  })
  // Draw the liner up to the aperture, keeping its centre open.
  const lining=new T.BufferGeometry(),vertices=[],indices=[]
  rim(0,0).forEach(([x,y,z],i)=>{
    const bow=(z/528)**2
    vertices.push(x,y,z,x+28,y-7,z,-94,1594-23*bow,z,-49,1602-22*bow,z,-45,1619-30*bow,z)
    if(i)for(let j=0;j<4;j++){
      const a=5*i+j
      indices.push(a-5,a,a+1,a-5,a+1,a-4)
    }
  })
  lining.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  lining.setIndex(indices)
  lining.computeVertexNormals()
  roof.put(lining,trim)
  roof.path(coal,rim(0,0),7,20,6)
  roof.path(trim,rim(18,-1),13,20,7)
  // Keep the lamp, switches and grille on the recessed console face.
  const consoleY=1550, face=rot(Z,.17)
  roof.box(trim,[-179,consoleY,0],[202,55,201],16,face)
  roof.box(coal,[-156,consoleY-26,0],[94,13,162],6,face)
  for(let j=-2;j<=2;j++)roof.box(steel,[-157+j*8,consoleY-34+j*1.35,0],[2,4,25])
  for(const s of sides){
    roof.box(0xd6d3c9,[-168,consoleY-34,s*50],[56,9,47],4,face)
    roof.box(cloth,[-121,consoleY-27,s*42],[24,11,62],4,face)

    // The roof drops 26 mm between the inboard and outboard pivots.
    // Bank the whole folded visor about X to follow that slope.
    const w=s*337, visorY=1544
    const tilt=rot(X,s*Math.atan2(13,153)).multiply(rot(Z,.20))
    roof.box(cloth,[-171,visorY,w],[173,28,361],12,tilt)
    roof.box(trim,[-175,visorY-14,w],[121,10,202],5,tilt)
    roof.box(coal,[-118,visorY-9,w],[14,7,50],3,tilt)
    for(const k of sides){
      const z=w+s*153*k, y=visorY+4-13*k
      roof.rod(steel,[-220,y-16,z],[-220,y+14,z],6,6,8)
      roof.box(trim,[-219,y,z],[35,23,25],5)
    }
    // Folded rear grab handles, short stand-offs behind each mounting pad.
    roof.path(trim,[[625,1637,535*s],[625,1597,518*s],[662,1588,513*s],
      [746,1588,513*s],[776,1597,518*s],[776,1637,535*s]],10,14,7)
    for(const x of [625,776])roof.box(cloth,[x,1629,535*s],[41,30,55],6)
  }
  // The adapted shell retains the forward camera, but omits the prism.
  const mirror=put('windscreen')
  mirror.path(coal,[[-330,1516,0],[-323,1462,0],[-316,1430,0],[-287,1433,0]],11,9,7)
  const tilt=rot(Y,-.135)
  mirror.box(coal,[-272,1425,0],[42,81,255],17,tilt)
  mirror.box(0x8698a7,[-252,1425,3],[5,68,236],2,tilt)
  mirror.box(trim,[-262,1383,2],[26,10,35],4,tilt)

  for(const s of sides){
    for(const rear of [false,true]){
      const panel=(rear?'rear':'front')+(s>0?'Left':'Right')
      const card=put('doorCard',panel)
      const x=rear?656:-308,h=rear?888:862
      const n=rear||s<0?1:4
      const p=(u,y,z)=>[x+u,h+y,(701+z)*s]
      card.box(coal,p(0,0,0),[n===1?71:109,15,58],6)
      for(let i=0;i<n;i++){
        const a=n===1?0:i<2?-23:23,b=n===1?0:i%2?11:-11
        card.box(cloth,p(a,8,b),[35,8,18],3)
        card.box(0xb5d6fa,p(a-9,13,b),[3,2,10])
      }
      // Return the edge of the cloth insert around the armrest.
      const line=rear?[[596,844,671],[670,844,669],[749,844,671]]:
        [[-397,842,666],[-320,842,665],[-220,842,667]]
      card.path(blue,line.map(([x,y,z])=>[x,y,z*s]),2,8,5)
    }
    const quarter=put('cargoQuarter',null,(s>0?'Left':'Right')+' cargo side trim')
    const p=(x,h,z)=>[x,h,z*s]
    // Recessed luggage hook and rubber surround below the cover socket.
    // Rear load-area fittings, installed below the parcel shade.
    quarter.box(trim,p(1540,958,649),[156,62,23],8)
    quarter.box(coal,p(1540,958,637),[138,47,9],4)
    if(s<0){
      quarter.box(0xffefdc,p(1540,958,631),[108,29,6],2)
      for(let j=-3;j<=3;j++)quarter.box(cloth,p(1540+14*j,958,627),[2,30,2])
    }else{
      for(let j=-4;j<=4;j++)quarter.box(cloth,p(1540+j*13,958,631),[4,35,6])
    }
    quarter.box(trim,p(1334,1057,658),[57,67,28],9)
    quarter.box(coal,p(1334,1057,644),[41,51,7],3)
    quarter.path(steel,[p(1334,1040,643),p(1334,1040,625),p(1334,1059,625)],5,7,6)
    if(!low)quarter.box(cloth,p(1334,1060,625),[17,7,13],3)
  }
}

function bay(put,low){
  const cover=put('cover')
  // A25A-FXS oil cap grip serrations, oil symbol and four coil lead clips.
  for(let i=0;i<16;i++){
    const a=2*Math.PI*i/16
    cover.box(trim,[-1583+28*Math.cos(a),998,-282+28*Math.sin(a)],[4,9,4])
  }
  cover.box(silver,[-1583,1004,-282],[11,2,7])
  cover.bar(silver,[-1578,1004,-282],[-1567,1004,-285],2,2)
  const intake=put('intake')
  for(let j=0;j<4;j++){
    const z=-269+85*j
    intake.box(steel,[-1724,976,z],[9,3,28])
    intake.box(coal,[-1726,979,z],[5,4,17])
    intake.path(coal,[[-1710,966,z],[-1732,968,z],[-1740,948,z+18],[-1752,934,z+24]],5,9,6)
  }
  const inverter=put('inverter')
  // A25A-FXS power control unit. Keep the split loom and crimp collars
  // on this housing when the high-voltage cables separate.
  for(const z of [248,323]){
    const lead=[[-1543,1028,z],[-1512,1029,z],[-1477,1008,z+7],[-1454,983,z+9]]
    inverter.path(coal,lead,8,10,low?6:9)
    for(let i=0;i<4;i++)inverter.disk(trim,[-1539+7*i,1028,z],[1,0,0],10,3,8)
    inverter.disk(steel,[-1545,1028,z],[1,0,0],13,7,8)
  }
  for(const x of [-1577,-1540]){
    inverter.box(0xdf5115,[x,1042,294],[5,4,65],1)
    inverter.box(0xec7222,[x,1044,294],[3,2,61])
  }
  inverter.box(coal,[-1560,1043,287],[25,2,28])
  inverter.disk(0xfda81e,[-1560,1045,287],Y,12,2,3)
  inverter.bar(coal,[-1562,1047,285],[-1558,1047,289],2,2)
  const air=put('airbox')
  for(const s of sides){
    air.box(steel,[-1893+s*91,968,449],[5,4,119])
    air.box(aluminium,[-1893+s*66,948,379],[21,33,6])
    air.box(silver,[-1893+s*66,965,385],[21,4,18])
  }
  for(let i=-3;i<=3;i++)air.box(trim,[-1893+i*20,968,449],[5,4,103])
  const tank=put('coolant')
  for(const h of [865,887,905])tank.box(0xb98f91,[-1812,h,-463],[4,3,47])
  if(!low)for(const [x,y,z] of [[-1728,998,-464],[-1369,1053,372],[-1908,961,-501]]){
    for(let j=0;j<18;j++){
      const a=2*Math.PI*j/18
      tank.box(coal,[x+28*Math.cos(a),y,z+28*Math.sin(a)],[4,13,4])
    }
  }
  const silencer=put('outlet')
  // Rolled underside seam and spot welds on the transverse silencer.
  silencer.box(steel,[1885,221,0],[9,5,852])
  for(const s of sides){
    for(const z of [36,87,171,243,276,382]){
      silencer.disk(aluminium,[1885,218,s*z],Y,4,2,6)
    }
    silencer.rod(steel,[1952,280,s*609],[1964,280,s*610],29,29,16)
    silencer.rod(chrome,[1956,280,s*609],[1960,280,s*609],30,30,16)
  }
}

function rolling(wheels,metal,low){
  const rim=new Casting()
  rim.lathe(steel,[0,0,0],Z,[[232,102.5],[232.4,103.5],[234,103.5]],low?40:64)
  // Inner barrel balance strip is hidden behind the spoke face.
  for(let j=0;j<5;j++){
    const a=.87+j*.075
    rim.box(steel,[213*Math.cos(a),213*Math.sin(a),-49],[6,14,19],0,rot(Z,a))
  }
  const alloy=rim.merge().scale(.001,.001,.001)
  const clips=new Map()
  for(const hub of wheels.children){
    const brake=hub.getObjectByName('Caliper')
    const wheel=hub.getObjectByName('Black alloy')
    if(!brake||!wheel)continue
    const front=hub.position.x<0
    if(!clips.has(front)){
      const clip=new Casting()
      const x=front?124.5:112.5,h=front?39:32,z=front?39:28
      clip.path(aluminium,[[x-6,-h+7,z],[x+1,-13,z+2],[x+1,13,z+2],[x-6,h-7,z]],2,9,6)
      for(const s of sides)clip.disk(steel,[x-6,s*(h-7),z],Z,4,3,6)
      clips.set(front,clip.merge().scale(.001,.001,.001))
    }
    for(const [parent,g] of [[wheel,alloy],[brake,clips.get(front)]]){
      const mesh=new T.Mesh(g,metal)
      // Match brakeMotion and road-pose naming so the clip stays fixed.
      mesh.name=parent.name
      parent.add(mesh)
    }
  }
}

export function addRav4Detail(body,wheels,profile,updateDashboard){
  const low=profile?.tier==='Low'
  const metal=new T.MeshStandardMaterial({vertexColors:true,metalness:.49,roughness:.395,side:T.DoubleSide})
  const fabric=new T.MeshStandardMaterial({vertexColors:true,metalness:.06,roughness:.72,side:T.DoubleSide})
  const pieces=[]
  function put(assembly,panel,name){
    const detail=new Casting()
    pieces.push({detail,assembly,panel,name})
    return detail
  }
  // The procedural fallback already has the mirror, map lights and visors.
  if(updateDashboard){
    updateDashboard('ev',1,false)
    cabin(put,low)
    // The imported XA50 has an outer skin only. Match the insulator
    // and retaining clips to its pressing. The sampled data is in metres.
    const outer=body.children.find(m=>m.userData.panel==='hood'&&m.material.name==='pearl-paint')
    const contour=outer&&hoodContour(outer)
    const casting=contour&&hoodFittings(contour,'rav4')
    if(casting?.parts.length){
      const liner=casting.bake(body,fabric)
      liner.name='Hood insulator and clips'
      liner.geometry.userData.indexedParts=true
      liner.userData={assembly:'skin',panel:'hood'}
    }
  }
  const cabinCount=pieces.length
  bay(put,low)
  pieces.forEach(({detail,assembly,panel,name},i)=>{
    const mesh=detail.bake(body,i<cabinCount&&assembly!=='windscreen'?fabric:metal)
    mesh.geometry.scale(.001,.001,.001)
    mesh.geometry.userData.indexedParts=true
    mesh.userData.assembly=assembly
    if(panel)mesh.userData.panel=panel
    if(name)mesh.name=name
  })
  rolling(wheels,metal,low)
}
