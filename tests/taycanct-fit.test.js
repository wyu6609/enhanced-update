import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Raycaster,Vector3} from 'three'
import {loadTaycanCT} from '../src/cars/taycanctImported.js'

const car=await loadTaycanCT()
const parts=new Map()
car.install(name=>{
  const g=new Group()
  parts.set(name,g)
  return g
})
function distance(group,material,origin,direction){
  const ray=new Raycaster(new Vector3(...origin),new Vector3(...direction))
  return ray.intersectObject(group).find(hit=>hit.object.material.name===material)?.distance
}

test('Cross Turismo front markers are seated on their own fender moldings ahead of each tire',()=>{
  for(const s of [-1,1]){
    const fender=parts.get((s>0?'Driver':'Passenger')+' front fender')
    const lens=fender.children.find(m=>m.material.name==='Side marker')
    const p=lens.geometry.attributes.position
    for(let i=0;i<p.count;i++){
      const radius=Math.hypot(p.getX(i)+1.452,p.getY(i)-.356)
      assert.ok(radius>.413,'marker must clear the wheel opening')
    }
    for(const [x,y] of [[-1.88,.69],[-1.82,.695],[-1.78,.697],[-1.74,.705],[-1.72,.71]]){
      const depth=name=>distance(fender,name,[x,y,s*1.2],[0,0,-s])
      const gap=depth('Shadowline trim')-depth('Side marker')
      assert.ok(gap>0&&gap<.003,'lens must sit flush against trim: '+gap)
    }
  }
})

test('Taycan climate screen is backed across its face by the center console assembly',()=>{
  const group=parts.get('Center console and climate controls')
  for(const x of [-.37,-.32,-.28,-.235])for(const z of [-.06,0,.06]){
    const depth=name=>distance(group,name,[x,1,z],[0,-1,0])
    const gap=depth('Bordeaux fascia')-depth('Anti-glare display')
    assert.ok(gap>0&&gap<.006,'unmounted climate panel: '+gap)
  }
})
