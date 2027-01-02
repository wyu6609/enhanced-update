import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,PerspectiveCamera,Quaternion,Raycaster,Vector3} from 'three'
import {loaders} from '../src/vehicleLoaders.js'
import {renderProfile} from '../src/renderQuality.js'
import {createGlassFade} from '../src/animation/transparency.js'

const bounds=g=>new Box3().setFromObject(g,true)
const rotation=g=>g.getWorldQuaternion(new Quaternion())

// Exercise the registered loaders so a missing custom running-gear hook
// cannot be masked by instantiating the wheel or brake builders directly.
// Nominal rim in inches, front/rear disc and tire diameters in millimetres.
for(const [id,rim,discs,tires,pistons] of [
  ['r34',18,[324,300],[653.2,653.2],[4,2]],
  ['r35',20,[390,380],[712,707.5],[6,4]],
  ['altima',16,[295.91,292.1],[664.4,664.4],[1,1]],
])test(id+' wheels and rotors turn together while calipers stay fixed',async t=>{
  const {loadCar}=await loaders[id]()
  const scene=new Group(),camera=new PerspectiveCamera(35,1.6,.01,100)
  const profile=renderProfile({dpr:1,cores:4,memory:4},'Low')
  const renderer={domElement:{clientWidth:800,clientHeight:500},render(){}}
  if(!globalThis.requestAnimationFrame){
    globalThis.requestAnimationFrame=queueMicrotask
    t.after(()=>delete globalThis.requestAnimationFrame)
  }
  const car=await loadCar({scene,camera,profile,renderer,glassFade:createGlassFade(),grid:{},shadow:{},progress(){}})
  t.after(()=>car.dispose())
  const draw=engineTime=>{
    car.draw({mode:'all',amount:0,xray:true,engineTime},{yaw:40,pitch:18,zoom:1})
    scene.updateMatrixWorld(true)
  }
  draw(0)
  const check=[]
  for(const [i,axle] of ['Front','Rear'].entries())for(const side of ['left','right']){
    const label=axle+' '+side+' '
    const part=suffix=>{
      const group=scene.getObjectByName(label+suffix)
      assert.ok(group,label+suffix)
      return group.children[0]
    }
    const wheel=part(rim+'-inch wheel and tire')
    const rotor=part(id==='altima'&&i?'solid rotor':'ventilated rotor')
    const caliper=part(pistons[i]+'-piston brake caliper')
    for(const [node,mm] of [[rotor,discs[i]],[wheel,tires[i]]]){
      const diameter=bounds(node).getSize(new Vector3()).y*1000
      assert.ok(Math.abs(diameter-mm)<2,label+'diameter '+diameter+' vs '+mm)
    }
    const hub=bounds(wheel).getCenter(new Vector3()),p=new Vector3()
    const center=bounds(rotor).getCenter(p)
    assert.ok(Math.hypot(hub.x-center.x,hub.y-center.y)<.001,label+'off-centre rotor')
    // Start beyond the mounting flange and measure the actual inner wall.
    const barrel=new Raycaster(hub,new Vector3(0,1,0),rim*.0127-.035).intersectObject(wheel,true)[0]
    assert.ok(barrel&&barrel.distance<rim*.0127,label+'missing inner barrel')
    const pos=caliper.geometry.attributes.position
    for(let k=0;k<pos.count;k++){
      p.fromBufferAttribute(pos,k).applyMatrix4(caliper.matrixWorld).sub(hub)
      assert.ok(Math.hypot(p.x,p.y)<barrel.distance,label+'barrel clearance')
    }
    const w=rotation(wheel).invert(),r=rotation(rotor).invert(),fixed=caliper.matrixWorld.clone()
    check.push(()=>{
      const delta=rotation(wheel).multiply(w)
      assert.ok(delta.angleTo(new Quaternion())>.001,label+'stationary wheel')
      assert.ok(delta.angleTo(rotation(rotor).multiply(r))<1e-5,label+'disc out of sync')
      assert.ok(fixed.equals(caliper.matrixWorld),label+'caliper moved')
    })
  }
  draw(.37)
  check.forEach(fn=>fn())
})
