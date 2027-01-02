import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Box3,Vector3,Raycaster} from 'three'
import {renderProfile} from '../src/renderQuality.js'
import {teslaDimensions,cybertruckBody} from '../src/cars/tesla2026Body.js'
import {teslaMotors,teslaChassis,cybertruckCabin} from '../src/cars/tesla2026Systems.js'
import {plaidBody} from '../src/cars/plaidBody.js'
import {plaidCabin} from '../src/cars/plaidCabin.js'
import {plaidWheel} from '../src/cars/plaidWheels.js'
import {bodyFinish} from '../src/paint.js'
import {specs} from '../src/specs/index.js'

for(const id of ['modelx','cybertruck'])test(id+' nominal axle spacing, body geometry, EV-only mechanics and paint',()=>{
  const d=teslaDimensions[id],truck=id==='cybertruck'
  const measures=[]
  for(const tier of ['Low','High']){
    const root=new Group()
    const part=(name,system)=>{const g=new Group();g.name=name;g.userData.system=system;root.add(g);return g}
    const profile=renderProfile({cores:4,memory:4,dpr:1},tier)
    const options={id,part,profile,wheelBuilder:truck?undefined:plaidWheel}
    const motor=teslaMotors(options),spin=teslaChassis(options)
    ;(truck?cybertruckCabin:plaidCabin)(options)
    ;(truck?cybertruckBody:plaidBody)(options)
    motor(0,0);spin(0,0)
    const groups=system=>root.children.filter(g=>g.userData.system===system)
    const bbox=groups('body').reduce((box,g)=>box.union(new Box3().setFromObject(g)),new Box3())
    const size=bbox.getSize(new Vector3())
    // Tiny trim tolerances are allowed; the exterior remains dimensionally anchored.
    assert.ok(Math.abs(size.x-(d.wheelbase+d.front+d.rear))<.10, size.x)
    assert.ok(Math.abs(size.y-(d.height-.19))<.12,size.y)
    if(!truck){
      const bounds=name=>new Box3().setFromObject(root.getObjectByName(name))
      assert.ok(Math.abs(size.z-2.271)<.004,'Model X mirror span')
      const charge=bounds('Left charge door')
      assert.ok(Math.abs(charge.min.x-2.048)<.01 && Math.abs(charge.max.x-2.16)<.01,
        'charge door forms the forward tip of the driver tail lamp')
      assert.ok(charge.min.z>.85&&charge.max.z<.917&&charge.min.y>.914&&charge.max.y<1.012)
      const socket=bounds('Rear left charging socket and onboard charger')
      assert.ok(socket.max.z < charge.max.z-.02 && socket.max.x>charge.min.x,'inlet underneath the cap')
      assert.equal(root.getObjectByName('Front bumper camera and washer'),undefined,'2021 has no front fascia camera')
      for(const side of ['Passenger','Driver']){
        const tubs=bounds(side+' rocker and wheel arch trim')
        assert.ok(tubs.min.x<-1.9&&tubs.max.x>1.9&&tubs.max.y>.815&&tubs.max.z-tubs.min.z>.315)
      }
    }
    if(truck){
      assert.ok(Math.abs(size.z-2.4133)<.001,'Cybertruck unfolded mirror span')
      const bay=root.getObjectByName('Cargo bed and bulkhead')
      const floor=bay.children.find(m=>m.material.name==='Woven carpet')
      const extent=new Box3().setFromObject(floor)
      const dims=extent.getSize(new Vector3())
      assert.ok(Math.abs(dims.x-1.8246)<.001,'usable bed length')
      assert.ok(extent.max.x<d.wheelbase/2+d.rear-.05,'bed ends inside tailgate')
      const flap=new Box3().setFromObject(root.getObjectByName('Driver side charge door'))
      assert.ok(flap.min.x>d.wheelbase/2+.31&&flap.min.z>1&&flap.max.y<1.12)
      const socket=new Box3().setFromObject(root.getObjectByName('Rear left charging socket and onboard charger'))
      assert.ok(socket.max.x>flap.min.x&&socket.max.z<flap.min.z,'socket behind rear flare')
    }
    assert.equal(groups('engine').length,0)
    assert.equal(groups('exhaust').length,0)
    assert.equal(groups('hybrid').filter(g=>/motor rotor/.test(g.name)).length,truck?2:3)
    assert.equal(groups('cab').filter(g=>/ row .* seat$|^Front .* seat$/.test(g.name)).length,specs[id].seats)
    for(const s of ['Driver','Passenger']){
      const front=new Box3().setFromObject(root.getObjectByName(s+' front 20-inch wheel and tire')).getCenter(new Vector3())
      const rear=new Box3().setFromObject(root.getObjectByName(s+' rear 20-inch wheel and tire')).getCenter(new Vector3())
      assert.ok(Math.abs(rear.x-front.x-d.wheelbase)<.01)
      assert.ok(Math.abs(Math.abs(front.z)-d.track[0]/2)<.025)
      assert.ok(Math.abs(Math.abs(rear.z)-d.track[1]/2)<.025)
    }
    const paint=bodyFinish(root,id)
    assert.ok(paint.size>0)
    paint.apply(0x224466)
    let tris=0,meshes=0,serviceTris=0,serviceMeshes=0
    root.traverse(g=>{
      if(!g.isMesh)return
      meshes++
      const a=g.geometry.attributes.position
      assert.ok(a.count && a.array.every(Number.isFinite),g.name)
      const count=(g.geometry.index?.count??a.count)/3
      tris+=count
      if(/rotor position sensor|inverter jacket|drive oil cooler|Octovalve|Coolant expansion/i.test(g.parent?.name||'')){serviceTris+=count;serviceMeshes++}
      if(g.material.userData?.bodyPaint)assert.equal(g.material.color.getHex(),0x224466)
      g.geometry.dispose()
      g.material.dispose()
    })
    // Count the extra selectable HV contactors, module samples, control
    // boards, secondary shafts and separated brake hardware explicitly.
    assert.equal(groups('battery').filter(g=>/cylindrical cells/.test(g.name)).length,truck?4:5)
    assert.equal(groups('gearbox').filter(g=>/countershaft/.test(g.name)).length,truck?2:3)
    // Preserve the original geometry budget for all pre-existing assemblies.
    // Separately budget the newly modeled inverter, sensors and thermal plumbing.
    assert.equal(serviceMeshes,truck?8:11)
    assert.ok(serviceTris<(truck?19000:26000),serviceTris)
    assert.ok(meshes-serviceMeshes< (truck?215:320),meshes)
    assert.ok(tris-serviceTris<(truck?210000:tier==='Low'?276000:350000),tris)
    measures.push({tier,meshes,tris})
  }
  console.log(id,measures)
  assert.ok(measures[0].tris<measures[1].tris)
})

// Geometry regression: the hood and windscreen must share a single planar wedge
// and their cowl cross-sections must meet, not just look close at one camera angle.
test('Cybertruck stainless hood and windshield share a continuous wedge',()=>{
  const root=new Group(),part=(name,system)=>{const g=new Group();g.name=name;g.userData.system=system;root.add(g);return g}
  cybertruckBody({part})
  const hood=root.getObjectByName('Faceted stainless hood').children.find(m=>m.material.name==='Brushed stainless steel')
  const glass=root.getObjectByName('Full width windshield and roof').children.find(m=>m.material.name==='Laminated windshield')
  const points=m=>{const p=m.geometry.attributes.position;return Array.from({length:p.count},(_,i)=>[p.getX(i),p.getY(i),p.getZ(i)])}
  const h=points(hood),g=points(glass),d=teslaDimensions.cybertruck
  const nose=-d.wheelbase/2-d.front+.019,y0=1.08,apex=-.32,cowl=-1.92
  const rise=(d.height-y0)/(apex-nose)
  const onPlane=([x,y])=>Math.abs(y-(y0+rise*(x-nose)))<.00002
  assert.ok(h.filter(p=>Math.abs(p[2])<.65).length>20)
  assert.ok(h.filter(p=>Math.abs(p[2])<.65).every(onPlane),'Hood must not kink below the windshield line')
  assert.ok(g.every(onPlane),'Windshield must be coplanar with the hood')
  const seam=g.filter(p=>Math.abs(p[0]-cowl)<.00002)
  assert.ok(seam.length>10)
  for(const v of seam)assert.ok(h.some(p=>Math.hypot(...p.map((x,i)=>x-v[i]))<.00002),'Cowl seam has a gap')
  const highest=Math.max(...g.map(v=>v[1]))
  assert.ok(Math.abs(highest-d.height)<.00002,'Roof remains at specified height')
  // Rear glass and cargo cover follow the second straight plane of the wedge.
  const roof=root.getObjectByName('Full width windshield and roof').children.find(m=>m.material.name==='Panoramic glass')
  const cargo=root.getObjectByName('Cargo bed power tonneau cover').children.find(m=>m.material.name==='Gloss black trim')
  const tail=d.wheelbase/2+d.rear,tailY=1.36
  const rearPlane=([x,y])=>Math.abs(y-(d.height+(tailY-d.height)*(x-apex)/(tail-apex)))<.00002
  assert.ok(points(roof).every(rearPlane),'Rear roof plane must not kink')
  assert.ok(points(cargo).every(rearPlane),'Tonneau must continue the roof slope')
  // A straight rising lower window edge cannot follow the roof peak.
  for(const name of ['Driver front angular side glass','Driver rear angular side glass']){
    const pane=root.getObjectByName(name).children.find(m=>m.material.name==='Tinted glass')
    const lower=points(pane).filter((p,i)=>i%2===0).sort((a,b)=>a[0]-b[0])
    for(let i=1;i<lower.length;i++)assert.ok(lower[i][1]>=lower[i-1][1]-.00002,'Window beltline cannot dip')
    assert.ok(lower.every(p=>p[1]<1.34),'Window beltline cannot rise toward the roof apex')
  }
})

test('Model X seat backs clear the wheel and the dashboard runs up to the panoramic glass',t=>{
  const root=new Group()
  const part=name=>{const g=new Group();g.name=name;root.add(g);return g}
  plaidBody({part})
  plaidCabin({part})
  root.updateMatrixWorld()
  t.after(()=>root.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose()}}))
  const group=name=>root.getObjectByName(name)
  const bounds=name=>new Box3().setFromObject(group(name))
  const wheel=bounds('Steering yoke and control column')
  for(const side of ['Driver','Passenger']){
    const rows=['Front','Second row'].map(row=>bounds(row+' '+side+' seat'))
    for(let i=1;i<rows.length;i++)assert.ok(rows[i].min.x>rows[i-1].max.x+.05)
    // Only the cushion should extend under the steering rim.
    group('Front '+side+' seat').traverse(m=>{
      if(!m.isMesh)return
      const p=m.geometry.attributes.position
      for(let i=0;i<p.count;i++)if(p.getY(i)>=wheel.min.y)assert.ok(p.getX(i)>wheel.max.x+.13)
    })
  }
  const glass=group('Panoramic windshield and roof glass').children.find(m=>m.material.name==='Laminated windshield')
  const dash=group('Minimal dashboard and concealed air ducts')
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0))
  let samples=0
  for(let i=-111;i<=-42;i+=4)for(let j=-78;j<=78;j+=4){
    ray.ray.origin.set(i/100,3,j/100)
    const pane=ray.intersectObject(glass)[0]
    if(!pane)continue
    const pad=ray.intersectObject(dash)[0]
    assert.ok(pad && pad.point.y>.93 && pad.point.y<pane.point.y-.01)
    samples++
  }
  assert.ok(samples>650)
})
