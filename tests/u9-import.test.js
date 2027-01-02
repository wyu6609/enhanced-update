import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,Vector3} from 'three'
import {loadFleet} from '../src/cars/fleetBody.js'
import {u9Panels} from '../src/cars/u9Body.js'

test('U9 butterfly doors carry their glazing and mirrors without moving the seat trim',async t=>{
  const body=await loadFleet('u9'),root=new Group(),parts=[]
  t.after(()=>body.dispose())
  assert.ok(body.includesCabin)
  body.install((name,system)=>{
    const group=new Group()
    root.add(group)
    group.name=name
    parts.push({name,system,group})
    return group
  })
  const get=name=>root.getObjectByName(name)
  const bounds=name=>new Box3().setFromObject(get(name),true)
  const initial=new Box3().setFromObject(root,true)
  assert.ok(Math.abs(initial.getSize(new Vector3()).x-4.966)<.002)
  const panels=u9Panels(parts)
  panels.set({front:1})
  for(const label of ['Driver','Passenger']){
    const door=get(label+' front door')
    assert.ok(door.rotation.z>.9)
    for(const key of [' front door glass',' mirror'])assert.ok(get(label+key).matrix.equals(door.matrix))
    const seat=get(label+' carbon bucket seat')
    assert.equal(seat.quaternion.w,1)
    assert.ok(parts.find(p=>p.group===seat).system==='cab')
  }
  panels.set({hood:1})
  assert.ok(get('Hood').rotation.z>.9)
  assert.equal(get('Rear clamshell').quaternion.w,1)
  panels.set({hatch:1})
  const lid=get('Rear clamshell')
  assert.ok(lid.rotation.z>.9)
  const hinge=new Vector3(.765,1.215,0)
  assert.ok(hinge.clone().applyMatrix4(lid.matrix).distanceTo(hinge)<1e-6)
  assert.ok(new Vector3(2.31,.9,0).applyMatrix4(lid.matrix).y>2.2)
  for(const label of ['Driver','Passenger'])assert.equal(get(label+' rear lamp').quaternion.w,1)
  assert.ok(get('Rear clamshell').matrix.equals(get('Carbon rear wing and pylons').matrix))
  assert.equal(get('Rear diffuser').quaternion.w,1)
  panels.restore()
  for(const label of ['Driver','Passenger']){
    const door=bounds(label+' front door')
    assert.ok((label==='Driver'?door.min.z:-door.max.z)>.54)
    const lamp=bounds(label+' rear lamp')
    assert.ok(lamp.min.y>.72&&lamp.max.y<.91)
    assert.ok((label==='Driver'?lamp.min.z:-lamp.max.z)>-.05)
  }
  assert.ok(new Box3().setFromObject(root,true).equals(initial))
})
