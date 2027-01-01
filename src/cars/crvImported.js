import * as T from 'three'
import {builder,material,spline} from './bodyKit.js'
import {installCRVBadges} from './crvBadges.js'

// Palma123 JAAT's 2025 exterior, adapted to the Sport Touring Hybrid.
// The car keeps the working powertrain, brake hardware and rotating wheels.
const labels={
  hood:['Hood',[-.42,1.05,0]],
  windshield:['Laminated windshield',[-.25,1.25,0]],
  wiper:['Windshield wipers',[-.53,.87,0]],
  front:['Front bumper and grille',[-1.15,-.09,0]],
  rear:['Rear bumper and diffuser',[1.15,-.14,0]],
  roof:['Roof and sunroof',[0,1.56,0]],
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

// Stations measured across the imported lens in mm: lateral position,
// top edge, upper guide depth and lower reflector depth (chassis X).
const lensStations=[
  [460,923,-2225,-2280],[480,926,-2211,-2264],[500,929,-2198,-2246],
  [520,933,-2184,-2227],[540,936,-2170,-2209],[560,939,-2155,-2189],
  [580,942,-2140,-2170],[600,946,-2124,-2150],[620,949,-2108,-2128],
  [640,953,-2091,-2107],[660,957,-2073,-2085],[680,961,-2056,-2063],
  [700,965,-2037,-2039],[720,969,-2017,-2015],[740,973,-1996,-1989],
  [760,977,-1974,-1960],[780,982,-1947,-1925],[800,989,-1909,-1880],
  [820,996,-1851,-1816]
]
const [brow,guide,bowl]=[1,2,3].map(i=>spline(lensStations.map(row=>[row[0],row[i]])))

function headlamp(b,m,sign){
  // Follow the two separate lens surfaces around the corner of the fender.
  function band(mat,start,end,upper,lower,depth,offset=0,steps=24){
    b.skin(mat,Array.from({length:steps+1},(_,i)=>{
      const t=i/steps,z=start+(end-start)*t
      return [upper,lower].map(edge=>{
        const drop=typeof edge==='function'?edge(t):edge
        const slope=depth===guide ? .19:Math.max(0,(670-z)/1000)
        const x=depth(z)-slope*(drop-(depth===guide?10:65))+offset
        return [x*.001,(brow(z)-drop)*.001,sign*z*.001]
      })
    }))
  }
  // Smoked bezel, tapered running light and short amber side marker.
  band(m.black,465,818,3,20,guide,-2)
  band(m.led,470,815,6,t=>8+8*Math.min(1,t*7),guide,-3)
  band(m.led,798,815,12,t=>21+5*t,guide,-5,5)
  band(m.amber,778,804,36,45,bowl,-3,8)
  // Individual reflector facets flank the darker central high-beam chamber.
  for(const [left,right,lit] of [[507,587,true],[590,661,false],[664,766,true]]){
    const bottom=z=>Math.min(110,109-(z-510)*.083)
    band(m.black,left,right,49,t=>bottom(left+(right-left)*t),bowl,5)
    const pitch=(right-left)/5
    for(let i=0;i<5;i++){
      const z=left+i*pitch
      band(lit?m.beam:m.metal,z+.5,z+pitch-.5,55,t=>bottom(z+t*pitch)-5,bowl,3,4)
      band(m.metal,z+.5,z+pitch-.5,t=>bottom(z)-9-t*8,t=>bottom(z)-5,bowl,2,3)
    }
  }
}

function finishes(){
  const paint=new T.MeshPhysicalMaterial({
    name:'Gloss metallic paint',color:0x405a72,metalness:.43,roughness:.194,
    clearcoat:1,clearcoatRoughness:.088,side:T.DoubleSide
  })
  paint.userData.bodyPaint=true
  return {paint,
    black:material('Shadowline trim',0x191b20,.36,.28),
    trim:material('Graphite trim',0x24272c,.12,.56),
    metal:material('Satin chrome',0xafb6bf,.87,.23),
    glass:material('Tinted glass',0x1b2835,.22,.12,0,.54),
    lens:material('Clear lens',0x8693a0,.18,.11,0,.22),
    red:material('Red reflector',0x9e0510,.32,.2,0x320206),
    amber:material('Amber side marker',0xf89931,.18,.24,0x813000),
    beam:material('LED reflector',0xeaf4ff,.34,.18,0x9aaec7),
    led:material('Daytime LED',0xe4f6ff,.2,.16,0x7896b2),
  }
}

export async function loadCRVBody({signal}={}){
  const response=typeof document==='undefined'
    ? new Response(process.getBuiltinModule('fs').readFileSync(new URL('../../public/crv/body.bin',import.meta.url)))
    : await fetch((import.meta.env?.BASE_URL??'/')+'crv/body.bin',{signal})
  if(!response.ok)throw Error('CR-V body '+response.status)
  const bytes=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  signal?.throwIfAborted()
  const size=new DataView(bytes).getUint32(0,true)
  const batches=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,size)))
  // mechanicalViewer retains the existing steering, seats, inside door
  // cards and hybrid compartment. Only the outer shell is replaced.
  return {
    includesCabin:false,
    install(part,parts=[]){
      installCRV(part,batches,bytes,4+size+size%2)
      // Center the blind finisher behind the donor's narrower left surround.
      const blank=parts.find(p=>p.name==='Left rear finisher blank')
      blank?.group.traverse(m=>{if(m.isMesh)m.geometry.translate(-.023,.024,-.153)})
    },
    dispose(){} // Viewer owns all installed geometry and materials.
  }
}

function installCRV(part,batches,bytes,offset){
  const groups=new Map(),palette=finishes()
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
    // Retain the donor reflector geometry without lighting the entire housing.
    const lamp=key==='headL'||key==='headR'
    const mesh=new T.Mesh(g,lamp&&finish==='led'?palette.black:palette[finish])
    mesh.name=group.name
    group.add(mesh)
  }
  const gate=groups.get('gate')
  gate.userData.doorHinge=new T.Vector3(1.69,1.566,0)
  installCRVBadges(gate)
  const b=builder(key=>groups.get(key))
  for(const s of [-1,1]){
    const side=s>0?'L':'R'
    b.begin('head'+side)
    headlamp(b,palette,s)
    for(const axle of [-1.35001,1.35001]){
      b.begin((axle<0?'fender':'quarter')+side)
      const arc=Array.from({length:33},(_,i)=>{
        const t=-.28+(Math.PI+.56)*i/32
        return [axle+.455*Math.cos(t),.37055+.455*Math.sin(t)]
      })
      b.skin(palette.trim,arc.map(([x,y])=>[[x,y,s*.668],[x,y,s*.895]]))
      b.panel(palette.black,arc,(x,y)=>[x,y,s*.669])
      if(axle<0)b.panel(palette.trim,[[-2.122,.355],[-.898,.355],[-.898,1.022],[-1.42,.993],[-2.122,.851]],
        (x,y,d)=>[x,y,s*(.648+d)],.012)
    }
    b.begin('quarter'+side)
    b.box(palette.trim,-.026,.363,s*.767,1.739,.074,.207,.012)
    b.panel(palette.trim,[[1.25,.778],[2.128,.778],[2.128,1.165],[1.274,1.184]],
      (x,y,d)=>[x,y,s*(.628+d)],.041)
    for(const rear of [false,true]){
      b.begin((rear?'doorR':'doorF')+side)
      const path=rear?[[.277,.467],[.761,.467],[.869,.725],[1.192,1.018],[1.225,1.137],[.293,1.121]]:
        [[-.771,.461],[.218,.461],[.234,1.125],[-.773,1.083]]
      b.panel(palette.trim,path,(x,y,d)=>[x,y,s*(.794+d)],.048)
    }
  }
  b.begin('front')
  b.box(palette.trim,-.933,.731,0,.071,.653,1.388,.021)
  b.box(palette.black,-1.55,.256,0,1.128,.033,1.333,.011)
  b.begin('rear')
  b.box(palette.trim,2.127,.728,0,.098,.211,1.299,.02)
  b.box(palette.black,2.163,.647,0,.104,.055,1.222,.012)
  b.finish()
}
