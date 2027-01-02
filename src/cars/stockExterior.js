import * as T from 'three'
import {instrumentFinish} from './collectionDisplays.js'
import {decodeBody,loadBody} from './importedBody.js'
import {readFleet} from './bodyArchives.js'
import {moveIslands} from './fleetFit.js'
import {showroomColors} from '../paint.js'

// All offsets and hinges are in the same axle-centred frame as the powertrain.
const liftbacks=new Set(['durango','ioniq5n','velostern','gt63','grgt','santafe'])
const accents={divo:0x00b8ce,sto:0xff6709,velostern:0xc81b31,ioniq5n:0xee3724}
// Bolsters, cushion inserts and seams from the distinct upholstery panels.
// Keep upholstery independent of exterior repainting.
const upholstery={
  g700:     [0x48251a,0x945033,0xc59670],
  santafe:  [0xc1c0bb,0xd6d3cc,0x96938c],
  chiron:   [0x273342,0x384757,0x3faff2],
  divo:     [0x292e35,0x454d58,0x00c5dc],
  durango:  [0x272932,0x55545a,0xc42d37],
  ioniq5n:  [0x212935,0x495263,0x92cdf9],
  velostern:[0x262933,0x515968,0x7ac4fb],
  sto:      [0x20232b,0x14486b,0xff7416],
  gt63:     [0x28282b,0x47464c,0xcac4b9],
  wrx:      [0x282930,0x51545d,0xf52f39],
  grgt:     [0xa11223,0xc02737,0xe94b52],
  gt86:     [0x26282e,0x484952,0xe12d31],
}
const g63Maps=['badges','palette','engineDetails','grille','speaker','interior','optics','plate','hinge','details']
function materials(id,textures={}){
  const cache=new Map()
  const [bolster,insert,thread]=upholstery[id]
  const cloth=id==='wrx'||id==='velostern'||id==='santafe'
  const finishes={
    bolster:[bolster,.015,cloth?.83:.5,cloth?'Woven fabric bolster':'Leather bolster'],
    insert:[insert,.01,.87,cloth?'Woven fabric insert':'Suede fabric insert'],
    driver:[0x00899c,.02,.72,'Divo driver seat leather'],
    driverInsert:[0x0eb1c3,.01,.88,'Divo driver seat fabric'],
    thread:[thread,.06,.58,'Contrast stitching'],
    webbing:[id==='velostern'?0x70b4e4:0x262930,.01,.9,'Seat belt webbing'],
    release:[0xc71f23,.02,.52,'Buckle release'],
    carpet:[0x24262c,.01,.97,'Carpet fabric'],
    gunmetal:[0x535963,.68,.32,'Satin metal'],
    carbon:[0x181c21,.33,.29,'Carbon shell'],
    legend:[0xa4b1ba,.16,.43,'Switch markings'],
    needle:[0xfc4026,.15,.28,'Instrument needle'],
    screen:[0x11161d,.19,.34,'Center display'],
    cluster:[0x161a20,.15,.37,'Instrument cluster'],
    dial:[0x191c24,.08,.49,'Gauge dial'],
    paint:[showroomColors[id],.47,id==='g700'?.19:.28,'Metallic pearl'],
    accent:[accents[id]??0x444a50,.34,.32,'Contrast trim'],
    window:[0x455c6c,.06,.13,'Tinted window',id==='g700'?.38:.21],
    privacy:[0x1c2835,.06,.16,'Rear privacy glass',.66],
    optic:[0xa5bace,.14,.13,'Clear lens',.14],
    projector:[0xc3cbd3,.87,.2,'Projection optic'],
    amber:[0xe58420,.32,.2,'Amber marker'],
    chrome:[0xc3cbd3,.87,.2,'Bright trim'],
    alloy:[0x889199,.61,.33,'Aluminium'],
    trim:[0x25282d,.12,.54,'Moulded trim'],
    hide:[0x333337,.02,.79,'Leather'],
    black:[0x11151a,.18,.26,'Gloss black'],
    rubber:[0x101215,.04,.87,'Rubber'],
    led:[0xdbe6f1,.5,.18,'LED light guide'],
    red:[0xac0f18,.32,.22,'Red tail lamp'],
    smoked:[0x360b11,.32,.19,'Smoked rear reflector'],
    badge:[0xc91925,.28,.23,'Bugatti badge'],
    badges:[0xffffff,.42,.26,'Exterior lettering'],
    palette:[0xffffff,.37,.34,'Metal trim'],
    engineDetails:[0xffffff,.33,.45,'Engine shroud'],
    grille:[0xffffff,.43,.4,'Grille mesh'],
    speaker:[0xffffff,.4,.49,'Speaker grilles'],
    interior:[0xffffff,.07,.61,'Cabin fittings'],
    optics:[0xffffff,.23,.2,'Lamp reflector'],
    plate:[0xffffff,.12,.44,'License plate'],
    hinge:[0xffffff,.35,.3,'Hinge trim'],
    details:[0xffffff,.25,.39,'Exterior fittings'],
  }
  return (kind,key)=>{
    // The original Chiron pack labels the rear panels and door inserts separately.
    if(id==='chiron'&&kind==='twoTone')kind='paint'
    if(id==='santafe'&&kind==='window'&&/^(rearPane|quarter|backlight)/.test(key))kind='privacy'
    if(kind==='chrome'&&/^head[LR]$/.test(key))kind='projector'
    if(id==='divo'&&key==='seatL'){
      if(kind==='bolster')kind='driver'
      if(kind==='insert')kind='driverInsert'
    }
    if(!cache.has(kind)){
      const [color,metalness,roughness,name,opacity=1]=finishes[kind]
      const transparent=opacity<1
      const m=new T.MeshStandardMaterial({color,metalness,roughness,name,side:T.DoubleSide,
        opacity,transparent,depthWrite:!transparent,forceSinglePass:true})
      if(textures[kind]){
        m.map=textures[kind]
        if(kind==='badges')m.alphaTest=.4
      }
      if(kind==='paint')m.userData.bodyPaint=true
      if(kind==='badge')m.userData.badge=true
      if(kind==='screen'||kind==='cluster'||kind==='dial')m.userData.instrument=kind
      cache.set(kind,m)
    }
    return cache.get(kind)
  }
}

// Project onto the source's convex oval. A separate decal plane clips
// into the grille at oblique angles and remains behind when it separates.
function chironBadge({geometry,material}){
  geometry.computeBoundingBox()
  const {min,max}=geometry.boundingBox,p=geometry.attributes.position
  const uv=new T.BufferAttribute(new Float32Array(p.count*2),2)
  for(let i=0;i<p.count;i++)uv.setXY(i,(p.getZ(i)-min.z)/(max.z-min.z),(p.getY(i)-min.y)/(max.y-min.y))
  geometry.setAttribute('uv',uv)
  if(typeof document==='undefined')return
  const canvas=document.createElement('canvas')
  canvas.width=256
  canvas.height=128
  const c=canvas.getContext('2d')
  if(!c)return
  c.fillStyle='#d6d9de'
  c.fillRect(0,0,256,128)
  c.fillStyle='#c21821'
  c.beginPath()
  c.ellipse(128,64,119,56,0,0,Math.PI*2)
  c.fill()
  c.font='900 43px Arial, sans-serif'
  c.textAlign='center'
  c.fillStyle='#ffffff'
  c.fillText('BUGATTI',128,83,196)
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace
  material.color.setHex(0xffffff)
  material.map=texture
  material.addEventListener('dispose',()=>texture.dispose())
}

function labels(id){
  const map={
    roof:['Roof panel and side frames',[0,1.29,0]],
    fender:['Body shell and wheel arches',[-.1,.6,0]],
    sill:['Rocker panels',[0,-.72,0]],
    nose:[id==='sto'?'Front bumper support':'Front bumper and grille',[-1.75,.2,0]],
    hood:['Hood',[-.88,1.08,0]],
    engineBay:['Engine bay surround',[-.41,.96,0]],
    frunk:['Front luggage compartment',[-.47,.52,0]],
    bumper:['Rear bumper',[1.73,.19,0]],
    lid:[id==='g700'?'Liftgate':id==='chiron'?'Rear clamshell':liftbacks.has(id)?'Liftgate lower panel':'Trunk lid',[1.29,.98,0]],
    spare:['Liftgate spare wheel cover',[2.01,.53,0]],
    fuelDoor:['Fuel filler flap',[.72,.55,-1.43]],
    wing:['Retractable rear wing',[1.53,2.16,0]],
    engineCover:[id==='gt63'?'M177 V8 engine cover and intake ducts':id==='g700'?'AMG V8 engine cover':'W16 engine cover',
      id==='gt63'?[-.37,1.18,0]:[.06,1.16,0],'engine'],
    tailBar:['Center rear lamp',[1.72,.85,0]],
    windshield:['Windshield',[-.54,1.14,0]],
    backlight:['Rear glass',[.62,1.21,0]],
    sunroof:['Panoramic roof glass',[0,1.87,0]],
    wipers:[id==='wrx'?'Windshield wipers and cowl':'Windshield wipers',[-.84,.86,0]],
    stop:['High mount stop lamp',[1.51,1.27,0]],
    port:['Charge door',[.7,.32,-1.07]],
    dash:['Dashboard and instruments',[-.38,.8,0],'cab'],
    console:['Center console',[0,.64,0],'cab'],
    wheel:['Steering wheel and controls',[-.29,.95,.34],'cab'],
    floor:['Cabin floor',[0,-.29,0],'cab'],
    pedals:['Pedals',[-.53,.27,.42],'cab'],
    headlining:['Headliner and pillar trim',[0,1.67,0],'cab'],
    overhead:['Overhead lighting and sun visors',[-.36,1.15,0],'cab'],
    rearview:['Interior mirror',[-.74,1.49,0],'cab'],
    shelf:['Rear parcel shelf',[1.28,.88,0],'cab'],
    rearBench:[id==='gt63'?'Rear seats and center armrest':
      id==='gt86'||id==='velostern'?'Rear seat pair':'Three-place rear bench seat',[.86,.84,0],'cab'],
    thirdRow:[id==='santafe'?'Folded third-row bench seat':'Third-row bench seat',[1.22,1.05,0],'cab'],
  }
  for(const [suffix,label,s] of [['L','Left ',1],['R','Right ',-1]]){
    const set=(key,name,x,y,z,system)=>{map[key+suffix]=[label+name,[x,y,z*s],system]}
    set('head','LED headlight',-1.37,.51,1.14)
    set('tail','rear lamp',1.45,.61,1.12)
    set('gateTail','liftgate rear lamp',1.77,.62,.56)
    set('mirror','side mirror',-.37,.96,1.94)
    set('quarter','quarter glass',.84,1.45,1.26)
    set('seat','front seat',-.23,.73,.61,'cab')
    set('second','second-row captain’s seat',.5,.88,.65,'cab')
    for(const [row,x] of [['front',-.44],['rear',.52]]){
      set(row,row+' door',x,.34,1.74)
      set(row+'Card',row+' door card',x,.27,1.21,'cab')
      set(row+'Pane',row+' door glass',x,1.36,1.78)
    }
  }
  return map
}

async function panels(id,archive){
  if(id==='g700'){
    const maps=Object.fromEntries(g63Maps.map(key=>[key,key+'.webp']))
    return loadBody(id+'/body.bin',maps,textures=>materials(id,textures),archive)
  }
  const [groups,detail]=await Promise.all([
    decodeBody(archive??await readFleet(id),materials(id)),
    id==='gt63'?import('./gt63Detail.js'):null
  ])
  detail?.fitGT63(groups)
  return {groups}
}

// The STO's one-piece bonnet and fenders carry the whole nose. The archive
// calls the fixed liner and two side markers the bumper. Keep the trim on
// the bonnet's hinge for service, but expose its own layers in Explode.
function stoNose(part,hood,liner,offset){
  const mounted=name=>{
    const group=part(name,'body',offset)
    group.userData.door='hood'
    return group
  }
  const bumper=mounted('Front bumper')
  const grille=mounted('Front grille')
  const splitter=mounted('Front splitter')
  const raw={weld:false}
  moveIslands(hood,mounted('Hood emblem'),null,({min,max})=>
    max.x< -2.28&&min.y>.42&&min.z>-.04&&max.z<.04,raw)
  moveIslands(hood,bumper,null,({max})=>max.x< -1.6&&max.y<.47,raw)
  for(const {material} of [...bumper.children]){
    if(material.name==='Contrast trim')continue
    moveIslands(bumper,splitter,material,({min,max})=>max.y<.25&&min.y<.16,raw)
  }
  moveIslands(bumper,grille,null,({min,max})=>
    min.y>.16&&min.z>-.55&&max.z<.55&&max.y<.41,raw)
  for(const side of ['Left','Right']){
    const marker=part(side+' front side reflector','body',[-1.75,.2,0])
    moveIslands(liner,marker,null,({min,max})=>side==='Left'?min.z>.9:max.z<-.9)
  }
}

// Both Bugatti imports carry each painted nose return all the way back
// to its A-pillar. Keep those two complete wings and their original seams.
function bugattiNose(id,groups,lookup){
  const wings=groups.get('fender'),nose=groups.get('nose')
  const raw={weld:false}
  function panel(name,source='nose'){
    const group=new T.Group()
    groups.set(name,group)
    lookup[name]=[name,lookup[source][1]]
    return group
  }
  if(id==='chiron'){
    // Upper honeycombs and their ducts are in the wing archive, unlike
    // the lower screens. Keep the arch liners in the fixed shell.
    const screens=panel('Front bumper intake screens','fender')
    for(const {material} of [...wings.children]){
      if(!material.userData.bodyPaint)moveIslands(wings,screens,material,
        ({max})=>max.x < -1.64 && max.y < .6,raw)
    }
    lookup.nose[0]='Front splitter'
  }else{
    // The Divo export filed the front luggage tub, latch and seals under
    // the rear bumper. The two sets are separated by the entire cabin.
    const frunk=new T.Group()
    moveIslands(groups.get('bumper'),frunk,null,({max})=>max.x<0,raw)
    groups.set('frunk',frunk)
    lookup.nose[0]='Front bumper cover'
  }
  for(const side of ['Left','Right']){
    const wing=panel(side+' front fender','fender')
    moveIslands(wings,wing,null,({min,max})=>side==='Left'?min.z>.1:max.z<-.1)
  }
  // The horseshoe and the outer radiator screens have distinct borders.
  // Split whole islands before lifting off the Divo's lower blade.
  moveIslands(nose,panel('Front grille'),null,({min,max})=>min.z>-.244 && max.z<.244)
  moveIslands(nose,panel('Lower grille and side intakes'),null,({min,max})=>
    max.y<.44 && (min.z>.244 || max.z<-.244) && min.z>-.92 && max.z<.92)
  if(id==='divo'){
    const splitter=panel('Front splitter')
    for(const {material} of [...nose.children]){
      if(!material.userData.bodyPaint)moveIslands(nose,splitter,material,({min,max})=>
        max.y<.49 && (min.y<.17 || min.z>.89 || max.z<-.89),raw)
    }
  }
}

// Decode in parallel with the chassis, but attach panels in their original
// stage so hinges, part numbering and picking order stay unchanged.
export async function loadStock(id,{archive,signal}={}){
  signal?.throwIfAborted()
  const {groups,dispose=()=>{}}=await panels(id,archive)
  return {includesCabin:true,dispose,install:part=>install(id,part,groups)}
}

export async function stockExterior({part,id}){
  const {groups,dispose}=await panels(id)
  install(id,part,groups)
  return dispose
}

function install(id,part,groups){
  const lookup=labels(id)
  if(id==='chiron'||id==='divo')bugattiNose(id,groups,lookup)
  if(id==='sto')stoNose(part,groups.get('hood'),groups.get('nose'),lookup.hood[1])
  for(const [key,g] of groups){
    const [name,offset,system='body']=lookup[key]
    const root=part(name,system,offset)
    if(id==='gt63'&&/^(frontPane|rearPane)/.test(key))root.userData.glassDrop=.008
    if(id==='santafe'&&key==='lid')root.userData.doorHinge=new T.Vector3(2.034,1.65,0)
    if(id==='g700'){
      if(key==='lid')root.userData.sideHinge=new T.Vector3(2.201,1.07,.60)
      if(key==='backlight'||key==='spare')root.userData.door='hatch'
    }
    if(key==='engineCover'){
      root.userData.housing=true
      root.userData.inspection='engine'
    }
    // Reveal the upholstery on the viewing side during Interior inspection.
    if(key==='headlining'||key==='overhead'||key==='shelf')root.userData.cabinCover='roof'
    if(key.includes('Card'))root.userData.cabinCover=key.endsWith('L')?'left':'right'
    for(const mesh of g.children){
      if(mesh.geometry.hasAttribute('color'))mesh.material.vertexColors=true
      if(mesh.material.userData.badge)chironBadge(mesh)
      const {instrument}=mesh.material.userData
      if(instrument)instrumentFinish(mesh,id,instrument)
    }
    const movingLamp=key.startsWith('gateTail')
    if(movingLamp||(key==='stop'&&liftbacks.has(id)))root.userData.door='hatch'
    if(movingLamp||key.startsWith('head')||key.startsWith('tail')){
      for(const mesh of g.children)mesh.userData.key=name
    }
    root.add(...g.children.slice())
  }
}
