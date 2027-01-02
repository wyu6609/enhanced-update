import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,PerspectiveCamera,Raycaster,Vector3} from 'three'
import {loadCar} from '../src/seal.js'
import {renderProfile} from '../src/renderQuality.js'

test('Seal keeps the frunk clear, bonnet struts seated and both LED modules together',async t=>{
  const previous=globalThis.requestAnimationFrame
  globalThis.requestAnimationFrame=fn=>queueMicrotask(fn)
  t.after(()=>{
    if(previous)globalThis.requestAnimationFrame=previous
    else delete globalThis.requestAnimationFrame
  })
  const scene=new Group(),camera=new PerspectiveCamera(18,1.5)
  const car=await loadCar({profile:renderProfile({dpr:1,cores:4,memory:4},'Low'),
    scene,camera,grid:{},shadow:{},progress(){}})
  t.after(()=>car.dispose())
  const get=name=>scene.getObjectByName(name)
  const hood=get('Hood'),tray=get('Front luggage tub and service surround')
  const stays=hood.children.filter(m=>m.userData.liftStay)
  const rods=stays.filter(m=>!m.userData.liftStay.barrel)
  assert.equal(stays.length,4)
  assert.equal(rods.length,2)
  function draw(hood){
    car.draw({mode:'all',amount:0,engineTime:0,doors:{hood}},{yaw:36,pitch:30,zoom:1})
    scene.updateMatrixWorld(true)
  }
  draw(0)
  const rest=hood.children.map(m=>m.matrixWorld.clone()),fixed=tray.matrixWorld.clone()
  const bounds=o=>new Box3().setFromObject(o,true)
  assert.ok(bounds(get('Windshield')).min.x>-1.3)
  for(const side of ['Driver','Passenger']){
    const light=get(side+' LED headlight')
    const optics=bounds(light.getObjectByName('Dual LED projector optics'))
    assert.ok(side==='Driver'?optics.min.z>.43:optics.max.z<-.43)
    assert.ok(light.children.some(m=>m.material.emissiveIntensity>0&&m.material.emissive.getHex()>0))
  }
  for(const t of [.05,.5,.82,1,.95,.25,1,0]){
    draw(t)
    assert.ok(tray.matrixWorld.equals(fixed))
    for(const rod of rods){
      const {base,tip}=rod.userData.liftStay
      const foot=new Vector3(...base).applyMatrix4(rod.matrixWorld)
      const head=new Vector3(...tip).applyMatrix4(hood.matrixWorld)
      assert.ok(foot.distanceTo(new Vector3(...base))<1e-6)
      const axis=new Vector3(...tip).applyMatrix4(rod.matrixWorld).sub(foot).normalize()
      assert.ok(axis.dot(head.clone().sub(foot).normalize())>.99999)
      assert.ok(head.distanceTo(foot)<.858,'shaft remains inside tube')
    }
  }
  hood.children.forEach((m,i)=>assert.ok(m.matrixWorld.equals(rest[i])))
  const ray=new Raycaster()
  function height(group,x,z){
    ray.set(new Vector3(x,1.5,z),new Vector3(0,-1,0))
    return ray.intersectObject(group,true)[0]?.point.y
  }
  for(const x of [-2.091,-1.97,-1.82,-1.65,-1.46,-1.29]){
    for(const z of [0,.22,.37,.54]){
      const top=height(tray,x,z)
      assert.ok(top>.61&&top<.91,'continuous service surround below the bonnet')
      if(z<.54)assert.ok(top<height(hood,x,z))
    }
  }
  assert.ok(height(tray,-1.55,0)<height(tray,-1.55,.35)-.12,'recessed storage floor')
  assert.ok(height(tray,-1.6,0)>bounds(get('Front traction inverter')).max.y)
})
