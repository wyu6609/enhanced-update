import {createPanelMotion} from '../src/cars/panelMotion.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,Raycaster,Vector3} from 'three'
import {collectionSystems} from '../src/cars/collectionSystems.js'
import {stockExterior} from '../src/cars/stockExterior.js'
import {installBrakeCircuit} from '../src/cars/brakeHydraulics.js'
import {installPerformanceService} from '../src/cars/performanceService.js'
import {finishFleetExterior} from '../src/cars/fleetExteriorFinish.js'
import {finishCargo} from '../src/cars/fleetCargo.js'

async function assemble(tier){
  const root=new Group(),parts=[]
  function part(name,system,offset){
    const group=new Group()
    group.name=name
    parts.push({name,system,offset,group})
    root.add(group)
    return group
  }
  const id='gt63',ctx={id,part,profile:{tier}}
  const {motor,chassis}=collectionSystems(id)
  motor(ctx)
  chassis(ctx)
  installBrakeCircuit(id,part,parts)
  await stockExterior(ctx)
  installPerformanceService(id,part,parts)
  finishFleetExterior({...ctx,parts})
  finishCargo({...ctx,parts})
  root.updateMatrixWorld(true)
  const find=name=>{
    const group=root.getObjectByName(name)
    assert.ok(group,name)
    return group
  }
  const front=(y,z)=>new Raycaster(new Vector3(-3,y,z),new Vector3(1,0,0),0,1.2).intersectObject(root)
  return {root,parts,find,front}
}

const bounds=node=>new Box3().setFromObject(node,true)
const bumper='Front bumper and grille'

for(const tier of ['Low','High'])test('GT 63 S lamps, lower intakes and grille stay clear on '+tier,async()=>{
  const {find,front}=await assemble(tier)
  for(const [side,sign] of [['Left',1],['Right',-1]]){
    const lamp=side+' LED headlight'
    const baffle=find('M177 '+side.toLowerCase()+' inner arch and radiator side baffle')
    // The translucent cover alone cannot hide a liner through the optics.
    // Check the first opaque surface too, and keep the liner behind the cup.
    for(const y of [.618,.680,.684]){
      const hits=front(y,sign*.640)
      assert.equal(hits[0].object.parent.name,lamp)
      assert.ok(hits[0].object.material.transparent)
      assert.equal(hits.find(h=>!h.object.material.transparent).object.parent.name,lamp)
      const back=hits.filter(h=>h.object.parent.name===lamp).at(-1)
      assert.ok(bounds(baffle).min.x>back.point.x,side+' lamp housing at '+y)
    }
    // The return used to cross both the painted lip and the intake vanes.
    for(const y of [.190,.282,.320,.360]){
      const hits=front(y,sign*.624)
      assert.equal(hits[0].object.parent.name,bumper,side+' intake at '+y)
      if(y===.190)assert.ok(hits[0].object.material.userData.bodyPaint)
    }
  }
  const pump=find('M177 charge-cooling electric circulation pump and check valve')
  for(const y of [.362,.390]){
    const hits=front(y,-.605)
    assert.equal(hits[0].object.parent.name,bumper,'right intake at '+y)
    assert.ok(!hits.some(h=>h.object.parent===pump),'hose in right intake at '+y)
  }
  const returnLine=front(.417,-.580)
  const feed=returnLine.find(h=>h.object.parent===pump)
  assert.ok(feed && feed.distance>returnLine[0].distance,'charge-cooling feed behind fascia')

  // A solid radar cover previously hid the imported chrome star.
  const emblem=front(.540,0)
  const cover=emblem[0],star=emblem.find(h=>!h.object.material.transparent)
  assert.equal(cover.object.parent.name,bumper)
  assert.equal(cover.object.material.depthWrite,false)
  assert.ok(cover.object.material.opacity<.2)
  assert.equal(star.object.parent.name,bumper)
  assert.equal(star.object.material.name,'Bright trim')
  assert.ok(star.distance>cover.distance && star.distance-cover.distance<.005)
})

test('GT 63 S cover clears the hood and frameless side glass follows each door',async()=>{
  const {root,parts,find}=await assemble('High')
  for(const p of parts)p.bounds=bounds(p.group)
  const panels=createPanelMotion(parts,'gt63')
  const hood=find('Hood'),shroud=find('M177 V8 engine cover and intake ducts')
  assert.equal(shroud.children.length,1,'batch the moulding and detailing')
  assert.equal(shroud.userData.inspection,'engine')

  // Look up through the inner skin along the crown and outboard intake runs.
  const ray=new Raycaster(new Vector3(),new Vector3(0,1,0))
  for(const x of [-2.05,-1.88,-1.72,-1.65,-1.62,-1.54,-1.32,-1.22]){
    for(const z of x< -1.8?[-.244,.244]:[-.244,0,.244]){
      ray.ray.origin.set(x,.50,z)
      const surface=ray.intersectObject(hood)[0]
      ray.ray.origin.y=1.05
      ray.ray.direction.y=-1
      const top=ray.intersectObject(shroud)[0]
      ray.ray.direction.y=1
      assert.ok(surface&&top&&surface.point.y>top.point.y+.009,'hood gap at '+x+', '+z)
    }
  }
  const rest=shroud.matrixWorld.clone(),fixed=hood.matrixWorld.clone()
  for(const side of ['Left','Right']){
    assert.ok(bounds(find(side+' rear door')).min.x>.30,'front belt seal')
    assert.ok(bounds(find(side+' rear door card')).min.x>.45,'front speaker')
    assert.ok(bounds(find(side+' rear door glass')).min.x<.47)
    assert.ok(bounds(find(side+' quarter glass')).min.x>1.27)
  }

  const shelf=find('Engine bay surround')
  const stays=hood.children.filter(mesh=>mesh.userData.liftStay?.barrel)
  assert.equal(stays.length,2)
  for(const m of stays){
    const {base}=m.userData.liftStay
    assert.ok(Math.abs(base[2])>.50&&Math.abs(base[2])<.54,'anchor on fixed shelf')
    const ray=new Raycaster(new Vector3(...base),new Vector3(0,-1,0))
    assert.ok(ray.intersectObject(shelf)[0]?.distance<.024,'support foot')
  }
  for(const fraction of [0,.1,.25,.5,.75,1,0]){
    panels.set({hood:fraction})
    root.updateMatrixWorld(true)
    assert.ok(shelf.matrixWorld.equals(rest),'bay trim remains on body')
    for(const m of stays){
      const box=bounds(m)
      assert.ok(Math.max(Math.abs(box.min.z),Math.abs(box.max.z))<.55,'damper top clearance')
    }
  }
  for(const state of [{rear:1},{front:1,hood:1},{rear:.5,front:.5,hood:.5},{}]){
    panels.set(state)
    root.updateMatrixWorld(true)
    assert.ok(shroud.matrixWorld.equals(rest))
    assert.equal(hood.matrixWorld.equals(fixed),!state.hood)
    for(const side of ['Left','Right']){
      assert.equal(find(side+' quarter glass').rotation.y,0)
      for(const row of ['front','rear']){
        const door=find(side+' '+row+' door')
        const glass=find(door.name+' glass'),card=find(door.name+' card')
        assert.ok(door.quaternion.equals(glass.quaternion)&&door.quaternion.equals(card.quaternion))
        assert.equal(Math.abs(door.rotation.y)>.1,!!state[row])
        const drop=state[row]?.008:0
        assert.ok(door.position.clone().sub(glass.position).distanceTo(new Vector3(0,drop,0))<1e-6)
      }
    }
  }
})

for(const tier of ['Low','High'])test('GT 63 S rear carpet clears the centre bearing, stays and tank on '+tier,async()=>{
  const {find}=await assemble(tier)
  const floor=find('Cabin floor'),liner=find('Transmission tunnel and rear footwell liner')
  assert.equal(liner.parent,floor)
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0))
  for(const [name,x,stations] of [
    ['Intermediate propeller shaft',.448,[0]],
    ['Propeller shaft centre bearing',.474,[0,.101,.113]],
    ['Centre bearing support brackets',.493,[.12,.15,.18,.21,.228]],
    ['Rear propeller shaft and joints',.65,[0]],
    ['Saddle fuel tank, pump and straps',.595,[.225,.33,.404]],
    ['Saddle fuel tank, pump and straps',.689,[.205,.315,.435]],
  ]){
    const part=find(name)
    for(const z of stations.flatMap(z=>z?[z,-z]:[0])){
      ray.ray.origin.set(x,.75,z)
      const hardware=ray.intersectObject(part)[0]
      const carpet=ray.intersectObject(liner)[0]
      assert.ok(hardware&&carpet,name+' and carpet present at '+z)
      assert.ok(hardware.distance-carpet.distance>.012,name+' clearance at '+z)
    }
  }
})
