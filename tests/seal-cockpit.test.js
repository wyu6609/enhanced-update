import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,PerspectiveCamera,Raycaster,Vector3} from 'three'
import {loadCar} from '../src/seal.js'
import {renderProfile} from '../src/renderQuality.js'

for(const tier of ['Low','High'])test('Seal cabin fits both rows, displays and opening door panels at '+tier,async t=>{
  const previous=globalThis.requestAnimationFrame
  globalThis.requestAnimationFrame=fn=>queueMicrotask(fn)
  t.after(()=>{if(previous)globalThis.requestAnimationFrame=previous
    else delete globalThis.requestAnimationFrame})
  const scene=new Group(),camera=new PerspectiveCamera(18,1.6)
  const profile=renderProfile({dpr:1,cores:4,memory:4},tier)
  const car=await loadCar({profile,scene,camera,grid:{},shadow:{},progress(){}})
  t.after(()=>car.dispose())
  function draw(state={}){
    car.draw({mode:'all',engineTime:0,amount:0,...state},{yaw:44,pitch:25,zoom:1})
    scene.updateMatrixWorld(true)
  }
  const get=name=>scene.getObjectByName(name)
  draw()
  const dash=get('Dashboard and climate controls')
  const screens=[['10.25-inch instrument LCD',10.25],['15.6-inch DiLink touchscreen',15.6]]
  for(const [name,inches] of screens){
    const lcd=dash.getObjectByName(name)
    const vertices=lcd.geometry.attributes.position
    const a=new Vector3().fromBufferAttribute(vertices,0)
    const b=new Vector3().fromBufferAttribute(vertices,3)
    assert.ok(Math.abs(a.distanceTo(b)-inches*.0254)<1e-5,name+' diagonal')
    for(const u of [.05,.5,.95]){
      const origin=a.clone().lerp(b,u)
      origin.x=-.21
      const ray=new Raycaster(origin,new Vector3(-1,0,0))
      assert.ok(ray.intersectObject(dash)[0]?.object===lcd,name+' obscured')
    }
  }
  // The former parcel shelf ran through occupied space at shoulder height.
  const floor=get('Cabin carpet and rear shelf')
  const height=(x,z)=>new Raycaster(new Vector3(x,1.5,z),new Vector3(0,-1,0))
    .intersectObject(floor)[0]?.point.y
  for(const z of [-.395,0,.395]){
    for(const x of [-.904,.51,1.026])assert.ok(height(x,z)>.327&&height(x,z)<.341)
    assert.ok(height(1.52,z)>1.02)
  }
  const seats=['Row 1 seat 1','Row 1 seat 2','Row 2 seat 1','Row 2 seat 2','Row 2 seat 3'].map(get)
  const doors=[]
  for(const [side,s] of [['Driver',1],['Passenger',-1]]){
    for(const [row,x] of [['front',-.426],['rear',.7]]){
      const door=get(side+' '+row+' door'),card=get(door.name+' card')
      doors.push([door,card])
      assert.equal(card.children.length,1)
      for(const y of [.42,.61,.848]){
        const ray=new Raycaster(new Vector3(x,y,0),new Vector3(0,0,s))
        const liner=ray.intersectObject(card)[0]
        const paint=ray.intersectObject(door).find(h=>h.object.material.userData.bodyPaint)
        assert.ok(liner?.distance>.64&&liner.distance<paint?.distance-.015,door.name+' inner face '+y)
      }
    }
  }
  for(const f of [.38,1,0]){
    draw({doors:{front:f,rear:f}})
    for(const [door,card] of doors){
      if(f)assert.ok(Math.abs(door.rotation.y)>.01)
      assert.ok(card.matrixWorld.equals(door.matrixWorld),card.name+' detached')
    }
    for(const seat of seats)assert.equal(seat.quaternion.w,1)
  }
  const original=screens.map(([name])=>get(name).material)
  draw({xray:true,transparency:75})
  for(const [name] of screens){
    const material=get(name).material
    assert.ok(material.transparent&&!material.depthWrite,name+' X-ray')
  }
  draw()
  for(const [i,[name]] of screens.entries())assert.equal(get(name).material,original[i])
})
