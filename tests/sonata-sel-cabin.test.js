import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,Raycaster,Vector3} from 'three'
import {vehicles} from '../src/directory/vehicles.js'
import {directoryConfig} from '../src/directory/engineering.js'
import {sonataBody} from '../src/directory/sonataBody.js'
import {loadSonataBody} from '../src/directory/sonataImported.js'
import {createPanelMotion} from '../src/cars/panelMotion.js'
import {driverSeat} from '../src/driverSeats.js'

test('Sonata SEL keeps its cabin and eight-speed drivetrain with the imported shell',async()=>{
  const vehicle=vehicles.sonata,config=directoryConfig('sonata')
  assert.deepEqual([vehicle.year,vehicle.trim,vehicle.cc,vehicle.hp],[2024,'SEL',2497,191])
  assert.equal(config.motor.ratios.length,8)
  assert.equal(config.motor.finalDrive,3.195)
  const parts=[]
  const part=(name,system)=>{
    const group=new Group()
    group.name=name
    parts.push({name,system,group})
    return group
  }
  sonataBody({vehicle,config,cabinOnly:true,profile:{tier:'Low'},part})
  assert.ok(parts.every(p=>p.system==='cab'))
  assert.equal(parts.filter(p=>/row [12] seat/i.test(p.name)).length,5)
  const body=await loadSonataBody()
  body.install(part,parts)
  for(const p of parts){
    p.bounds=new Box3().setFromObject(p.group)
    assert.ok(!p.bounds.isEmpty(),p.name)
  }
  const get=name=>parts.find(p=>p.name===name)?.group
  assert.ok(get('Left LED headlamp'))
  assert.ok(!get('Hybrid trunk badge'))
  const eye=new Vector3(...driverSeat('sonata',parts))
  for(const y of [0,-.07]){
    const ray=new Raycaster(eye,new Vector3(-1,y,0).normalize())
    assert.ok(ray.intersectObject(get('Laminated windshield'),true).length)
  }
  const motion=createPanelMotion(parts,'sonata')
  for(const t of [0,.5,1,.25,0]){
    motion.set({front:t,rear:t})
    for(const p of parts)p.group.updateMatrix()
    for(const side of ['Left','Right'])for(const row of ['front','rear']){
      const key=side+' '+row+' door'
      assert.equal(get(key).quaternion.y===0,t===0)
      for(const suffix of [' card',' glass'])assert.ok(get(key+suffix).matrix.equals(get(key).matrix),key+suffix)
    }
  }
  body.dispose()
})
