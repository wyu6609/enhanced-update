import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,DoubleSide,Group,Raycaster,Vector3} from 'three'
import {loadFleet} from '../src/cars/fleetBody.js'
import {u9Chassis,u9Motors} from '../src/cars/u9Mechanical.js'

const bounds=group=>new Box3().setFromObject(group,true)
const point=xyz=>new Vector3(...xyz)
function rig(t,low){
  const root=new Group()
  function part(name,system){
    const g=new Group()
    g.name=name
    g.userData.system=system
    root.add(g)
    return g
  }
  const options={part,profile:{low}}
  const motor=u9Motors(options),axles=u9Chassis(options)
  t.after(()=>root.traverse(g=>{
    if(g.isMesh){g.geometry.dispose();g.material.dispose()}
  }))
  root.updateMatrixWorld(true)
  return {root,get:name=>root.getObjectByName(name),step:phase=>{
    motor(.021,0,phase)
    axles(.021,0,phase)
    root.updateMatrixWorld(true)
  }}
}

function radialRange(mesh,center){
  const a=mesh.geometry.attributes.position,v=new Vector3()
  let min=Infinity,max=0
  for(let i=0;i<a.count;i++){
    v.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld).sub(center)
    const r=Math.hypot(v.x,v.y)
    min=Math.min(min,r)
    max=Math.max(max,r)
  }
  return {min,max}
}

for(const low of [true,false])test('U9 e4 keeps four free rotors and coupled outputs at '+(low?'low':'full')+' detail',t=>{
  const {root,get,step}=rig(t,low)
  const drives=root.children.filter(g=>g.userData.powerPath)
  assert.equal(drives.length,4)
  const pack=bounds(get('Blade battery structural tray and sill mounts'))
  // Each detailed rigid or turning assembly still costs a single draw.
  for(const g of root.children)if(g.userData.inspection)assert.equal(g.children.length,1,g.name)
  step('regen')
  for(const cable of drives){
    const label=cable.name.replace(' shielded DC supply','')
    const unit=name=>get(label+' '+name)
    const rotor=unit('motor rotor').children[0]
    const stator=unit('motor stator and copper windings').children[0]
    const output=unit('reduction gear and wheel output')
    const shaft=get((label==='Front'?'Driver front':label)+' CV half shaft')
    const inverter=unit('traction inverter')
    assert.equal(inverter.userData.housing,true)
    assert.equal(inverter.userData.inspection,/rear/.test(label)?'rearUnit':'frontUnit')
    assert.ok(bounds(inverter).max.y<.64,'inverter clears bay')
    assert.ok(pack.containsPoint(point(cable.userData.powerPath[0])))
    assert.ok(bounds(inverter).containsPoint(point(cable.userData.powerPath.at(-1))))
    const gap=radialRange(stator,rotor.position).min-radialRange(rotor,rotor.position).max
    assert.ok(gap>.002&&gap<.01,label+' winding clearance')
    assert.equal(stator.rotation.z,0)
    assert.ok(rotor.rotation.z>output.children[0].rotation.z)
    assert.equal(rotor.rotation.z,unit('reduction pinion').children[0].rotation.z)
    assert.ok(unit('countershaft and final pinion').children[0].rotation.z<0)
    assert.ok(bounds(output).intersectsBox(bounds(shaft)),label+' output mates with CV cup')
    assert.equal(output.children[0].rotation.z,shaft.children[0].rotation.z)
  }
  step('charge')
  for(const g of root.children)if(/motor rotor$|CV half shaft$/.test(g.name))assert.equal(g.children[0].quaternion.w,1)
})

test('U9 Blade pack clears the imported tub and twin charging inlets sit under the rear quarters',async t=>{
  const {root}=rig(t,true)
  const body=await loadFleet('u9'),shell=new Group()
  t.after(()=>body.dispose())
  body.install(name=>{
    const g=new Group()
    g.name=name
    shell.add(g)
    return g
  })
  shell.updateMatrixWorld(true)
  const pack=new Box3()
  for(const g of root.children)if(g.userData.system==='battery')pack.union(bounds(g))
  assert.ok(pack.min.y>.088)
  assert.ok(bounds(shell.getObjectByName('Cabin floor and bulkhead')).min.y-pack.max.y>.003)
  const skin=shell.getObjectByName('Body shell and wheel arches')
  skin.traverse(g=>{if(g.isMesh)g.material.side=DoubleSide})
  const sockets=root.children.filter(g=>g.userData.chargePath)
  assert.equal(sockets.length,2)
  for(const socket of sockets){
    const path=socket.userData.chargePath
    assert.ok(pack.distanceToPoint(point(path[0]))<.001)
    const s=Math.sign(path.at(-1)[2])
    // Sample the caps of the nine DC pins and the additional seven AC pins
    // on the passenger side. Each circular cap shares its centre across faces.
    const a=socket.children[0].geometry.attributes.position
    const centres=new Map()
    for(let i=0;i<a.count;i++)if(Math.abs(a.getZ(i)*s-.9305)<1e-5){
      const key=[a.getX(i),a.getY(i)].join(',')
      centres.set(key,(centres.get(key)||0)+1)
    }
    const pins=[...centres].filter(([,n])=>n>4)
    assert.equal(pins.length,s>0?9:16)
    for(const [key] of pins){
      const [x,y]=key.split(',').map(Number)
      const ray=new Raycaster(new Vector3(x,y,s*1.3),new Vector3(0,0,-s))
      const [hit]=ray.intersectObject(skin)
      assert.ok(hit&&hit.point.z*s>.932,'plug does not protrude through body')
    }
  }
})
