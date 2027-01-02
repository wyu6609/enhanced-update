import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,PerspectiveCamera} from 'three'
import {loaders} from '../src/vehicleLoaders.js'
import {createGlassFade} from '../src/animation/transparency.js'
import {renderProfile} from '../src/renderQuality.js'
import {prepare} from '../src/directory/refined.js'
import {bodyFinish} from '../src/paint.js'
import {createVehicleLights} from '../src/vehicleLights.js'

// The same GLTF finish appears on separate primitives and moving panels.
// Only the opaque, unchanged copies should collapse to one material.
for(const [id,name,transmission] of [
 ['edge','R_Front_Seat_black.027',[30,30,30,30,30,30,50]],
 ['bronco2','BRBumperFront_XSG3',Array(11).fill(100)],
 ['mazda3hatch','Mazda_3MI_Leather_Inst_017',Array(16).fill(100)],
 ['broncosport','Carro_Plastico',[]],
])test(id+' shares stock trim but keeps optics, paint and part ownership',async t=>{
 const body=await prepare(id),root=new Group()
 const meshes=[]
 t.after(()=>body.dispose())
 body.install(name=>{
  const owner=new Group()
  owner.name=name
  root.add(owner)
  return owner
 })
 root.traverse(m=>{if(m.isMesh)meshes.push(m)})
 const lamp=m=>/lamp$/.test(m.name)
 const trim=meshes.filter(m=>m.material.name===name&&!lamp(m))
 assert.ok(new Set(trim.map(m=>m.parent)).size>4)
 // Keep the distinct IDs for separated views and only share the installed trim.
 assert.ok(new Set(trim.map(m=>m.material)).size>4)
 if(id.startsWith('bronco'))assert.ok(new Set(trim.map(m=>m.material.userData.donorIndex)).size>4)
 const prior=meshes.map(m=>m.material)
 body.renderInstalled(()=>{
  assert.equal(new Set(trim.map(m=>m.material)).size,1)
  assert.ok(!meshes.some(m=>lamp(m)&&m.material===trim[0].material))
 })
 assert.throws(()=>body.renderInstalled(()=>{throw Error('interrupted render')}),/interrupted render/)
 for(const [i,m] of meshes.entries())assert.equal(m.material,prior[i])

 const optics=meshes.filter(m=>m.material.transmission>0)
 assert.deepEqual(optics.map(m=>Math.round(m.material.transmission*100)).sort((a,b)=>a-b),transmission)
 const original=meshes.map(m=>m.material)
 const colors=original.map(m=>m.color.getHex())
 const paint=bodyFinish(root,id)
 assert.ok(paint.size>0)
 paint.apply(0xff0077)
 for(const [i,m] of original.entries()){
  assert.equal(m.color.getHex(),m.userData.bodyPaint?0xff0077:colors[i],m.name)
 }
 if(id==='edge'){
  // A few triangles on the bumper coincide. Three sorts opaque meshes by
  // material ID, so the factory paint must still draw over the black trim.
  const bumper=meshes.filter(m=>m.name==='Front bumper')
  const black=bumper.find(m=>m.material.name===name)
  const panel=bumper.find(m=>m.material.userData.bodyPaint)
  assert.ok(black.material.id<panel.material.id)
  // The liftgate lining and console share a source with different overrides.
  const white=original.filter(m=>m.name==='Front_Console_white.033')
  assert.deepEqual(new Set(white.map(m=>m.color.getHex())),new Set([0xf8f8f8,0x15191d]))
 }
 if(id==='bronco2'){
  const chassis=meshes.filter(m=>m.material.name==='BRChassis_XZSG1')
  const painted=chassis.filter(m=>m.material.userData.bodyPaint)
  assert.deepEqual(new Set(painted.map(m=>m.material.userData.donorIndex)),new Set([25,27,32,45,133]))
  assert.ok(chassis.some(m=>m.material.color.getHex()!==0xff0077))
 }
 const lights=createVehicleLights(root,id)
 t.after(()=>lights.dispose())
 lights.apply('high',15)
 if(id!=='bronco2')assert.ok(meshes.some((m,i)=>lamp(m)&&m.material!==original[i]))
 for(const [i,m] of meshes.entries())if(!lamp(m))assert.equal(m.material,original[i])
 lights.restore()
 for(const [i,m] of meshes.entries())assert.equal(m.material,original[i])
})

test('Edge restores the exact trim material order for the distant overhead camera',async t=>{
 const prior=globalThis.requestAnimationFrame
 globalThis.requestAnimationFrame=queueMicrotask
 t.after(()=>{if(prior)globalThis.requestAnimationFrame=prior;else delete globalThis.requestAnimationFrame})
 const scene=new Group(),camera=new PerspectiveCamera(18,1.5)
 const profile=renderProfile({dpr:1,cores:4,memory:4},'Low')
 const car=await (await loaders.edge()).loadCar({scene,camera,profile,grid:{},shadow:{},
   glassFade:createGlassFade(),progress(){}})
 t.after(()=>car.dispose())
 const trim=[]
 scene.traverse(m=>{if(m.material?.name==='R_Front_Seat_black.027'&&!/lamp$/.test(m.name))trim.push(m)})
 const ids=()=>trim.map(m=>m.material.id)
 const original=ids(),state={mode:'all',amount:0},orbit={yaw:29,pitch:18,zoom:1}
 assert.ok(new Set(original).size>4)
 car.draw(state,orbit)
 car.renderInstalled(()=>assert.equal(new Set(ids()).size,1))
 assert.deepEqual(ids(),original)
 for(const change of [{knoll:true},{amount:1}]){
   car.draw({...state,...change},orbit)
   assert.deepEqual(ids(),original)
   car.draw(state,orbit)
   car.renderInstalled(()=>assert.equal(new Set(ids()).size,1))
   assert.deepEqual(ids(),original)
 }
})
