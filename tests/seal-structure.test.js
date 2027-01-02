import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,PerspectiveCamera,Raycaster,Vector3} from 'three'
import {loadCar} from '../src/seal.js'
import {renderProfile} from '../src/renderQuality.js'

test('Seal keeps its pillars, quarters and luggage compartment on the shell through opening and closure',async t=>{
  const previous=globalThis.requestAnimationFrame
  globalThis.requestAnimationFrame=fn=>queueMicrotask(fn)
  t.after(()=>{
    if(previous)globalThis.requestAnimationFrame=previous
    else delete globalThis.requestAnimationFrame
  })
  const scene=new Group(),camera=new PerspectiveCamera(18,1.5)
  const car=await loadCar({profile:renderProfile({dpr:1,cores:4,memory:4},'High'),
    scene,camera,grid:{},shadow:{},progress(){}})
  t.after(()=>car.dispose())
  const get=name=>scene.getObjectByName(name)
  const lid=get('Trunk lid'),lining=get('Seal deck liner and hinge arms')
  const fixed=['Seal fixed pillars and thresholds','Seal sculpted luggage well and scuff plate',
    'Rear windshield','Windshield','Driver quarter glass','Passenger quarter glass']
  function draw(v){
    car.draw({mode:'all',engineTime:0,amount:0,doors:{front:v,rear:v,hatch:v,hood:v}},{yaw:50,pitch:33,zoom:1})
    scene.updateMatrixWorld(true)
  }
  draw(0)
  const closed=lid.matrixWorld.clone(),bounds=m=>new Box3().setFromObject(m,true)
  assert.ok(bounds(lid).max.z<.65&&bounds(lid).min.z>-.65)
  for(const side of ['Driver','Passenger']){
    assert.ok(bounds(get(side+' front door glass')).min.x>-.7)
    assert.ok(bounds(get(side+' rear door glass')).max.x<1.12)
  }
  for(const v of [.15,.5,.85,1,.47,1,0]){
    draw(v)
    for(const label of fixed)assert.ok(get(label).matrixWorld.equals(closed),label)
    assert.equal(lid.matrixWorld.equals(closed),v===0)
    assert.ok(lining.matrixWorld.equals(lid.matrixWorld))
    for(const side of ['Driver','Passenger'])for(const row of ['front','rear']){
      const door=get(side+' '+row+' door')
      assert.ok(door.getObjectByName('Seal door return and latch').matrixWorld.equals(door.matrixWorld))
      assert.ok(get(side+' '+row+' door card').matrixWorld.equals(door.matrixWorld))
      assert.ok(get(side+' '+row+' door glass').matrixWorld.equals(door.matrixWorld))
      if(row==='front')assert.ok(get(side+' mirror').matrixWorld.equals(door.matrixWorld))
    }
    if(v!==1)continue
    const tub=get(fixed[1])
    for(const x of [1.31,1.65,1.94,2.05,2.22])for(const z of [-.385,0,.385]){
      const ray=new Raycaster(new Vector3(x,.813,z),new Vector3(0,-1,0))
      const hit=ray.intersectObject(tub)[0]
      assert.ok(hit&&hit.point.y>=.7&&hit.point.y<.76,'closed luggage floor '+x+' '+z)
    }
  }
})
