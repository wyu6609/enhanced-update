import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,PerspectiveCamera,Raycaster,Vector3} from 'three'
import {loadCar} from '../src/seal.js'
import {renderProfile} from '../src/renderQuality.js'

for(const quality of ['High','Low'])test('Seal rear door hems follow the quarter panel on both sides at '+quality,async t=>{
  const previous=globalThis.requestAnimationFrame
  globalThis.requestAnimationFrame=fn=>queueMicrotask(fn)
  t.after(()=>{
    if(previous)globalThis.requestAnimationFrame=previous
    else delete globalThis.requestAnimationFrame
  })
  const scene=new Group(),camera=new PerspectiveCamera(18,1.5)
  const car=await loadCar({profile:renderProfile({dpr:1,cores:4,memory:4},quality),
    scene,camera,grid:{},shadow:{},progress(){}})
  t.after(()=>car.dispose())
  const get=name=>scene.getObjectByName(name)
  const body=get('Body shell and wheel arches'),sill=get('Seal fixed pillars and thresholds')
  const cargo=get('Rear luggage floor and cargo trim')
  const draw=v=>{
    car.draw({mode:'all',engineTime:0,amount:0,doors:{front:v,rear:v}},{yaw:50,pitch:33,zoom:1})
    scene.updateMatrixWorld(true)
  }
  for(const [side,s] of [['Driver',1],['Passenger',-1]]){
    draw(0)
    const ray=(x,y)=>new Raycaster(new Vector3(x,y,s*1.04),new Vector3(0,0,-s),0,.49)
    const rear=get(side+' rear door')
    for(const row of ['front','rear']){
      const pane=get(side+' '+row+' door glass')
      assert.ok(new Box3().setFromObject(pane,true).max.y>1.35,side+' '+row+' glass reaches the roof seal')
    }
    // Probe either side of the seam, below the handle, at the latch and at
    // the wheel cutout. The wheel lip must remain on the stationary shell.
    for(const [x,y] of [[.902,.39],[1.069,.61],[1.205,.807]]){
      for(const dx of [-.04,.04]){
        const paint=part=>ray(x+dx,y).intersectObject(part).some(h=>h.object.material.userData.bodyPaint)
        assert.equal(paint(body),dx>0,side+' quarter at '+y)
        assert.equal(paint(rear),dx<0,side+' door at '+y)
      }
    }
    draw(1)
    assert.equal(ray(.98,.87).intersectObject(cargo).length,0,side+' rear opening clears the wheelhouse')
    assert.ok(ray(.55,.36).intersectObject(sill)[0].point.z*s>.861,side+' rail is covered')
    assert.ok(ray(1.109,.61).intersectObject(body).some(h=>h.object.material.userData.bodyPaint))
    assert.equal(ray(1.029,.61).intersectObject(rear).length,0,side+' door clears the rear jamb')
  }
})
