import {loadFleet} from '../src/cars/fleetBody.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,Raycaster,Vector3} from 'three'
import {driverSeat} from '../src/driverSeats.js'
import {directoryConfig} from '../src/directory/engineering.js'
import {exterior} from '../src/directory/exterior.js'
import {vehicles} from '../src/directory/vehicles.js'

for(const id of ['is350','is500'])for(const tier of ['Low','High']){
  test(id+' '+tier+' 2025 displays, steering clearance and driver sightlines',async ()=>{
    const parts=[]
    function part(name,system){
      const group=new Group()
      if(system==='cab')parts.push({name,system,group})
      return group
    }
    exterior({id,part,profile:{tier},config:directoryConfig(id),vehicle:vehicles[id],cabinOnly:true})
    const body=await loadFleet(id,{profile:{tier}})
    let windshield
    body.install((name,system)=>{
      const group=part(name,system)
      if(name==='Windshield')windshield=group
      return group
    },parts)
    const glass=new Box3().setFromObject(windshield,true)
    assert.ok(glass.max.y>1.32&&glass.min.x<-.94&&glass.min.z<-.67&&glass.max.z>.67)
    windshield.traverse(m=>{
      if(!m.isMesh)return
      const a=m.geometry.attributes.position
      for(let i=0;i<a.count;i++){
        // The imported clock and cluster lenses sat below the sloped pane.
        assert.ok(a.getY(i)>.89+.5*(a.getX(i)+.96)-.19*a.getZ(i)**2,'glass intrudes on dash')
      }
    })
    for(const a of parts)a.bounds=new Box3().setFromObject(a.group,true)
    const wheel=parts.find(a=>/steering wheel/i.test(a.name))
    const seat=parts.find(a=>a.name==='Row 1 seat 2')
    assert.ok(wheel.bounds.min.y>0.60)
    assert.ok(wheel.bounds.max.x<seat.bounds.min.x)
    const eye=new Vector3(...driverSeat(id,parts))
    assert.ok(Math.abs(eye.z-.3935)<.001)
    const dash=parts.find(a=>/analogue clock/.test(a.name))
    for(const name of ['Mode and phone switches','Navigation and cruise switches','F SPORT rim badge']){
      assert.ok(wheel.group.children.some(m=>m.material.name===name))
    }
    assert.ok(dash.group.children.some(m=>m.material.name==='Dual-zone HVAC and audio'))
    for(const [name,inches] of [['IS navigation LCD',10.3],['IS instrument TFT',8]]){
      const mesh=dash.group.children.find(m=>m.material.name===name)
      assert.equal(mesh.geometry.attributes.uv.count,4)
      const b=new Box3().setFromObject(mesh,true),span=b.getSize(new Vector3())
      assert.ok(Math.abs(Math.hypot(span.y,span.z)-inches*.0254)<.0001)
      const center=b.getCenter(new Vector3())
      assert.ok(Math.abs(center.z-(inches===8?eye.z:0))<.001)
      for(const y of [-.044,0,.044]){
        const aim=center.clone()
        aim.y+=y
        const ray=new Raycaster(eye,aim.clone().sub(eye).normalize(),0,eye.distanceTo(aim))
        assert.equal(ray.intersectObject(wheel.group,true).length,0,name+' obscured by wheel at '+y)
      }
    }
    body.dispose()
  })
}
