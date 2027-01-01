import assert from 'node:assert/strict'
import test from 'node:test'
import {Group,Box3} from 'three'
import {directoryConfig} from '../src/directory/engineering.js'
import {performanceMotor} from '../src/cars/performanceMotor.js'
import {powertrain} from '../src/cars/powertrain.js'
import {supraAutomatic} from '../src/cars/toyotaAutomatic.js'
import {design as corolla} from '../src/cars/grcorollaDesign.js'
import {design as yaris} from '../src/cars/gryarisDesign.js'
import {config as yarisConfig} from '../src/gryaris.js'
import gr from '../src/cars/grcorolla.json' with {type:'json'}
import supra from '../src/cars/supra.json' with {type:'json'}

function transmission(id){
  const config=id==='grcorolla'?{...gr,design:corolla}:id==='gryaris'?{...yarisConfig,design:yaris}:
    id==='supra'?{...supra,design:{transmission:supraAutomatic}}:
    id.startsWith('camry')?null:directoryConfig(id)
  const nodes=new Map()
  function part(name,system,offset){
    const group=new Group()
    if(system==='gearbox'){
      assert.ok(!nodes.has(name),name)
      assert.ok(offset.every(Number.isFinite))
      nodes.set(name,group)
    }
    return group
  }
  const move=(config?performanceMotor:powertrain)({part,id,config,profile:{tier:'Low'}})
  function snapshot(){
    const result=[]
    for(const [name,g] of nodes){
      g.updateMatrixWorld(true)
      const box=new Box3().setFromObject(g,true)
      assert.ok(!box.isEmpty()&&[...box.min,...box.max].every(Number.isFinite),name)
      g.traverse(n=>result.push(...n.matrixWorld.elements))
    }
    return result
  }
  move(.365)
  const initial=snapshot()
  move(9.1)
  assert.ok(snapshot().some((v,i)=>v!==initial[i]))
  move(.365)
  assert.deepEqual(snapshot(),initial)
  return prefix=>{
    const list=[...nodes.entries()].filter(([s])=>s.startsWith(prefix))
    assert.equal(list.length,1,id+' '+prefix)
    return list[0][1].children[0]
  }
}

function checkRing(set){
  const ring=set.children.find(n=>n.isMesh)
  ring.geometry.computeBoundingBox()
  const plane=ring.geometry.boundingBox
  assert.equal((plane.min.z+plane.max.z)/2,set.children[0].position.z)
}

test('Transverse UA models have two planetary assemblies and a chain-driven pump',()=>{
  for(const id of ['camry','camry2020','highlander','grandhighlander']){
    const find=transmission(id)
    checkRing(find('Front planetary train'))
    const rear=find('Compound rear planetary train')
    checkRing(rear)
    assert.equal(rear.children[1].children.filter(n=>n.isGroup).length,6)
    find('C1 and C3');find('C2 clutch');find('C4 clutch')
    find('B1 and B2');find('Front oil pump');find('Hydraulic valve body')
    find('ATF strainer');find('Countershaft and final reduction')
  }
})

test('K120 launch shaft separates two pairs while the belt drives the differential',()=>{
  for(const id of ['corolla','corollahatch']){
    const find=transmission(id)
    const first=find('No. 1 driven').children[0],second=find('Synchronizer ring').children[0]
    assert.deepEqual(first.position,second.position)
    assert.notEqual(first.rotation.z,second.rotation.z)
    for(const prefix of ['C1 gear','C2 belt','B1 reverse','Direct Shift launch','Launch shift fork',
      'Reduction driven','Primary CVT','Secondary CVT','Steel CVT push belt'])find(prefix)
  }
})

test('GR-FOUR outputs share one final ring with two pinion ratios',()=>{
  for(const id of ['grcorolla','gryaris']){
    const find=transmission(id)
    const diff=find('Front differential').children[0]
    for(const [prefix,ratio] of [['No. 1 output',4.058],['No. 2 output',3.45]]){
      const shaft=find(prefix).children[0]
      assert.ok(Math.abs(shaft.rotation.z+diff.rotation.z*ratio)<1e-7)
      assert.ok(Math.abs(shaft.position.distanceTo(diff.position)-Math.hypot(104+104/ratio,diff.position.z))<1e-6)
    }
    for(const prefix of ['Reverse idler','1-2 shift','3-4 shift','5-6 shift','Reverse shift'])find(prefix)
  }
})

test('Longitudinal GR cars distinguish the TL70 manual from the 8HP51 automatic',()=>{
  const manual=transmission('gr86'),auto=transmission('supra')
  for(const prefix of ['TL70 countershaft','Sixth gear','5-R shift','Output shaft'])manual(prefix)
  for(const prefix of ['B1','B2','K1','K2','K3','Double-vane','Mechatronics','Hydraulic impulse'])auto(prefix)
  for(let i=1;i<=4;i++)checkRing(auto('Planetary gearset P'+i))
})
