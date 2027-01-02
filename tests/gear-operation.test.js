import assert from 'node:assert/strict'
import test from 'node:test'
import {Group} from 'three'
import {iceDrive,hasLaunch,k120Final,k120State,launchTeeth,finalTeeth} from '../src/cars/iceDrive.js'
import {directoryConfig} from '../src/directory/engineering.js'
import {vehicles} from '../src/directory/vehicles.js'
import {performanceMotor} from '../src/cars/performanceMotor.js'
import {chassis} from '../src/ford/chassis.js'
import {powertrain} from '../src/cars/powertrain.js'
import {specs} from '../src/specs/index.js'
import {variatorGeometry} from '../src/directory/transaxle.js'

const tau=2*Math.PI
const near=(a,b,e=1e-7)=>assert.ok(Math.abs(a-b)<e,a+' vs '+b)
function build(id){
  const groups=new Map()
  const part=(name,system)=>{
    const group=new Group()
    if(system==='gearbox')groups.set(name,group)
    return group
  }
  const config=directoryConfig(id)
  const move=performanceMotor({id,config,part,profile:{tier:'Low'}})
  const find=prefix=>{
    const keys=[...groups.keys()].filter(name=>name.startsWith(prefix))
    assert.equal(keys.length,1,id+' '+prefix)
    return groups.get(keys[0]).children[0]
  }
  function pose(key,time){
    move(time,0,key,true,key?{key,time}:null)
    for(const [name,g] of groups){
      g.updateMatrixWorld(true)
      g.traverse(n=>assert.ok(n.matrixWorld.elements.every(Number.isFinite),id+' '+name))
    }
  }
  return {pose,find,spec:config.motor}
}

for(const id of ['corolla','corollahatch'])test(id+' K120 meshes, clutch handoff and final reduction',()=>{
  const {pose,find,spec}=build(id)
  const joint=prefix=>find(prefix).children[0]
  const first=joint('No. 1 driven'),sleeve=joint('Synchronizer ring'),fork=joint('Launch shift fork')
  const launch=joint('Direct Shift launch'),output=joint('No. 2 driven'),counter=joint('Reduction driven')
  const diff=joint('Front differential').children[0]
  const [d1,f1,d2,f2]=launchTeeth,[da,fa,dp,fr]=finalTeeth(spec)
  near(f1*f2/(d1*d2),3.377,.0005)
  near(k120Final(spec),spec.finalDrive,.0005)
  for(const key of ['launch','handoff','cruise','brake','idle']){
    for(const t of [0,.85,2.55,3,4.8,71.6,.85]){
      pose(key,t)
      near(first.rotation.z*f1,-launch.rotation.z*d1)
      near(sleeve.rotation.z*d2,-output.rotation.z*f2)
      near(counter.rotation.z*fa,-output.rotation.z*da)
      near(diff.rotation.z*fr,-counter.rotation.z*dp)
      near(diff.rotation.z,iceDrive(id,t,key,spec))
      if(key==='idle')near(output.rotation.z,0)
      if(key==='launch'||key==='handoff'&&t<2.3){
        near(first.rotation.z,sleeve.rotation.z)
        near(fork.position.z,-11)
      }
      if(key==='cruise'||key==='handoff'&&t>4.3){
        near(fork.position.z,0)
        if(t>0)assert.notEqual(first.rotation.z,sleeve.rotation.z)
      }
    }
  }
  pose(null,.8)
  near(fork.position.z,0)
})

test('C1 releases and S1 retracts before the K120 locks C2 to the moving secondary',()=>{
  const state=t=>k120State(t,'handoff')
  const rate=t=>(state(t+.00001).driven-state(t-.00001).driven)/(.00002*tau)
  near(rate(1),1/3.377,.00001)
  near(rate(5),.68)
  for(const knot of [1.8,2.3,2.8,4.3])near(rate(knot+.0001),rate(knot-.0001),1e-6)
  for(let j=0;j<100;j++){
    const s=state(j*.06)
    assert.ok(!(s.c1&&s.c2))
    if(s.c2===1)near(s.fork,0)
  }
})

for(const id of ['is500','is350'])test(id+' first holds the rear carrier and sixth locks both suns to the output',()=>{
  const {pose,find,spec}=build(id)
  const rear=find(spec.gearbox+' planetary gearset 2')
  const output=find('Output shaft and drive flange')
  const [mid,sun,ring,long,short]=rear.children.filter(n=>n.isGroup)
  const converter=find('Torque converter')
  const c1=find(spec.gearbox+' C1'),c4=find(spec.gearbox+' C4')
  pose('launch',.85)
  near(rear.rotation.z,0)
  near(output.rotation.z,ring.rotation.z)
  near(34*mid.rotation.z,-20*long.rotation.z)
  near(30*sun.rotation.z,-17*short.rotation.z)
  near(20*long.rotation.z,74*ring.rotation.z)
  near(.85*tau/output.rotation.z,4.596,.001)
  near(c1.children[0].rotation.z,c1.children[1].rotation.z)
  assert.notEqual(c4.children[0].rotation.z,c4.children[1].rotation.z)
  pose('cruise',.85)
  near(rear.rotation.z,output.rotation.z)
  near(output.rotation.z,.85*tau)
  near(c4.children[0].rotation.z,c4.children[1].rotation.z)
  for(const n of [mid,sun,ring,long,short])near(n.rotation.z,0)
  pose('idle',.85)
  near(output.rotation.z,0)
  near(converter.rotation.z,.85*tau)
})

test('Variable drives and stepped transmissions use their corresponding axle ratios',()=>{
  for(const id of Object.keys(vehicles)){
    if(id==='sonatahybrid')continue
    const {motor}=directoryConfig(id)
    near(iceDrive(id,1,'idle',motor),0)
    const cruise=iceDrive(id,1,'cruise',motor)
    assert.ok(cruise>0,id)
    if(hasLaunch(id)){
      const launch=iceDrive(id,1,'launch',motor)
      assert.ok(launch>0&&launch<cruise,id)
      if(motor.transmission==='cvt'&&!motor.launchGear){
        for(const key of ['launch','cruise']){
          const {a,b}=variatorGeometry(1,key)
          near(iceDrive(id,1,key,motor)*motor.finalDrive,tau*a/b)
        }
      }
    }
    assert.equal(iceDrive(id,1,undefined,motor),undefined)
  }
})

for(const id of ['wrx','brz','gr86','mustang'])test(id+' first gear moves the selector, then neutral restores it',()=>{
  const {find,pose}=build(id)
  const sleeve=find((id==='wrx'?'WRX ':'')+'1-2 synchronizer').children[0]
  pose('idle',.5)
  const station=sleeve.position.z
  pose('launch',.5)
  assert.equal(Math.abs(sleeve.position.z-station),5)
  pose('cruise',.5)
  near(sleeve.position.z,station)
  pose(null,.5)
  near(sleeve.position.z,station)
})

test('Ford held turbine leaves the engine-driven converter impeller running',()=>{
  const parts={}
  const move=chassis({part:name=>parts[name]=new Group()})
  const angle=prefix=>{
    const g=parts[Object.keys(parts).find(n=>n.startsWith(prefix))]
    return Math.max(...g.children.map(n=>Math.abs(n.quaternion.w-1)))
  }
  move(0,0,'idle',{key:'idle',time:.4})
  near(angle('Turbine, friction'),0)
  assert.ok(angle('Torque converter impeller')>0)
  move(.4,0,'cruise',{key:'cruise'})
  assert.ok(angle('Turbine, friction')>0)
})

test('Launch ratio coverage tracks all gas and diesel profiles and excludes electric machines',()=>{
  const ids=Object.keys(specs)
  const combustion=ids.filter(id=>['gas','diesel'].includes(specs[id].fuel))
  assert.deepEqual(ids.filter(hasLaunch),combustion)
  assert.equal(combustion.length,87)
  // Both GT-Rs add distinct first and fifth gear paths.
  for(const [id,first,fifth,finalDrive] of [['r34',3.827,1,3.545],['r35',4.056,1.001,3.7]]){
    near(iceDrive(id,1,'launch',{finalDrive}),tau/(first*finalDrive))
    near(iceDrive(id,1,'cruise',{finalDrive}),tau/(fifth*finalDrive))
  }
  for(const id of combustion){
    const spec={finalDrive:4}
    const first=iceDrive(id,1,'launch',spec),direct=iceDrive(id,1,'cruise',spec)
    assert.ok(first>0&&first<direct,id)
    near(iceDrive(id,1,'brake',spec),direct)
    near(iceDrive(id,1,'idle',spec),0)
  }
})

for(const id of ['camry','camry2020'])test(id+' UA80E counter drive, axle and converter at launch and idle',()=>{
  const parts=new Map()
  const move=powertrain({id,profile:{tier:'Low'},part(name){
    const group=new Group()
    parts.set(name,group)
    return group
  }})
  const drive=parts.get('Counter drive gear').children[0]
  const output=parts.get('Front differential and output stubs').children[0].children[0]
  const impeller=parts.get('Torque converter impeller').children[0]
  for(const [key,expected] of [['launch',tau/5.519],['cruise',tau],['idle',0]]){
    move(1,0,key,true,{key,time:1})
    near(drive.rotation.z,expected)
    near(output.rotation.z,expected/2.561)
    near(impeller.rotation.z,tau)
  }
})

for(const [id,ratio] of [['cx30',3.552],['tucson',4.717],['pilot',5.246],['passport',4.713]])test(id+' turbine stays on the input clock while the output drops into first',()=>{
  const {find,pose,spec}=build(id)
  const input=find(spec.gears+'-speed automatic input shaft')
  const output=find('Front differential').children[0]
  pose('launch',1)
  near(input.rotation.z,tau)
  near(output.rotation.z,tau/ratio/spec.finalDrive)
  pose('cruise',1)
  near(output.rotation.z,tau/spec.finalDrive)
  pose('idle',1)
  near(input.rotation.z,0)
  near(output.rotation.z,0)
})
