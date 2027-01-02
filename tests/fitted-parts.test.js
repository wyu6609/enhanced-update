import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,PerspectiveCamera,Scene} from 'three'
import {renderProfile} from '../src/renderQuality.js'
import {Casting} from '../src/cars/castings.js'
import {packCasting} from '../src/cars/packCasting.js'
import {createGlassFade} from '../src/animation/transparency.js'

test('packing static fittings keeps position, index, colour and normal precision',()=>{
  const casting=new Casting()
  casting.rod(0x384657,[0,0,0],[.1,.9,.4],.067)
  const g=casting.merge()
  const {position,normal,color}=g.attributes,index=g.index
  packCasting(g)
  assert.equal(g.index,index)
  assert.equal(g.attributes.position,position)
  for(const [key,old] of [['color',color],['normal',normal]]){
    const packed=g.attributes[key]
    assert.ok(packed.normalized)
    assert.equal(2*packed.array.byteLength,old.array.byteLength)
    for(let i=0;i<old.count;i++)for(let j=0;j<3;j++)
      assert.ok(Math.abs(old.getComponent(i,j)-packed.getComponent(i,j))<.000016)
    packCasting(g)
    assert.equal(g.attributes[key],packed)
  }
  g.dispose()
})

for(const id of ['grandhighlander','sienna','model3']){
  test(id+' keeps parts selectable and restores enclosed moving parts on inspection',async t=>{
    const {loadCar}=await import('../src/'+id+'.js')
    const previous=globalThis.requestAnimationFrame
    globalThis.requestAnimationFrame=fn=>queueMicrotask(fn)
    t.after(()=>{if(previous)globalThis.requestAnimationFrame=previous
      else delete globalThis.requestAnimationFrame})
    const scene=new Group(),camera=new PerspectiveCamera(18,1.6)
    new Scene().add(scene)
    const profile=renderProfile({dpr:1,cores:4,memory:4},'Low')
    const car=await loadCar({profile,scene,camera,renderer:{},shadow:{},grid:{},
      progress(){},glassFade:createGlassFade()})
    t.after(()=>car.dispose())
    const ev=id==='model3'
    if(!ev){
      const count=row=>scene.children.filter(g=>g.name.startsWith('Row '+row+' seat ')).length
      assert.deepEqual([1,2,3].map(count),[2,2,3])
    }
    const part=scene.children.find(g=>ev?/^Front traction motor rotor/.test(g.name):/^Cylinder 1 piston/.test(g.name))
    assert.ok(part)
    const mesh=part.getObjectByProperty('isMesh',true)
    assert.ok(mesh)
    const geometry=mesh.geometry
    for(const state of [{},{xray:true},{amount:1},{},{doors:ev?{hood:1}:{hood:.5}},
      {mode:ev?'frontUnit':'engine'},{},{knoll:true},{}]){
      car.draw({mode:'all',amount:0,...state},{yaw:36,pitch:18,zoom:1})
      assert.equal(part.visible,true)
      assert.equal(mesh.visible,Object.keys(state).length>0,JSON.stringify(state))
      assert.equal(mesh.geometry,geometry)
    }
  })
}
