import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group} from 'three'
import {loadHighlander} from '../src/directory/highlanderImported.js'
import {createPanelMotion} from '../src/cars/panelMotion.js'

test('Highlander keeps all four doors intact and the quarter windows fixed',async()=>{
  const body=await loadHighlander(),parts=[]
  assert.equal(body.includesCabin,false)
  body.install((name,system)=>{
    const group=new Group()
    group.name=name
    parts.push({name,group,system})
    return group
  })
  for(const part of parts){
    part.bounds=new Box3().setFromObject(part.group)
    assert.ok(!part.bounds.isEmpty(),part.name)
    for(const mesh of part.group.children){
      const {position,normal}=mesh.geometry.attributes
      assert.equal(position.count,normal.count)
      assert.ok(mesh.geometry.index.array.every(i=>i<position.count))
    }
  }
  const get=name=>parts.find(p=>p.name===name).group
  assert.ok(get('Hood').children.some(m=>m.material.userData.bodyPaint))
  const motion=createPanelMotion(parts,'highlander')
  for(const t of [0,.5,1,.25,0]){
    motion.set({front:t,rear:t,hood:t,hatch:t})
    for(const {group} of parts)group.updateMatrix()
    for(const side of ['Driver ','Passenger ']){
      const door=get(side+'front door')
      assert.equal(door.quaternion.y===0,t===0)
      for(const name of ['front door glass','front interior door panel','side mirror']){
        assert.ok(get(side+name).matrix.equals(door.matrix),side+name)
      }
      for(const name of ['rear door glass','rear interior door panel']){
        assert.ok(get(side+name).matrix.equals(get(side+'rear door').matrix))
      }
      assert.equal(get(side+'rear door').quaternion.y===0,t===0)
      assert.ok(get('Liftgate').matrix.equals(get('Rear windshield').matrix))
      assert.equal(get(side+'fixed quarter glass').quaternion.w,1)
    }
    for(const name of ['Laminated windshield'])assert.equal(get(name).quaternion.w,1)
    for(const name of ['Hood','Liftgate'])assert.equal(get(name).quaternion.z===0,t===0)
  }
  body.dispose()
})
