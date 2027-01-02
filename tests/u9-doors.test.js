import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,Raycaster,Vector3} from 'three'
import {loadFleet} from '../src/cars/fleetBody.js'
import {u9Panels} from '../src/cars/u9Body.js'
import {fitU9Doors} from '../src/cars/u9Doors.js'
import {fitU9Cockpit} from '../src/cars/u9Cockpit.js'

for(const low of [false,true])test('U9 door returns and moving lift supports, low='+low,async t=>{
  const body=await loadFleet('u9',{profile:{low}}),parts=[],root=new Group()
  t.after(()=>body.dispose())
  body.install((name,system)=>{
    const group=new Group()
    root.add(group)
    parts.push({name,system,group})
    return group
  })
  const get=name=>parts.find(p=>p.name===name).group
  const initial=new Box3().setFromObject(root,true)
  fitU9Doors(parts,{low})
  fitU9Cockpit(parts,{low})
  const shell=get('Body shell and wheel arches'),panels=u9Panels(parts)
  const sides=[['Driver',1],['Passenger',-1]]
  const closed=new Box3().setFromObject(root,true)
  assert.ok(closed.equals(initial))

  // Check the fitted surfaces, not just the animation of the top-level
  // groups. A wrong transfer leaves holes while their matrices still match.
  for(const [label,s] of sides){
    const door=get(label+' front door')
    for(const x of [-.57,-.35,-.11])for(const z of [.825,.857,.891]){
      const ray=new Raycaster(new Vector3(x,.7,s>0?z:-z-.006),new Vector3(0,-1,0))
      assert.ok(ray.intersectObjects(shell.children).some(h=>h.point.y>.31&&h.point.y<.42),
        label+' missing fixed carbon sill at '+x+', '+z)
    }
    const inside=new Raycaster(new Vector3(-.53,.694,0),new Vector3(0,0,s))
    assert.ok(inside.intersectObjects(door.children).some(h=>h.distance<.61),label+' door pull')
    const liner=new Raycaster(new Vector3(-.91,.64,0),new Vector3(0,0,s))
    assert.ok(liner.intersectObjects(door.children).some(h=>h.distance<.96),label+' inner liner')
    const belt=new Raycaster(new Vector3(.283,.754,0),new Vector3(0,0,s))
    assert.ok(belt.intersectObjects(shell.children).some(h=>h.distance<.68),label+' belt buckle')
    const jamb=new Raycaster(new Vector3(0,.78,s>0?.925:-.931),new Vector3(1,0,0))
    assert.ok(jamb.intersectObjects(shell.children).some(h=>
      h.distance<.52&&h.object.material.userData.bodyPaint),label+' missing quarter-panel return')
  }

  for(const front of [0,.1,.2,.3,.4,.5,.6,.7,.8,.9,1,.55,.15,0]){
    panels.set({front})
    for(const [label,s] of sides){
      const door=get(label+' front door')
      assert.ok(get(label+' front door glass').matrix.equals(door.matrix))
      assert.ok(get(label+' mirror').matrix.equals(door.matrix))
      assert.equal(get(label+' quarter glass').quaternion.w,1)
      assert.equal(get(label+' carbon bucket seat').quaternion.w,1)
      const piston=shell.children.find(m=>m.name==='Butterfly door lift piston'&&m.position.z*s>0)
      const pin=new Vector3(-.813,.763,s>0?.856:-.862).applyMatrix4(door.matrix)
      const tip=new Vector3(0,1,0).applyMatrix4(piston.matrix)
      assert.ok(piston.scale.y>0&&tip.distanceTo(pin)<1e-8,label+' detached lift rod')
      const link=side=>shell.children.find(m=>m.name==='Butterfly hinge '+side+' link'&&m.position.z*s>0)
      const inner=link('inner'),outer=link('outer')
      const endpoint=m=>new Vector3(0,.176,0).applyMatrix4(m.matrix)
      assert.ok(endpoint(inner).distanceTo(outer.position)<1e-8,label+' separated hinge')
      const anchor=new Vector3(-.869,.704,s>0?.927:-.933).applyMatrix4(door.matrix)
      assert.ok(endpoint(outer).distanceTo(anchor)<1e-8,label+' unseated hinge')
      const bounds=new Box3().setFromObject(door,true)
      assert.ok(bounds.min.y>.11)
      if(front===1){
        assert.ok(bounds.max.y>1.95&&bounds.max.y<2.15)
        assert.ok((s>0?bounds.min.z:-bounds.max.z)>.92)
      }
    }
  }
  panels.restore()
  assert.ok(new Box3().setFromObject(root,true).equals(closed))
})
