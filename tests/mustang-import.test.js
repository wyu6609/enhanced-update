import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,Vector3} from 'three'
import {loadMustang} from '../src/directory/mustangImported.js'
import {createPanelMotion} from '../src/cars/panelMotion.js'
import {vehicles} from '../src/directory/vehicles.js'

test('Mustang GT shell, frameless doors and fixed glazing stay registered',async t=>{
  const vehicle=vehicles.mustang
  assert.equal(vehicle.name,'Ford Mustang GT')
  assert.equal(vehicle.year,2024)
  const body=await loadMustang()
  t.after(()=>body.dispose())
  const root=new Group(),parts=[]
  body.install((name,system,offset)=>{
    const group=new Group()
    group.name=name
    root.add(group)
    parts.push({name,group,system,offset})
    return group
  })
  const get=name=>root.getObjectByName(name)
  for(const p of parts)p.bounds=new Box3().setFromObject(p.group)
  const size=new Box3().setFromObject(root,true).getSize(new Vector3())
  assert.ok(Math.abs(size.x-vehicle.length*.001)<.008)
  assert.ok(Math.abs(new Box3().setFromObject(root,true).max.y-vehicle.height*.001)<.003)
  const motion=createPanelMotion(parts,'mustang')
  for(const amount of [0,.25,.65,1,.5,0]){
    motion.set({front:amount,hood:amount,hatch:amount})
    root.updateMatrixWorld(true)
    for(const side of ['Driver ','Passenger ']){
      const door=get(side+'front door')
      const glass=get(side+'front door glass')
      assert.ok(glass.children.some(m=>m.material.transparent))
      for(const g of [glass,get(side+'front interior door panel'),get(side+'side mirror')]){
        assert.ok(g.matrixWorld.equals(door.matrixWorld))
      }
      assert.equal(door.quaternion.w===1,amount===0)
      assert.equal(get(side+'fixed quarter glass').quaternion.w,1)
    }
    for(const name of ['Hood','Trunk lid'])assert.equal(get(name).quaternion.w===1,amount===0)
    for(const name of ['Laminated windshield','Rear windshield','Trunk liner','Engine bay trim']){
      assert.equal(get(name).quaternion.w,1)
    }
  }
})
