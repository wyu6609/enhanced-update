import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,PerspectiveCamera,Raycaster,Scene,Vector3} from 'three'
import {loadCar} from '../src/gt3rs.js'
import {renderProfile} from '../src/renderQuality.js'

test('991.2 GT3 RS rear script stays fixed, both pairs of screws lift and the deck clears both fans',async t=>{
  const scene=new Group(),camera=new PerspectiveCamera(18,1.6)
  new Scene().add(scene)
  const previous=globalThis.requestAnimationFrame
  globalThis.requestAnimationFrame=fn=>queueMicrotask(fn)
  t.after(()=>{
    if(previous)globalThis.requestAnimationFrame=previous
    else delete globalThis.requestAnimationFrame
  })
  const profile=renderProfile({dpr:1,cores:4,memory:4},'Low')
  const car=await loadCar({scene,camera,profile,renderer:{},shadow:{},grid:{},progress(){}})
  t.after(()=>car.dispose())
  const shell=scene.getObjectByName('Body shell and wheel arches')
  const lid=scene.getObjectByName('Trunk lid')
  const fans=scene.getObjectByName('Engine compartment fan carrier and service covers')
  const cast=(p,d,far,frame)=>{
    const ray=new Raycaster(new Vector3(...p),new Vector3(...d),0,far)
    if(frame)ray.ray.applyMatrix4(frame.matrixWorld)
    return ray
  }
  const closed=new Map()
  for(const hatch of [0,.5,1,0]){
    car.draw({mode:'all',amount:0,doors:{hatch}},{yaw:36,pitch:16,zoom:1})
    scene.updateMatrixWorld(true)
    for(const s of [-1,1]){
      const lamp=scene.getObjectByName((s>0?'Driver':'Passenger')+' rear lamp')
      // Both halves of the script sit just proud of the painted tail.
      // Probe the moving frame too, so a duplicate on the lid cannot pass.
      for(const z of [s*.03,s*.088]){
        const p=[2.24,.755,z],d=[-1,0,0]
        const [script,paint]=cast(p,d,.05).intersectObject(shell)
        const relief=paint?.distance-script?.distance
        assert.ok(relief>.0005&&relief<.003,'missing raised rear script at z='+z)
        assert.equal(cast(p,d,.05,lid).intersectObject(lid).length,0,'script attached to lid')
        if(!closed.has(z))closed.set(z,script.point)
        assert.ok(script.point.distanceTo(closed.get(z))<1e-6,'script moved with hatch')
      }
      // A screw head sits less than 1 mm above each upright. The next
      // surface without the fastener is several mm below the upright.
      for(const [x,y] of [[2.052,.823],[2.103,.872]]){
        const p=[x,y,s*.565],d=[0,0,-s]
        const [head,upright]=cast(p,d,.03,lid).intersectObject(lid)
        const relief=upright?.distance-head?.distance
        assert.ok(relief>.0003&&relief<.0013,'missing upright screw at '+p)
        assert.equal(cast(p,d,.03).intersectObject(lamp).length,0,'screw remained on rear lamp')
        const key=s*x
        if(!closed.has(key))closed.set(key,head.point)
        const start=closed.get(key)
        assert.ok(head.point.distanceTo(start.clone().applyMatrix4(lid.matrixWorld))<1e-6)
        if(hatch)assert.ok(head.point.y>start.y+.3*hatch,'upright screw did not lift')
        else assert.ok(head.point.distanceTo(start)<1e-6,'screw failed to reseat')
      }
      // Measure the lowest lid surface from below, including the rear
      // edge of each guard where the original airbox intersected the fans.
      for(const x of [1.635,1.727,1.79,1.84]){
        const z=s*.225
        const top=cast([x,1,z],[0,-1,0],.3).intersectObject(fans)[0]?.point.y
        const underside=cast([x,.4,z],[0,1,0],1.5).intersectObject(lid)[0]?.point.y
        assert.ok(top>.775&&top<.79,'missing fixed fan or guard at '+[x,z])
        assert.ok(underside-top>.015,'rear lid fouls fan at '+[x,z,hatch])
      }
    }
  }
})
