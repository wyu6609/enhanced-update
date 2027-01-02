import {assertPowertrainXray} from './powertrainXray.js'
import test from 'node:test'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import {Box3, Scene, Group, PerspectiveCamera, DoubleSide, Raycaster, Vector3} from 'three'
import {loaders} from '../src/vehicleLoaders.js'
import {collectionModels} from '../src/cars/collectionModels.js'
import {ids,models} from '../src/cars/models.js'
import {renderProfile} from '../src/renderQuality.js'
import {specs,specDetails} from '../src/specs/index.js'
import {automaticTransparency,createGlassFade,defaultTransparency} from '../src/animation/transparency.js'
import {driverSeat} from '../src/driverSeats.js'

test('the production viewer has exactly one lazy loader per vehicle',()=>{
  assert.deepEqual(Object.keys(loaders).sort(),[...ids].sort())
  for(const id of ids)assert.equal(typeof loaders[id],'function',id)
})

test('a missing steering assembly keeps cockpit mode unavailable',()=>{
  assert.equal(driverSeat('unknown'),null)
  assert.equal(driverSeat('f90',[{system:'suspension',name:'Steering wheel'}]),null)
  assert.equal(driverSeat('camry',[{system:'cab',name:'Dashboard'}]),null)
})

test('automatic transparency reports the visible shot when playing or seeking',()=>{
  for(const id of ids){
    assert.equal(automaticTransparency(id,0),0)
    assert.equal(automaticTransparency(id,15),75)
    if(id==='modelx'||id==='models'){
      for(const time of [4.5,7.5,83,85,88])assert.equal(automaticTransparency(id,time),0)
      assert.equal(automaticTransparency(id,9.1),38)
      assert.equal(automaticTransparency(id,79.6),38)
    }else if(id!=='rav4'&&id!=='juniper'){
      assert.equal(automaticTransparency(id,4.5),38)
      assert.equal(automaticTransparency(id,85),75)
      assert.equal(automaticTransparency(id,88),0)
    }
  }
  for(const t of [4,148.9,160,169])assert.equal(automaticTransparency('rav4',t),0)
  for(const t of [6,104,143.5,151])assert.equal(automaticTransparency('rav4',t),75)
  for(const t of [9,178,180])assert.equal(automaticTransparency('juniper',t),0)
  for(const t of [11,99,174])assert.equal(automaticTransparency('juniper',t),75)
})

test('X-ray transparency fades both faces and edges and resets to the original glass',()=>{
  const fade=createGlassFade()
  const coefficients=fade.value
  for(const alpha of [.012,.032,.21,.495]){
    let previous=1
    for(let percent=0;percent<=100;percent++){
      fade.set(percent)
      const [scale,fill]=fade.value
      const opacity=Math.min(1,scale*alpha+fill)
      assert.ok(opacity>=0 && opacity<=previous)
      if(percent===0)assert.equal(opacity,1)
      if(percent===defaultTransparency)assert.equal(opacity,alpha)
      if(percent===100)assert.equal(opacity,0)
      previous=opacity
    }
  }
  fade.set()
  assert.equal(fade.value,coefficients)
  assert.deepEqual(fade.value,[1,0])
})

test('every trim has sourced specs with the appropriate efficiency units',()=>{
  assert.deepEqual(Object.keys(specs).sort(),[...ids].sort())
  for(const id of ids){
    const {metrics,rows,sources}=specDetails(id)
    const {mpg,mpge,seats,hp,fuel}=specs[id]
    assert.equal(metrics.length,3)
    assert.equal(metrics[2][1],seats)
    if(['highlander','pilot','telluride','palisade','ascent','pathfinder'].includes(id))assert.equal(seats,8)
    else if(id==='amggt3')assert.equal(seats,1)
    else assert.ok(seats>=2 && seats<=7)
    assert.ok(metrics.every(([,value])=>value>0))
    assert.ok(rows.every(([,value])=>value&&!value.includes('undefined')),id)
    assert.ok(sources.length>=2 && sources.every(url=>new URL(url).protocol==='https:'),id+' sources')
    for(const ratings of [mpg,mpge].filter(Boolean)){
      assert.equal(ratings.length,3)
      assert.ok(ratings.every(n=>Number.isFinite(n)&&n>0))
    }
    if(['u9','seal','nx350h','rs7r','everest','amggt3','gryaris','g700'].includes(id)){
      assert.equal(metrics[0][2],'kW')
      assert.equal(mpg??mpge,undefined)
      assert.ok(specDetails(id).market)
      assert.deepEqual(metrics[1],{
        amggt3:['Wheelbase',2625,'mm'],gryaris:['Combined',13.6,'km/L'],g700:['Torque',850,'N·m'],
        u9:['Range (CLTC)',450,'km'],seal:['Range (WLTP)',520,'km'],
        everest:['Combined',8.5,'L/100 km'],nx350h:['Combined',5,'L/100 km'],rs7r:['Torque',920,'N·m'],
      }[id])
      continue
    }
    if(id==='r34'||id==='r35'){
      // Japanese V-spec and a widebody conversion use factory dimensions instead of inferred EPA figures.
      const power=id==='r34'?[206,'kW']:[565,'hp']
      assert.deepEqual(metrics,[['Power',...power],['Wheelbase',id==='r34'?2665:2780,'mm'],['Seating',4,'seats']])
      assert.equal(mpg??mpge,undefined)
      assert.equal(Object.fromEntries(rows)['Engine code'],id==='r34'?'RB26DETT':'VR38DETT')
      assert.equal(Object.fromEntries(rows)['Transmission'],id==='r34'?'6-speed manual':'6-speed dual-clutch')
      continue
    }
    if(id==='captiva'){
      assert.deepEqual(metrics,[['Power',149,'hp'],['Wheelbase',2750,'mm'],['Seating',7,'seats']])
      assert.equal(specDetails(id).market,'Ecuador')
      assert.equal(mpg??mpge,undefined)
      continue
    }
    if(id==='modelx'){
      assert.ok(models[id].spec.startsWith('2021'))
      assert.deepEqual(metrics,[['System power',1020,'hp'],['Wheelbase',2965,'mm'],['Seating',5,'seats']])
      assert.equal(fuel,'ev')
      assert.equal(mpg??mpge??specs[id].range,undefined)
      assert.ok(!rows.some(([label])=>label==='City / highway'))
      continue
    }
    if(['chiron','divo','durango','ioniq5n','velostern','sto','gt63','grgt','gt86'].includes(id)){
      const model=specs[id]
      assert.deepEqual(metrics[1],['Wheelbase',model.wheelbaseMm,'mm'])
      assert.equal(metrics[0][1],model.hp??model.powerKW??model.targetPS)
      assert.ok(model.market)
      continue
    }
    if(fuel==='ev'){
      assert.equal(mpg,undefined)
      assert.equal(metrics[0][2],'mi')
    }else assert.equal(metrics[0][1],hp)
    assert.equal(metrics[1][2],['ev','phev'].includes(fuel)?'MPGe':'MPG')
    if(fuel==='phev')assert.ok(rows.some(([,v])=>v===mpg[2]+' MPG combined'))
  }
  assert.deepEqual(specs['4runner'].mpg,[23,24,23])
  assert.equal(specs.miata.seats,2)
  assert.equal(specs.g90.hp,717)
  assert.equal(specs.f90.hp,617)
})

test('Sonata Blue uses hybrid system output and separate torque ratings alongside the gas SEL',()=>{
  const blue=specs.sonatahybrid,sel=specs.sonata
  assert.deepEqual([blue.year,blue.trim,blue.fuel,blue.mpg],[2026,'Blue','hybrid',[47,56,51]])
  assert.deepEqual([sel.year,sel.trim,sel.fuel,sel.mpg],[2024,'SEL','gas',[25,36,29]])
  const {metrics,rows}=specDetails('sonatahybrid')
  assert.deepEqual(metrics,[['System power',192,'hp'],['Combined',51,'MPG'],['Seating',5,'seats']])
  assert.deepEqual(rows.filter(([label])=>/torque/i.test(label)),[['Engine torque','139 lb-ft'],['Motor torque','151 lb-ft']])
  assert.equal(Object.fromEntries(rows)['Hybrid battery'],'270 V')
  assert.equal(Object.fromEntries(rows)['Traction motor'],'39 kW')
  assert.equal(Object.fromEntries(specDetails('sonata').rows)['Hybrid battery'],undefined)
})

// FFmpeg writes a gapless Info/Xing header in these MPEG-1 Layer III
// exports. Count samples after encoder delay and padding, not file bytes.
function narrationSeconds(bytes){
  const start=bytes.toString('ascii',0,3)==='ID3'
    ? 10+bytes.subarray(6,10).reduce((n,b)=>n*128+(b&127),0) : 0
  assert.equal(bytes.readUInt16BE(start),0xfffb)
  const rate=[44100,48000,32000][bytes[start+2]>>2&3]
  const info=start+4+(bytes[start+3]>>6===3?17:32)
  assert.match(bytes.toString('ascii',info,info+4),/^(Info|Xing)$/)
  // All four optional fields (frame count, bytes, seek table and quality)
  // precede the encoder tag. The two trim values share three bytes.
  assert.equal(bytes.readUInt32BE(info+4),15)
  const frames=bytes.readUInt32BE(info+8),trim=bytes.readUIntBE(info+120+21,3)
  return (frames*1152-(trim>>12)-(trim&4095))/rate
}

test('every car has five independent narrated soundtracks',()=>{
  for(const id of ids){
    const tracks=new Set()
    for(const lang of ['en','cmn','zh','hi','bn-BD']){
      const bytes=readFileSync('public/media/'+id+'-'+lang+'.mp3')
      assert.ok(bytes.length>300000,id+' '+lang)
      // The RAV4 retains its original soundtrack. Model S and Type R
      // use dry speech, including the Model S camera and cost chapters.
      const tag=['r34','r35','taycanct','chiron','divo','durango','ioniq5n','velostern','sto','gt63','grgt','gt86','elantran','camry2020','fk8','captiva','gt3rs','models','civictyper','bz4x','u9','seal','ls500h','nx350h','gx550','m2','rs7r','zr1','raptor','everest','sienna','4runner','g700','amggt3','gryaris'].includes(id)?'AutoSchema3D-Voice-1':'AutoSchema3D-Pearl-2'
      if(id!=='rav4')assert.ok(bytes.subarray(0,4096).includes(tag),
        id+' '+lang+' missing '+tag+', see tools/audio/README.md')
      const duration=id==='rav4'?169:id==='juniper'?195:['model3','models','modelx','cybertruck'].includes(id)?135:90
      assert.equal(narrationSeconds(bytes),duration,id+' '+lang+' tour duration')
      tracks.add(createHash('sha256').update(bytes).digest('hex'))
    }
    assert.equal(tracks.size,5,id+' has duplicate audio')
  }
})

test('every vehicle has thumbnails for both lighting groups',()=>{
  for(const id of ids)for(const mode of ['headlights','taillights']){
    const file=readFileSync('public/thumbs/'+id+'-'+mode+'.webp')
    assert.equal(file.toString('ascii',8,12),'WEBP')
    assert.ok(file.length>200)
  }
})

// Trace through the actual assembled trim. The wheel and dashboard may
// have deep bounds because the column continues through the firewall.
function checkDriverEye(id,scene,eye){
  assert.ok(eye?.length===3&&eye.every(Number.isFinite),id+' driver position')
  const origin=new Vector3(...eye)
  assert.ok(Math.abs(origin.z)>.3&&Math.abs(origin.z)<.55&&(origin.z<0)===(['r34','gt86','nx350h','everest','gryaris'].includes(id)),id+' driver side')
  const sides=new Map(), meshes=[]
  scene.updateMatrixWorld(true)
  scene.traverseVisible(m=>{
    if(!m.isMesh)return
    meshes.push(m)
    for(const mat of [m.material].flat())sides.set(mat,mat.side)
  })
  // Include inside faces even when a finish only draws its outside.
  try{
    for(const mat of sides.keys())mat.side=DoubleSide
    for(const dir of [[1,0,0],[0,1,0],[-1,0,0],[-1,-.07,0]]){
      const ray=new Raycaster(origin,new Vector3(...dir).normalize())
      const [hit]=ray.intersectObjects(meshes,false)
      assert.ok(!hit||hit.distance>.035,id+' seat or trim too close')
      if(dir[0]===-1){
        let part=hit?.object
        while(part?.parent&&part.parent!==scene)part=part.parent
        assert.match(part?.name??'',/windshield|windscreen/i,id+' road sightline blocked by '+part?.name)
      }
    }
  }finally{
    for(const [mat,side] of sides)mat.side=side
  }
}

for(const [id,model] of Object.entries(models)) {
  if(!model.systems)continue
  test(id+' has five caption tracks and matching audio, selectable systems and reversible X-ray',async t=>{
    const {loadCar}=await loaders[id]()
    const tour=JSON.parse(readFileSync('src/cars/'+id+'-tour.json','utf8'))
    for(const language of ['en','cmn','zh','hi','bn-BD']){
      const chapters=tour[language]
      assert.equal(chapters.length,9)
      for(const chapter of chapters)assert.ok(chapter.length===3 && chapter.every(v=>v.trim()))
    }
    const world=new Scene(),scene=new Group(),camera=new PerspectiveCamera(18,1.6)
    world.add(scene)
    const markers={dataset:{language:'en'},style:{},children:Array.from({length:3},
      ()=>({style:{},firstElementChild:{style:{}},lastElementChild:{style:{}}}))}
    const renderer={
      domElement:{clientWidth:390,clientHeight:600},autoClear:true,
      setDrawingBufferSize(){},clear(){},setViewport(){},
      render(){
        world.updateMatrixWorld()
        camera.updateMatrixWorld()
        assert.ok(scene.children.some(g=>g.visible&&g.name&&g.children.length))
        assert.ok(camera.position.toArray().every(Number.isFinite))
      }
    }
    const previous=globalThis.requestAnimationFrame
    globalThis.requestAnimationFrame=fn=>queueMicrotask(fn)
    t.after(()=>{if(previous)globalThis.requestAnimationFrame=previous
      else delete globalThis.requestAnimationFrame})
    const profile=renderProfile({dpr:1,cores:4,memory:4},'Low')
    const glassFade=createGlassFade()
    const car=await loadCar({renderer,profile,scene,camera,glassFade,grid:{},shadow:{},progress(){}})
    t.after(()=>car.dispose())
    const orbit={yaw:48,pitch:18,zoom:1}
    const draw=(mode,xray,amount=0)=>car.draw({mode,xray,amount,engineTime:.4},orbit)
    draw('all',false)
    checkDriverEye(id,scene,car.driverEye)
    const installedParts=scene.children.filter(g=>g.visible && g.name && g.children.length)
    if(id==='wrx'||Object.hasOwn(collectionModels,id)){
      const get=name=>installedParts.find(g=>g.name===name)
      const roof=get('Headliner and pillar trim'),left=get('Left front door card'),right=get('Right front door card')
      const covers=[left,right,roof],materials=covers.map(g=>g.children[0].material)
      draw('seats',false)
      const seats=installedParts.filter(g=>g.visible)
      assert.ok(seats.includes(get('Left front seat'))&&seats.includes(get('Right front seat')))
      assert.ok(seats.every(g=>/seat/i.test(g.name)),id+' only seats in Seats mode')
      const see=(yaw,amount=0)=>car.draw({mode:'cab',amount,context:true},{yaw,pitch:36,zoom:1})
      see(74)
      assert.ok(roof.children[0].material.opacity<.05&&left.children[0].material.opacity<.05)
      assert.equal(right.children[0].material,materials[1])
      for(const seat of seats)assert.ok(seat.visible&&seat.children.every(m=>m.material?.opacity===1),seat.name)
      see(-74)
      assert.ok(right.children[0].material.opacity<.05)
      assert.equal(left.children[0].material,materials[0])
      see(-74,1)
      for(const [i,g] of covers.entries())assert.equal(g.children[0].material,materials[i])
      draw('cockpit',false)
      assert.ok(get('Dashboard and instruments').visible)
      assert.ok(!get('Overhead lighting and sun visors').visible)
      assert.ok(seats.every(g=>!g.visible),id+' dashboard clear of seatbacks')
      draw('seats',false,1)
      assert.ok(seats.every(g=>g.visible))
      assert.ok(get('Left front seat').position.z>0&&get('Right front seat').position.z<0)
      draw('all',false)
      for(const [i,g] of covers.entries())assert.equal(g.children[0].material,materials[i])
    }
    {
      const pipes=installedParts.filter(g=>g.name.startsWith('Brake line and flex hose - '))
      assert.deepEqual(pipes.map(g=>g.name.split(' - ')[1]).sort(),['front left','front right','rear left','rear right'],id)
      assert.equal(installedParts.filter(g=>/wheel speed sensor and lead/.test(g.name)).length,4,id)
      assert.equal(installedParts.filter(g=>/ABS hydraulic control unit|VSA hydraulic modulator|Integrated brake hydraulic block/.test(g.name)).length,1,id)
      const integrated=installedParts.some(g=>g.name==='Integrated brake hydraulic block')
      assert.equal(installedParts.some(g=>g.name==='Primary and secondary brake pipes'),!integrated&&id!=='amggt3',id)
      if(id==='amggt3'){
        for(const name of ['Brake pedal and balance bar','Front circuit master cylinder','Rear circuit master cylinder'])
          assert.ok(installedParts.some(g=>g.name===name),name)
      }
      if(integrated){
        for(const name of ['Brake pressure motor and windings','Pressure piston and drive screw','Wheel pressure valves and solenoid coils'])
          assert.ok(installedParts.some(g=>g.name===name),id+' '+name)
      }
      for(const pipe of pipes){
        const geo=pipe.children[0].geometry
        assert.ok(geo.attributes.position.array.every(Number.isFinite))
        geo.computeBoundingBox()
        const {min,max}=geo.boundingBox
        assert.ok(pipe.name.includes('rear')?max.x>1:min.x< -1,id+' axle')
        assert.ok(pipe.name.endsWith('left')?max.z>.5:min.z< -.5,id+' side')
      }
    }
    const inspections=model.make==='Tesla'?[['frontUnit'],['rearUnit'],['switchgear']]:[]
    for(const [mode] of inspections){
      draw(mode,false)
      const isolated=installedParts.filter(g=>g.visible)
      assert.ok(isolated.length>=8 && isolated.every(g=>g.userData.inspection===mode),id+' '+mode)
      const has=pattern=>isolated.some(g=>pattern.test(g.name))
      if(mode==='switchgear'){
        assert.ok(has(/Positive pack contactor/) && has(/Negative pack contactor/) && has(/current shunt/))
      }else{
        assert.ok(has(/motor rotor/) && has(/countershaft/) && has(/output spline/))
        const count=mode==='rearUnit'&&['models','modelx'].includes(id)?2:1
        assert.equal(isolated.filter(g=>/input pinion/.test(g.name)).length,count)
      }
    }
    if(model.make==='BYD'){
      for(const mode of ['frontUnit','rearUnit']){
        inspections.push([mode])
        draw(mode,false)
        const axle=installedParts.filter(g=>g.visible)
        assert.equal(axle.filter(g=>g.name.endsWith('motor rotor')).length,id==='u9'?2:1)
        assert.ok(axle.every(g=>g.userData.inspection===mode))
      }
    }
    {
      inspections.push(['brakeControls'],['wheelBrake'])
      draw('wheelBrake',false)
      const corner=installedParts.filter(g=>g.visible)
      assert.ok(corner.some(g=>/rotor|disc/i.test(g.name))&&corner.some(g=>/caliper/i.test(g.name)),id)
      assert.ok(corner.every(g=>/^(front left|driver front) /i.test(g.name)),id)
      if(['sentra','kicks','versa','venue'].includes(id)){
        inspections.push(['drum'])
        draw('drum',false)
        const drum=installedParts.filter(g=>g.visible)
        assert.ok(drum.some(g=>g.name.includes('wheel cylinder')),id)
        assert.ok(drum.some(g=>g.name.includes('brake drum')),id)
        assert.ok(drum.every(g=>g.name.startsWith('Rear left')&&!/rotor|caliper/i.test(g.name)),id)
      }
      draw('brakeControls',false)
      const controls=installedParts.filter(g=>g.visible)
      assert.ok(controls.length>=4&&controls.every(g=>g.userData.inspection==='brakeControls'))
    }
    if(id==='crv'){
      draw('ipu',false)
      const local=installedParts.filter(g=>g.visible)
      assert.equal(local.filter(g=>/Hybrid battery module/.test(g.name)).length,4)
      assert.ok(local.every(g=>!/cables to inverter|auxiliary battery/i.test(g.name)))
    }
    draw('all',false)
    const fronts=installedParts.filter(g=>/^(driver|passenger|left|right) (?:(front|frameless) )?door$/i.test(g.name))
    const rears=installedParts.filter(g=>/^(driver|passenger|left|right) (falcon wing )?rear door$/i.test(g.name))
    assert.equal(fronts.length,2,id)
    assert.equal(rears.length,id==='velostern'?1:['r34','r35','chiron','divo','sto','grgt','gt86','gt3rs','u9','m2','zr1','gryaris','amggt3','rs5','supra','miata','brz','gr86','mustang','bronco2'].includes(id)?0:2,id)
    const rearKey=id==='modelx'?'wings':'rear'
    assert.equal(car.doorKeys.includes(rearKey),rears.length>0,id)
    for(const key of ['front','hood'])assert.ok(car.doorKeys.includes(key),id+' '+key)
    // The Chiron has a fixed rear clamshell. Its luggage compartment is up front.
    assert.equal(car.doorKeys.includes('hatch'),id!=='chiron',id+' hatch')
    const doors=Object.fromEntries(car.doorKeys.map(key=>[key,1]))
    car.draw({mode:'all',amount:0,doors},orbit)
    const slides=g=>id==='sienna'&&rears.includes(g)
    assert.ok([...fronts,...rears].every(g=>slides(g)?g.position.x>.45:Math.abs(g.quaternion.w)<.98),id+' should open each side door')
    car.draw({mode:'all',amount:0,doors,xray:true},orbit)
    assert.ok([...fronts,...rears].every(g=>g.quaternion.w===1),id+' X-ray resets doors')
    draw('all',false)
    // The full-car slider must not inherit the hinged door or liftgate
    // transforms. Regression: Plaid lights and glass rose with the cage.
    const heads=installedParts.filter(g=>/head(lamp|light)$/i.test(g.name))
    const tails=installedParts.filter(g=>/(tail|rear) (lamp|light)$/i.test(g.name))
    const screen=installedParts.find(g=>/^(laminated |panoramic )?wind(shield|screen)( and |$)/i.test(g.name))
    // The Captiva's instrument cluster hood belongs to the dashboard.
    const hood=installedParts.find(g=>/\b(hood|bonnet)( and |$)/i.test(g.name)&&!/cluster hood/i.test(g.name))
    const gate=installedParts.find(g=>/^(liftgate( lower)? panel|liftgate$|rear liftgate|trunk (lid|outer)|.*tailgate( and | outer|$)|hatch and|liftback|.*decklid|rear clamshell)/i.test(g.name))
    assert.ok(heads.length>=2&&tails.length>=2&&screen&&hood&&gate,id+' complete exterior')
    const panels=[...fronts,...rears,...heads,...tails,screen,hood,gate]
    const panes=installedParts.filter(g=>/side glass and pillars|side windows|roof panel and side frames|liftback and rear glass| door$/i.test(g.name))
      .flatMap(g=>g.children).filter(m=>m.userData.door==='front'||m.userData.door==='rear'||
        (m.material?.transparent&&m.material.opacity<.95))
    // Imported sedans can have independently selectable window groups.
    if(id==='corolla'){
      const glass=installedParts.filter(g=>/ (front|rear) door glass$/i.test(g.name))
      assert.equal(glass.length,4)
      panes.push(...glass)
    }
    const installed=panes.map(m=>m.position.clone())
    draw('all',false,.5)
    const half=panels.map(g=>g.position.clone())
    draw('all',false,1)
    for(const [i,g] of panels.entries()){
      const to=g.position
      assert.ok(half[i].length()>0&&to.length()>half[i].length(),id+' travel '+g.name)
      for(const other of panels.slice(0,i))
        assert.ok(to.distanceTo(other.position)>.1,id+' '+g.name+' stuck to '+other.name)
    }
    // Compare the actual heights. The screen starts above the bonnet,
    // so a long-travel bonnet can move farther and still sit below it.
    const height=g=>new Box3().setFromObject(g).getCenter(new Vector3()).y
    assert.ok(hood.position.x<0&&gate.position.x>0,id+' hood and hatch face opposite directions')
    assert.ok(height(screen)>height(hood)+.25,id+' windshield clears the hood')
    if(['supra','corolla','model3','f150','f90','k5','rs3','rs5'].includes(id))
      assert.ok(panes.some((m,i)=>m.position.distanceTo(installed[i])>.25),id+' glass leaves its frame')
    draw('all',false,.5)
    panels.forEach((g,i)=>assert.ok(g.position.equals(half[i]),id+' scrub '+g.name))
    draw('all',false)
    panels.forEach(g=>assert.equal(g.position.length(),0,id+' closed '+g.name))
    panes.forEach((m,i)=>assert.ok(m.position.equals(installed[i]),id+' restored pane'))
    const fixed=installedParts.filter(g=>/^(roof panel|windshield$|rear windshield|rear glass$|roof aerial|bonnet$|hood$|trunk lid|liftgate lower panel|panoramic windshield)/i.test(g.name))
    const render=renderer.render
    for(const time of [86,4.2,10,88,0]){
      let passes=0
      renderer.render=()=>{
        render()
        passes++
        for(const panel of fixed){
          assert.equal(panel.position.length(),0,id+' '+time+' '+panel.name)
          assert.equal(panel.quaternion.w,1,id+' '+time+' '+panel.name)
        }
        for(const door of [...fronts,...rears]){
          const narrated=id==='modelx'&&(time===86||time===88)
          assert.equal(slides(door)?door.position.x>0:door.quaternion.w!==1,time===4.2||narrated,id+' '+time+' '+door.name)
        }
      }
      car.renderFilm(time,{yaw:0,pitch:0,zoom:1},0,null,null,true)
      assert.ok(passes>0,id)
    }
    renderer.render=render
    const materials=new Map()
    scene.traverse(n=>{if(n.isMesh)materials.set(n,n.material)})
    const filmOrbit={yaw:0,pitch:0,zoom:1}
    car.renderFilm(0,filmOrbit,0,null,null,true,0)
    for(const [mesh,original] of materials)assert.equal(mesh.material,original)
    const origin=camera.position.clone()
    car.renderFilm(0,filmOrbit,0,null,null,true,60)
    assert.ok(camera.position.equals(origin))
    assert.ok([...materials.keys()].some(n=>n.material.uniforms?.fade===glassFade))
    // Zero is the painted vehicle, including during a component close-up.
    for(const time of [15,45,75]){
      car.renderFilm(time,filmOrbit,0,null,null,true,0)
      assert.ok(installedParts.every(g=>g.visible&&g.position.length()===0),id+' '+time)
      assert.ok([...materials.keys()].every(n=>n.material.uniforms?.fade!==glassFade),id+' '+time)
      car.renderFilm(time,filmOrbit,0,null,null,true,1)
      assert.ok([...materials.keys()].some(n=>n.material.uniforms?.fade===glassFade),id+' '+time)
    }
    draw('all',true,.3)
    assertPowertrainXray(car,id)
    draw('all',true)
    assertPowertrainXray(car,id)
    assert.ok([...materials].some(([n,m])=>n.material!==m&&n.material.transparent))
    for(const [mode] of [['all'],...model.systems,...inspections,['frame'],['suspension'],['brakes'],['wheels'],['cooling'],...(model.electric?[]:[['exhaust']]),['cab'],['body'],['headlights'],['taillights']]){
      draw(mode,false,1)
      assert.ok(scene.children.some(g=>g.visible&&g.name&&g.children.length),mode)
      assert.ok(camera.position.toArray().every(Number.isFinite))
      assert.ok(statSync('public/thumbs/'+id+'-'+mode+'.webp').size>200,mode)
      if(mode==='all')continue
      const position=camera.position.clone()
      const surroundings=installedParts.filter(g=>!g.visible)
      assert.ok(surroundings.length>0,mode)
      car.draw({mode,amount:1,context:true,engineTime:.4},orbit)
      assert.ok(camera.position.distanceTo(position)<1e-6,mode+' framing')
      let faded=0
      for(const group of surroundings){
        assert.ok(group.visible && !group.position.length(),mode+' displaced '+group.name)
        group.traverseVisible(n=>{
          if(!n.isMesh)return
          assert.equal(n.material.uniforms?.fade,glassFade,mode+' '+group.name)
          faded++
        })
      }
      assert.ok(faded>0,mode)
      draw(mode,false,1)
      assert.ok(surroundings.every(g=>!g.visible),mode+' isolation')
    }
    for(let time=0;time<=90;time+=5){
      for(const installed of [false,true])car.renderFilm(time,filmOrbit,0,markers,null,installed)
      if(time%10===5){
        assert.ok(Number(markers.style.opacity)>.5,id+' '+time+'s invisible callout')
        assert.ok(markers.children.some(tag=>!tag.hidden&&tag.lastElementChild.textContent),id+' '+time+'s missing callout')
      }
      for(const g of installedParts)assert.ok(g.visible,id+' '+time+'s missing '+g.name)
      if(time===0||time===90||((id==='modelx'||id==='models')&&(time===5||time===85))){
        for(const [mesh,original] of materials)assert.equal(mesh.material,original)
        assert.ok(installedParts.every(g=>g.position.length()===0))
        continue
      }
      assert.ok([...materials].some(([n,m])=>n.parent.visible && n.material!==m && n.material.transparent))
      const context=new Set([...materials.keys()].map(n=>n.material).filter(m=>m.uniforms?.fade))
      assert.ok(context.size>0,id+' at '+time)
      for(const material of context)assert.equal(material.uniforms.fade,glassFade)
      if(id==='camry'&&time===25){
        const intake=scene.children.find(g=>/intake manifold|intake plenum/i.test(g.name))
        assert.ok(intake?.visible)
        intake.traverseVisible(m=>{if(m.isMesh)assert.ok(!m.material.transparent)})
      }
    }
    draw('all',false)
    for(const [mesh,original] of materials)assert.equal(mesh.material,original)
  })
}

test('browser icon includes the small tab sizes and large launcher size',()=>{
  const ico=readFileSync('public/favicon.ico')
  assert.equal(ico.readUInt16LE(2),1)
  const sizes=[]
  for(let n=0;n<ico.readUInt16LE(4);n++){
    const p=6+16*n
    const start=ico.readUInt32LE(p+12)
    assert.ok(start+ico.readUInt32LE(p+8)<=ico.length)
    assert.equal(ico.toString('ascii',start+1,start+4),'PNG')
    sizes.push(ico[p]||256)
  }
  assert.deepEqual(sizes,[16,24,32,48,64,128,256])
})
