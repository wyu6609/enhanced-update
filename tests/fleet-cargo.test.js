import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,PerspectiveCamera,Raycaster,Vector3} from 'three'
import {loaders} from '../src/vehicleLoaders.js'
import {renderProfile} from '../src/renderQuality.js'
import {createGlassFade} from '../src/animation/transparency.js'

for(const [id,x,y,sill] of [['altima',1.95,.553,.5],['forester',1.88,.709,.46],
  ['m3',1.76,.646,.6],['telluride',2.17,.767,.48],['brz',1.59,.607,.46]]){
  test(id+' covers the cargo floor and rear rail with stationary trim',async t=>{
    const old=globalThis.requestAnimationFrame
    globalThis.requestAnimationFrame=fn=>queueMicrotask(fn)
    t.after(()=>{if(old)globalThis.requestAnimationFrame=old
      else delete globalThis.requestAnimationFrame})
    const {loadCar}=await loaders[id]()
    const scene=new Group(),camera=new PerspectiveCamera(18,1.6)
    const car=await loadCar({scene,camera,profile:renderProfile({cores:4,memory:4,dpr:1},'Low'),
      grid:{},shadow:{},glassFade:createGlassFade(),progress(){}})
    t.after(()=>car.dispose())
    const mat=scene.getObjectByName('Fitted cargo well and threshold')
    assert.ok(mat)
    function draw(hatch){
      car.draw({mode:'all',amount:0,doors:{hatch}},{yaw:155,pitch:15,zoom:1})
      scene.updateMatrixWorld(true)
    }
    draw(0)
    const closed=mat.matrixWorld.clone()
    for(const amount of [.5,1,0]){
      draw(amount)
      assert.ok(mat.matrixWorld.equals(closed))
      for(const z of [-.33,0,.33]){
        const down=new Raycaster(new Vector3(x,y+.06,z),new Vector3(0,-1,0))
        assert.ok(Math.abs(down.intersectObject(mat)[0]?.point.y-y)<.005)
        const back=new Raycaster(new Vector3(3,(y+sill)/2,z),new Vector3(-1,0,0))
        assert.ok(back.intersectObject(mat)[0]?.point.x>x,'sill above bumper')
      }
    }
  })
}
