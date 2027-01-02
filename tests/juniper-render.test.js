import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Box3, Color, Group, Matrix4, PerspectiveCamera, Raycaster, Vector3} from 'three'
import {teslaAero} from '../src/cars/teslaAero.js'
import {driverSeat} from '../src/driverSeats.js'
import {loadCar,separationFor} from '../src/juniper.js'
import {overviewOffset} from '../src/juniperLayout.js'
import {renderProfile, resolution} from '../src/renderQuality.js'
import {createGlassFade} from '../src/animation/transparency.js'

test('Juniper uploads the shell with the assembled car and reuses its buffers for every pose', async t=>{
  const scene=new Group()
  const camera=new PerspectiveCamera(18,440/550)
  const shadow={material:{}}
  const read=path=>readFileSync(new URL('../public/'+path,import.meta.url))
  t.mock.method(globalThis,'fetch',async path=>new Response(read(path)))
  const steps=[]
  const glassFade=createGlassFade()
  const car=await loadCar({scene,camera,shadow,glassFade,build:it=>{while(!it.next().done){}},
    progress:f=>steps.push(f)})
  t.after(()=>car.dispose())
  assert.ok(steps.at(-1)>.9 && steps.every((x,i)=>!i||x>=steps[i-1]))
  const data=JSON.parse(read('juniper/juniper-v2.json'))
  const batches=[]
  scene.traverse(m=>{if(m.isBatchedMesh)batches.push(m)})
  assert.ok(batches.length>0 && batches.length<60)
  // Inspect the actual draw indices: 475 triangles form the lower MODEL Y badge.
  let badgeFaces=0
  for(const mesh of batches)mesh.userData.keys.forEach((key,id)=>{
    if(key!=='deck')return
    const {start,count}=mesh.getGeometryRangeAt(mesh.getGeometryIdAt(id))
    const {index,attributes:{position}}=mesh.geometry
    if(count!==1425)return
    for(let i=start;i<start+count;i++){
      const y=position.getY(index.getX(i))
      assert.ok(y>.767 && y<.791,'Only US liftgate lettering should be drawn')
    }
    badgeFaces+=count/3
  })
  assert.equal(badgeFaces,475)
  const archived=data.sections.filter(s=>s.id==='wheels'&&/_(rim|cover|tire)$/.test(s.key))
    .reduce((sum,s)=>sum+s.count,0)
  const assembly=teslaAero('juniper')
  const fitted=4*Object.values(assembly).reduce((sum,m)=>sum+m.geometry.index.count,0)
  for(const mesh of Object.values(assembly)){mesh.geometry.dispose();mesh.material.dispose()}
  assert.ok(fitted<archived)
  const buffers=batches.map(m=>m.geometry.index.array)
  const transform=new Matrix4(), point=new Vector3()
  // All three nose groups must keep the exported fascia pick key. Identify
  // the lip and intake independently by their fitted spans across the car.
  function groupAt(mesh,id){
    const key=mesh.userData.keys[id]
    if(key!=='nose'||mesh.userData.finish.userData.bodyPaint)return key
    const box=new Box3()
    mesh.getBoundingBoxAt(mesh.getGeometryIdAt(id),box)
    return box.max.z>.8?'noseLip':'noseIntake'
  }
  const travel=(section,amount,group=section.key)=>overviewOffset(group,new Vector3(...section.offset).multiplyScalar(.001))
    .multiplyScalar(separationFor(section,amount))
  const draw=(amount,mode='all',selected=null,highlight=false,context=false,xray=false)=>{
    car.draw({amount,mode,selected,highlight,context,xray},{yaw:38,pitch:20,zoom:1})
    camera.updateMatrixWorld()
    scene.updateMatrixWorld()
  }
  draw(0)
  const eye=new Vector3(...driverSeat('juniper')),visible=[]
  scene.traverseVisible(mesh=>{if(mesh.isMesh)visible.push(mesh)})
  for(const [x,key] of [[-1,'screenFront'],[1,'seatFrontL']]){
    const [hit]=new Raycaster(eye,new Vector3(x,0,0)).intersectObjects(visible,false)
    assert.equal(hit.object.userData.key??hit.object.userData.keys[hit.batchId],key)
    assert.ok(hit.distance>.1,key+' must clear the driver’s head')
  }
  // The procedural luggage trim adds two 5-by-5 quad returns and two floor
  // quads to the exported mesh. Check both damper towers and the charge loom.
  const liner=visible.find(m=>m.userData.finish==='cargoTrim')
  assert.equal(liner.userData.key,'cargo')
  const linerTriangles=2*5*5*2+4
  assert.equal(liner.geometry.index.count,linerTriangles*3)
  // Measured inner stamping, latch, stops and retainers share the hood
  // transform but use a different finish from the outer paint batch.
  const hoodLiner=visible.find(m=>m.userData.finish==='hoodTrim')
  const hoodTriangles=2700
  assert.equal(hoodLiner.userData.key,'hood')
  assert.equal(hoodLiner.geometry.index.count,hoodTriangles*3)
  const hoodBuffer=hoodLiner.geometry.index.array
  for(const [x,z,limit] of [[1.525,-.56,.876],[1.525,.56,.876],[2.067,.54,1.001],[1.075,.15,.414]]){
    const [hit]=new Raycaster(new Vector3(x,1.25,z),new Vector3(0,-1,0)).intersectObject(liner)
    assert.ok(hit?.point.y>limit,'Cargo liner must cover hardware at '+[x,z])
  }
  // The motor sensors, oil circuit and inverter terminals share the finish
  // of the coolant couplers. Check each attachment on its archived owner.
  // Detail is baked once per original section, preserving the wheel, door
  // and electrical pick keys across every separation and reassembly.
  const trimFaces={
    fl_caliper:304,fr_caliper:304,rl_caliper:304,rr_caliper:304,
    fl_cover:344,fr_cover:344,rl_cover:344,rr_cover:344,
    frontDoorL:372,frontDoorR:372,frontTouch:884,instrumentPanel:360,
    screenFront:552,seatFrontL:936,seatFrontR:936,undertray:1064,
    frunkBin:4016,front_inverter_lid:444,rear_inverter_lid:444,lowVoltage:696
  }
  const details=visible.filter(m=>m.userData.finish==='fittedTrim')
  assert.equal(details.length,Object.keys(trimFaces).length)
  assert.deepEqual(Object.fromEntries(details.map(m=>[m.userData.key,m.geometry.index.count/3])),trimFaces)
  assert.equal(new Set(details.map(m=>m.material)).size,1)
  const trimTriangles=Object.values(trimFaces).reduce((sum,n)=>sum+n,0)
  const trimBuffers=details.map(m=>m.geometry.index.array)
  const driveFaces={front_case:4184,rear_case:5268,front_inverter:660,rear_inverter:660}
  const hardware=visible.filter(m=>m.userData.finish==='coupling')
  const drive=hardware.filter(m=>Object.hasOwn(driveFaces,m.userData.key))
  assert.equal(drive.length,4)
  for(const [key,faces] of Object.entries(driveFaces)){
    assert.equal(drive.find(m=>m.userData.key===key)?.geometry.index.count,faces*3,key)
  }
  const driveTriangles=Object.values(driveFaces).reduce((sum,n)=>sum+n,0)
  const couplers=hardware.filter(m=>!Object.hasOwn(driveFaces,m.userData.key))
  assert.deepEqual(couplers.map(m=>m.userData.key).sort(),['packCooling','pcs'])
  // Two pairs, each port has four 16-sided cylinders and three clip bars.
  const couplingTriangles=4*(4*16*4+3*12)
  for(const amount of [0,.18,.23,.25,.5,1,0]){
    draw(amount)
    for(const [i,mesh] of details.entries())assert.equal(mesh.geometry.index.array,trimBuffers[i])
    let triangles=0
    for(const [i,m] of batches.entries()){
      assert.equal(m.geometry.index.array,buffers[i])
      assert.ok(buffers[i] instanceof Uint16Array)
      for(const [id,key] of m.userData.keys.entries()){
        const visible=!key.startsWith('shell_')||amount>.23
        assert.equal(m.getVisibleAt(id),visible,key)
        if(!visible)continue
        triangles+=m.getGeometryRangeAt(m.getGeometryIdAt(id)).count/3
        const section=data.sections.find(s=>s.key===key)
        point.setFromMatrixPosition(m.getMatrixAt(id,transform))
        assert.ok(point.distanceTo(travel(section,amount,groupAt(m,id)))<1e-5,key)
      }
    }
    let hydraulicCount=0
    scene.traverseVisible(m=>{
      if(!m.isMesh||m.isBatchedMesh)return
      if(m.userData.finish==='hydraulics')hydraulicCount++
      else triangles+=m.geometry.index.count/3
    })
    assert.equal(hydraulicCount,8)
    assert.equal(hoodLiner.geometry.index.array,hoodBuffer)
    const hidden=data.sections.filter(s=>s.key.startsWith('shell_') && amount<=.23)
    assert.equal(triangles,driveTriangles+couplingTriangles+linerTriangles+hoodTriangles+trimTriangles+(data.indices-archived+fitted-2667-hidden.reduce((n,s)=>n+s.count,0))/3)
  }
  // Use both opaque instances and transparent surfaces when checking
  // actual clearances. The rear lamp used to cut through the cargo liner.
  draw(1)
  function envelope(key){
    const result=new Box3(), box=new Box3()
    scene.traverseVisible(m=>{
      if(m.isBatchedMesh)m.userData.keys.forEach((_,id)=>{
        if(groupAt(m,id)!==key||!m.getVisibleAt(id))return
        m.getBoundingBoxAt(m.getGeometryIdAt(id),box)
        result.union(box.applyMatrix4(m.getMatrixAt(id,transform)).applyMatrix4(m.matrixWorld))
      })
      else if(m.userData.key===key)result.expandByObject(m,true)
    })
    assert.ok(!result.isEmpty(),key)
    return result
  }
  draw(0)
  for(const prefix of ['fl','fr','rl','rr']){
    const tire=envelope(prefix+'_tire'),rim=envelope(prefix+'_rim')
    const hub=envelope(prefix+'_hub').getCenter(new Vector3())
    const center=tire.getCenter(new Vector3())
    assert.ok(Math.abs(tire.min.y)<.0005 && Math.abs(tire.max.y-.7121)<.0005)
    assert.ok(Math.abs(tire.max.z-tire.min.z-.255)<.001)
    assert.ok(Math.abs(Math.abs(center.z)-.818)<.001)
    assert.ok(Math.hypot(center.x-hub.x,center.y-hub.y)<.0005)
    assert.ok(Math.abs(rim.max.x-rim.min.x-(.4826+.01))<.001)
    assert.ok(envelope(prefix+'_cover').intersectsBox(rim))
  }
  draw(1)
  const cargoTop=envelope('cargo').max.y
  assert.ok(envelope('rearBar').min.y>cargoTop+.08)
  assert.ok(envelope('deck').min.y>cargoTop+.05)
  assert.ok(envelope('screenRear').min.y>envelope('deck').max.y+.15)
  assert.ok(envelope('hood').max.x<envelope('screenFront').min.x-.2)
  assert.ok(envelope('hood').max.x<envelope('shell_cowl').min.x-.15)
  assert.ok(envelope('seatFrontL').max.y<envelope('sunroof').min.y-.15)
  for(const amount of [.235,.5,.75,1]){
    draw(amount)
    const face=envelope('nose'),intake=envelope('noseIntake'),bar=envelope('frontLightbar')
    assert.ok(envelope('noseCam').max.x<face.min.x-.11)
    assert.ok(envelope('noseLip').max.y<intake.min.y-.25)
    assert.ok(intake.max.y<face.min.y-.14)
    assert.ok(intake.max.x<envelope('front_beam').min.x-.2)
    assert.ok(envelope('front_beam').max.x<envelope('radiator').min.x-.08)
    for(const side of ['L','R']){
      const lamp=envelope('headlight'+side)
      assert.ok(lamp.min.y>face.max.y+.22 && lamp.max.y<bar.min.y-.24)
      assert.ok(lamp.min.x>face.min.x && lamp.max.x<face.max.x)
      assert.ok(Math.abs(lamp.getCenter(point).z)<face.max.z+.36)
    }
    assert.ok(envelope('windCamL').min.z>envelope('windCamR').max.z+.05)
    assert.ok(envelope('frunkBin').min.y>envelope('front_case').max.y+.05)
    assert.ok(envelope('packSeal').max.y<envelope('packCooling').min.y)
    for(const prefix of ['fl','fr','rl','rr']){
      const tire=envelope(prefix+'_tire'),rim=envelope(prefix+'_rim'),cover=envelope(prefix+'_cover')
      assert.ok(!tire.intersectsBox(rim) && !tire.intersectsBox(cover))
    }
  }
  for(const side of ['L','R']){
    assert.ok(!envelope('headlight'+side).intersectsBox(envelope('nose')))
    assert.ok(!envelope('rearLight'+side).intersectsBox(envelope('deck')))
    assert.ok(!envelope('frontDoor'+side).intersectsBox(envelope('rearDoor'+side)))
  }

  // Imported headlights use separate projector emitters and curved lenses.
  const panels=[]
  scene.traverse(m=>{if(m.userData.finish==='lens'&&/^headlight[LR]$/.test(m.userData.key))panels.push(m)})
  assert.deepEqual(panels.map(m=>m.userData.key).sort(),['headlightL','headlightR'])
  // A scope change can keep exactly the same slider value. Invalidate
  // both the batched projector and the unbatched glass in that case.
  const headlight=envelope('headlightL')
  draw(1,'body')
  const noseTravel=new Vector3(...data.sections.find(s=>s.key==='nose').offset).multiplyScalar(.001)
  for(const mesh of batches)mesh.userData.keys.forEach((key,id)=>{
    if(key!=='nose')return
    assert.ok(mesh.getVisibleAt(id))
    assert.ok(point.setFromMatrixPosition(mesh.getMatrixAt(id,transform)).distanceTo(noseTravel)<1e-5)
  })
  draw(1,'headlights')
  assert.ok(envelope('headlightL').max.x<headlight.min.x)
  draw(1)
  assert.ok(envelope('headlightL').equals(headlight))
  draw(0,'brakes')
  const hydraulics=[]
  scene.traverseVisible(m=>{if(m.userData.finish==='hydraulics')hydraulics.push(m)})
  assert.equal(hydraulics.length,8)
  draw(0,'brakeControls')
  assert.equal(hydraulics.filter(m=>m.parent.visible).length,4)
  draw(0,'switchgear')
  assert.ok(hydraulics.every(m=>!m.parent.visible))
  const shown=key=>batches.some(m=>m.userData.keys.includes(key)&&m.getVisibleAt(m.userData.keys.indexOf(key)))
  assert.ok(shown('mainContactors')&&shown('packHVC')&&shown('pyroDisconnect'))
  assert.ok(!shown('packTray')&&!shown('bayCover'))
  draw(.8,'switchgear')
  assert.ok(shown('bayCover'))
  draw(0,'wheelBrake')
  assert.ok(shown('fl_rotor')&&shown('fl_caliper'))
  assert.ok(!shown('fr_rotor')&&!shown('rl_rotor')&&!shown('rr_rotor'))
  assert.ok(hydraulics.every(m=>!m.parent.visible))
  draw(1,'headlights')
  for(const m of panels) {
    assert.ok(m.geometry.index.count>0 && m.material.transparent && m.parent.visible)
    const key=m.userData.key
    assert.ok(batches.some(b=>b.userData.keys.includes(key)&&b.userData.finish.emissive.getHex()>0))
    const offset=data.sections.find(s=>s.key===key).offset
    assert.ok(m.parent.position.clone().add(m.position).distanceTo(new Vector3(...offset).multiplyScalar(.001))<1e-5)
  }
  draw(0,'pack')
  assert.ok(panels.every(m=>!m.parent.visible))
  const part=car.pick(0,0)
  assert.ok(part?.key)
  const batch=batches.find(m=>m.userData.keys.includes(part.key))
  const id=batch.userData.keys.indexOf(part.key)
  const color=()=>{const c=new Color();batch.getColorAt(id,c);return c.getHex()}
  const initial=color()
  draw(.5,'pack',part)
  assert.equal(color(),initial)
  assert.equal(installedFinish(part.key).userData.inspected,true)
  draw(1,'all')
  assert.equal(color(),initial)
  const hood=batches.find(m=>m.userData.keys.includes('hood'))
  const paint=hood.material
  for(const mode of ['pack','wheels','headlights','taillights']) {
    draw(0,mode,null,true)
    assert.ok(hood.getVisibleAt(hood.userData.keys.indexOf('hood')))
    assert.ok(hood.material.transparent && !hood.material.depthWrite)
    if(mode==='pack') {
      assert.equal(color(),initial)
      assert.equal(installedFinish(part.key).userData.inspected,true)
      const index=batch.getGeometryIdAt(id)
      batch.getBoundingBoxAt(index,new Box3()).getCenter(point)
      point.applyMatrix4(batch.getMatrixAt(id,transform)).applyMatrix4(batch.matrixWorld).project(camera)
      const hit=car.pick(point.x,point.y)
      assert.ok(hit && data.sections.some(p=>p.key===hit.key && p.id==='pack'))
    }
  }
  draw(0)
  assert.equal(hood.material,paint)
  assert.equal(color(),initial)
  const rear=batches.find(m=>m.userData.keys.includes('rear_rotor'))
  const rotor=rear.userData.keys.indexOf('rear_rotor')
  const rotorFinish=()=>{const c=new Color();rear.getColorAt(rotor,c);return c.getHex()}
  const originalRotor=rotorFinish()
  const film=(time,follow,transparency)=>car.draw({time,film:true,follow,transparency},{yaw:0,pitch:0,zoom:1})
  // Multi-material batches share a single index buffer. Verify the
  // renderer draws each instance exactly once with the correct finish.
  function installedFinish(key) {
    const mesh=batches.find(m=>m.userData.keys.includes(key))
    const index=mesh.userData.keys.indexOf(key)
    assert.ok(mesh.getVisibleAt(index),key)
    if(!Array.isArray(mesh.material))return mesh.material
    const matches=mesh.material.filter(mat=>{
      if(!mat)return false
      mesh.onBeforeRender(null,null,camera,mesh.geometry,mat)
      const list=[{index}]
      mesh.customSort(list)
      return list.length
    })
    assert.equal(matches.length,1,key)
    return matches[0]
  }
  // Component inspection keeps the same bounds, hit targets and finishes
  // even when a mixed batch contains both a hidden lid and visible cells.
  draw(0,'pack')
  const isolated=camera.position.clone()
  draw(0,'pack',null,false,true)
  assert.ok(camera.position.equals(isolated))
  assert.equal(installedFinish('packLid').uniforms.fade,glassFade)
  assert.equal(installedFinish('cells').transparent,false)
  assert.equal(installedFinish('hood').uniforms.fade,glassFade)
  assert.ok(panels.every(m=>m.material.uniforms.fade===glassFade))
  assert.ok(batches.some(m=>m.sortObjects && m.userData.keys.includes(part.key)))
  const pair=batch.material
  for(const percent of [0,100,75]) {
    glassFade.set(percent)
    draw(0,'pack',null,false,true)
    assert.equal(car.pick(0,0)?.key,part.key)
    assert.equal(batch.material,pair)
  }
  draw(1,'pack',part,false,true)
  assert.equal(installedFinish('packLid').transparent,false)
  assert.equal(color(),initial)
  assert.equal(installedFinish(part.key).userData.inspected,true)
  const hoodIndex=hood.userData.keys.indexOf('hood')
  assert.ok(hood.getMatrixAt(hoodIndex,transform).equals(new Matrix4()))
  draw(0,'pack',null,true,true)
  assert.equal(installedFinish('packLid').uniforms.fade,glassFade)
  assert.equal(color(),initial)
  assert.equal(installedFinish(part.key).userData.inspected,true)
  draw(0,'rear',null,false,true,true)
  assert.equal(installedFinish('rear_rotor').transparent,false)
  assert.equal(installedFinish('cells').uniforms.fade,glassFade)
  // Picking one panel leaves the neighboring doors selectable and the
  // whole vehicle in its current pose, even at full separation.
  draw(0,'all',{key:'hood'},false,true)
  assert.equal(installedFinish('hood').userData.inspected,true)
  assert.equal(installedFinish('frontDoorL').uniforms.fade,glassFade)
  point.set(-.4,.85,.905).project(camera)
  assert.equal(car.pick(point.x,point.y)?.key,'frontDoorL')
  draw(1,'all')
  const separated=hood.getMatrixAt(hoodIndex,new Matrix4())
  draw(1,'all',{key:'frontDoorL'},false,true)
  assert.ok(hood.getMatrixAt(hoodIndex,transform).equals(separated))
  assert.equal(installedFinish('hood').uniforms.fade,glassFade)
  assert.equal(installedFinish('frontDoorL').transparent,false)
  draw(0,'pack')
  assert.ok(!hood.getVisibleAt(hoodIndex))
  assert.ok(batches.every(m=>m.material===m.userData.finish&&!m.sortObjects))
  // The painted panels and their separately batched window panes share
  // hinges. Every absolute seek must restore the exact closed pose.
  const poseAt=key=>{
    const mesh=batches.find(b=>b.userData.keys.includes(key))
    return mesh.getMatrixAt(mesh.userData.keys.indexOf(key),new Matrix4())
  }
  const windowPanes=[]
  scene.traverse(m=>{if(m.userData.hinge)windowPanes.push(m)})
  assert.equal(windowPanes.length,4)
  for(const amount of [1,.5,0,1]){
    draw(amount)
    for(const m of windowPanes){
      const section=data.sections.find(s=>s.key===m.userData.key)
      const base=travel(section,amount)
      const relative=new Vector3().setFromMatrixPosition(m.matrixWorld).sub(base)
      const direction=m.userData.hinge.startsWith('front')?-1:1
      if(!amount)assert.ok(relative.length()<1e-6)
      else {
        assert.ok(relative.x*direction>0 && relative.y>0 && Math.abs(relative.z)<1e-6)
        if(amount===1)assert.ok(relative.y>.4 && relative.x*direction>.2)
      }
    }
  }
  // Interactive controls share the documentary pivots, but each row moves
  // independently. Frame the actual opened panels, even on a narrow phone.
  assert.deepEqual(car.doorKeys,['front','rear','hatch','hood'])
  const orbit={yaw:38,pitch:20,zoom:1}
  const checkPanes=()=>{
    for(const pane of windowPanes){
      const hinge=poseAt(pane.userData.hinge)
      assert.ok(hinge.elements.every((v,i)=>Math.abs(v-pane.matrixWorld.elements[i])<1e-6))
    }
  }
  const inspectDoors=(doors,extra={})=>{
    car.draw({mode:'all',amount:0,doors,...extra},orbit)
    camera.updateMatrixWorld()
    scene.updateMatrixWorld()
    checkPanes()
  }
  const closed=new Matrix4()
  inspectDoors({front:.5})
  const midway=poseAt('frontDoorL')
  assert.ok(!midway.equals(closed) && poseAt('rearDoorL').equals(closed))
  assert.ok(poseAt('mirrorL').equals(midway))
  inspectDoors({rear:1})
  assert.ok(poseAt('frontDoorR').equals(closed) && !poseAt('rearDoorR').equals(closed))
  const all={front:1,rear:1,hatch:1,hood:1}
  inspectDoors(all)
  assert.ok(poseAt('sunroof').equals(closed))
  assert.ok(!poseAt('deck').equals(closed) && !poseAt('hood').equals(closed))
  assert.ok(poseAt('deck').equals(poseAt('rearBar')))
  assert.ok(poseAt('deck').equals(poseAt('rearCam')))
  for(const pane of windowPanes){
    const position=pane.geometry.attributes.position
    for(let i=0;i<position.count;i++){
      point.fromBufferAttribute(position,i).applyMatrix4(pane.matrixWorld).project(camera)
      assert.ok(Math.abs(point.x)<1 && Math.abs(point.y)<1)
    }
  }
  inspectDoors({front:.5})
  assert.ok(poseAt('frontDoorL').equals(midway))
  inspectDoors(all,{xray:true})
  assert.ok(poseAt('frontDoorL').equals(closed))
  inspectDoors(all)
  inspectDoors(null)
  for(const key of ['frontDoorL','rearDoorR','mirrorL','deck','rearBar','hood'])assert.ok(poseAt(key).equals(closed))
  film(9,true)
  scene.updateMatrixWorld()
  const shut=['sunroof','hood','deck','rearBar']
  for(const key of shut)assert.ok(poseAt(key).equals(closed),key)
  assert.ok(new Vector3(.12,.66,.82).applyMatrix4(poseAt('frontDoorL')).z>1.4)
  assert.ok(new Vector3(.98,.66,-.82).applyMatrix4(poseAt('rearDoorR')).z<-1.2)
  checkPanes()
  film(9,true,0)
  assert.ok(poseAt('frontDoorL').equals(closed))
  for(const time of [15,18,42,96,174,176,180]){
    film(time,true)
    scene.updateMatrixWorld()
    for(const key of [...shut,'frontDoorL','frontDoorR','rearDoorL','rearDoorR']){
      assert.ok(poseAt(key).equals(closed),key+' must be closed at '+time)
    }
    checkPanes()
  }
  for(const time of [0,8,180]){
    film(time,true)
    const exterior=camera.position.clone()
    assert.equal(hood.material,paint)
    film(time,true,75)
    assert.equal(hood.material.uniforms.fade,glassFade)
    assert.equal(installedFinish('cells').transparent,false)
    assert.equal(shadow.visible,false)
    assert.ok(camera.position.equals(exterior))
    film(time,true)
    assert.equal(hood.material,paint)
    assert.ok(shadow.visible)
  }
  film(16,true,0)
  assert.equal(hood.material,paint)
  film(16,true)
  assert.equal(hood.material.uniforms.fade,glassFade)
  // Seeking and toggling Follow must not reinstate an X-ray at manual zero.
  for(const time of [25,41,99,138,158,165]){
    film(time,true,0)
    assert.equal(installedFinish('hood'),paint)
    assert.ok(shadow.visible)
    const exterior=camera.position.clone()
    film(time,false,0)
    assert.ok(camera.position.equals(exterior))
    film(time,true,1)
    assert.equal(installedFinish('hood').uniforms.fade,glassFade)
    film(time,true,0)
    assert.equal(installedFinish('hood'),paint)
    film(time,true)
    assert.equal(installedFinish('hood').uniforms.fade,glassFade)
  }
  for(const time of [40,46,52]){
    film(time,true,100)
    camera.updateMatrixWorld()
    const tray=new Box3()
    for(const mesh of batches)mesh.userData.keys.forEach((key,i)=>{
      if(key!=='packTray')return
      const bounds=new Box3()
      mesh.getBoundingBoxAt(mesh.getGeometryIdAt(i),bounds)
      tray.union(bounds.applyMatrix4(mesh.getMatrixAt(i,transform)))
    })
    assert.ok(!tray.isEmpty())
    for(const x of [tray.min.x,tray.max.x])for(const y of [tray.min.y,tray.max.y])for(const z of [tray.min.z,tray.max.z]){
      point.set(x,y,z).project(camera)
      assert.ok(Math.max(Math.abs(point.x),Math.abs(point.y))<1,'Battery outside the frame at '+time)
    }
  }
  film(20,true)
  assert.equal(installedFinish('cells').transparent,false)
  film(25,true)
  assert.equal(installedFinish('cells').transparent,true)
  film(41,true)
  assert.equal(installedFinish('cells').transparent,false)
  assert.equal(installedFinish('rear_rotor').transparent,true)
  film(99,true)
  assert.equal(installedFinish('rear_rotor').transparent,false)
  assert.equal(installedFinish('rear_rotor').uniforms?.fade,undefined)
  assert.equal(hood.material.uniforms.fade,glassFade)
  for(const key of ['front_rotor','cells','fl_damper','packLid']){
    const material=installedFinish(key)
    assert.ok(material.transparent&&!material.depthWrite,key)
    assert.equal(material.uniforms.fade,glassFade)
  }
  assert.ok(hood.getVisibleAt(hood.userData.keys.indexOf('hood')) && hood.material.transparent)
  assert.ok(rear.getVisibleAt(rotor))
  assert.equal(rotorFinish(),originalRotor)
  const start=rear.getMatrixAt(rotor,new Matrix4())
  const writes=batches.map(mesh=>t.mock.method(mesh,'setMatrixAt'))
  const writeCount=()=>writes.reduce((total,write)=>total+write.mock.callCount(),0)
  film(99,true)
  assert.equal(writeCount(),0)
  film(99.5,true)
  assert.ok(writeCount()>0 && writeCount()<batches.reduce((n,m)=>n+m.userData.keys.length,0)/2)
  assert.equal(writes[batches.indexOf(hood)].mock.callCount(),0)
  assert.ok(!rear.getMatrixAt(rotor,transform).equals(start))
  film(99,false)
  assert.ok(hood.getVisibleAt(hood.userData.keys.indexOf('hood')) && hood.material.transparent)
  film(99,true)
  assert.ok(rear.getMatrixAt(rotor,transform).equals(start))
  draw(0)
  assert.equal(hood.material,paint)
  assert.ok(batches.every(m=>m.material===m.userData.finish&&!m.sortObjects))
  assert.ok(batches.every((m,i)=>m.geometry.index.array===buffers[i]))
})

test('short motion reacts to sustained slow frames and restores full High detail',()=>{
  const profile=renderProfile({mobile:true,iphone:true,dpr:3,shortSide:440},'High')
  const size=resolution(profile,true)
  const animate=dt=>size(440,550,dt,false,true,true,true)
  assert.equal(animate(0),3)
  assert.equal(animate(.05),3)
  assert.equal(animate(.016),3)
  assert.equal(animate(.05),3)
  assert.equal(animate(.05),2)
  assert.equal(animate(.016),2)
  assert.equal(size(440,550,0),3)
  assert.equal(animate(.016),3)
})

test('Juniper exterior clears the chassis first and every part completes its travel monotonically',()=>{
  const panels={key:'frontDoorL',id:'body'},frame={key:'packTray',id:'pack'}
  assert.ok(separationFor(panels,.2)>separationFor(frame,.2))
  const glass=separationFor({id:'body',key:'screenFront'},.5)
  assert.ok(glass>separationFor(frame,.5) && glass<separationFor(panels,.5))
  assert.ok(separationFor(panels,.5)<.9)
  for(const part of [panels,frame,{key:'undertray'},{key:'shell_cowl'},{key:'shell_roof_front'}]){
    let prior=0
    assert.equal(separationFor(part,0),0)
    for(let i=1;i<=100;i++){
      const position=separationFor(part,i/100)
      assert.ok(prior<=position&&position<=1)
      prior=position
    }
    assert.equal(prior,1)
  }
})
