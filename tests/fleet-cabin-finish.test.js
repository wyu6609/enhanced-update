import assert from 'node:assert/strict'
import test from 'node:test'
import {Box3,Group,PerspectiveCamera,Raycaster,Vector3} from 'three'
import {loaders} from '../src/vehicleLoaders.js'
import {renderProfile} from '../src/renderQuality.js'
import {createGlassFade} from '../src/animation/transparency.js'

for(const [id,tier] of [['cx30','Low'],['impreza','High'],['camryhybrid','Low'],['amggt3','High']]){
  test(id+' cabin finish stays with seat, wheel and display through inspection',async t=>{
    const old=globalThis.requestAnimationFrame
    globalThis.requestAnimationFrame=fn=>queueMicrotask(fn)
    t.after(()=>{if(old)globalThis.requestAnimationFrame=old
      else delete globalThis.requestAnimationFrame})
    const {loadCar}=await loaders[id]()
    const profile=renderProfile({cores:4,dpr:1,memory:4},tier)
    const scene=new Group(),camera=new PerspectiveCamera(18,1.6)
    const car=await loadCar({scene,profile,camera,renderer:{},grid:{},shadow:{},glassFade:createGlassFade(),progress(){}})
    t.after(()=>car.dispose())
    const draw=state=>{
      car.draw({mode:'all',amount:0,engineTime:0,...state},{yaw:36,pitch:20,zoom:1})
      scene.updateMatrixWorld(true)
    }
    draw()
    const panel=id==='cx30'||id==='impreza'
    const name=panel?'Seat inserts and bolster piping':'Fitted bolster seams'
    const seats=scene.children.flatMap(g=>g.children.filter(m=>m.name===name))
    assert.equal(seats.length,panel?5:id==='amggt3'?1:2)
    for(const mesh of seats){
      const stock=new Box3()
      for(const m of mesh.parent.children)if(m!==mesh)stock.expandByObject(m,true)
      const trim=new Box3().setFromObject(mesh,true)
      assert.ok(!trim.isEmpty()&&stock.expandByScalar(.025).containsBox(trim),mesh.parent.name)
    }
    if(panel){
      if(id==='impreza'){
        const floor=scene.getObjectByName('Cabin carpet and rear shelf')
        const shelf=floor.children.find(m=>m.material.name==='Woven fabric')
        const rear=new Box3().setFromObject(scene.getObjectByName('Row 2 seat 1'))
        assert.ok(new Box3().setFromObject(shelf).min.x>=rear.max.x-.0001)
      }
      const dash=scene.getObjectByName('Dashboard and climate controls')
      const display=dash.getObjectByName('Cluster, vents and centre controls')
      const steering=scene.getObjectByName('Steering switches, wheel boss and stalks')
      assert.equal(steering.parent.name,'Steering wheel and tilt column')
      const fascia=new Box3().setFromObject(dash.children[0])
      const hood=car.assemblies.find(p=>p.system==='body'&&/hood/i.test(p.name))
      assert.ok(fascia.min.x>hood.bounds.max.x-.018,'dash wall protrudes beyond hood hinge')
      const ray=new Raycaster(new Vector3(fascia.max.x+.34,fascia.max.y-.013,0),new Vector3(-1,0,0))
      assert.ok(ray.intersectObject(dash)[0]?.object===display,'central display obscured')
    }
    const base=seats[0].material
    draw({xray:true,transparency:75})
    for(const seat of seats)assert.ok(seat.material.transparent&&!seat.material.depthWrite)
    draw({mode:'seats',amount:.8})
    for(const seat of seats){
      assert.equal(seat.material,base)
      assert.ok(seat.matrixWorld.equals(seat.parent.matrixWorld))
    }
  })
}
