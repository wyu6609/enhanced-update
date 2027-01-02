import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,Matrix4,PerspectiveCamera,Raycaster,Vector3} from 'three'
import {loadCar} from '../src/altima.js'
import {renderProfile} from '../src/renderQuality.js'
import {createGlassFade} from '../src/animation/transparency.js'

test('Altima S keeps glazing, seals, trunk details and lamps on the correct panels',async t=>{
  const next=globalThis.requestAnimationFrame
  globalThis.requestAnimationFrame=fn=>queueMicrotask(fn)
  t.after(()=>{if(next)globalThis.requestAnimationFrame=next
    else delete globalThis.requestAnimationFrame})
  const scene=new Group(),camera=new PerspectiveCamera(18,1.6)
  const car=await loadCar({scene,camera,profile:renderProfile({cores:4,memory:4,dpr:1},'Low'),
    grid:{},shadow:{},glassFade:createGlassFade(),progress(){}})
  t.after(()=>car.dispose())
  const get=name=>{
    const obj=scene.getObjectByName(name)
    assert.ok(obj,name)
    return obj
  }
  const rest=new Matrix4()
  const pose=doors=>{
    car.draw({mode:'all',amount:0,doors},{yaw:130,pitch:28,zoom:1})
    scene.updateMatrixWorld(true)
  }
  pose({})
  for(const side of ['Left','Right']){
    const box=new Box3().setFromObject(get(side+' front door'))
    assert.ok(Math.max(box.max.z,-box.min.z)>1,'outboard mirror missing')
  }
  for(const doors of [{front:.5,rear:.2,hood:.75},{rear:1,hatch:.42},{front:1,rear:1,hood:1,hatch:1},{}]){
    pose(doors)
    for(const [side,sign] of [['Left',1],['Right',-1]]){
      for(const row of ['front','rear']){
        const name=side+' '+row+' door',door=get(name)
        assert.ok(door.matrixWorld.equals(get(name+' glass').matrixWorld),name+' glass')
        assert.equal(door.rotation.y*sign<-.001,!!doors[row],name+' swing')
        if(!doors[row])assert.ok(door.matrixWorld.equals(rest),name+' did not reseat')
      }
      assert.ok(get(side+' rear lamp').matrixWorld.equals(rest))
    }
    const lid=get('Trunk lid')
    assert.ok(get('Trunk return and plate relief').matrixWorld.equals(lid.matrixWorld))
    assert.equal(lid.rotation.z>0,!!doors.hatch)
    assert.equal(get('Hood').rotation.z<0,!!doors.hood)
    for(const fixed of ['Rear glass','Windshield','Roof and quarter panels','Fitted cargo well and threshold'])
      assert.ok(get(fixed).matrixWorld.equals(rest),fixed)
  }
  // The previous floor was sized for a wider opening and pierced the rear fascia.
  const liner=get('Fitted cargo well and threshold')
  for(const side of [-1,1])for(const z of [.57,.62,.63,.64]){
    const ray=new Raycaster(new Vector3(3,.748,z*side),new Vector3(-1,0,0))
    const hit=ray.intersectObjects([get('Rear bumper'),liner],true)[0]
    assert.ok(hit&&hit.object!==liner,'exposed lining at '+z*side)
  }
  // The splash guard must tuck into the bumper return at the grille
  // and around both corners, with clearance below the service hatch.
  const guard=get('Engine splash shield and oil service flap')
  const bumper=get('Front bumper and grille')
  assert.ok(new Box3().setFromObject(guard).min.y>.15,'low splash guard')
  for(const side of [-1,1])for(const [x,z] of [[-2.257,.1],[-2.257,.335],[-2.237,.55],[-2.183,.65],[-2.063,.8]]){
    const ray=new Raycaster(new Vector3(x,0,z*side),new Vector3(0,1,0))
    const skin=ray.intersectObject(guard,true)[0]
    const lip=ray.intersectObject(bumper,true)[0]
    assert.ok(skin&&lip&&Math.abs(skin.distance-lip.distance)<.009,'detached splash guard at '+z*side)
  }
})
