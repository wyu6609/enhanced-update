import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,PerspectiveCamera,Vector3} from 'three'
import {renderProfile} from '../src/renderQuality.js'
import {loadCar,dimensions} from '../src/seal.js'

const bounds=g=>new Box3().setFromObject(g,true)
function radialSpan(mesh,center){
  const p=mesh.geometry.attributes.position,v=new Vector3()
  let min=Infinity,max=0
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld).sub(center)
    const r=Math.hypot(v.x,v.y)
    min=Math.min(min,r)
    max=Math.max(max,r)
  }
  return {min,max}
}

for(const tier of ['High','Low'])test('Seal '+tier+' couples the distinct e-axles to all four hubs and fits the EU inlet',async t=>{
  const previous=globalThis.requestAnimationFrame
  globalThis.requestAnimationFrame=fn=>queueMicrotask(fn)
  t.after(()=>{
    if(previous)globalThis.requestAnimationFrame=previous
    else delete globalThis.requestAnimationFrame
  })
  const scene=new Group(),camera=new PerspectiveCamera(18,1.5)
  const car=await loadCar({scene,camera,grid:{},shadow:{},progress(){},
    profile:renderProfile({dpr:1,cores:4,memory:4},tier)})
  t.after(()=>car.dispose())
  const draw=(mode,engineTime=0,amount=0)=>{
    car.draw({mode,engineTime,amount},{yaw:34,pitch:26,zoom:1})
    scene.updateMatrixWorld(true)
  }
  function mesh(name){
    const group=scene.getObjectByName(name)
    assert.ok(group,name)
    assert.equal(group.children.length,1,name+' retains its baked draw')
    return group.children[0]
  }
  draw('all')
  for(const label of ['Front','Rear']){
    const front=label==='Front',unit=name=>mesh(label+' '+name)
    const rotor=unit('motor rotor'),stator=unit('motor stator and copper windings')
    const bore=radialSpan(stator,rotor.position).min
    const r=radialSpan(rotor,rotor.position).max
    assert.ok(front?r<.071:r>.09,label+' rotor diameter')
    assert.ok(bore-r>.001&&bore-r<.008,label+' running clearance')
    const bearing=unit('shaft bearings and output seal')
    assert.ok(bounds(rotor).max.z>=bounds(bearing).max.z,label+' input pilot reaches the bearing')
    const diff=unit('reduction gear and differential')
    for(const side of ['Driver','Passenger']){
      const corner=side+' '+label.toLowerCase()
      const shaft=mesh(corner+' CV half shaft'),disc=mesh(corner+' ventilated brake rotor')
      assert.ok(bounds(shaft).intersectsBox(bounds(diff)),corner+' inner joint')
      assert.ok(bounds(shaft).intersectsBox(bounds(disc)),corner+' wheel stub')
    }
    if(front)assert.ok(bounds(unit('traction inverter')).max.y<.61)
    else assert.ok(bounds(mesh('8-in-1 onboard charger and DC-DC converter')).max.y<.727)
    const v=front?'frontUnit':'rearUnit'
    draw(v,.027)
    assert.ok(Math.abs(rotor.rotation.z)>.1)
    assert.ok(rotor.quaternion.equals(unit('reduction pinion').quaternion))
    assert.ok(rotor.rotation.z*unit('countershaft and final pinion').rotation.z<0)
    assert.equal(stator.rotation.z,0)
    assert.equal(mesh('8-in-1 onboard charger and DC-DC converter').parent.visible,!front)
    draw(v,.093,.85)
    draw('all')
    assert.equal(rotor.quaternion.w,1)
  }
  // Nine separate brass end faces in the 7+2 array, beneath the angled flap.
  const socket=mesh('Rear right charging socket')
  const p=socket.geometry.attributes.position
  const [x,y,z]=dimensions.port,[u,v]=dimensions.portSlope
  const centers=new Set()
  for(let i=0;i<p.count;i++){
    const dx=p.getX(i)-x,dy=p.getY(i)-y
    const h=p.getZ(i)-z-u*dx-v*dy
    if(h<-.0101&&Math.abs(dx*1000-Math.round(dx*1000))<.001&&
        Math.abs(dy*1000-Math.round(dy*1000))<.001)centers.add([Math.round(dx*1000),Math.round(dy*1000)].join(','))
  }
  for(const pair of [[0,17],[12,41],[-12,41],[24,17],[-24,17],[12,-5],[-12,-5],[22,-38],[-22,-38]])
    assert.ok(centers.has(pair.join(',')),'missing charge contact '+pair)
})
