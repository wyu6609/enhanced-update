import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,Ray,Raycaster,Vector3} from 'three'
import {performanceMotor} from '../src/cars/performanceMotor.js'
import {performanceChassis} from '../src/cars/performanceChassis.js'
import {directoryConfig} from '../src/directory/engineering.js'
import {articulation} from '../src/directory/suspension.js'
import {secondaryAngle} from '../src/directory/transaxle.js'
import {vehicles} from '../src/directory/vehicles.js'

const id='accord',vehicle=vehicles[id],inch=.0254
const bounds=node=>new Box3().setFromObject(node,true)
function near(actual,expected,tolerance=.0005){
  assert.ok(Math.abs(actual-expected)<=tolerance,
    'Expected '+expected+' +/- '+tolerance+' m, got '+actual+' m')
}

test('US Accord EX-L uses Honda 1.5T M-CVT, FWD and Blade Silver 17x7.5J package',()=>{
  const {motor,running:r,drive,axis,front,rear,tire,clearance}=directoryConfig(id)
  near(axis,111.4*inch/2,1e-9)
  near(front,-2.386,.00001)
  near(rear,2.59494,.00001)
  near(clearance,5.3*inch,1e-9)
  assert.equal(drive,'fwd')
  assert.equal(motor.layout,'I4')
  assert.ok(motor.transverse&&motor.turbos===1&&motor.frontExhaust)
  assert.equal(motor.transmission,'cvt')
  assert.equal(motor.finalDrive,5.363)
  near(motor.finalDrive*motor.wheelRate,1,1e-9)
  assert.equal(vehicle.tire,'225/50R17')
  near(tire,8.5*inch+.225*.5,1e-9)
  assert.equal(r.lugs,5)
  near(r.lugRadius,.05715,1e-8)
  near(r.wheelOffset,.045,1e-8)
  assert.equal(r.tips,2)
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

// Count the separate blades on a circle between the hub and the lip.
function checkSpokes(mesh,center){
  const samples=Array.from({length:180},(_,i)=>{
    const a=i*Math.PI/90
    const p=center.clone().add(new Vector3(.16*Math.cos(a),.16*Math.sin(a),.16))
    return new Raycaster(p,new Vector3(0,0,-1)).intersectObject(mesh).length>0
  })
  assert.equal(samples.filter((hit,i)=>hit&&!samples.at(i-1)).length,10)
}

for(const tier of ['Low','High'])test(tier+' EX-L wheel stations, brakes, cooling pack and hidden silencers fit the car',()=>{
  const {parts,get,drive}=assemble(tier)
  const bar=get('Front anti-roll bar and links')
  const down=get('Downpipe and catalytic converter'),mid=get('Centre pipe and resonator')
  const spare=get('Compact spare tire and hold-down'),tire=bounds(spare)
  near(tire.max.x-tire.min.x,16*inch+.135*1.8)
  near(tire.max.y-tire.min.y,.135)
  assert.ok(tire.max.y<.413)
  const motor=get('I4 forged crankshaft'),turbo=get('Turbocharger housings')
  assert.ok(bounds(turbo).max.x<bounds(motor).min.x)
  assert.ok(bounds(get('Inline intake camshaft and phaser')).getCenter(new Vector3()).x>
    bounds(get('Inline exhaust camshaft and phaser')).getCenter(new Vector3()).x)
  // Both stabilizers have a straight central segment, with the drop
  // links attached further out. Honda lists the front tube wall separately.
  for(const [name,x,y,outer,inner] of [
    ['Front',-1.41478-.365,.298,.0135,.009],
    ['Rear',1.41478+.259,.3684,.008,0],
  ]){
    const pos=get(name+' anti-roll bar and links').children[0].geometry.attributes.position
    const radii=[]
    for(let i=0;i<pos.count;i++)if(Math.abs(pos.getZ(i)-.36)<1e-6){
      radii.push(Math.hypot(pos.getX(i)-x,pos.getY(i)-y))
    }
    near(Math.max(...radii),outer,1e-6)
    near(Math.min(...radii),inner,1e-6)
  }
  checkClear(get('Exhaust collector'),get('Turbine, shaft and compressor'))
  checkClear(bar,motor)
  checkClear(bar,get('Continuously variable transaxle and bellhousing'))
  checkClear(bar,down)
  checkClear(down,get('Front suspension cradle and mounts'))
  checkClear(mid,get('Rear suspension cradle and mounts'))
  checkClear(mid,get('Saddle fuel tank, pump and straps'))
  checkClear(get('Exhaust collector'),get('Front differential and output stubs'))
  checkClear(get('Exhaust collector'),get('Floor braces and crossmembers'))
  checkClear(get('Fan shroud and motor mounts'),get('Compressor inlet and charge cooler'))
  checkClear(get('Radiator and pressure cap'),get('Reinforced underfloor side members'))
  const fixed=parts.filter(p=>p.userData.system!=='wheels')
  near(Math.min(...fixed.map(p=>bounds(p).min.y)),5.3*inch,.0001)
  near(bounds(mid).min.y,5.3*inch,.0001)
  assert.equal(parts.filter(p=>/Exhaust outlet trim/.test(p.name)).length,2)
  for(const [sign,side] of [[1,'Left'],[-1,'Right']]){
    const pipe=get(side+' Rear silencer and tailpipe')
    checkClear(pipe,spare)
    checkClear(pipe,get('Rear suspension cradle and mounts'))
    const trim=bounds(get(side+' Exhaust outlet trim'))
    assert.ok(trim.max.x<2.35&&trim.min.y>.19&&trim.max.y<.33)
    near(trim.getCenter(new Vector3()).z,sign*.585)
    assert.ok(trim.intersectsBox(bounds(pipe)))
    assert.ok(bounds(pipe).intersectsBox(bounds(mid)))
    for(const front of [true,false]){
      const label=(front?'Front ':'Rear ')+side.toLowerCase()+' '
      const hub=get(label+'17-inch wheel and tire').children[0]
      const center=hub.getWorldPosition(new Vector3())
      near(center.x,(front?-1:1)*111.4*inch/2,1e-7)
      near(center.y,.3284,1e-7)
      near(center.z,sign*(front?63:63.4)*inch/2,1e-7)
      const tire=bounds(hub.children[0]),rim=bounds(hub.children[1])
      near(tire.min.y,0)
      near(tire.max.y,.6568)
      near(tire.max.z-tire.min.z,.225)
      near(sign>0?center.z-rim.min.z:rim.max.z-center.z,7.5*inch/2)
      if(front&&sign>0)checkSpokes(hub.children[1],center)
      const disc=get(label+(front?'ventilated':'solid')+' rotor').children[0]
      checkDisc(disc,center,front?11.5*inch/2:11.1*inch/2,front?inch:.4*inch)
      const cal=get(label+'1-piston brake caliper and pads').children[0]
      drive(1,0,'all')
      near(disc.quaternion.z,Math.sin(secondaryAngle(1)/5.363/2),1e-8)
      drive(4.5,0,'suspension')
      near(disc.position.y,hub.position.y,1e-7)
      near(cal.position.y,hub.position.y-center.y,1e-7)
      assert.ok(Math.abs(hub.position.y-center.y)>.001)
      drive(0,0,'all')
      near(hub.position.y,center.y,1e-7)
    }
  }
})
