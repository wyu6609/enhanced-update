import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,Raycaster,Vector3} from 'three'
import {performanceMotor} from '../src/cars/performanceMotor.js'
import {performanceChassis} from '../src/cars/performanceChassis.js'
import {directoryConfig} from '../src/directory/engineering.js'
import {articulation} from '../src/directory/suspension.js'
import {exterior} from '../src/directory/exterior.js'
import {vehicles} from '../src/directory/vehicles.js'

const id='edge',vehicle=vehicles[id],inch=.0254
const bounds=node=>new Box3().setFromObject(node,true)
function near(actual,expected,tolerance=.0005){
  assert.ok(Math.abs(actual-expected)<=tolerance,
    'Expected '+expected+' +/- '+tolerance+' m, got '+actual+' m')
}

// Ford USA dimensions in docs/references/08-edge.md. The 960 mm nose is
// a profile estimate. Keep the remainder of the published length aft.
const nose=.960,tail=.98564,radius=18*inch/2+.245*.60
test('2024 Edge SE AWD uses standard 18-inch alloys and the 2.0 L driveline',()=>{
  const c=directoryConfig(id)
  for(const [metres,inches] of [
    [c.length,188.8],[c.width,75.9],[c.height,68.3],[c.clearance,8],
    [2*c.axis,112.2],[2*c.trackFront,64.8],[2*c.trackRear,64.7],
  ])near(metres,inches*inch,1e-9)
  near(-c.front-c.axis,nose,1e-9)
  near(c.rear-c.axis,tail,1e-9)
  assert.equal(vehicle.tire,'245/60R18')
  assert.equal(c.running.rim,18)
  assert.equal(c.running.rimWidth,8)
  near(c.running.lugRadius,.054,1e-9)
  assert.equal(c.running.rotor,.1725)
  assert.equal(c.running.rotorRear,.158)
  assert.equal(c.motor.gears,8)
  assert.equal(c.motor.finalDrive,3.8)
  assert.equal(c.motor.twinScroll,true)
  assert.equal(c.drive,'awd')
  near(c.tire,radius,1e-9)
  near(c.tireRear,radius,1e-9)
})

function assemble(tier){
  const scene=new Group(),config=directoryConfig(id)
  function part(name,system,offset){
    const group=new Group()
    group.name=name
    group.userData={system,offset}
    scene.add(group)
    return group
  }
  const args={part,id,config,profile:{tier}}
  const motor=performanceMotor(args)
  const drive=articulation(performanceChassis,args)
  exterior({...args,vehicle})
  motor(0,0,'all')
  drive(0,0,'all')
  scene.updateMatrixWorld(true)
  function get(name){
    const found=scene.children.find(p=>p.name===name)
    assert.ok(found?.children.length,name)
    return found
  }
  return {parts:scene.children,get}
}

function checkEnvelope(parts){
  const shell=new Box3(),body=new Box3()
  let lowest=Infinity,limitingPart
  for(const node of parts){
    const {system}=node.userData
    // An in-wheel rotor reaches almost exactly the published clearance.
    // Omit it so it cannot mask a misplaced exhaust or underbody panel.
    if(system==='wheels'||(system==='brakes'&&node.name.endsWith(' rotor')))continue
    const box=bounds(node)
    if(box.min.y<lowest){lowest=box.min.y;limitingPart=node.name}
    if(system!=='body')continue
    body.union(box)
    if(!/mirror/i.test(node.name))shell.union(box)
  }
  assert.ok(Math.abs(lowest-8*inch)<.0005,limitingPart+' clearance '+lowest+' m')
  near(shell.max.x-shell.min.x,188.8*inch)
  near(shell.min.z,-75.9*inch/2)
  near(shell.max.z,75.9*inch/2)
  near(shell.max.z-shell.min.z,75.9*inch)
  near(shell.max.y,68.3*inch)
  near(body.max.z-body.min.z,85.8*inch)
  const mirrors=parts.filter(p=>/mirror/i.test(p.name))
  assert.equal(mirrors.length,2)
  const opened=mirrors.map(bounds).sort((a,b)=>a.min.z-b.min.z)
  near(opened[0].min.z,body.min.z)
  near(opened[1].max.z,body.max.z)
  return shell
}

// Sampling the disc rim avoids a diameter error from faceted Low meshes.
function checkRotor(disc,center,expected){
  const point=new Vector3()
  let outer=0
  disc.traverse(mesh=>{
    if(!mesh.isMesh)return
    const pos=mesh.geometry.attributes.position
    for(let i=0;i<pos.count;i++){
      point.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld)
      outer=Math.max(outer,Math.hypot(point.x-center.x,point.y-center.y))
    }
  })
  near(outer,expected,.0001)
}

function checkWheels(parts,get,shell){
  assert.equal(parts.filter(p=>p.userData.system==='wheels').length,4)
  for(const axle of ['Front','Rear'])for(const side of ['Left','Right']){
    const label=axle+' '+side.toLowerCase()+' '
    const wheel=get(label+'18-inch wheel and tire')
    const hub=wheel.children[0],tire=hub.children[0],center=hub.getWorldPosition(new Vector3())
    const front=axle==='Front',sign=side==='Left'?1:-1
    near(center.x,(front?-1:1)*112.2*inch/2,1e-6)
    near(center.y,radius,1e-6)
    near(center.z,sign*(front?64.8:64.7)*inch/2,1e-6)
    if(front)near(center.x-shell.min.x,nose)
    else near(shell.max.x-center.x,tail)
    const box=bounds(tire)
    near(box.min.y,0)
    near(box.max.z-box.min.z,.245)
    // Use the inboard bead to avoid the protruding valve stem.
    const rim=new Box3(); for(const m of hub.children.slice(1))rim.union(bounds(m))
    near(sign>0?center.z-rim.min.z:rim.max.z-center.z,8*inch/2)
    checkRotor(get(label+(front?'ventilated':'solid')+' rotor'),center,front ? .1725:.158)

    // Check the fitted tire against the liner at 5-degree intervals.
    const arch=get(side+' '+axle.toLowerCase()+' wheel arch')
    for(let step=-18;step<=18;step++){
      const angle=step*Math.PI/36
      const direction=new Vector3(Math.sin(angle),Math.cos(angle),0)
      const liner=new Raycaster(center,direction).intersectObject(arch,true)[0]
      assert.ok(liner,arch.name+' missing liner at '+angle)
      const tread=new Raycaster(liner.point,direction.negate()).intersectObject(tire,true)[0]
      const gap=tread?.distance
      assert.ok(gap>=.035&&gap<=.116,arch.name+' gap '+gap+' m at '+angle)
    }
  }
}

// Both flanks must shade consistently with their triangle winding.
function checkNormals(part){
  const mesh=part.children.find(m=>m.material.name==='Metallic pearl')
  const {index,attributes:{position,normal}}=mesh.geometry
  const a=new Vector3(),b=new Vector3(),c=new Vector3(),face=new Vector3(),n=new Vector3()
  let samples=0,opposed=0
  for(let i=0;i<index.count;i+=3){
    a.fromBufferAttribute(position,index.getX(i))
    if(a.y<.5||a.y>.97)continue
    b.fromBufferAttribute(position,index.getX(i+1))
    c.fromBufferAttribute(position,index.getX(i+2))
    face.crossVectors(b.sub(a),c.sub(a)).normalize()
    if(Math.abs(face.z)<.6)continue
    n.fromBufferAttribute(normal,index.getX(i))
    if(face.dot(n)<0)opposed++
    samples++
  }
  assert.ok(samples>100&&opposed<samples*.01,part.name+' flipped normals '+opposed+'/'+samples)
}

function checkBody(parts,get){
  for(const [suffix,count] of [[' door',4],[' headlamp',2],[' tail lamp',2]]){
    const groups=parts.filter(p=>p.name.endsWith(suffix))
    assert.equal(groups.length,count,suffix)
    for(const group of groups)assert.ok(!bounds(group).isEmpty(),group.name)
  }
  // Check the door join below the B-pillar on both sides.
  for(const [side,sign] of [['Left',1],['Right',-1]]){
    for(const panel of ['front fender','front door','rear door','rear quarter panel']){
      checkNormals(get(side+' '+panel))
    }
    const doors=[get(side+' front door'),get(side+' rear door')]
    const ray=new Raycaster(new Vector3(),new Vector3(0,0,-sign),0,.3)
    for(const y of [.52,.69,.84,1.00]){
      for(let i=-15;i<=15;i++){
        ray.ray.origin.set(.153+.003*i,y,sign*1.07)
        assert.ok(ray.intersectObjects(doors,true).length,side+' door gap at '+i+', '+y)
      }
    }
  }
  for(const name of ['Front bumper cover','Rear bumper and diffuser']){
    assert.ok(!bounds(get(name)).isEmpty(),name)
  }
  // SE without the optional rails. Sample the actual pressing, separately
  // from the antenna and the spoiler above the liftgate glass.
  assert.ok(!parts.some(p=>p.userData.system==='body'&&/roof rail|roof rack|luggage rail/i.test(p.name)))
  const roof=get('Roof outer pressing'),metal=bounds(roof)
  const antenna=bounds(get('Roof antenna'))
  near(antenna.max.y,68.3*inch)
  near(metal.max.y,1.710,.025)
  assert.ok(metal.max.y<antenna.max.y)
  function height(x){
    const ray=new Raycaster(new Vector3(x,2,0),new Vector3(0,-1,0))
    const hit=ray.intersectObject(roof,true)[0]
    assert.ok(hit,'Missing roof at X='+x)
    return hit.point.y
  }
  const crown=height(.25),aft=height(metal.max.x-.05)
  near(crown,1.710,.045)
  assert.ok(crown-aft>.015,'Roof should taper toward liftgate')
  const spoiler=bounds(get('Liftgate roof extension and stop light'))
  assert.ok(spoiler.max.x>metal.max.x+.05&&spoiler.min.x<metal.max.x+.10,'Spoiler meets roof and extends aft')
  assert.ok(spoiler.max.y>aft-.10&&spoiler.max.y<=antenna.max.y,'Spoiler follows roof')
}

for(const tier of ['Low','High']){
  test('Edge SE '+tier+' assembled body, roof profile, clearance and running gear',()=>{
    const {parts,get}=assemble(tier)
    const shell=checkEnvelope(parts)
    checkWheels(parts,get,shell)
    checkBody(parts,get)
  })
}
