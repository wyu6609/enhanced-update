import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,Vector3} from 'three'
import {performanceChassis} from '../src/cars/performanceChassis.js'
import {directoryConfig} from '../src/directory/engineering.js'
import {exterior} from '../src/directory/exterior.js'
import {vehicles} from '../src/directory/vehicles.js'

for(const tier of ['Low','High'])test('IS 350 F SPORT '+tier+' staggered ventilated brakes and 2025 F SPORT controls',()=>{
  const id='is350',root=new Group(),config=directoryConfig(id),profile={tier}
  const part=(name,system)=>{
    const g=new Group()
    g.name=name
    g.userData.system=system
    root.add(g)
    return g
  }
  performanceChassis({id,config,part,profile})
  exterior({id,part,profile,config,vehicle:vehicles[id]})
  const discs=root.children.filter(g=>g.name.endsWith('ventilated rotor'))
  assert.equal(discs.length,4)
  for(const d of discs){
    const span=new Box3().setFromObject(d,true).getSize(new Vector3())
    const diameter=d.name.startsWith('Front')?.334:.297
    assert.ok(Math.abs(span.y-diameter)<.001&&Math.abs(span.x-diameter)<.001)
  }
  assert.equal(root.children.filter(g=>/4-piston brake/.test(g.name)).length,2)
  assert.equal(root.children.filter(g=>/^Row [12] seat/.test(g.name)).length,5)
  assert.equal(root.children.filter(g=>g.userData.system==='cab'&&/steering wheel/i.test(g.name)).length,1)
  assert.ok(root.getObjectByName('IS 350 F SPORT dashboard and analogue clock'))
  assert.ok(root.getObjectByName('F SPORT console and drive selector'))
  assert.equal(root.getObjectByName('Circuit Red dashboard and etched analogue clock'),undefined)
})
