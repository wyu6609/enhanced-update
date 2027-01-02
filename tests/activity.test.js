import test from 'node:test'
import assert from 'node:assert/strict'
import {ids} from '../src/cars/models.js'
import {vehicleActivity,vehicleProfile} from '../src/audio/activity.js'

const film=(id,time,chapters)=>vehicleActivity(id,{film:true,time,chapters})
const inspect=(id,mode,engineTime=0)=>vehicleActivity(id,{xray:true,engineTime,mode})

test('every catalog vehicle has a usable idle profile and bounded levels',()=>{
  for(const id of ids){
    const {kind,cylinders,rpm}=vehicleProfile(id)
    assert.ok(['ev','hybrid','mild','gas','diesel'].includes(kind),id)
    assert.ok(kind==='ev'?rpm===0 && cylinders===0:rpm>0 && cylinders>=3,id)
    const active=inspect(id,'all',1)
    for(const key of ['motor','motorSpeed','machinery','boost','combustion','gears','cooling']){
      assert.ok(active[key]>=0 && active[key]<=1,id+' '+key)
    }
  }
  assert.equal(vehicleProfile('everest').kind,'diesel')
  assert.equal(vehicleProfile('x6').kind,'gas')
  assert.equal(vehicleProfile('g90').kind,'hybrid')
  assert.equal(vehicleProfile('rs3').cylinders,5)
  assert.equal(vehicleProfile('forester').layout,'h4')
  assert.equal(vehicleProfile('is500').cylinders,8)
})

test('mechanical sound follows camera subjects, the slowed rig and backward seeks',()=>{
  const tour=t=>film('f150',t,['all','engine','valves','blower','gearbox','drive'])
  const engine=tour(12.5)
  assert.equal(engine.crank,12.5*2*Math.PI)
  assert.ok(engine.machinery>tour(5).machinery)
  assert.equal(tour(35).boost,1)
  assert.equal(tour(42).gears,1)
  assert.equal(tour(42).rpm,tour(5).rpm)
  assert.deepEqual(tour(12.5),engine)
  assert.equal(inspect('f150','valves',.5).crank,Math.PI)
  assert.ok(inspect('f150','all').machinery>tour(5).machinery)
  assert.equal(inspect('f150','all').motor,0)
})

test('hybrid EV launch, combined drive, braking and X-ray use one combustion gate',()=>{
  const crv=t=>film('crv',t,['all','engine','ev','series','direct','drive','regen'])
  for(const t of [12,32,45])assert.equal(crv(t).combustion,1)
  for(const t of [20,29.9,60]){
    const a=crv(t)
    assert.ok(a.motor>0)
    assert.equal(a.combustion+a.rpm+a.crank+a.machinery+a.boost,0)
  }
  for(const id of ['camryhybrid','sonatahybrid']){
    const launch=film(id,5,['all'])
    assert.equal(launch.combustion,0)
    assert.ok(launch.motor>0)
  }
  assert.equal(inspect('sonatahybrid','all').combustion,0)
  assert.equal(inspect('g90','hybrid').combustion,0)
  assert.equal(inspect('g90','engine').combustion,1)
  assert.equal(inspect('x6','hybrid').combustion,1)
})

test('RAV4 follows individual shots and its variable-speed crank',()=>{
  const rav=t=>film('rav4',t)
  assert.equal(rav(13).crank,13*3.4+1.5*(1-Math.cos(.75*13)))
  assert.equal(rav(21).gears,1)
  assert.equal(rav(52).combustion,0)
  assert.ok(rav(64).combustion && rav(64).motor)
  assert.ok(rav(72).motor>0)
  for(const time of [83,90])assert.equal(rav(time).motor+rav(time).gears,0)
  assert.equal(rav(130).combustion,0)
  assert.ok(rav(130).motorSpeed<rav(52).motorSpeed)
  assert.equal(rav(145).combustion,0)
})

test('electric cars idle on pumps, track rotor speed on the road and never fire cylinders',()=>{
  for(const id of ids.filter(id=>vehicleProfile(id).kind==='ev')){
    const parked=film(id,0)
    assert.ok(parked.cooling>0)
    assert.equal(parked.motor,0)
    for(const mode of ['all','front','charging','hybrid','engine','boost']){
      const a=inspect(id,mode,1)
      assert.equal(a.combustion+a.crank+a.rpm+a.machinery+a.boost,0)
    }
  }
  const juniper=t=>film('juniper',t)
  assert.equal(juniper(80).cooling,1)
  assert.equal(juniper(101).motor,1)
  assert.ok(juniper(127).motorSpeed<juniper(131.8).motorSpeed)
  assert.ok(juniper(131.8).motorSpeed>juniper(139).motorSpeed)
  assert.equal(film('model3',114).motorSpeed,1)
  assert.equal(film('model3',118).motorSpeed,.5)
  assert.equal(film('model3',120).motorSpeed,0)
})

test('only the assembled full hybrid overview alternates combustion and ready states',()=>{
  for(const id of ids.filter(id=>vehicleProfile(id).hybrid)){
    for(const [engineTime,expected] of [[1,0],[7.99,0],[9,1],[13.5,1],[14,0],[21,0],[31.99,0],[33,1]]){
      const xray=inspect(id,'all',engineTime)
      const parked=vehicleActivity(id,{mode:'all',xray:false,engineTime})
      assert.deepEqual(xray,parked)
      assert.equal(xray.combustion,expected,id)
      if(!expected){
        assert.equal(xray.machinery+xray.rpm+xray.engineGain,0)
        assert.equal(xray.crank,inspect(id,'all',engineTime<8?0:14).crank)
      }
    }
    assert.equal(inspect(id,'engine',15).combustion,1)
    assert.equal(inspect(id,'hybrid',3).combustion,0)
    assert.equal(film(id,15,['all','engine']).combustion,1)
  }
  for(const id of ['x6','is500','everest'])assert.equal(inspect(id,'all',15).combustion,1)
})
