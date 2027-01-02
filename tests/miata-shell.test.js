import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Box3,Group} from 'three'
import {decodeMiata} from '../src/cars/miataShell.js'

test('ND panel archive fits the Club chassis without duplicate static running gear',()=>{
  const bytes=gunzipSync(readFileSync(new URL('../src/cars/miata.bin',import.meta.url)))
  const body=decodeMiata(Uint8Array.from(bytes).buffer)
  const parts=new Map(),scene=new Group()
  body.install((name,system,offset)=>{
    assert.equal(system,'body')
    assert.ok(offset.every(Number.isFinite))
    assert.ok(!parts.has(name))
    const g=new Group()
    parts.set(name,g)
    scene.add(g)
    return g
  })
  for(const name of ['Hood','Trunk lid','Windshield','Driver door','Passenger door','Driver mirror','Passenger mirror']){
    assert.ok(parts.get(name).children.length,name)
  }
  const box=new Box3().setFromObject(scene,true)
  assert.ok(Math.abs(box.min.x+1.915)<.005&&Math.abs(box.max.x-2)<.005)
  assert.ok(Math.abs(box.max.z-box.min.z-1.918)<.004)
  assert.ok(box.min.y>.1)
  let triangles=0
  scene.traverse(m=>{
    if(!m.isMesh)return
    const {index,attributes:{position}}=m.geometry
    assert.ok(index.array.every(i=>i<position.count))
    assert.ok(position.array.every(Number.isFinite))
    triangles+=index.count/3
  })
  assert.ok(triangles>20000&&triangles<40000)
})

import {createPanelMotion} from '../src/cars/panelMotion.js'
import {advanceDoors,toggleDoors} from '../src/doorControls.js'

test('Miata roof reverses exactly, keeps the trunk independent and raises side glass last',()=>{
  const body=decodeMiata(Uint8Array.from(gunzipSync(readFileSync(new URL('../src/cars/miata.bin',import.meta.url)))).buffer)
  const parts=[]
  body.install((name,system)=>{
    const group=new Group()
    parts.push({name,system,group})
    return group
  })
  for(const p of parts)p.bounds=new Box3().setFromObject(p.group)
  const get=name=>parts.find(p=>p.name===name).group
  const roof=get('Convertible soft top'),trunk=get('Trunk lid')
  const pane=get('Driver door').children.find(m=>m.material.transparent)
  const panels=createPanelMotion(parts,'miata')
  assert.ok(panels.keys.includes('roof'))
  assert.ok(!createPanelMotion(parts,'mazda3').keys.includes('roof'))
  const read=()=>roof.children.map(m=>m.geometry.attributes.position.array.slice())
  const rest=read()
  assert.equal(pane.geometry.drawRange.count,0)
  panels.set({roof:.4})
  const mid=read()
  assert.ok(new Box3().setFromObject(roof).max.y>1.35)
  assert.equal(pane.geometry.drawRange.count,0)
  panels.set({roof:1})
  assert.ok(pane.geometry.drawRange.count>0)
  assert.equal(trunk.quaternion.w,1)
  const box=new Box3().setFromObject(roof)
  assert.ok(box.max.y>1.22&&box.max.y<1.25)
  assert.ok(box.min.x<.19)
  panels.set({roof:.4})
  assert.deepEqual(read(),mid)
  panels.restore()
  assert.deepEqual(read(),rest)
  const state={}
  toggleDoors(state,'roof',0,false,panels.keys)
  advanceDoors(state,1200,false)
  assert.equal(state.doors.roof,.5)
  toggleDoors(state,'roof',1200,false,panels.keys)
  advanceDoors(state,2400,false)
  assert.equal(state.doors,null)
  toggleDoors(state,'roof',2500,true,panels.keys)
  toggleDoors(state,'all',2600,true,panels.keys)
  toggleDoors(state,'all',2700,true,panels.keys)
  assert.equal(state.doors.roof,1)
  assert.equal(state.doors.hatch,0)
  for(const side of ['Driver','Passenger']){
    const names=get(side+' rear lamp').children.map(m=>m.material.name)
    for(const name of ['Ruby LED ring','Garnet bulb','Faceted reflector','Clear optic'])assert.ok(names.includes(name))
  }
})
