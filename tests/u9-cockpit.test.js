import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,PerspectiveCamera,Raycaster,Vector3} from 'three'
import {loadCar} from '../src/u9.js'
import {renderProfile} from '../src/renderQuality.js'

function containsVertex(group,x,y,z){
  const v=new Vector3(),target=new Vector3(x,y,z)
  return group.children.some(mesh=>{
    const p=mesh.geometry.attributes.position
    for(let i=0;i<p.count;i++)if(v.fromBufferAttribute(p,i).distanceTo(target)<.001)return true
    return false
  })
}

test('U9 switches and cushion seams stay on each seat. All three displays clear the dashboard.',async t=>{
  const previous=globalThis.requestAnimationFrame
  globalThis.requestAnimationFrame=fn=>queueMicrotask(fn)
  t.after(()=>{if(previous)globalThis.requestAnimationFrame=previous
    else delete globalThis.requestAnimationFrame})
  const scene=new Group(),camera=new PerspectiveCamera(18,1.6)
  const profile=renderProfile({dpr:1,cores:4,memory:4},'Low')
  const car=await loadCar({profile,scene,camera,grid:{},shadow:{},progress(){}})
  t.after(()=>car.dispose())
  function draw(state){
    car.draw({mode:'all',engineTime:0,amount:0,...state},{yaw:44,pitch:25,zoom:1})
    scene.updateMatrixWorld(true)
  }
  const dash=scene.getObjectByName('Cockpit dashboard and console')
  const lcd=dash.getObjectByName('DiLink instrument cluster and portrait touchscreen')
  const passenger=dash.getObjectByName('Passenger display, media controls and pedal tread')
  const {position,uv}=lcd.geometry.attributes
  for(const [index,inches] of [[0,10.25],[4,12.3]]){
    const a=new Vector3().fromBufferAttribute(position,index)
    const b=new Vector3().fromBufferAttribute(position,index+3)
    assert.ok(Math.abs(a.distanceTo(b)-.0254*inches)<1e-5)
    assert.ok(a.y>b.y&&uv.getY(index)<uv.getY(index+3),'webp atlas reads top to bottom')
  }
  draw({doors:{front:1}})
  for(const [side,s] of [['Driver',1],['Passenger',-1]]){
    const seat=scene.getObjectByName(side+' carbon bucket seat')
    const door=scene.getObjectByName(side+' front door')
    assert.ok(door.quaternion.w<.99)
    assert.equal(seat.quaternion.w,1)
    assert.ok(seat.children.length<=4)
    // Imported seat rocker switch and outer cushion formerly moved with the door.
    for(const [x,y,z] of [[-.076,.389,.619],[-.116,.493,.601],[-.355,.455,.262]]){
      const point=[x,y,s*z-.003]
      assert.ok(containsVertex(seat,...point),side+' missing seat surface')
      for(const other of [door,dash])assert.ok(!containsVertex(other,...point))
    }
  }
  draw({mode:'cockpit'})
  // The chrome arch, tunnel strip and armrest cap belong to the console.
  for(const point of [[-.713,.848,-.196],[-.143,.532,-.105],[.614,.611,-.102]]){
    assert.ok(containsVertex(dash,...point),'seam detached from dashboard '+point)
    for(const name of ['Body shell and wheel arches','Passenger carbon bucket seat','Cabin floor and bulkhead']){
      assert.ok(!containsVertex(scene.getObjectByName(name),...point))
    }
  }
  for(const point of [[-.697,1.032,.637],[-.813,.312,-.104]]){
    assert.ok(containsVertex(scene.getObjectByName('Cabin floor and bulkhead'),...point))
    assert.ok(!containsVertex(dash,...point),'isolated dashboard retained a cabin fragment')
  }
  for(const [y,z,face] of [[.85,.359,lcd],[.746,-.003,lcd],[.85,-.365,passenger]]){
    const ray=new Raycaster(new Vector3(-.2,y,z),new Vector3(-1,0,0))
    assert.ok(ray.intersectObject(dash,true)[0]?.object===face,'clear display at '+z)
  }
  const original=lcd.material
  draw({xray:true,transparency:75})
  for(const mesh of [lcd,passenger])assert.ok(mesh.material.transparent&&!mesh.material.depthWrite)
  draw({})
  assert.equal(lcd.material,original)
})
