import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,PerspectiveCamera,Vector3,Raycaster} from 'three'
import {loaders} from '../src/vehicleLoaders.js'
import {renderProfile} from '../src/renderQuality.js'

async function fixture(t,id,tier){
  const previous=globalThis.requestAnimationFrame
  globalThis.requestAnimationFrame=fn=>queueMicrotask(fn)
  t.after(()=>{
    if(previous)globalThis.requestAnimationFrame=previous
    else delete globalThis.requestAnimationFrame
  })
  const {loadCar}=await loaders[id]()
  const scene=new Scene(),camera=new PerspectiveCamera(18,1.5)
  const car=await loadCar({scene,camera,grid:{},shadow:{},progress(){},
    profile:renderProfile({dpr:1,cores:4,memory:4},tier)})
  t.after(()=>car.dispose())
  const draw=(mode,engineTime=0,amount=0)=>{
    car.draw({mode,engineTime,amount},{yaw:34,pitch:26,zoom:1})
    scene.updateMatrixWorld(true)
  }
  draw('all')
  function metal(group){
    const meshes=[]
    group.traverse(o=>{if(o.isMesh&&o.geometry.attributes.color)meshes.push(o)})
    assert.equal(meshes.length,1,group.name)
    return meshes[0]
  }
  return {scene,draw,metal}
}

for(const [id,n,diameter,tier] of [
  ['civic',4,86,'Low'],['camry',6,94,'High'],['f150',8,94,'Low'],
  ['chiron',16,86,'High'],['sto',10,84.5,'Low'],
])test(id+' turns its piston rings inside the liner and keeps the pin and both rod eyes open',async t=>{
  const {scene,draw,metal}=await fixture(t,id,tier)
  const cylinders=scene.children.filter(g=>/^Cylinder \d+ (?:forged )?piston\b/.test(g.name)).map(metal)
  const rods=scene.children.filter(g=>/^Cylinder \d+ .*connecting rod$/.test(g.name)).map(metal)
  assert.equal(cylinders.length,n)
  assert.equal(rods.length,n)
  const mid=id==='chiron'||id==='sto',units=mid ? .001:1
  const axis=mid||id==='f150'?new Vector3(1,0,0):new Vector3(0,0,1)
  const through=(mesh,y=0)=>{
    const eye=new Vector3(0,y,0)
    const from=mesh.localToWorld(eye.clone().addScaledVector(axis,80*units))
    const dir=mesh.localToWorld(eye).sub(from).normalize()
    assert.equal(new Raycaster(from,dir).intersectObject(mesh,false).length,0)
  }
  for(const items of [cylinders,rods])for(const m of items){
    assert.equal(m.geometry,items[0].geometry)
    through(m)
  }
  const piston=cylinders[0],rod=rods[0]
  rod.geometry.computeBoundingBox()
  const pinHeight=rod.geometry.boundingBox.max.y-(mid?14:id==='f150'?17:16)*units
  through(rod,pinHeight)
  const p=piston.geometry.attributes.position
  let radius=0
  for(let i=0;i<p.count;i++)radius=Math.max(radius,Math.hypot(p.getX(i),p.getZ(i))/units)
  assert.ok(radius<diameter*.5&&radius>diameter*.5-.5,'running clearance '+radius)
  const atRest=piston.matrixWorld.clone()
  draw('engine',.117)
  assert.ok(!piston.matrixWorld.equals(atRest))
  assert.ok(rod.localToWorld(new Vector3(0,pinHeight,0)).distanceTo(piston.getWorldPosition(new Vector3()))<.0001)
  draw('engine',.17,.85)
  draw('all')
  assert.ok(piston.matrixWorld.equals(atRest))
})

for(const [id,count,tier] of [
  ['models',3,'High'],['model3',2,'Low'],['ioniq5n',2,'Low'],
  ['taycanct',2,'High'],['bz4x',2,'Low']
])test(id+' retains rotating end plates inside each laminated stator',async t=>{
  const {scene,draw,metal}=await fixture(t,id,tier)
  const stators=scene.children.filter(g=>/stator.*windings/i.test(g.name))
  assert.equal(stators.length,count)
  for(const group of stators){
    const front=group.name.startsWith('Front'),tag=group.name.split(' ')[0]
    const rotor=metal(scene.children.find(g=>g.name.startsWith(tag+' ')&&g.name.includes('motor rotor')))
    const stator=metal(group),p=stator.geometry.attributes.position,r=rotor.geometry.attributes.position
    let bore=Infinity,radius=0
    const stack=new Set()
    for(let i=0;i<p.count;i++){
      const d=Math.hypot(p.getX(i)-rotor.position.x,p.getY(i)-rotor.position.y)
      bore=Math.min(bore,d)
      if(d>.114)stack.add(Math.round(p.getZ(i)*1000))
    }
    for(let i=0;i<r.count;i++)radius=Math.max(radius,Math.hypot(r.getX(i),r.getY(i)))
    assert.ok(stack.size>=10,'stack packets '+group.name)
    assert.ok(bore>radius&&bore-radius<.012,'air gap '+(bore-radius))
    const start=stator.matrixWorld.clone(),q=rotor.quaternion.clone()
    draw(front?'frontUnit':'rearUnit',.051)
    assert.ok(stator.matrixWorld.equals(start))
    assert.ok(rotor.quaternion.angleTo(q)>.01)
    draw('all')
    assert.ok(rotor.quaternion.angleTo(q)<1e-6)
  }
})
