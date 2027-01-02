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
  const lamps=get('Full width rear LED tail light')
  const fixed=['Seal fixed pillars and thresholds','Seal sculpted luggage well and scuff plate',
    'Rear windshield','Windshield','Driver quarter glass','Passenger quarter glass']
  function draw(v){
    car.draw({mode:'all',engineTime:0,amount:0,doors:{front:v,rear:v,hatch:v,hood:v}},{yaw:50,pitch:33,zoom:1})
    scene.updateMatrixWorld(true)
  }
  draw(0)
  // Probe the actual liner above the mechanical hardware. A low view through
  // the open lid formerly exposed the charging loom and charger heat sink.
  const tub=get(fixed[1]),point=new Vector3()
  for(const name of ['8-in-1 onboard charger and DC-DC converter','Power distribution unit and AC input',
    'Rear charge inlet to power distribution unit','Driver rear damper and coil spring','Passenger rear damper and coil spring']){
    const mesh=get(name).children[0],pos=mesh.geometry.attributes.position
    let checked=0
    for(let i=0;i<pos.count;i++){
      point.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld)
      if(Math.abs(point.z)>.52||point.y<.625)continue
      const ray=new Raycaster(new Vector3(point.x,.817,point.z),new Vector3(0,-1,0))
      const hit=ray.intersectObject(tub)[0]
      assert.ok(hit&&hit.point.y>point.y+.005,name+' clears the luggage floor')
      checked++
    }
    assert.ok(checked>0,name+' under the cargo well')
  }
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
    for(const lamp of lamps.children)assert.ok(lamp.matrixWorld.equals(lid.matrixWorld),'lamp follows deck')
    for(const side of ['Driver','Passenger'])for(const row of ['front','rear']){
      const door=get(side+' '+row+' door')
      assert.ok(door.getObjectByName('Seal door return and latch').matrixWorld.equals(door.matrixWorld))
      assert.ok(get(side+' '+row+' door card').matrixWorld.equals(door.matrixWorld))
      assert.ok(get(side+' '+row+' door glass').matrixWorld.equals(door.matrixWorld))
      if(row==='front')assert.ok(get(side+' mirror').matrixWorld.equals(door.matrixWorld))
    }
    if(v!==1)continue
    for(const x of [1.31,1.65,1.94,2.05,2.22])for(const z of [-.385,0,.385]){
      const ray=new Raycaster(new Vector3(x,.813,z),new Vector3(0,-1,0))
      const hit=ray.intersectObject(tub)[0]
      assert.ok(hit&&hit.point.y>=.7&&hit.point.y<.76,'closed luggage floor '+x+' '+z)
    }
    // Follow the curved bumper seam, including the outboard corners that
    // used to show the road between the bumper and the cargo floor.
    for(const [x,width] of [[2.399,0],[2.378,.28],[2.333,.45],[2.299,.55],[2.277,.59]]){
      for(const z of [-width,width]){
        const ray=new Raycaster(new Vector3(x,.82,z),new Vector3(0,-1,0))
        const hit=ray.intersectObject(tub)[0]
        assert.ok(hit&&hit.point.y>.69&&hit.point.y<.75,'loading sill at '+z)
      }
    }
    // Sightlines from behind the car must reach the well without hitting
    // the back of the raised lamp or the lid liner first.
    const pitch=16*Math.PI/180,c=Math.cos(pitch),s=Math.sin(pitch)
    for(const height of [.25,.30,.35])for(const z of [-.41,-.29,0,.29,.41]){
      const origin=new Vector3(2.3+2*c-s*height,.715+2*s+c*height,z)
      const ray=new Raycaster(origin,new Vector3(-c,-s,0))
      const hit=ray.intersectObjects([lid,lamps,tub])[0]
      assert.ok(hit?.object===tub&&hit.point.x<1.8,'clear trunk at '+height+', '+z)
    }
  }
})
