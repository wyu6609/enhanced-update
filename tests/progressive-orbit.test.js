import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group,PerspectiveCamera} from 'three'
import {loaders} from '../src/vehicleLoaders.js'
import {prepareVehicle} from '../src/progressiveLoad.js'

const setup=tier=>({
  profile:{tier},signal:new AbortController().signal,
  scene:new Group(),camera:new PerspectiveCamera(18,1.3),
  grid:new Group(),shadow:new Group(),frameCamera(){},progress(){}
})
const snapshot=scene=>{
  const meshes=[]
  scene.traverse(mesh=>{
    if(mesh.isMesh)meshes.push([mesh.userData.part,mesh.name,mesh.geometry.attributes.position.count,
      mesh.geometry.index?.count,mesh.material.name].join('/'))
  })
  return meshes.sort()
}
const assembled={mode:'all',amount:0,doors:{},reducedMotion:{matches:true},mobile:false}
const angles=Array.from({length:8},(_,i)=>({yaw:i*45,pitch:18,zoom:1}))
function cameras(studio,car){
  return angles.map(orbit=>{
    car.draw(assembled,orbit)
    return [...studio.camera.position.toArray(),studio.camera.zoom]
  })
}
// The full sweep covers the shared viewer. RAV4 and Juniper have their
// own rig and batch tests. Use FLEET_QA=1 to check every shared car.
const vehicles=process.env.FLEET_QA==='1'
  ? Object.keys(loaders).filter(id=>id!=='rav4'&&id!=='juniper')
  : ['crv','highlander','m3','accord','4runner','outback','taycanct','chiron']
for(const id of vehicles)for(const tier of ['Low','High']){
  test(id+' '+tier+' progressive orbit preserves framing, picking and full geometry',async t=>{
    const prior=globalThis.requestAnimationFrame
    globalThis.requestAnimationFrame=f=>setImmediate(()=>f(performance.now()))
    t.after(()=>{if(prior)globalThis.requestAnimationFrame=prior;else delete globalThis.requestAnimationFrame})
    const mod=await loaders[id]()
    const a=setup(tier),b=setup(tier)
    const original=await mod.loadCar(a)
    t.after(()=>original.dispose())
    const expected=cameras(a,original)
    const options={}
    prepareVehicle(id,b.profile,b.signal,options)
    assert.equal(await options.module,mod)
    const claim=options.takeBody
    let claims=0
    if(claim)b.takeBody=()=>{claims++;return claim()}
    const frames=[]
    b.preview=car=>{frames.push(cameras(b,car));return true}
    const complete=await mod.loadCar(b)
    t.after(()=>complete.dispose())
    options.finishBody?.()
    assert.equal(options.takeBody,undefined)
    assert.equal(options.discardBody,undefined)
    assert.equal(claims,claim?1:0)
    assert.deepEqual(frames,[expected])
    assert.deepEqual(cameras(b,complete),expected)
    assert.deepEqual(snapshot(b.scene),snapshot(a.scene))
    for(const state of [{amount:.85},{xray:true},{mode:'engine'},{}]){
      original.draw({...assembled,...state},angles[1])
      complete.draw({...assembled,...state},angles[1])
      assert.deepEqual(b.camera.position.toArray(),a.camera.position.toArray())
    }
  })
}

test('production explorer enables every vehicle without requiring a pilot or diagnostics',async t=>{
  const prior=globalThis.location
  t.after(()=>{if(prior)globalThis.location=prior;else delete globalThis.location})
  globalThis.location=new URL('https://wyu6609.github.io/enhanced-update/')
  const {progressiveFor,assembledTest,beginLoad}=await import('../src/loadTiming.js?production')
  for(const id of Object.keys(loaders))assert.equal(progressiveFor(id),true,id)
  assert.equal(assembledTest,false)
  assert.equal(beginLoad('crv',false),undefined)
})
