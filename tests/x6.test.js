import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,Triangle,Vector3,Raycaster} from 'three'
import data from '../src/cars/x6.json' with {type:'json'}
import {design} from '../src/cars/x6Design.js'
import {performanceBody} from '../src/cars/performanceBody.js'
import {performanceChassis} from '../src/cars/performanceChassis.js'
import {performanceMotor} from '../src/cars/performanceMotor.js'

const config={...data,design}
const bounds=node=>new Box3().setFromObject(node,true)
const near=(actual,expected,tolerance=1e-5)=>assert.ok(Math.abs(actual-expected)<=tolerance,
  'expected '+expected+' +/- '+tolerance+', got '+actual)

function assemble(tier){
  const scene=new Group(),parts=new Map()
  function part(name,system,offset){
    const node=new Group()
    node.name=name
    node.userData={system,offset}
    parts.set(name,node)
    scene.add(node)
    return node
  }
  const args={profile:{tier},part,id:'x6',config}
  performanceBody(args)
  const wheels=performanceChassis(args),motor=performanceMotor(args)
  const pose=(time,phase,spread=0)=>{
    for(const part of scene.children)part.position.fromArray(part.userData.offset).multiplyScalar(spread)
    motor(time,spread,phase)
    wheels(time,spread)
    scene.updateMatrixWorld(true)
  }
  pose(0,'all')
  return {scene,parts,pose}
}

// F96 X6 M Competition, staggered factory 818M fitment.
test('F96 M Competition dimensions, US 818M tyre fit and intended driveline',()=>{
  const inch=.0254
  near(config.rear-config.front,4.960)
  near(-config.front-config.axis,.894)
  near(config.rear-config.axis,1.091)
  near(config.width,2.004)
  near(config.height,1.700)
  near(config.axis*2,2.975)
  near(config.trackFront*2,1.69926)
  near(config.trackRear*2,1.6891)
  near(config.running.width,.295)
  near(config.running.widthRear,.315)
  assert.equal(config.running.rim,21)
  assert.equal(config.running.rimRear,22)
  assert.equal(config.running.style,'818M')
  assert.equal(config.running.rimWidth,10.5)
  assert.equal(config.running.rimWidthRear,11.5)
  near(config.tire,10.5*inch+.295*.35)
  near(config.tireRear,11*inch+.315*.30)
  assert.equal(config.running.rearSteer,undefined)
  assert.equal(config.motor.electric,undefined)
  assert.equal(config.motor.engine,'S63B44T4')
  assert.equal(config.motor.gears,8)
  near(config.motor.finalDrive,3.15)
})

function checkEnvelope(scene,parts){
  const shell=new Box3()
  let lowest=Infinity,part
  for(const node of scene.children){
    const {system}=node.userData
    // The ventilated discs sit inside the wheel barrels and rotate with
    // the hubs. Measure unladen clearance on the fixed underbody.
    if(system==='wheels'||(system==='brakes'&&node.name.endsWith(' ventilated rotor')))continue
    const box=bounds(node)
    if(box.min.y<lowest){lowest=box.min.y;part=node}
    if(system==='body'&&!node.name.endsWith(' mirror'))shell.union(box)
  }
  assert.ok(Math.abs(lowest-.21336)<.001,
    part?.name+' ground clearance '+(lowest*1000).toFixed(2)+' mm')
  near(shell.max.x-shell.min.x,4.960,.001)
  near(shell.max.z-shell.min.z,2.004,.001)
  near(shell.max.z,1.002,.001)
  near(shell.min.z,-1.002,.001)
  near(shell.max.y,1.700,.001)
  const left=bounds(parts.get('Driver mirror')),right=bounds(parts.get('Passenger mirror'))
  near(left.max.z-right.min.z,2.212,.001)
  return shell
}

// Cast from the axle to the liner, then back to the outside of the tread.
// Check the crown and both shoulders of each wheel opening at both LODs.
function checkArch(arch,hub,tire){
  for(const angle of [-Math.PI/4,0,Math.PI/4]){
    const direction=new Vector3(Math.sin(angle),Math.cos(angle),0)
    const liner=new Raycaster(hub,direction).intersectObject(arch,true)[0]
    assert.ok(liner,arch.name+' missing liner')
    const tread=new Raycaster(liner.point,direction.negate()).intersectObject(tire,true)[0]
    const gap=tread?.distance
    assert.ok(gap>.036&&gap<.100,arch.name+' gap '+gap+' at '+angle)
  }
}

// Each trim is one merged mesh. Split the two lips at the estimated pair
// centre from the rear drawing. Include the rolled edge 5 mm behind the face.
function checkOutlets(parts){
  for(const [side,sign] of [['Left',1],['Right',-1]]){
    const trim=parts.get(side+' Exhaust outlet trim')
    const end=bounds(trim).max.x
    const inner=new Box3(),outer=new Box3(),p=new Vector3()
    trim.traverse(mesh=>{
      if(!mesh.isMesh)return
      const positions=mesh.geometry.attributes.position
      for(let i=0;i<positions.count;i++){
        p.fromBufferAttribute(positions,i).applyMatrix4(mesh.matrixWorld)
        if(p.x<end-.010)continue
        const lip=sign*p.z<.6815?inner:outer
        lip.expandByPoint(p)
      }
    })
    for(const [lip,offset] of [[inner,.623],[outer,.740]]){
      assert.ok(!lip.isEmpty(),trim.name+' missing outlet')
      const centre=lip.getCenter(new Vector3())
      near(lip.max.x,2.506,.002)
      near(lip.max.y-lip.min.y,.072,.002)
      near(centre.y,.444,.002)
      near(centre.z,sign*offset,.002)
    }
  }
}

for(const tier of ['Low','High'])test('X6 '+tier+' fit, lamps, cabin and motor animation',()=>{
  const {scene,parts,pose}=assemble(tier)
  const find=pattern=>[...parts.values()].filter(p=>pattern.test(p.name))
  const envelope=bounds(scene)
  near(envelope.max.z,1.106,.003)
  near(envelope.min.z,-1.106,.003)
  near(envelope.max.z-envelope.min.z,2.212,.001)
  near(envelope.max.y,1.700,.001)
  near(envelope.min.x,-2.3815,.001)
  near(envelope.max.x,2.5785,.001)
  const shell=checkEnvelope(scene,parts)
  checkOutlets(parts)
  assert.equal(find(/LED headlamp$/).length,2)
  assert.equal(find(/rear lamp$/).length,2)
  assert.equal(find(/ seat$/).length,5)
  for(const label of ['M leather steering wheel and column','Accelerator pedal','Brake pedal',
    'iDrive 7 centre display and navigation','Head-up display projector and speed indication']){
    assert.equal(parts.get(label)?.userData.system,'cab',label)
  }
  assert.ok(!parts.has('Integral Active Steering rear actuator'))
  assert.ok(find(/^Active M Differential /).length)
  const wheels=find(/(?:21|22)-inch wheel and tire$/)
  assert.equal(wheels.length,4)
  const stations=new Set()
  for(const wheel of wheels){
    const hub=wheel.children[0],tire=hub.children[0]
    const center=hub.getWorldPosition(new Vector3())
    const front=center.x<0,side=center.z>0?'Driver':'Passenger'
    const arch=side+(front?' front':' rear')+' wheel arch'
    stations.add(arch)
    near(Math.abs(center.x)*2,2.975)
    near(Math.abs(center.z)*2,front?1.69926:1.6891)
    near(center.y,front?config.tire:config.tireRear)
    if(front)near(center.x-shell.min.x,.894,.001)
    else near(shell.max.x-center.x,1.091,.001)
    const box=bounds(tire)
    near(box.min.y,0,.001)
    near(box.max.z-box.min.z,front?.295:.315,.001)
    checkArch(parts.get(arch),center,tire)
  }
  assert.equal(stations.size,4)
  for(const node of find(/front fender breather|wheel arch$/)){
    const x=node.name.includes('rear')?config.axis:-config.axis
    let minimum=Infinity
    const vertex=new Vector3()
    node.traverse(obj=>{
      if(!obj.isMesh)return
      const p=obj.geometry.attributes.position
      for(let i=0;i<p.count;i++){
        vertex.fromBufferAttribute(p,i).applyMatrix4(obj.matrixWorld)
        if(Math.abs(vertex.z)<(x<0?config.trackFront-.295/2:config.trackRear-.315/2))continue
        minimum=Math.min(minimum,Math.hypot(vertex.x-x,vertex.y-(x<0?config.tire:config.tireRear)))
      }
    })
    assert.ok(Number.isFinite(minimum)&&minimum>(x<0?config.tire:config.tireRear)+.036,node.name+' '+minimum)
  }
  assert.ok(!parts.has('48 V battery enclosure'))
  assert.equal(find(/starter-generator rotor|48 V battery/i).length,0)
  assert.equal(find(/^Planetary gearset/).length,4)
  assert.ok(parts.has('Torque converter impeller'))
  const props=find(/piston and rings$/)
  assert.equal(props.length,8)
  assert.equal(find(/Turbine, shaft and compressor$/).length,2)
  const crank=parts.get('V8 forged crankshaft').children[0]
  const start=crank.quaternion.clone()
  pose(.42,'engine')
  assert.ok(crank.quaternion.angleTo(start)>.01)
  assert.equal(scene.getObjectsByProperty('name','Energy pulse').length,0)
  pose(1.32,'all',1)
  scene.traverse(node=>{
    assert.ok(node.matrixWorld.elements.every(Number.isFinite),node.name)
    if(!node.isMesh)return
    const geo=node.geometry
    assert.ok(geo.attributes.position.array.every(Number.isFinite),node.name)
  })
})
