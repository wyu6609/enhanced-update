import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,Ray,Vector3} from 'three'
import {performanceMotor} from '../src/cars/performanceMotor.js'
import {performanceChassis} from '../src/cars/performanceChassis.js'
import {directoryConfig} from '../src/directory/engineering.js'
import {articulation} from '../src/directory/suspension.js'
import {secondaryAngle} from '../src/directory/transaxle.js'
import {exterior} from '../src/directory/exterior.js'
import {vehicles} from '../src/directory/vehicles.js'

const id='civic',vehicle=vehicles[id],inch=.0254
const bounds=node=>new Box3().setFromObject(node,true)
function near(actual,expected,tolerance=.0005){
  assert.ok(Math.abs(actual-expected)<=tolerance,
    'Expected '+expected+' +/- '+tolerance+' m, got '+actual+' m')
}

test('2024 FE2 uses the US LX 2.0 port-injected engine, M-CVT and 3.941 final drive',()=>{
  const c=directoryConfig(id)
  const {motor,running}=c
  assert.equal(vehicle.clearance,null)
  near(c.clearance,.134,1e-9)
  near(c.floor,.259,1e-9)
  near(c.axis,107.7*inch/2,1e-9)
  near(c.front,-2.336225,.00001)
  near(c.rear,2.337375,.00001)
  assert.equal(c.drive,'fwd')
  assert.equal(motor.layout,'I4')
  assert.ok(motor.portOnly&&motor.frontExhaust&&motor.transverse)
  assert.equal(motor.turbos,0)
  assert.equal(motor.transmission,'cvt')
  assert.equal(motor.finalDrive,3.941)
  near(motor.wheelRate*motor.finalDrive,1,1e-9)
  assert.equal(vehicle.tire,'215/55R16')
  near(c.tire,8*inch+.215*.55,1e-9)
  assert.equal(running.lugs,5)
  near(running.lugRadius,.05715,1e-8)
  near(running.wheelOffset,.045,1e-8)
  assert.equal(running.tips,1)
  assert.ok(!directoryConfig('accord').motor.portOnly)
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
  exterior({...args,vehicle})
  motor(0,0,'all')
  drive(0,0,'all')
  scene.updateMatrixWorld(true)
  function get(name){
    const found=scene.children.find(p=>p.name===name)
    assert.ok(found?.children.length,name)
    return found
  }
  return {parts:scene.children,get,drive}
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

for(const tier of ['Low','High'])test(tier+' Civic LX engine, underbody, brakes, concealed exhaust and stowed spare',()=>{
  const {parts,get,drive}=assemble(tier)
  const fixed=parts.filter(p=>p.userData.system!=='wheels')
  for(const p of parts){
    const b=bounds(p)
    assert.ok(!b.isEmpty()&&[...b.min.toArray(),...b.max.toArray()].every(Number.isFinite),p.name)
  }
  // The ground clearance is a whole-millimetre estimate; allow sub-mm rounding.
  near(Math.min(...fixed.map(p=>bounds(p).min.y)),.134,.001)
  const bar=get('Front anti-roll bar and links')
  const down=get('Downpipe and catalytic converter'),mid=get('Centre pipe and resonator')
  const rear=get('Rear silencer and tailpipe'),tip=get('Exhaust outlet trim')
  const spare=get('Compact spare tire and hold-down'),tire=bounds(spare)
  near(tire.max.x-tire.min.x,16*inch+.125*1.6)
  near(tire.max.y-tire.min.y,.125)
  const jack=get('Scissor jack and wheel wrench')
  assert.ok(tire.max.y<.433&&bounds(jack).max.y<.433)
  checkClear(spare,jack)
  checkClear(spare,rear)
  checkClear(spare,get('Rear anti-roll bar and links'))
  checkClear(spare,get('Floor braces and crossmembers'))
  near(bounds(mid).min.y,.134,.0001)
  assert.ok(bounds(down).min.z>-.073&&bounds(down).max.z<.073)
  assert.equal(parts.filter(p=>p.name.includes('Rear silencer')).length,1)
  assert.equal(parts.filter(p=>p.name.includes('Exhaust outlet')).length,1)
  const lip=bounds(tip)
  assert.ok(lip.max.x<2.19&&lip.min.y>.221&&lip.max.y<.36&&lip.max.z<-.51)
  for(const [a,b] of [[get('Exhaust collector'),down],[down,mid],[mid,rear],[rear,tip]]){
    assert.ok(bounds(a).intersectsBox(bounds(b)),a.name+' and '+b.name)
  }
  const motor=get('I4 forged crankshaft')
  assert.ok(bounds(get('Exhaust collector')).max.x<bounds(motor).min.x)
  assert.ok(bounds(get('Inline intake camshaft and phaser')).getCenter(new Vector3()).x>
    bounds(get('Inline exhaust camshaft and phaser')).getCenter(new Vector3()).x)
  assert.ok(!parts.some(p=>p.name.includes('Turbocharger')))
  const battery=get('12-volt battery and hold-down bracket')
  checkClear(battery,get('Front left suspension tower and top mount'))
  checkClear(battery,get('Air cleaner and electronic throttle'))
  checkClear(get('Coolant supply and return hoses'),get('Exhaust collector'))
  checkClear(bar,motor)
  checkClear(bar,get('Continuously variable transaxle and bellhousing'))
  checkClear(bar,down)
  checkClear(down,get('Front suspension cradle and mounts'))
  checkClear(mid,get('Rear suspension cradle and mounts'))
  const tank=get('Saddle fuel tank, pump and straps')
  assert.ok(bounds(tank).max.y<.366&&bounds(tank).min.y>.134)
  checkClear(mid,tank)
  checkClear(tank,get('Cabin carpet and rear shelf'))
  checkClear(down,get('Engine splash shield'))
  checkClear(tip,get('Rear bumper and diffuser'))
  checkClear(spare,get('Trunk carpet and parcel shelf'))
  checkClear(jack,get('Trunk carpet and parcel shelf'))
  for(const seat of parts.filter(p=>p.name.startsWith('Row 2 seat ')))checkClear(tank,seat)
  checkClear(tank,get('Left pressed floor pan and reinforcement'))
  checkClear(tank,get('Right pressed floor pan and reinforcement'))
  checkClear(get('Exhaust collector'),get('Floor braces and crossmembers'))
  checkClear(get('Radiator and pressure cap'),get('Reinforced underfloor side members'))
  // Probe the machined ends of the straight centre sections.
  for(const [name,x,y,outer,inner] of [
    ['Front',-1.36779-.373,.286,.01325,.00875],
    ['Rear',1.36779+.256,.36245,.0085,0],
  ]){
    const pos=get(name+' anti-roll bar and links').children[0].geometry.attributes.position
    const radii=[]
    for(let i=0;i<pos.count;i++)if(Math.abs(pos.getZ(i)-.35)<1e-6)
      radii.push(Math.hypot(pos.getX(i)-x,pos.getY(i)-y))
    near(Math.max(...radii),outer,1e-6)
    near(Math.min(...radii),inner,1e-6)
  }
  for(const front of [true,false])for(const side of ['left','right']){
    const sign=side==='left'?1:-1,label=(front?'Front ':'Rear ')+side+' '
    const wheel=get(label+'16-inch wheel and tire').children[0]
    const center=wheel.getWorldPosition(new Vector3())
    near(center.x,(front?-1:1)*107.7*inch/2,1e-7)
    near(center.y,.32145,1e-7)
    near(center.z,sign*(front?60.9:62)*inch/2,1e-7)
    const box=bounds(wheel.children[0])
    near(box.min.y,0)
    near(box.max.y,.6429)
    near(box.max.z-box.min.z,.215)
    const disc=get(label+(front?'ventilated':'solid')+' rotor').children[0]
    checkDisc(disc,center,(front?11.1:10.2)*inch/2,front?.023:.009)
    drive(1,0,'all')
    near(disc.quaternion.z,Math.sin(secondaryAngle(1)/3.941/2),1e-8)
    drive(0,0,'all')
  }
})
