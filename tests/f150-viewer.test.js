import {assertPowertrainXray} from './powertrainXray.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {Box3,Group,Scene,PerspectiveCamera,Vector3} from 'three'
import {loadCar} from '../src/f150.js'
import {renderProfile} from '../src/renderQuality.js'

test('Ford X-ray reveals moving parts and restores finishes, framing and selection',async t=>{
  const parent=new Scene(),scene=new Group(),camera=new PerspectiveCamera(18,1.6)
  parent.add(scene)
  const passes=[]
  const renderer={
    domElement:{clientWidth:400,clientHeight:600},autoClear:true,
    setDrawingBufferSize(){},clear(){},
    setViewport(...rect){this.rect=rect},
    render(world,cam){
      assert.equal(world,parent)
      assert.ok(cam.position.toArray().every(Number.isFinite))
      passes.push({rect:this.rect,visible:scene.children.filter(n=>n.visible).map(n=>n.name)})
    }
  }
  const previous=globalThis.requestAnimationFrame
  globalThis.requestAnimationFrame=fn=>queueMicrotask(fn)
  t.after(()=>{if(previous)globalThis.requestAnimationFrame=previous
    else delete globalThis.requestAnimationFrame})
  const profile=renderProfile({dpr:1,cores:4,memory:4},'Low')
  const car=await loadCar({renderer,profile,scene,camera,grid:{},shadow:{},progress(){}})
  const [x,y,z]=car.driverEye
  assert.ok(x>-.3&&x<-.1&&y>1.49&&y<1.65&&Math.abs(z-.514)<.02,'above the driver-side wheel')
  const group=name=>scene.children.find(p=>p.name===name)
  const block=group('Aluminum deep-skirt V8 block')
  const piston=group('Cylinder 1 forged piston')
  const roof=group('Twin-panel panoramic roof')
  let caseMesh
  block.traverse(m=>{if(m.isMesh)caseMesh=m})
  const original=caseMesh.material
  const pistonFinishes=new Map()
  piston.traverse(m=>{if(m.isMesh)pistonFinishes.set(m,m.material)})
  const orbit={yaw:44,pitch:20,zoom:1}
  const state={mode:'engine',amount:0,xray:true,engineTime:0}
  const draw=()=>{
    car.draw(state,orbit)
    camera.updateMatrixWorld()
    scene.updateMatrixWorld(true)
  }
  for(const amount of [.3,0]){
    car.draw({...state,mode:'all',amount,transparency:75},orbit)
    assertPowertrainXray(car,'f150')
  }
  draw()
  assert.equal(roof.visible,false)
  assert.ok(piston.visible && caseMesh.material.transparent)
  const slider=piston.children[0].children[0]
  const pos=slider.position.clone()
  state.engineTime=.5
  draw()
  assert.ok(Math.abs(slider.position.distanceTo(pos)-93)<1e-6)
  state.xray=false
  draw()
  assert.equal(caseMesh.material,original)
  assert.ok(car.pick(0,0)?.name)
  state.amount=1
  draw()
  assert.ok(piston.position.length()>0)
  state.mode='brakeControls'
  draw()
  assert.ok(group('Integrated brake hydraulic block').visible)
  assert.ok(group('Brake pressure motor and windings').visible)
  assert.equal(scene.children.filter(g=>g.name.startsWith('Brake line and flex hose - ')).length,4)
  state.mode='wheelBrake'
  draw()
  assert.ok(group('Front left vented brake rotor and hub hat').visible)
  assert.ok(group('Front left wheel speed sensor and lead').visible)
  assert.ok(!group('Front right vented brake rotor and hub hat').visible)
  assert.ok(!group('Integrated brake hydraulic block').visible)
  const film={yaw:0,pitch:0,zoom:1}
  for(let time=0;time<=90;time+=5){
    car.renderFilm(time,film,0)
    assert.ok(renderer.autoClear)
    assert.deepEqual(renderer.rect,[0,0,400,600])
    assert.equal(passes.length,time/5+1)
    assert.ok(passes.at(-1).visible.includes(roof.name))
    assert.ok(passes.at(-1).visible.length)
  }
  assert.ok(passes[5].visible.includes(piston.name))
  assert.ok(passes[5].visible.includes(roof.name))
  state.mode='all'
  state.amount=0
  draw()
  assert.ok(roof.visible)
  assert.equal(piston.position.length(),0)
  assert.equal(caseMesh.material,original)
  const nextPart=car.pick(0,0)
  assert.ok(nextPart)
  state.context=true
  state.selected={key:caseMesh.userData.part}
  draw()
  assert.equal(caseMesh.material.userData.inspected,true)
  assert.equal(caseMesh.material.color.getHex(),original.color.getHex())
  roof.traverseVisible(n=>{if(n.isMesh)assert.ok(n.material.uniforms?.fade)})
  assert.equal(car.pick(0,0)?.key,nextPart.key)
  state.context=false
  state.selected=null
  draw()
  assert.equal(caseMesh.material,original)
  state.mode='engine'
  state.highlight=true
  draw()
  assert.ok(roof.visible)
  roof.traverse(n=>{if(n.isMesh)assert.ok(n.material.transparent)})
  assert.equal(caseMesh.material.userData.inspected,true)
  assert.equal(caseMesh.material.color.getHex(),original.color.getHex())
  // Tap the projected block through the hood, allowing for the intake above it.
  const point=new Box3().setFromObject(block).getCenter(new Vector3()).project(camera)
  const hit=car.pick(point.x,point.y)
  assert.ok(hit)
  assert.equal(group(hit.name).visible,true)
  state.highlight=false
  draw()
  assert.ok(!roof.visible)
  assert.equal(caseMesh.material,original)
  assert.ok(group(hit.name).visible,'translucent body must not intercept a pick')
  for(const [mode,pattern] of [['headlights',/LED headlamp$/],['taillights',/LED tail lamp$/]]) {
    state.mode=mode
    draw()
    const lights=scene.children.filter(p=>p.visible)
    assert.equal(lights.length,2)
    assert.ok(lights.every(p=>pattern.test(p.name)))
  }
  const installed=time=>car.renderFilm(time,film,0,null,null,true)
  const count=passes.length
  installed(15)
  assert.ok(pistonFinishes.size)
  for(const [m,finish] of pistonFinishes)assert.equal(m.material,finish)
  assert.equal(passes.length,count+1)
  assert.ok(roof.visible && piston.visible && caseMesh.material.transparent)
  roof.traverse(n=>{if(n.isMesh)assert.ok(n.material.transparent)})
  assert.equal(piston.position.length(),0)
  const seated=slider.position.clone()
  installed(15.4)
  assert.ok(slider.position.distanceTo(seated)>0)
  car.renderFilm(15,film,0)
  assert.equal(passes.length,count+3)
  assert.ok(roof.visible)
  installed(15)
  assert.ok(slider.position.distanceTo(seated)<1e-6)
  // Even the chassis lift chapter must keep the cab seated at zero.
  for(const time of [15,77]){
    car.renderFilm(time,film,0,null,null,true,0)
    assert.ok(roof.visible&&roof.position.length()===0)
    assert.equal(caseMesh.material,original)
    roof.traverse(n=>{if(n.isMesh)assert.ok(!n.material.uniforms?.fade)})
  }
  state.mode='all'
  draw()
  assert.equal(caseMesh.material,original)
  car.dispose()
  assert.equal(scene.children.length,0)
})

test('all five Raptor R films have nine chapters, captions and local audio',()=>{
  const lines=JSON.parse(readFileSync(new URL('../src/ford/tour.json',import.meta.url)))
  for(const lang of ['en','cmn','zh','hi','bn-BD']){
    assert.equal(lines[lang].length,9)
    assert.ok(lines[lang].every(row=>row.length===3&&row.every(s=>s.trim().length)))
    assert.ok(existsSync(new URL('../public/media/f150-'+lang+'.mp3',import.meta.url)))
  }
})
