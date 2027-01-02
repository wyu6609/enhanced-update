import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,Raycaster,Vector3} from 'three'
import {loadFleet} from '../src/cars/fleetBody.js'
import {createPanelMotion} from '../src/cars/panelMotion.js'

test('C7 ZR1 hood lifts forward around the fixed blower and leaves both fenders in place',async t=>{
  const body=await loadFleet('zr1'),root=new Group()
  t.after(()=>body.dispose())
  body.install((name,system)=>{
    const group=new Group()
    group.name=name
    group.userData.system=system
    root.add(group)
    return group
  })
  const bounds=group=>new Box3().setFromObject(group,true)
  const parts=root.children.map(group=>({group,name:group.name,bounds:bounds(group)}))
  const motion=createPanelMotion(parts,'zr1')
  const hood=root.getObjectByName('Hood')
  const shell=root.getObjectByName('Body shell and wheel arches')
  const fenders=['Driver','Passenger'].map(s=>root.getObjectByName(s+' front fender'))
  const down=new Vector3(0,-1,0)
  const hit=(group,x,z)=>new Raycaster(new Vector3(x,1.5,z),down).intersectObject(group)[0]
  const closed=bounds(hood)
  assert.ok(closed.min.y>.57&&closed.max.z<.75&&closed.min.z>-.75)
  assert.ok(!hit(hood,-1.3,.1),'clear supercharger aperture')
  const cover=hit(shell,-1.3,.1).point
  assert.ok(cover.y>.86)
  assert.ok(hit(hood,-.85,.1).point.y>.9,'carbon bridge over the cowl')
  const arches=fenders.map((group,i)=>hit(group,-1.35,i?-.79:.79).point)
  for(const amount of [.45,1]){
    motion.set({hood:amount})
    root.updateMatrixWorld(true)
    const open=bounds(hood)
    assert.ok(open.max.y>1.5&&open.max.x<-.9,'rear edge travels up and forward')
    assert.ok(Math.abs(open.min.y-.652)<.01&&Math.abs(open.min.x+2.013)<.04,'nose stays on the front hinge')
    assert.ok(hit(shell,-1.3,.1).point.equals(cover))
    fenders.forEach((group,i)=>assert.ok(hit(group,-1.35,i?-.79:.79).point.equals(arches[i])))
  }
  motion.restore()
  assert.ok(bounds(hood).equals(closed))
})
