import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,PerspectiveCamera,Raycaster,Vector3} from 'three'
import {loadCar} from '../src/u9.js'
import {renderProfile} from '../src/renderQuality.js'

test('U9 service bays cover both axles and stay registered when the panels open and reseat',async t=>{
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
  const boot=get('Rear luggage tub and service cover'),duct=get('Front cooling duct and service surround')
  const lid=get('Rear clamshell'),wing=get('Carbon rear wing and pylons')
  const stays=boot.children.filter(m=>m.name==='Lid support rod')
  const tubes=boot.children.filter(m=>m.name==='Lid support cylinder')
  assert.equal(stays.length,2)
  assert.equal(tubes.length,2)
  function draw(state){
    car.draw({mode:'all',engineTime:0,amount:0,...state},{yaw:-125,pitch:61,zoom:1})
    scene.updateMatrixWorld(true)
  }
  draw({})
  const rest=boot.children.map(m=>m.matrixWorld.clone())
  const bounds=new Box3().setFromObject(scene,true)
  const closed=lid.matrixWorld.clone()
  for(const t of [.1,.35,.72,1,.64,.5,.06,1]){
    draw({doors:{hood:t,hatch:t,front:t}})
    assert.ok(lid.matrixWorld.equals(wing.matrixWorld))
    assert.ok(boot.matrixWorld.equals(closed)&&duct.matrixWorld.equals(closed))
    for(const [i,rod] of stays.entries()){
      const s=Math.sign(rod.position.z)
      const socket=new Vector3(1.726,.932,s*.517).applyMatrix4(lid.matrixWorld)
      const tip=new Vector3(0,1,0).applyMatrix4(rod.matrixWorld)
      assert.ok(socket.distanceTo(tip)<1e-6,'piston follows lid')
      const shoulder=new Vector3(0,.49,0).applyMatrix4(tubes[i].matrixWorld)
      assert.ok(shoulder.distanceTo(rod.position)<1e-6,'piston stays seated')
      assert.ok(rod.scale.y>0&&rod.scale.y<.49)
    }
  }
  const ray=new Raycaster()
  function surface(group,x,z){
    ray.set(new Vector3(x,1.4,z),new Vector3(0,-1,0))
    return ray.intersectObject(group,true)[0]?.point.y??0
  }
  // Include the wedge-shaped gaps beside both lamps in the open-lid scan.
  for(const s of [-1,1]){
    for(let x=.8;x<2.24;x+=.04)for(let z=.01;z<.60;z+=.05){
      if(x>2.17&&z>.39)continue
      assert.ok(surface(boot,x,s*z)>.65,'uncovered rear bay at '+[x,s*z])
    }
    assert.ok(surface(boot,2.08,.66*s)>.82)
    assert.ok(surface(duct,-2.025,.465*s)>.60)
  }
  assert.ok(surface(boot,1.3,0)>.98)
  assert.ok(Math.abs(surface(boot,1.99,0)-.656)<.002)
  assert.ok(surface(boot,2.29,0)>.85)
  draw({xray:true,transparency:75})
  for(const group of [duct,boot])for(const mesh of group.children)assert.ok(mesh.material.transparent)
  draw({amount:1})
  assert.ok(!boot.position.equals(duct.position))
  draw({})
  assert.ok(lid.matrixWorld.equals(closed))
  for(const [i,m] of boot.children.entries())assert.ok(m.matrixWorld.equals(rest[i]))
  assert.ok(new Box3().setFromObject(scene,true).equals(bounds))
})
