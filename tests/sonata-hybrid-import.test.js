import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,PerspectiveCamera,Vector3} from 'three'
import {createGlassFade} from '../src/animation/transparency.js'
import {renderProfile} from '../src/renderQuality.js'
import {loadCar} from '../src/sonatahybrid.js'

test('Sonata Hybrid Blue retains its motor, under-seat pack, 16-inch wheels and four moving door trims',async t=>{
  const scene=new Group(),camera=new PerspectiveCamera(18,1.6)
  const previous=globalThis.requestAnimationFrame
  globalThis.requestAnimationFrame=fn=>queueMicrotask(fn)
  t.after(()=>{
    if(previous)globalThis.requestAnimationFrame=previous
    else delete globalThis.requestAnimationFrame
  })
  const profile=renderProfile({dpr:1,cores:4,memory:4},'Low')
  const car=await loadCar({scene,camera,profile,glassFade:createGlassFade(),grid:{},shadow:{},progress(){},
    renderer:{domElement:{clientWidth:390,clientHeight:600}}})
  t.after(()=>car.dispose())
  const draw=doors=>car.draw({mode:'all',amount:0,doors},{yaw:48,pitch:18,zoom:1})
  const get=name=>scene.children.find(g=>g.name===name)
  const bounds=g=>new Box3().setFromObject(g,true)
  draw({})
  const badge=get('Hybrid trunk badge')
  assert.ok(badge.children.some(m=>m.material.name==='Hybrid blue enamel'))
  assert.ok(get('Roof panel').children.every(m=>!m.material.transparent))
  const tips=bounds(get('Twin exhaust outlet trim'))
  assert.ok(tips.max.x<bounds(get('Rear bumper and diffuser')).max.x-.1)
  assert.ok(get('39 kW traction motor rotor'))
  assert.ok(get('Engine disconnect clutch'))
  assert.ok(get('6-speed automatic case and bellhousing'))
  assert.equal(scene.children.filter(g=>/^Hybrid battery module /.test(g.name)).length,9)
  const cover=bounds(get('Battery cover and ribbed seal'))
  for(let i=1;i<=3;i++){
    const cushion=bounds(get('Row 2 seat '+i))
    assert.ok(cover.max.y<cushion.min.y)
    assert.ok(cover.min.x<cushion.min.x&&cover.max.x>cushion.min.x)
  }
  const wheels=scene.children.filter(g=>/16-inch wheel and tire/.test(g.name))
  assert.equal(wheels.length,4)
  for(const wheel of wheels){
    const hub=bounds(wheel).getCenter(new Vector3())
    assert.ok(Math.abs(Math.abs(hub.x)-1.42)<.002)
  }
  for(const value of [.5,1,0]){
    draw({front:value,rear:value,hood:value,hatch:value})
    scene.updateMatrixWorld(true)
    assert.ok(badge.matrixWorld.equals(get('Trunk lid').matrixWorld))
    for(const side of ['Left','Right'])for(const row of ['front','rear']){
      const name=side+' '+row+' door',door=get(name)
      if(!value)assert.ok(bounds(get(name+' trim')).min.y>=bounds(door).min.y)
      assert.equal(door.quaternion.w===1,value===0)
      assert.ok(get(name+' trim').matrixWorld.equals(door.matrixWorld))
      assert.ok(get(name+' glass').matrixWorld.equals(door.matrixWorld))
    }
  }
})
