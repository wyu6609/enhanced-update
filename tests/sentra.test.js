import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,Vector3} from 'three'
import {loadSentra} from '../src/directory/sentraImported.js'
import {createPanelMotion} from '../src/cars/panelMotion.js'

test('Sentra body fits the chassis and all six hinged panels return to rest',async()=>{
  const body=await loadSentra()
  const parts=[],bounds=new Box3()
  body.install((name,system)=>{
    const group=new Group()
    parts.push({name,system,group})
    return group
  })
  for(const part of parts){
    part.bounds=new Box3().setFromObject(part.group)
    assert.ok(!part.bounds.isEmpty(),part.name)
    bounds.union(part.bounds)
  }
  const size=bounds.getSize(new Vector3())
  assert.ok(Math.abs(size.x-4.646)<.015)
  assert.ok(Math.abs(bounds.max.y-1.445)<.015)
  assert.ok(parts.some(p=>p.system==='cab'))
  const panels=createPanelMotion(parts,'sentra')
  for(const [key,count] of Object.entries({front:2,rear:2,hood:1,hatch:1})){
    panels.set({[key]:1})
    assert.equal(parts.filter(p=>p.group.quaternion.w!==1).length,count,key)
    panels.restore()
    assert.ok(parts.every(p=>p.group.quaternion.w===1&&p.group.position.lengthSq()===0))
  }
  body.dispose()
})
