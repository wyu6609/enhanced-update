import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3, Group, Quaternion, Vector3} from 'three'
import {platform} from '../src/cars/platform.js'
import {powertrain} from '../src/cars/powertrain.js'

function build(id,tier='High') {
  const root = new Group(), parts = new Map()
  const animate = platform({id, profile:{tier}, part(name,system,offset) {
    assert.ok(!parts.has(name),name)
    assert.ok(['frame','suspension','wheels','brakes','drive','exhaust','cooling','battery','hybrid','engine','intake'].includes(system))
    assert.ok(offset.length === 3 && offset.every(Number.isFinite))
    const group = new Group()
    group.name = name
    group.userData = {system,offset}
    parts.set(name,group)
    root.add(group)
    return group
  }})
  const select = pattern => root.children.filter(g=>pattern.test(g.name))
  const system = key => root.children.filter(g=>g.userData.system === key)
  function pose(time,amount=0) {
    for (const group of parts.values()) group.position.fromArray(group.userData.offset).multiplyScalar(amount)
    animate(time,amount)
    root.updateMatrixWorld(true)
  }
  function snapshot() {
    const values = []
    root.traverse(node=>{ if(node.isMesh) values.push(...node.matrixWorld.toArray()) })
    return values
  }
  let triangles = 0
  root.traverse(node=>{
    if (!node.isMesh) return
    const {attributes,index} = node.geometry
    assert.ok(index.array.every(v=>v < attributes.position.count))
    for (const data of Object.values(attributes)) assert.ok(data.array.every(Number.isFinite))
    triangles += index.count / 3
  })
  return {select,system,parts,pose,triangles,snapshot}
}

for (const [id,axle,zf,zr,radius] of [['crv',1.35001,.80391,.81153,.37055],['camry',1.412,.79,.8,.335]]) {
  test(id+' retains wheel positions and independently selectable components at reduced detail',()=>{
    const high=build(id), low=build(id,'Low')
    assert.ok(low.triangles < high.triangles)
    assert.deepEqual([...low.parts.keys()],[...high.parts.keys()])
    for (const car of [high,low]) {
      assert.equal(car.system('wheels').length,4)
      assert.equal(car.select(/CV drive axle/).length,id==='crv'?4:2)
      assert.equal(car.select(/radiator fan/).length,2)
      for (const t of [0,.27,1.4]) {
        car.pose(t)
        for (const tire of car.system('wheels')) {
          const front=tire.name.startsWith('Front'), side=tire.name.includes('left')?1:-1
          const center=new Vector3(front?-axle:axle,radius,side*(front?zf:zr))
          const bounds=new Box3().setFromObject(tire,true)
          assert.ok(bounds.getCenter(new Vector3()).distanceTo(center)<.001)
          assert.ok(Math.abs(bounds.min.y)<.001)
        }
      }
    }
  })
  test(id+' couples wheel and brake motion while retaining deterministic exploded poses',()=>{
    const car=build(id)
    // The right rims face the opposite side, so compare angular travel
    // relative to each part's own mounted orientation.
    const rotation=g=>g.children[0].getWorldQuaternion(new Quaternion())
    car.pose(0)
    const rest=new Map([...car.parts.values()].map(g=>[g,rotation(g)]))
    const angle=g=>rotation(g).angleTo(rest.get(g))
    let output
    const move=powertrain({id,profile:{tier:'Low'},part(name) {
      const group=new Group()
      if(name==='Front differential and output stubs') output=group
      return group
    }})
    const stub=output.getObjectByProperty('isMesh',true)
    const initial=stub.getWorldQuaternion(new Quaternion())
    move(.214)
    const travel=stub.getWorldQuaternion(new Quaternion()).angleTo(initial)
    assert.ok(travel>0)
    car.pose(.214,.512)
    const expected=car.snapshot()
    assert.equal(car.select(/brake disc/).length,4)
    for (const g of [...car.select(/brake disc/),...car.system('wheels')]) {
      assert.ok(Math.abs(angle(g)-travel) < 1e-6,g.name)
    }
    for (const body of car.select(/caliper/)) assert.ok(angle(body)<1e-6)
    car.pose(5,1)
    assert.notDeepEqual(car.snapshot(),expected)
    car.pose(.214,.512)
    assert.deepEqual(car.snapshot(),expected)
  })
}

test('AWD hardware and hybrid traction pack are exclusive to the CR-V',()=>{
  const honda=build('crv'), toyota=build('camry')
  assert.equal(honda.select(/AWD propeller shaft/).length,2)
  assert.equal(honda.select(/Hybrid battery module/).length,4)
  assert.equal(honda.select(/Orange high-voltage/).length,1)
  assert.ok(honda.parts.get('Rear differential and clutch housing').userData.housing)
  assert.ok(honda.parts.get('High-voltage battery enclosure').userData.housing)
  honda.pose(0)
  for (const group of honda.system('battery').filter(g=>!/Fuse and relay box/.test(g.name))) {
    const box=new Box3().setFromObject(group,true)
    assert.ok(box.max.y < .792,group.name)
  }
  assert.equal(toyota.system('battery').length,0)
  assert.equal(toyota.select(/AWD|Rear differential/).length,0)
  assert.equal(toyota.select(/TRD twin-piston/).length,2)
  assert.equal(toyota.select(/TRD cat-back/).length,2)
})

for (const tier of ['Low','High']) {
  test('Sport Touring '+tier+' has 19-inch wheels, AWD track, correct discs, bars and running clearance',()=>{
    const car=build('crv',tier)
    car.pose(0)
    const bounds=part=>new Box3().setFromObject(part,true)
    const close=(m,mm,label)=>assert.ok(Math.abs(m*1000-mm)<.02,label+' '+m*1000+' mm, expected '+mm)
    for(const front of [true,false]) {
      const axle=front?'Front':'Rear', middle=front?-1350.01:1350.01
      const track=front?1607.82:1623.06
      for(const s of [-1,1]) {
        const name=axle+(s===1?' left ':' right ')
        const wheel=car.parts.get(name+'Sport Touring wheel and 235/55R19 tire')
        const tire=bounds(wheel), center=tire.getCenter(new Vector3())
        close(center.x,middle,'axle X')
        close(center.z,s*track/2,'hub Z')
        close(tire.max.y,741.1,'235/55 R19 diameter')
        close(tire.max.z-tire.min.z,235,'section width')
        const disc=car.parts.get(name+(front?'ventilated':'solid')+' brake disc')
        const rotor=bounds(disc)
        close(rotor.max.y-rotor.min.y,front?320.04:309.88,'disc OD')
        close((s===1?rotor.max.z:-rotor.min.z)-track/2000,45,'mounting face offset')
        // Probe actual tyre bead seats and nut centres on the cast wheel.
        const rim=wheel.children[0].children[1].geometry.attributes.position
        const studs=new Set(), seats=new Set()
        for(let i=0;i<rim.count;i++) {
          const x=rim.getX(i),y=rim.getY(i),z=rim.getZ(i),r=Math.hypot(x,y)
          if(Math.abs(r-.2413)<1e-6&&Math.abs(Math.abs(z)-.09525)<1e-6)seats.add(Math.sign(z))
          if(Math.abs(r-.05715)<1e-6&&Math.abs(z-.0915)<1e-6)studs.add(Math.round(Math.atan2(y,x)*100))
        }
        assert.equal(studs.size,5,'5 x 114.3 mm')
        assert.equal(seats.size,2,'19 x 7.5J barrel')
      }
      const bar=car.parts.get(axle+' stabilizer bar and end links').children[0].geometry.attributes.position
      let min=Infinity,max=-Infinity
      for(let i=0;i<bar.count;i++) {
        if(Math.abs(Math.abs(bar.getZ(i))-.405)>1e-5)continue
        min=Math.min(min,bar.getY(i))
        max=Math.max(max,bar.getY(i))
      }
      close(max-min,front?26.6:13,'anti-roll bar OD')
    }
    const chassis=[...car.parts.values()].filter(g=>g.userData.system!=='wheels')
    close(Math.min(...chassis.map(g=>bounds(g).min.y)),208.28,'unladen running clearance')
    const silencer=car.parts.get('Right rear silencer and finisher')
    const outlet=bounds(silencer), lip=new Box3(), point=new Vector3()
    close(outlet.max.x,2158,'RH tube rear')
    const tube=silencer.children[0].geometry.attributes.position
    for(let i=0;i<tube.count;i++) {
      point.fromBufferAttribute(tube,i)
      if(Math.abs(point.x-outlet.max.x)<1e-5)lip.expandByPoint(point)
    }
    close(lip.getCenter(point).y,345,'RH tube height')
    close(lip.getCenter(point).z,-692,'RH tube offset')
    close(lip.max.z-lip.min.z,48,'RH tube OD')
    assert.equal(car.select(/rear silencer/).length,1)
    assert.ok(car.parts.get('Left rear finisher blank'))
    assert.ok(car.parts.get('Tire repair kit and compressor'))
    const aux=bounds(car.parts.get('12-volt auxiliary battery and hold-down'))
    assert.ok(aux.max.x<-1.35 && aux.min.z>0)
    const cable=bounds(car.parts.get('Orange high-voltage battery cables to inverter'))
    assert.ok(cable.min.z<-.5 && cable.max.z>.3)
    const tray=bounds(car.parts.get('Hybrid battery carrier and mounting rails'))
    assert.ok(tray.min.y>bounds(car.parts.get('Rear differential and clutch housing')).max.y)
    assert.ok(bounds(car.parts.get('Moulded fuel tank and retaining bands')).max.y<.482)
  })
}
