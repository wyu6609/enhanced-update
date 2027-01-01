import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
import {specs} from '../src/specs/index.js'
import {ids} from '../src/cars/models.js'
import {operationText} from '../src/operationText.js'
import {mechanismTime,operatingModes,startOperation} from '../src/operatingModes.js'
import {vehicleActivity} from '../src/audio/activity.js'
import {brakePressure,pressureDirection} from '../src/brakePressure.js'
import {operatingFlow} from '../src/cars/operatingFlow.js'
import {performanceChassis} from '../src/cars/performanceChassis.js'
import {installBrakeCircuit} from '../src/cars/brakeHydraulics.js'
import {directoryConfig} from '../src/directory/engineering.js'

const keys=id=>operatingModes(id).map(m=>m.abs?'abs':m.key)
test('The operating menu and sound agree on every selectable state and every vehicle',()=>{
  assert.deepEqual([...ids].sort(),Object.keys(specs).sort())
  for(const id of ids){
    const menu=keys(id),spec=specs[id]
    assert.equal(new Set(menu).size,menu.length,id)
    assert.ok(menu.includes('brake')&&menu.includes('abs'),id)
    if(spec.fuel==='ev')assert.deepEqual(menu,['ev','regen','charge','brake','abs'])
    if(['gas','diesel'].includes(spec.fuel)&&id!=='rs7r'){
      for(const name of ['idle','launch','cruise'])assert.ok(menu.includes(name),id+' '+name)
      assert.ok(!menu.includes('ev')&&!menu.includes('regen'),id)
    }
    if(['x6','rs7r'].includes(id))assert.ok(!menu.includes('ev')&&menu.includes('regen'))
    for(const key of menu){
      const op=startOperation(id,key)
      assert.equal(op.id,key)
      assert.equal(op.time,0)
      op.time=2
      assert.equal(startOperation(id,key).time,0,'clock leaked across replays')
      for(const label of [op.label,...op.path])assert.equal(operationText[label]?.filter(Boolean).length,3,id+' '+label)
      const a=vehicleActivity(id,{operation:op})
      assert.equal(a.combustion,Number(op.combustion))
      assert.equal(a.rpm>0,op.combustion,id+' '+key)
      const {drive,...levels}=a
      assert.ok(Object.values(levels).every(Number.isFinite))
      if(key==='charge'&&id!=='rav4')assert.equal(a.motor,0)
      if(['juniper','models','modelx','model3','cybertruck'].includes(id)){
        assert.equal(Boolean(drive),['ev','regen'].includes(key))
        if(drive){
          assert.equal(drive.time,mechanismTime(op))
          assert.ok(drive.shaftHz>0)
          assert.equal(a.motorSpeed,drive.shaftHz/40)
        }
      }
      if(spec.fuel==='ev')assert.equal(a.combustion,0)
      const scripted={film:true,time:0,chapters:['all']}
      assert.deepEqual(vehicleActivity(id,{...scripted,operation:op}),vehicleActivity(id,scripted))
    }
  }
  assert.equal(startOperation('is500','ev'),null)
  assert.equal(startOperation('modelx','idle'),null)
  assert.equal(startOperation('rav4','charge').combustion,true)
  assert.equal(startOperation('g90','charge').combustion,false)
  assert.ok(keys('crv').includes('low')&&keys('crv').includes('high'))
})

test('Pressure modulation is confined to the slipping corner and recovery keeps forward travel',()=>{
  for(const key of ['abs','brake','regen']){
    const op=startOperation('juniper',key)
    let previous=-1
    for(let i=0;i<=1000;i++){
      op.time=i/50
      const t=mechanismTime(op)
      assert.ok(t>previous)
      previous=t
      const left=brakePressure(op,true),other=brakePressure(op,false)
      assert.ok(left>=0&&left<=other&&other<=1)
      if(key!=='abs')assert.equal(left,other)
      if(key==='regen')assert.equal(left,0)
    }
    op.time=1.6
    if(key==='abs')assert.ok(brakePressure(op,true)<.2&&brakePressure(op,false)===1)
  }
})

function makeRig(id){
  const parts=[],scene=new Group()
  const part=(name,system)=>{
    const group=new Group()
    group.name=name
    scene.add(group)
    parts.push({group,name,system})
    return group
  }
  performanceChassis({id,part,config:directoryConfig(id),profile:{tier:'Low'}})
  installBrakeCircuit(id,part,parts)
  for(const p of parts){
    p.meshes=[]
    p.group.traverse(mesh=>{if(mesh.isMesh)p.meshes.push({mesh})})
  }
  return {parts,scene,flow:operatingFlow(scene,parts)}
}

test('Actual left pads release during ABS, right pads stay clamped, and leaving restores the rest geometry',()=>{
  const {parts,scene,flow}=makeRig('corolla')
  const pads=parts.filter(p=>p.name.includes('brake pads and backing plates'))
  assert.equal(pads.length,4)
  const loaded=p=>p.meshes[0].mesh.morphTargetInfluences[0]
  const op=startOperation('corolla','abs')
  for(const [t,expected] of [[.1,1],[1.2,-1],[1.6,0],[2.1,1]]){
    op.time=t
    assert.equal(pressureDirection(op,true),expected)
    assert.equal(pressureDirection(op,false),1)
    flow.show(op,'all',false)
    const markers=scene.getObjectByName('Circuit indicators')
    assert.ok(markers.visible)
    assert.equal(markers.geometry.drawRange.count,expected===0?9:12)
  }
  op.time=1.6
  flow.show(op,'all',false)
  const markers=scene.getObjectByName('Circuit indicators')
  for(const p of pads)assert.equal(loaded(p),brakePressure(op,p.name.startsWith('Front left')))
  flow.show(op,'all',true)
  assert.ok(!markers.visible&&pads.every(p=>loaded(p)===0))
  flow.show(null)
  flow.dispose()
  assert.ok(!scene.getObjectByName('Circuit indicators'))
})

test('Radiator return lines terminate at the inlet and both directions stay on their actual hose splines',()=>{
  for(const id of ['corolla','corollahatch','is500']){
    const {parts,scene,flow}=makeRig(id)
    const hose=parts.find(p=>p.group.userData.hotPath).group.userData
    assert.ok(hose.hotPath[0][1]>hose.returnPath.at(-1)[1])
    assert.ok(parts.some(p=>p.name.includes('wax element')))
    assert.equal(parts.some(p=>p.name.includes('CVT fluid warmer')),id!=='is500')
    const op=startOperation(id,'idle')
    flow.show(op,'cooling',false)
    const {attributes,drawRange}=scene.getObjectByName('Circuit indicators').geometry
    assert.equal(drawRange.count,6)
    for(const [i,point] of [[0,hose.hotPath[0]],[3,hose.returnPath[0]]]){
      const position=new Vector3().fromBufferAttribute(attributes.position,i)
      assert.ok(position.distanceTo(new Vector3(...point))<1e-6)
    }
    flow.dispose()
  }
})
