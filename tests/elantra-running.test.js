import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,Ray,Vector3} from 'three'
import {performanceMotor} from '../src/cars/performanceMotor.js'
import {performanceChassis} from '../src/cars/performanceChassis.js'
import {directoryConfig} from '../src/directory/engineering.js'
import {articulation} from '../src/directory/suspension.js'
import {secondaryAngle} from '../src/directory/transaxle.js'
import {vehicles} from '../src/directory/vehicles.js'

const id='elantra',vehicle=vehicles[id]
const bounds=node=>new Box3().setFromObject(node,true)
function near(actual,expected,tolerance=.0005){
  assert.ok(Math.abs(actual-expected)<=tolerance,
    'Expected '+expected+' +/- '+tolerance+' m, got '+actual+' m')
}

test('2021 Elantra SE pairs the port-injected Atkinson four with a chain IVT',()=>{
  const c=directoryConfig(id)
  const {motor:m,running:r}=c
  assert.equal(c.drive,'fwd')
  assert.ok(m.transverse&&m.portOnly&&m.atkinson&&m.chain&&!m.turbos&&!m.launchGear)
  assert.equal(m.transmission,'cvt')
  assert.equal(m.finalDrive,4.892)
  near(m.finalDrive*m.wheelRate,1,1e-9)
  assert.deepEqual([vehicle.cc,m.bore,m.stroke,vehicle.hp,vehicle.torque],[1999,81,97,147,132])
  assert.deepEqual(m.firing,[1,3,4,2])
  assert.equal(vehicle.tire,'195/65R15')
  assert.deepEqual([r.spokes,r.rimWidth,r.wheelOffset,r.lugRadius],[5,6,.042,.05715])
  assert.equal(vehicle.year,2021)
  near(-c.front-c.axis,.895)
  near(c.rear-c.axis,1.06)
  const regular=directoryConfig('elantra',{...vehicle,trim:'SEL'})
  assert.notEqual(regular.design.rearSuspension,c.design.rearSuspension)
  assert.equal(regular.design.transmission,c.design.transmission)
  for(const name of Object.keys(vehicles)){
    if(name===id)continue
    const {design}=directoryConfig(name)
    for(const key of ['wheel','rearSuspension','plumbing','exhaust','brakes','cradle']){
      assert.notEqual(design[key],c.design[key],name+' '+key)
    }
  }
})

function assemble(tier){
  const scene=new Group(),config=directoryConfig(id)
  function part(name,system,offset){
    const group=new Group()
    group.name=name
    group.userData={system,offset}
    scene.add(group)
    return group
  }
  const args={part,id,config,profile:{tier}}
  const motor=performanceMotor(args)
  const drive=articulation(performanceChassis,args)
  motor(0,0,'all')
  drive(0,0,'all')
  scene.updateMatrixWorld(true)
  function get(name){
    const found=scene.children.find(p=>p.name===name)
    assert.ok(found?.children.length,name)
    return found
  }
  return {parts:scene.children,get,drive,motor}
}

// Measure both outer friction surfaces. The bell protrudes beyond them.
function checkDisc(mesh,center,radius,thickness){
  const p=new Vector3(),pos=mesh.geometry.attributes.position
  let outer=0,min=Infinity,max=-Infinity
  for(let i=0;i<pos.count;i++){
    p.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld).sub(center)
    const r=Math.hypot(p.x,p.y)
    outer=Math.max(outer,r)
    if(r<radius-.001)continue
    min=Math.min(min,p.z)
    max=Math.max(max,p.z)
  }
  near(outer,radius,.00001)
  near(max-min,thickness,.00001)
}

// A hose can pass under a duct while both bounding boxes overlap.
// Only report a clash when an edge actually crosses a triangular face.
function faces(part,region){
  const triangles=[]
  part.traverse(mesh=>{
    if(!mesh.isMesh)return
    const pos=mesh.geometry.attributes.position,index=mesh.geometry.index
    const point=i=>new Vector3().fromBufferAttribute(pos,index?index.getX(i):i).applyMatrix4(mesh.matrixWorld)
    for(let i=0;i<(index?.count??pos.count);i+=3){
      const v=[point(i),point(i+1),point(i+2)],box=new Box3().setFromPoints(v)
      if(region.intersectsBox(box))triangles.push({v,box})
    }
  })
  return triangles
}
function checkClear(a,b){
  const overlap=bounds(a).intersect(bounds(b))
  if(overlap.isEmpty())return
  const target=faces(b,overlap),ray=new Ray(),hit=new Vector3()
  function cuts(edge,face){
    for(let i=0;i<3;i++){
      ray.origin.copy(edge[i])
      ray.direction.subVectors(edge[(i+1)%3],ray.origin)
      const length=ray.direction.length()
      if(length<1e-6)continue
      ray.direction.normalize()
      if(ray.intersectTriangle(...face,false,hit)&&hit.distanceTo(ray.origin)<length-1e-6)return true
    }
    return false
  }
  for(const p of faces(a,overlap))for(const q of target){
    if(!p.box.intersectsBox(q.box))continue
    assert.ok(!cuts(p.v,q.v)&&!cuts(q.v,p.v),a.name+' intersects '+b.name)
  }
}

for(const tier of ['Low','High'])test(tier+' Elantra SE hardware clears the exhaust, spare, tank and rear beam',()=>{
  const {parts,get,drive,motor}=assemble(tier)
  for(const part of parts){
    const box=bounds(part)
    assert.ok(!box.isEmpty()&&[...box.min.toArray(),...box.max.toArray()].every(Number.isFinite),part.name)
    assert.ok(part.userData.offset.some(v=>v!==0),part.name)
  }
  near(Math.min(...parts.filter(p=>p.userData.system!=='wheels').map(p=>bounds(p).min.y)),.135,.0001)
  assert.equal(parts.filter(p=>/CV half shaft/.test(p.name)).length,2)
  assert.equal(parts.filter(p=>/Rear differential|multi-link|Rear anti-roll bar|propeller shaft/.test(p.name)).length,0)
  assert.equal(parts.filter(p=>/rear muffler/i.test(p.name)).length,1)
  assert.ok(get('Steel CVT link chain')&&get('Inline port injection rail'))
  const down=get('Downpipe and catalytic converter'),mid=get('Centre pipe and resonator')
  const rear=get('Rear muffler and concealed tailpipe'),tank=get('Moulded fuel tank and pump module')
  for(const [a,b] of [[get('Exhaust collector'),down],[down,mid],[mid,rear]]){
    assert.ok(bounds(a).intersectsBox(bounds(b)),a.name+' and '+b.name)
  }
  // Keep the tail turn inside the lower rear fascia in both profile and rear view.
  const tail=rear.children[0].geometry.attributes.position
  let lip=Infinity
  for(let i=0;i<tail.count;i++)if(tail.getX(i)>2.09)lip=Math.min(lip,tail.getY(i))
  assert.ok(lip>.29&&lip<.313)
  assert.ok(bounds(rear).max.x<2.18&&bounds(rear).max.z<-.37)
  const neck=get('Fuel filler neck and vapor return'),end=bounds(neck).max
  near(end.x,1.486+.031)
  near(end.y,.896+.031)
  near(end.z,.861)
  checkClear(neck,get('Reinforced underfloor side members'))
  const spare=get('Compact spare tire and hold-down'),tire=bounds(spare)
  near(tire.max.x-tire.min.x,.581)
  near(tire.max.y-tire.min.y,.125)
  const beam=get('Rear torsion beam and reinforcing flanges')
  for(const other of [get('Scissor jack and wheel wrench'),rear,beam,
    get('Floor braces and crossmembers'),get('Pressed spare wheel well')])checkClear(spare,other)
  for(const other of [tank,beam,get('Front suspension cradle and mounts'),get('Pressed spare wheel well')])checkClear(mid,other)
  for(const side of ['left','right']){
    const cable=get('Rear '+side+' parking brake cable')
    for(const other of [tank,mid,beam,get('Reinforced underfloor side members'),
      get('Left pressed floor pan and reinforcement'),get('Right pressed floor pan and reinforcement'),get('Rear '+side+' trailing-arm bracket and spring seat')])checkClear(cable,other)
  }
  const frontSub=get('Front suspension cradle and mounts')
  for(const name of ['I4 forged crankshaft','Baffled oil pan and drain plug','Continuously variable transaxle and bellhousing',
    'Front left CV half shaft and boots','Front right CV half shaft and boots','Downpipe and catalytic converter']){
    checkClear(frontSub,get(name))
  }
  const bar=get('Front anti-roll bar and links')
  checkClear(bar,down)
  checkClear(down,get('Engine splash shield and service hatch'))
  checkClear(get('Engine bay fuse and relay box'),get('Air cleaner and electronic throttle'))
  checkClear(get('12-volt stop-start battery and hold-down'),get('Air cleaner and electronic throttle'))
  checkClear(get('Coolant supply and return hoses'),get('Intake plenum and individual runners'))
  const pos=bar.children[0].geometry.attributes.position,radii=[]
  for(let i=0;i<pos.count;i++)if(Math.abs(pos.getZ(i)-.368)<1e-6)
    radii.push(Math.hypot(pos.getX(i)+1.015,pos.getY(i)-.248))
  near(Math.max(...radii),.011,1e-6)
  near(Math.min(...radii),.007,1e-6)
  for(const front of [true,false])for(const side of ['left','right']){
    const s=side==='left'?1:-1,label=(front?'Front ':'Rear ')+side+' '
    const wheel=get(label+'15-inch wheel and tire').children[0]
    const center=wheel.getWorldPosition(new Vector3())
    near(center.x,(front?-1:1)*1.36,1e-7)
    near(center.y,.31725,1e-7)
    near(center.z,s*(front?.7965:.802),1e-7)
    const tire=bounds(wheel.children[0])
    near(tire.min.y,0)
    near(tire.max.y,.6345)
    near(tire.max.z-tire.min.z,.195)
    const rim=wheel.children[1].geometry.attributes.position,lugs=new Set(),folds=new Set()
    for(let i=0;i<rim.count;i++){
      const x=rim.getX(i),y=rim.getY(i),z=rim.getZ(i),r=Math.hypot(x,y)
      if(Math.abs(r-.05715)<1e-6&&Math.abs(z-.0975)<1e-6)
        lugs.add(Math.round(Math.atan2(y,x)*100))
      if(Math.abs(r-.122)<1e-6&&Math.abs(z-.093)<1e-6)
        folds.add(Math.round(Math.atan2(y,x)*100))
    }
    assert.equal(lugs.size,5,'5 x 114.3 mm lug circle')
    assert.equal(folds.size,5,'five raised paddle ridges')
    const disc=get(label+(front?'ventilated':'solid')+' rotor').children[0]
    checkDisc(disc,center,front?.14:.131,front?.023:.010)
    const face=bounds(disc)
    near(s*((s>0?face.max.z:face.min.z)-center.z),.042,1e-6)
    drive(1,0,'all')
    near(disc.quaternion.z,Math.sin(secondaryAngle(1)/4.892/2),1e-8)
    drive(0,0,'all')
  }
  const spring=get('Rear left damper and coil spring').children[0]
  const arm=get('Rear left trailing arm and hub carrier').children[0]
  const pivot=new Vector3(1.36-.456,.31725-.01,.6515)
  drive(3,0,'suspension')
  arm.updateMatrix()
  near(pivot.clone().applyMatrix4(arm.matrix).distanceTo(pivot),0,1e-7)
  assert.ok(Math.abs(arm.quaternion.z)>.001)
  assert.ok(Math.abs(spring.scale.y-1)>.001)
  assert.ok(Math.abs(beam.children[0].morphTargetInfluences[0])>.001)
  drive(0,0,'all')
  near(spring.scale.y,1,1e-9)
  near(arm.quaternion.z,0,1e-9)
  near(beam.children[0].morphTargetInfluences[0],0,1e-9)
  const chain=get('Steel CVT link chain').getObjectByProperty('isInstancedMesh',true)
  motor(.75,0,'gearbox')
  const before=chain.instanceMatrix.array.slice()
  motor(3,0,'gearbox')
  assert.notDeepEqual(chain.instanceMatrix.array,before)
  motor(.75,0,'gearbox')
  assert.deepEqual(chain.instanceMatrix.array,before)
})
