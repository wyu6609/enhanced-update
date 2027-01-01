import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group} from 'three'
import {design} from '../src/cars/x6Design.js'
import {createPanelMotion} from '../src/cars/panelMotion.js'

test('X6 imported shell keeps glass, mirrors and inner lights on the moving panels',async()=>{
  const parts=[]
  const body=await design.loadBody()
  body.install((name,system)=>{
    const group=new Group()
    group.name=name
    parts.push({name,group,system})
    return group
  })
  for(const p of parts){
    p.bounds=new Box3().setFromObject(p.group)
    assert.ok(!p.bounds.isEmpty(),p.name)
    for(const mesh of p.group.children){
      const {position,normal}=mesh.geometry.attributes
      assert.equal(position.count,normal.count)
      assert.ok(mesh.geometry.index.array.every(i=>i<position.count))
    }
  }
  const get=name=>parts.find(p=>p.name===name).group
  assert.ok(get('Hood').children.some(m=>m.material.userData.bodyPaint))
  assert.ok(get('Liftgate').children.some(m=>m.material.name==='Rear LED'))
  const motion=createPanelMotion(parts,'x6')
  for(const amount of [0,.5,1,.25,0]){
    motion.set({front:amount,rear:amount,hatch:amount,hood:amount})
    for(const {group} of parts)group.updateMatrix()
    for(const side of ['Driver','Passenger']){
      for(const row of ['front','rear']){
        const name=side+' '+row+' door'
        assert.ok(get(name).matrix.equals(get(name+' glass').matrix))
        assert.equal(get(name).quaternion.y===0,amount===0)
      }
      assert.ok(get(side+' side mirror').matrix.equals(get(side+' front door').matrix))
      assert.equal(get(side+' L-shaped rear lamp').quaternion.w,1)
      assert.equal(get(side+' fixed quarter glass').quaternion.w,1)
    }
    assert.ok(get('Liftgate').matrix.equals(get('Rear windshield').matrix))
    assert.equal(get('Liftgate').quaternion.z===0,amount===0)
    assert.equal(get('Hood').quaternion.z===0,amount===0)
  }
})
