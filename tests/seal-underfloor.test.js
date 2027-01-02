import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,PerspectiveCamera,Raycaster,Vector3} from 'three'
import {renderProfile} from '../src/renderQuality.js'
import {dimensions,loadCar} from '../src/seal.js'

for(const tier of ['High','Low'])test('Seal '+tier+' closes the floor while keeping the e-axles inspectable',async t=>{
  const prev=globalThis.requestAnimationFrame
  globalThis.requestAnimationFrame=fn=>queueMicrotask(fn)
  t.after(()=>{
    if(prev)globalThis.requestAnimationFrame=prev
    else delete globalThis.requestAnimationFrame
  })
  const scene=new Group(),camera=new PerspectiveCamera(18,1.5)
  const car=await loadCar({scene,camera,grid:{},shadow:{},progress(){},
    profile:renderProfile({dpr:1,cores:4,memory:4},tier)})
  t.after(()=>car.dispose())
  const draw=state=>{
    car.draw({mode:'all',amount:0,engineTime:0,...state},{yaw:90,pitch:-76,zoom:1})
    scene.updateMatrixWorld(true)
  }
  draw({})
  const panels=car.assemblies.filter(p=>/underbody splash shield|lower sill fairing/.test(p.name))
  assert.equal(panels.length,4)
  const tray=scene.getObjectByName('Blade battery structural tray and sill mounts')
  assert.equal(tray.children.length,1)
  const box=g=>new Box3().setFromObject(g,true)
  assert.ok(Math.abs(box(tray).min.y-dimensions.clearance)<1e-5)
  const ray=new Raycaster(new Vector3(),new Vector3(0,1,0))
  for(const {group,name,key} of panels){
    assert.equal(group.children.length,1)
    const mesh=group.children[0],p=mesh.geometry.attributes.position
    assert.equal(mesh.userData.part,key)
    assert.ok(box(group).min.y>=dimensions.clearance-1e-5)
    assert.ok(!mesh.material.transparent)
    // Outside the lateral wheel cut-outs, also check the swept tyre radius.
    for(let j=0;j<p.count;j++){
      const x=Math.abs(p.getX(j)),a=p.getX(j)>0?1:0
      if(Math.abs(p.getZ(j))<(dimensions.track[a]-dimensions.tread[a])*.5)continue
      assert.ok(Math.hypot(x-dimensions.wheelbase/2,p.getY(j)-dimensions.tire[a])>dimensions.tire[a],name+' tyre clearance')
    }
    const direction=/^Front|^Passenger/.test(name)?-1:1
    if(name.includes('sill')){
      for(const x of [-1,-.5,0,.5,1]){
        ray.ray.origin.set(x,0,direction*.795)
        assert.ok(ray.intersectObject(group)[0]?.distance<.19,name+' returns to the pack')
      }
    }else{
      for(const x of [1.15,1.32,1.46,1.66,1.81,1.96,2.03])for(const z of [-.55,-.41,0,.41,.55]){
        ray.ray.origin.set(direction*x,0,z)
        assert.ok(ray.intersectObject(group)[0]?.distance<.24,name+' coverage '+x+','+z)
      }
    }
  }
  draw({xray:true})
  for(const {group} of panels)assert.ok(group.children[0].material.transparent)
  draw({mode:'rearUnit'})
  for(const {group} of panels)assert.equal(group.visible,false)
  draw({amount:1})
  for(const {group} of panels){
    assert.ok(group.position.length()>.35)
    assert.ok(!box(group).intersectsBox(box(tray)))
  }
  draw({doors:{front:1,rear:1,hood:1,hatch:1}})
  for(const {group} of panels){
    assert.equal(group.position.length(),0)
    assert.ok(group.visible&&!group.children[0].material.transparent)
  }
})
