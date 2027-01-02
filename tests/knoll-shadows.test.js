import test from 'node:test'
import assert from 'node:assert/strict'
import {Mesh,MeshBasicMaterial,Scene,Vector3} from 'three'
import {contactSheet} from '../src/knollShadows.js'

test('capture only the car once per aligned layout, including portrait and instant entry',()=>{
  const scene=new Scene(),car=new Mesh(),plate=new Mesh()
  plate.layers.set(1)
  scene.add(car,plate)
  const sheet=contactSheet(scene)
  const receiver=scene.children.at(-1)
  let captures=0,target=null,mask
  const renderer={
    getRenderTarget:()=>target,
    setRenderTarget:value=>{target=value},
    render(world,camera){
      captures++
      mask=target
      assert.equal(world,scene)
      assert.ok(mask.width<=1024&&mask.height<=1024)
      assert.equal(mask.texture,receiver.material.uniforms.mask.value)
      assert.ok(camera.layers.test(car.layers))
      assert.ok(!camera.layers.test(plate.layers)&&!camera.layers.test(receiver.layers))
      camera.updateMatrixWorld()
      const corner=new Vector3(receiver.scale.x/2,0,-receiver.scale.z/2).project(camera)
      assert.ok(Math.abs(corner.x-1)<1e-6&&Math.abs(corner.y-1)<1e-6)
    }
  }
  sheet.fit(32,12,2)
  sheet.update(renderer,.7)
  assert.equal(captures,0)
  assert.equal(receiver.visible,false)
  for(const t of [.8,.95,1,1,.9,.4,1])sheet.update(renderer,t)
  assert.equal(captures,1)
  assert.ok(mask.width>mask.height)
  sheet.fit(12,32,2)
  sheet.update(renderer,1)
  assert.equal(captures,2)
  assert.ok(mask.height>mask.width)
  assert.equal(target,null)
  assert.equal(scene.overrideMaterial,null)
  let disposed=false
  mask.addEventListener('dispose',()=>{disposed=true})
  sheet.dispose()
  assert.ok(disposed)
  assert.deepEqual(scene.children,[car,plate])
})

test('a failed shadow pass restores the previous material and render target',()=>{
  const scene=new Scene(),sheet=contactSheet(scene)
  const material=scene.overrideMaterial=new MeshBasicMaterial()
  const previous={}
  let target=previous
  const renderer={
    getRenderTarget:()=>target,
    setRenderTarget:value=>{target=value},
    render(){throw Error('interrupted capture')}
  }
  sheet.fit(8,10,1)
  assert.throws(()=>sheet.update(renderer,1),/interrupted capture/)
  assert.equal(scene.overrideMaterial,material)
  assert.equal(target,previous)
  sheet.dispose()
})
