import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,Vector3} from 'three'
import {u9Body,u9Panels} from '../src/cars/u9Body.js'
import {u9Motors,u9Chassis} from '../src/cars/u9Mechanical.js'

test('U9 clamshells remain parked during butterfly door motion and open independently on demand',()=>{
  const parts=[],root=new Group()
  function part(name,system){
    const group=new Group()
    parts.push({name,group,system})
    root.add(group)
    return group
  }
  u9Body({part})
  u9Motors({part})
  u9Chassis({part})
  const find=name=>parts.find(p=>p.name.startsWith(name)).group
  assert.equal(parts.filter(p=>/motor rotor$/.test(p.name)).length,4)
  assert.equal(parts.filter(p=>/DiSus-X/.test(p.name)).length,4)
  assert.ok(!parts.some(p=>p.system==='engine'))
  for(const key of ['body','cab','frame','battery','hybrid','gearbox','drive','suspension','wheels','brakes','charging','cooling']){
    const selection=parts.filter(p=>p.system===key)
    assert.ok(selection.length,key)
    for(const p of selection)assert.ok(!new Box3().setFromObject(p.group,true).isEmpty(),p.name)
  }
  assert.equal(parts.filter(p=>/electric cooling fan$/.test(p.name)).length,2)
  assert.equal(parts.filter(p=>/pixel headlight$/.test(p.name)).length,2)
  assert.ok(find('Full-width rear lamp'))
  const bounds=new Box3().setFromObject(root,true)
  assert.ok(Math.abs(bounds.max.x-bounds.min.x-4.966)<.0001)
  assert.ok(Math.abs(bounds.max.y-1.311)<.0001)
  const panels=u9Panels(parts),hood=find('Front clamshell'),rear=find('Rear clamshell'),wing=find('Carbon rear wing')
  panels.apply(4.2)
  for(const group of [hood,rear,wing])assert.equal(group.quaternion.w,1)
  for(const [label,s] of [['Driver',1],['Passenger',-1]]){
    const door=find(label+' front door')
    const corner=new Vector3(.72,.82,s*.87).applyMatrix4(door.matrix)
    assert.ok(corner.y>1.65&&corner.z*s>1.4)
    assert.ok(door.matrix.equals(find(label+' front door glass').matrix))
    assert.ok(door.matrix.equals(find(label+' front door mirror').matrix))
  }
  panels.set({hood:1})
  assert.ok(hood.rotation.z>.85)
  assert.equal(rear.quaternion.w,1)
  panels.set({hatch:1})
  assert.equal(hood.quaternion.w,1)
  assert.ok(rear.rotation.z>.85)
  assert.ok(new Vector3(2.21,.914,0).applyMatrix4(rear.matrix).y>1.48)
  assert.ok(rear.matrix.equals(wing.matrix))
  panels.restore()
  assert.ok(new Box3().setFromObject(root,true).equals(bounds))
})
