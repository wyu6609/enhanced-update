import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,Vector3} from 'three'
import {performanceMotor} from '../src/cars/performanceMotor.js'
import {performanceChassis} from '../src/cars/performanceChassis.js'
import {directoryConfig} from '../src/directory/engineering.js'
import {articulation} from '../src/directory/suspension.js'
import {vehicles} from '../src/directory/vehicles.js'

const near=(a,b,t=.001)=>assert.ok(Math.abs(a-b)<=t,a+' vs '+b)
for(const [id,length,wheelbase,clearance,seats] of [
  ['bronco2',4.412,2.55016,.213,4],['broncosport',4.813,2.94894,.19812,5],
]) {
  test(id+' factory Big Bend 4WD dimensions and running gear',()=>{
    const c=directoryConfig(id)
    near(c.length,length);near(c.width,1.928);near(c.height,1.852)
    near(2*c.axis,wheelbase);near(c.clearance,clearance)
    near(c.trackFront*2,1.651);near(c.trackRear*2,1.651)
    assert.equal(vehicles[id].seats,seats)
    assert.equal(vehicles[id].tire,'255/75R17')
    assert.equal(c.running.rim,17);assert.equal(c.running.rimWidth,7.5)
    assert.equal(c.motor.gears,10);assert.equal(c.motor.ratios.length,10)
    assert.equal(c.motor.finalDrive,3.73);assert.equal(c.running.rearSuspension,'solid')
    assert.equal(c.motor.transverse,false);near(c.tire,.40715)
  })
  for(const tier of ['Low','High'])test(id+' '+tier+' installed transmission, transfer case, axle motion and tires',()=>{
    const scene=new Group(),config=directoryConfig(id)
    const part=(name,system,offset)=>{const g=new Group();g.name=name;g.userData={system,offset};scene.add(g);return g}
    const args={part,id,config,profile:{tier}}
    const motor=performanceMotor(args),drive=articulation(performanceChassis,args)
    const pose=t=>{motor(t,0,'all');drive(t,0,'all');scene.updateMatrixWorld(true)}
    pose(0)
    const find=re=>scene.children.filter(g=>re.test(g.name))
    assert.equal(find(/^Planetary gearset /).length,4)
    for(const re of [/10R60 case/,/Torque converter impeller/,/Two-speed transfer case/,/Low-range planetary reduction/,/Front propeller shaft/,/Rear propeller shaft/,/Dana 44 M220/,/Rear Panhard rod/])assert.equal(find(re).length,1,String(re))
    assert.equal(find(/Front .* CV half shaft/).length,2)
    assert.equal(find(/Rear .* splined axle shaft/).length,2)
    assert.equal(find(/Rear .* CV half shaft/).length,0)
    const wheels=find(/17-inch wheel and tire$/);assert.equal(wheels.length,4)
    for(const w of wheels){const hub=w.children[0],center=hub.getWorldPosition(new Vector3()),tire=new Box3().setFromObject(hub.children[0],true);near(Math.abs(center.x),wheelbase/2);near(Math.abs(center.z),.8255);near(center.y,.40715);near(tire.min.y,0);near(tire.max.z-tire.min.z,.255)}
    const hub=wheels[0].children[0],initial=hub.quaternion.clone()
    pose(.327);assert.ok(hub.quaternion.angleTo(initial)>.01)
    pose(0);assert.ok(hub.quaternion.angleTo(initial)<1e-6)
  })
}
test('imported Bronco shells preserve seat trim, door-liner continuity and the open/closed geometry',async()=>{
  await import('./bronco-openings.mjs')
})
