import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group} from 'three'
import {directoryConfig} from '../src/directory/engineering.js'
import {performanceMotor} from '../src/cars/performanceMotor.js'
import {secondaryAngle} from '../src/directory/transaxle.js'
import {config as captiva} from '../src/captiva.js'
import {familyCVT,cvtWheelAngle} from '../src/directory/variableDrive.js'

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' vs '+b)
const time=.327,angle=time*2*Math.PI
const ratios={
  altima:4.828,murano:4.677,rogue:5.676,sentra:5.034,kicks:3.927,versa:3.754,
  outback:3.9,forester:3.7,legacy:3.7,impreza:3.7,crosstrek:3.9,ascent:4.444,
  elantra:4.892,kona:6.052,venue:6.052,forte:4.892,seltos:6.052,k4:5.149,soul:5.715,
  captiva:3.4,
}

function build(id,tier='Low'){
  const root=new Group(),groups=new Map()
  const config=id==='captiva'?{...captiva,design:{transmission:familyCVT}}:directoryConfig(id)
  function part(name,system,offset){
    const node=new Group()
    if(system==='gearbox'){
      assert.equal(groups.has(name),false,name)
      assert.equal(offset.length,3)
      assert.ok(offset.every(Number.isFinite),name)
      groups.set(name,node)
      root.add(node)
    }
    return node
  }
  const move=performanceMotor({part,config,id,profile:{tier}})
  const find=re=>[...groups.keys()].filter(n=>re.test(n))
  const at=re=>{
    const key=find(re)[0]
    assert.ok(key,id+' missing '+re)
    return groups.get(key).children[0]
  }
  function pose(t){
    move(t,0,'gearbox')
    root.updateMatrixWorld(true)
    const data=[]
    root.traverse(o=>{
      assert.ok(o.matrixWorld.elements.every(Number.isFinite),id)
      data.push(...o.matrixWorld.elements)
      if(o.isInstancedMesh)data.push(...o.instanceMatrix.array)
    })
    return data
  }
  const before=pose(time)
  pose(3.142)
  assert.deepEqual(before,pose(time),id+' seek')
  assert.ok(groups.size>=12,id)
  return {at,find,spec:config.motor}
}

for(const [id,ratio] of Object.entries(ratios))test(id+' CVT media, range selection and axle speed',()=>{
  const {at,find,spec}=build(id,id==='ascent'||id==='k4'?'High':'Low')
  const belt=['kicks','sentra','altima','versa','captiva'].includes(id)
  const auxiliary=['kicks','versa'].includes(id)
  const twin=['sentra','rogue'].includes(id)
  at(belt?/Steel CVT push belt/:/Steel CVT link chain/)
  at(/pressure solenoids/)
  assert.equal(find(/Ravigneaux auxiliary/).length,auxiliary?1:0)
  assert.equal(find(/forward \/ reverse planetary/).length,auxiliary?0:1)
  assert.equal(find(/electric assist oil pump/).length,twin?1:0)
  assert.equal(find(/TR690 input clutch/).length,id==='ascent'?1:0)
  if(spec.layout==='H4')at(/front pinion and return shaft/)
  if(spec.gearbox==='IVT')at(/pressure cartridge/)
  assert.equal(spec.finalDrive,ratio)
  const dir=id==='ascent'?-1:1
  near(at(/Primary CVT/).children[0].children[0].rotation.z,dir*angle)
  near(at(/Secondary CVT/).children[0].children[0].rotation.z,dir*secondaryAngle(time))
  near(at(/Front differential/).children[0].children[0].rotation.z,secondaryAngle(time)/ratio)
  if(id==='captiva')near(cvtWheelAngle(ratio)(time),secondaryAngle(time)/ratio)
})

const autos={
  sonata:3.195,tucson:3.648,palisade:3.51,sportage:3.648,sorento:3.798,telluride:3.51,
  mazda3:3.422,mazda3hatch:3.85,cx30:4.095,cx5:4.624,cx50:4.367,cx9:4.411,
  edge:3.8,pathfinder:4.334,
}
for(const [id,ratio] of Object.entries(autos))test(id+' direct gear and transfer topology',()=>{
  const {at,find,spec}=build(id,id==='edge'||id==='sonata'?'High':'Low')
  const ford=id==='edge'
  assert.equal(find(/^Planetary gearset /).length,ford||id==='pathfinder'?4:3)
  near(at(/Front differential/).children[0].rotation.z,angle/ratio)
  if(ford){
    at(/pressure switch/)
    near(at(/8F final drive sun/).children[0].children[0].rotation.z,angle)
    assert.ok(at(/drive chain and guide/).getObjectByProperty('isInstancedMesh',true))
  }else if(id==='pathfinder'){
    assert.equal(find(/position sensor/).length,2)
    assert.equal(find(/dog clutch and sliding/).length,2)
  }else{
    assert.equal(find(/clutch pack$/).length,spec.gears===6?2:4)
    assert.equal(find(/brake pack$/).length,spec.gears===6?3:2)
    assert.ok(at(/Final reduction idler/).children[0].rotation.z<0)
  }
})

test('WRX fourth gear and BRZ direct fifth use independent layouts',()=>{
  const {at,find}=build('wrx','High')
  assert.equal(find(/WRX gear pair/).length,6)
  near(at(/WRX gear pair 4/).children[0].rotation.z,angle)
  near(at(/WRX gear pair 4/).children[1].rotation.z,-angle/1.029)
  near(at(/Transfer driven gear/).children[0].rotation.z,angle/1.029)
  const brz=build('brz')
  assert.equal(brz.find(/gear and needle rollers/).length,5)
  near(brz.at(/Output shaft and drive flange/).children[0].rotation.z,angle)
})

test('Santa Fe oil circuits, Explorer 10R60 and V6/V8 Lexus assemblies',()=>{
  const santa=build('santafe')
  assert.equal(santa.find(/electric oil pump/).length,2)
  santa.at(/Concentric odd and even clutches/)
  build('explorer').at(/10R60/)
  for(const id of ['is350','is500']){
    const {find,at,spec}=build(id)
    assert.equal(spec.gearbox,id==='is350'?'AA81E':'AA80E')
    assert.equal(find(/clutch pack/).length,4)
    at(/pickup strainer/)
    near(at(/Output shaft and drive flange/).rotation.z,angle)
  }
})
