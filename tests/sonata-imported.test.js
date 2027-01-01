import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,Raycaster,Vector3} from 'three'
import {loadSonataBody} from '../src/directory/sonataImported.js'
import {createPanelMotion} from '../src/cars/panelMotion.js'

for(const hybrid of [false,true]){
  const id=hybrid?'sonatahybrid':'sonata'
  test(id+' sedan glazing, deck trim and fixed cargo liner',async()=>{
    const parts=[]
    const shell=await loadSonataBody({},hybrid)
    assert.equal(shell.includesCabin,false)
    shell.install((name,system,offset)=>{
      const group=new Group()
      group.name=name
      parts.push({name,group,system,offset})
      return group
    })
    for(const p of parts){
      p.bounds=new Box3().setFromObject(p.group)
      assert.ok(!p.bounds.isEmpty(),p.name)
      assert.ok(p.offset.every(Number.isFinite),p.name)
    }
    const get=name=>parts.find(p=>p.name===name)?.group
    const roof=get('Roof panel'),glass=get('Laminated windshield')
    const intersects=(node,o,d)=>new Raycaster(new Vector3(...o),new Vector3(...d)).intersectObject(node,true).length
    assert.ok(intersects(roof,[.44,2,0],[0,-1,0]))
    assert.ok(intersects(glass,[0,1.15,.33],[-1,0,0]))
    const paint=roof.children.find(m=>m.material.userData.bodyPaint).material
    assert.equal(paint.color.getHex(),hybrid?0x1b3461:0x982234)
    const badge=get('Hybrid trunk badge')
    assert.equal(!!badge,hybrid)
    if(hybrid)assert.ok(badge.children.some(m=>m.material.name==='Hybrid blue enamel'))
    // The moulded side walls must sit behind the illuminated deck seam.
    const walls=get('Luggage compartment lining').children.find(m=>m.material.name==='Cargo carpet')
    const vertices=walls.geometry.attributes.position
    for(let i=0;i<vertices.count;i++){
      if(vertices.getY(i)>.8)assert.ok(vertices.getX(i)<2.3)
    }
    const panels=createPanelMotion(parts,id)
    for(const amount of [0,.25,.5,1,0]){
      panels.set({front:amount,rear:amount,hood:amount,hatch:amount})
      for(const side of ['Left','Right'])for(const row of ['front','rear']){
        const prefix=side+' '+row+' ',door=get(prefix+'door'),window=get(prefix+'door glass')
        assert.ok(window.children.some(m=>m.material.transparent))
        assert.equal(door.quaternion.w===1,!amount)
        assert.ok(door.matrix.equals(window.matrix))
        if(row==='front')assert.ok(door.matrix.equals(get(side+' side mirror').matrix))
      }
      for(const key of ['Trunk lid','Hood'])assert.equal(get(key).quaternion.w===1,!amount)
      if(hybrid)assert.ok(get('Trunk lid').matrix.equals(badge.matrix))
      for(const key of ['Rear windshield','Laminated windshield','Windshield wipers','Luggage compartment lining']){
        assert.equal(get(key).quaternion.w,1)
      }
    }
  })
}
