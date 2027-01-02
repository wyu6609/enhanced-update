import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group,Matrix4,PerspectiveCamera,Scene} from 'three'
import {flow as crvFlow} from '../src/cars/hybridFlow.js'
import {camryPowerFlow} from '../src/cars/camryhybridMotor.js'
import {renderProfile} from '../src/renderQuality.js'
import {createGlassFade} from '../src/animation/transparency.js'
import {createPowertrain,rav4Road} from '../src/animation/powertrain.js'
import {makeExploded} from '../src/model/exploded.js'
import {prepareMechanics} from '../src/model/mechanics.js'
import {makeWheels} from '../src/pearlWheels.js'
import {rav4RoadPose} from '../src/animation/rav4RoadPose.js'
import {mechanismTime,startOperation} from '../src/operatingModes.js'

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b)
function operation(id,key,time){
  const op=startOperation(id,key)
  assert.ok(op,id+' '+key)
  op.time=time
  return op
}

test('CR-V and Camry traces reverse on recovery while the forward-drive route discharges the battery',t=>{
  const honda=new Group(),toyota=new Group()
  const flow=crvFlow(honda),camry=camryPowerFlow(toyota,{battery:[.805,.335,0]})
  t.after(()=>{flow.dispose();camry.dispose()})
  const hondaBead=honda.children[0].children[0]
  const camryBead=toyota.getObjectByName('Battery power flow')
  assert.ok(hondaBead.geometry.isSphereGeometry||hondaBead.geometry.type==='SphereGeometry')
  assert.equal(camryBead.geometry.type,'SphereGeometry')
  const point=new Matrix4()
  function camryX(mode,time){
    camry.show(mode,time)
    assert.ok(camryBead.visible&&camryBead.parent.visible)
    camryBead.getMatrixAt(0,point)
    return point.elements[12]
  }
  for(const key of ['ev','combined']){
    assert.ok(camryX(key,0)>.55)
    assert.ok(camryX(key,1)<0)
  }
  assert.ok(camryX('regen',0)<-1.38)
  assert.ok(camryX('regen',1.88)>.4)
  camry.show('brakes')
  assert.equal(camryBead.parent.visible,false)
  flow.show('ev',0)
  assert.ok(hondaBead.position.x>1.4)
  flow.show('ev',2.76)
  assert.ok(hondaBead.position.z>.75)
  flow.show('regen',0)
  assert.ok(hondaBead.position.z>.75)
  flow.show('regen',2.76)
  assert.ok(hondaBead.position.x>1.4)
  for(const mode of ['series','low','direct']){
    flow.show(mode,0)
    assert.ok(hondaBead.position.x<-1.5)
    flow.show(mode,2.76)
    assert.ok(hondaBead.position.z>.75)
  }
})

test('RAV4 operating states respect the power split in the same camera view',()=>{
  const {root,update}=createPowertrain()
  const angle=name=>root.getObjectByName(name).rotation.z
  const power=root.getObjectByName('Battery power flow')
  const rear=root.getObjectByName('Rear power flow')
  const point=new Matrix4()
  const draw=(mode,time)=>{
    const op=operation('rav4',mode,time)
    update('all',time,0,true,null,op)
    near(angle('Sun gear')*30+angle('Ring gear')*78,angle('Planet carrier')*108)
    near(angle('MG1 rotor'),angle('Sun gear'))
    near(angle('MG2 rotor'),angle('Traction pinion'))
    near(angle('Front differential'),rav4Road(op))
    near(angle('Front differential'),angle('Rear differential'))
    assert.equal(rear.visible,mode==='awd')
    assert.equal(power.visible,mode!=='brake')
    power.getMatrixAt(0,point)
    return point.elements[12]
  }
  const discharge=draw('ev',0)
  draw('ev',1)
  assert.ok(angle('MG1 rotor')<0&&angle('MG2 rotor')>0)
  near(angle('Crankshaft'),0)
  draw('assist',1)
  assert.ok(angle('Crankshaft')>0)
  draw('awd',0)
  rear.getMatrixAt(0,point)
  assert.ok(point.elements[12]<-1.3)
  draw('awd',2.61)
  rear.getMatrixAt(0,point)
  assert.ok(point.elements[12]>1.36)
  assert.ok(angle('Rear rotor')>0)
  const charging=draw('charge',0)
  assert.ok(charging<discharge)
  assert.ok(draw('charge',1.94)>.5)
  draw('charge',1)
  near(angle('MG2 rotor'),0)
  near(angle('Rear rotor'),0)
  near(angle('MG1 rotor'),angle('Crankshaft')*3.6)
  assert.ok(angle('MG1 rotor')>0)
  near(draw('regen',0),charging)
  assert.ok(draw('regen',1.94)>.5)
  draw('regen',1)
  const forward=angle('MG2 rotor')
  draw('regen',1.01)
  assert.ok(forward>0&&angle('MG2 rotor')>forward)
  draw('brake',1)
})

test('RAV4 ABS releases the left front circuit, keeps the wheel turning and restores finishes',t=>{
  const scene=new Group(),camera=new PerspectiveCamera(18,1.5)
  const model=makeExploded([],makeWheels(),null,null,null,[],{prepared:prepareMechanics()})
  const road=rav4RoadPose(model.root,scene)
  t.after(()=>{road.dispose();model.dispose()})
  const state={mode:'all',amount:0,xray:true}
  model.frame(camera,.7,.3,1,state)
  const groups=model.root.children
  const get=name=>groups.find(m=>m.userData.ranges[0].name===name)
  const line=get('Brake line and flex hose - front left')
  const other=get('Brake line and flex hose - front right')
  const calipers=groups.filter(m=>m.name==='brakes'&&m.userData.ranges.some(p=>p.name==='Caliper'))
  assert.equal(calipers.length,4)
  const wheel=groups.find(m=>m.name==='wheels')
  const original=wheel.matrix.clone(),finish=line.material
  road.update({...state,operation:operation('rav4','abs',1.2)})
  const markers=scene.getObjectByName('Circuit indicators').geometry.drawRange
  assert.equal(markers.count,16,'four circuits during release')
  road.reset()
  road.update({...state,operation:operation('rav4','abs',1.6)})
  assert.ok(line.material.opacity<other.material.opacity)
  assert.equal(calipers.filter(m=>m.material[1]===line.material).length,1)
  assert.equal(markers.count,12,'the left front is isolated during hold')
  assert.ok(!wheel.matrix.equals(original))
  road.reset()
  assert.equal(line.material,finish)
  assert.ok(wheel.matrix.equals(original))
  road.update({...state,operation:operation('rav4','abs',2.1)})
  assert.equal(markers.count,16,'all circuits on reapplication')
  road.reset()
  road.update({...state,operation:operation('rav4','charge',1.6)})
  assert.ok(wheel.matrix.equals(original))
  assert.ok(!scene.getObjectByName('Circuit indicators').visible)
})

async function fixture(t,id){
  const previous=globalThis.requestAnimationFrame
  globalThis.requestAnimationFrame=fn=>queueMicrotask(fn)
  t.after(()=>{if(previous)globalThis.requestAnimationFrame=previous
    else delete globalThis.requestAnimationFrame})
  const {loadCar}=await import('../src/'+id+'.js')
  const scene=new Group(),camera=new PerspectiveCamera(18,1.5)
  new Scene().add(scene)
  const renderer={domElement:{clientWidth:810,clientHeight:540}}
  const car=await loadCar({scene,camera,renderer,grid:{},shadow:{},progress(){},glassFade:createGlassFade(),
    profile:renderProfile({dpr:1,cores:4,memory:4},'Low')})
  t.after(()=>car.dispose())
  function draw(key,time=.19){
    const op=operation(id,key,time)
    car.draw({mode:'all',amount:0,xray:true,operation:op,engineTime:mechanismTime(op)},{yaw:38,pitch:17,zoom:1})
    scene.updateMatrixWorld(true)
  }
  const part=re=>{
    const g=scene.children.find(m=>re.test(m.name))
    assert.ok(g,id+' '+String(re))
    return g
  }
  return {scene,draw,part,local:re=>part(re).children[0]}
}

test('CR-V lock-up selects one pack, aligns its discs and changes the wheel ratio',async t=>{
  const {draw,local}=await fixture(t,'crv')
  const crank=local(/forged crankshaft/)
  const gearbox=local(/Front differential and output stubs/).children[0]
  const high=local(/High-speed lock-up clutch/),low=local(/Low-speed lock-up clutch/)
  const wheel=local(/Front left Sport Touring wheel/)
  draw('low',0)
  const rest=wheel.quaternion.clone()
  for(const [mode,ratio] of [['high',.708],['low',1.409],['high',.708]]){
    draw(mode)
    const expected=crank.rotation.z/ratio/4.438
    near(gearbox.rotation.z,expected)
    near(wheel.quaternion.angleTo(rest),expected)
    const [coupled,free]=mode==='low'?[low,high]:[high,low]
    near(coupled.children[0].rotation.z,0)
    assert.ok(Math.abs(free.children[0].rotation.z)>.1)
    near(coupled.children[1].position.z,mode==='low'?325.5:266.5)
  }
  for(const key of ['ev','series','regen','brake']){
    draw(key)
    assert.equal(crank.rotation.z!==0,key==='series')
    assert.ok(gearbox.rotation.z>0)
    for(const pack of [low,high])assert.ok(Math.abs(pack.children[0].rotation.z)>.01)
  }
})

for(const id of ['camryhybrid','sienna','nx350h','ls500h','sonatahybrid','g90','4runner','rs7r'])
  test(id+' installed powertrain responds to propulsion, overrun and brake selection',async t=>{
    const {scene,draw,part,local}=await fixture(t,id)
    const mild=id==='rs7r'
    const crank=local(/forged crankshaft/)
    const gas=scene.getObjectByName('Cylinder 1 charge')
    if(id==='g90'){
      draw('charge',0)
      const rotor=local(/^Traction motor rotor$/).children[0]
      const indicators=scene.getObjectByName('Circuit indicators')
      const points=indicators.geometry.attributes.position
      const socket=part(/Left front AC charging socket/).userData.chargePath.at(-1)
      near(points.getX(0),socket[0])
      near(points.getZ(0),socket[2])
      draw('charge',1.58)
      assert.ok(points.getZ(0)<-.27,'charge must travel from fender to battery terminal')
      assert.ok(indicators.visible)
      near(rotor.rotation.z,0)
      near(crank.rotation.z,0)
      assert.equal(scene.getObjectByName('Energy pulse').visible,false)
    }
    if(!mild){
      draw('ev')
      near(crank.rotation.z,0)
      assert.equal(gas.visible,false)
    }
    draw(id==='rs7r'?'cruise':'assist')
    assert.ok(crank.rotation.z>0&&gas.visible)
    if(id==='4runner'){
      const [hub,drum]=part(/K0 engine disconnect/).children
      near(hub.rotation.x,drum.rotation.x)
    }
    if(id==='sienna'||id==='nx350h'){
      const line=part(/E-Four rear motor phase cables/)
      assert.ok(line.userData.rearMotorPath)
      draw('awd')
      assert.ok(scene.getObjectByName('Circuit indicators').visible)
    }
    draw('regen')
    assert.equal(gas.visible,false)
    assert.equal(crank.rotation.z>0,mild)
    if(id==='4runner'){
      const [hub,drum]=part(/K0 engine disconnect/).children
      near(hub.rotation.x,0)
      assert.ok(drum.rotation.x>0)
      near(local(/Torque converter and lock-up/).rotation.z,drum.rotation.x)
    }
    if(id==='sienna'||id==='nx350h'||id==='camryhybrid'){
      near(local(/MG1 sun gear/).rotation.z*22,-local(/^Ring gear and power split/).rotation.z*62)
    }
    const pulse=scene.getObjectByName('Energy pulse')
    if(id!=='4runner'&&id!=='camryhybrid')assert.ok(pulse?.visible)
    draw('brake')
    assert.equal(gas.visible,false)
    if(pulse)assert.equal(pulse.visible,false)
  })
