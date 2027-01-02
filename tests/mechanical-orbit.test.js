import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,PerspectiveCamera} from 'three'
import {loaders} from '../src/vehicleLoaders.js'
import {vehicleActivity} from '../src/audio/activity.js'
import {createGlassFade} from '../src/animation/transparency.js'
import {renderProfile} from '../src/renderQuality.js'

// Cover both a running engine on rubber mounts and the Plaid's concealed
// battery cells, folding doors and independently driven front and rear motors.
for(const id of ['rs5','modelx'])test(id+' camera changes keep the previous layout only while it is current',async t=>{
  const prior=globalThis.requestAnimationFrame
  globalThis.requestAnimationFrame=fn=>queueMicrotask(fn)
  t.after(()=>{if(prior)globalThis.requestAnimationFrame=prior;else delete globalThis.requestAnimationFrame})
  const scene=new Group(),camera=new PerspectiveCamera(18,1.5)
  const renderer={domElement:{clientWidth:1200,clientHeight:800},setDrawingBufferSize(){},setViewport(){},render(){}}
  const profile=renderProfile({dpr:1,cores:4,memory:4},'Low')
  const car=await (await loaders[id]()).loadCar({scene,camera,renderer,profile,grid:{},shadow:{},
    glassFade:createGlassFade(),progress(){}})
  t.after(()=>car.dispose())
  const orbit={yaw:46,pitch:24,zoom:1}
  const state={mode:'all',amount:0,engineTime:.4,transparency:75}
  const shell=car.assemblies.find(p=>p.system==='body'&&p.meshes.length)
  const position=shell.group.position,set=position.set
  let resets=0
  position.set=function(...args){resets++;return set.apply(this,args)}
  assert.equal(car.draw(state,orbit),false,'newly installed parts require a full matrix pass')
  scene.updateMatrixWorld(true)
  const framed=camera.position.clone(),initial=resets
  orbit.yaw+=90
  assert.equal(car.draw(state,orbit),true,'only the camera changed')
  assert.ok(initial>0&&camera.position.distanceTo(framed)>1)
  assert.equal(resets,initial,'camera motion alone does not reset body transforms')
  delete position.set
  for(const change of [
    {engineTime:.6},{activity:vehicleActivity(id,state)},{doorMoves:{}},{doors:{front:.7}},
    {xray:true},{amount:1},{transition:{}},{knoll:true},{mode:'cab'}
  ]){
    assert.equal(car.draw({...state,...change},orbit),false,'recompute transforms for '+Object.keys(change)[0])
    scene.updateMatrixWorld(true)
    car.draw(state,orbit)
    scene.updateMatrixWorld(true)
  }

  function snapshot(){
    scene.updateMatrixWorld(true)
    camera.updateMatrixWorld(true)
    const values=[...camera.matrixWorld.elements,...camera.projectionMatrix.elements]
    scene.traverse(node=>{
      values.push(...node.matrixWorld.elements,node.visible,node.renderOrder)
      if(node.isMesh)values.push(node.material.id,node.material.opacity,node.geometry.drawRange.count)
    })
    return values
  }
  // A moving door requests a complete pass even if its position has not
  // changed. Compare each orbit frame with that pass at the same instant.
  function check(patch={},pick=false){
    Object.assign(state,patch)
    state.activity=vehicleActivity(id,state)
    orbit.yaw+=17
    car.draw(state,orbit)
    const actual=snapshot(),hit=pick&&car.pick(0,0)
    car.draw({...state,doorMoves:{}},orbit)
    const expected=snapshot()
    assert.deepEqual(actual,expected)
    if(pick)assert.deepEqual(car.pick(0,0),hit)
    car.draw(state,orbit)
  }
  check({},true)
  check({engineTime:1.27})
  check({engineTime:1.47})
  check({transparency:0})
  const doors={front:.6,hatch:1}
  check({doors})
  check()
  doors.front=1
  doors.wings=1
  doors.hatch=0
  check()
  check({doors:null})
  check({amount:.7})
  check({amount:1})
  check()
  check({amount:0,xray:true})
  check({engineTime:3.54,transparency:75},true)
  check({xray:false,knoll:true})
  check({knoll:false})
  check({mode:'cab'})
  check({mode:'all',context:true,selected:{key:shell.key}})
  check({context:false,selected:null})
  car.renderFilm(13,orbit,0)
  check({},true)
})
