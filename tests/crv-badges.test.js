import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,Raycaster,Vector3} from 'three'
import {loadCRVBody} from '../src/cars/crvImported.js'
import {createPanelMotion} from '../src/cars/panelMotion.js'

function bounds(m){return new Box3().setFromObject(m,true)}

test('Sport Touring Hybrid badges follow the imported liftgate skin and hinge',async()=>{
  const parts=[]
  ;(await loadCRVBody()).install((name,system,offset)=>{
    const group=new Group()
    group.name=name
    parts.push({name,system,offset,group})
    return group
  },parts)
  for(const p of parts)p.bounds=bounds(p.group)
  const gate=parts.find(p=>p.name==='Liftgate').group
  gate.updateMatrixWorld(true)
  const badges=new Map(gate.children.filter(m=>m.userData.badge).map(m=>[m.userData.badge,m]))
  assert.equal(badges.size,7)
  const get=name=>badges.get(name)
  for(const n of ['CR-V','HYBRID','HYBRID plaque','HYBRID blue accent','SPORT','TOURING','TOURING plaque'])assert.ok(get(n),n)
  for(const n of ['CR-V','HYBRID','HYBRID plaque','HYBRID blue accent'])assert.ok(bounds(get(n)).min.z>.4,n)
  for(const n of ['SPORT','TOURING','TOURING plaque'])assert.ok(bounds(get(n)).max.z<-.4,n)
  assert.ok(bounds(get('HYBRID')).max.y<bounds(get('CR-V')).min.y)
  assert.ok(bounds(get('TOURING')).max.y<bounds(get('SPORT')).min.y)
  const chrome=gate.children.find(m=>m.material.name==='Satin chrome')
  assert.ok(bounds(chrome).min.y>1,'wrong donor badge still present')
  assert.ok([1.16,1.18,1.20,1.22].some(y=>[-.04,-.025,0,.025,.04].some(z=>new Raycaster(new Vector3(3,y,z),new Vector3(-1,0,0)).intersectObject(chrome).length)),'central H missing')
  const paint=gate.children.find(m=>m.material.userData.bodyPaint)
  for(const [name,m] of badges){
    assert.equal(m.parent,gate)
    const p=m.geometry.attributes.position
    assert.ok(m.geometry.index?.count>0,name+' must remain indexed')
    for(let i=0;i<p.count;i+=Math.max(1,Math.floor(p.count/50))){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
      const hit=new Raycaster(new Vector3(3,y,z),new Vector3(-1,0,0)).intersectObject(paint)[0]
      assert.ok(hit&&x-hit.point.x>-.00001&&x-hit.point.x<.005,name+' floats or intersects')
      assert.ok(Math.abs(Math.hypot(m.geometry.attributes.normal.getX(i),m.geometry.attributes.normal.getY(i),m.geometry.attributes.normal.getZ(i))-1)<.01,name+' normal')
    }
  }
  const point=new Vector3().fromBufferAttribute(get('CR-V').geometry.attributes.position,0)
  const world=()=>get('CR-V').localToWorld(point.clone())
  const closed=world()
  const motion=createPanelMotion(parts,'crv')
  motion.set({hatch:1})
  gate.updateMatrixWorld(true)
  assert.ok(world().distanceTo(closed)>.15,'badge failed to lift with hatch')
  motion.set({hatch:0})
  gate.updateMatrixWorld(true)
  assert.ok(world().distanceTo(closed)<1e-7,'badge failed to return with hatch')
})
