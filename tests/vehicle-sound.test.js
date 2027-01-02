import assert from 'node:assert/strict'
import test from 'node:test'
import {existsSync} from 'node:fs'
import {ids} from '../src/cars/models.js'
import {tourChapters} from '../src/cars/decemberTour.js'
import {startOperation} from '../src/operatingModes.js'
import {vehicleActivity,vehicleProfile} from '../src/audio/activity.js'
import {engineSample,mixVehicle,stroke,tourGain} from '../src/audio/mix.js'

function mix(carId,options={}){
  const state={carId,mode:'all',orbit:{yaw:0},amount:0,engineTime:0,...options}
  state.activity=vehicleActivity(carId,state)
  const layers={}
  const accent=mixVehicle(state,(name,gain,rate,pan)=>{layers[name]={gain,rate,pan}})
  return {layers,accent}
}

test('every vehicle can mix with shipped loops and finite AudioParam targets',()=>{
  for(const id of ids){
    const p=vehicleProfile(id)
    if(p.kind==='ev')assert.equal(engineSample(p),undefined)
    else assert.ok(engineSample(p),id)
    for(const mode of ['all','engine','hybrid','exhaust','boost','gearbox','battery','cooling']){
      const {layers}=mix(id,{mode})
      assert.ok(Object.keys(layers).length,id+' '+mode)
      for(const [name,{gain,rate,pan}] of Object.entries(layers)){
        assert.ok(existsSync(new URL('../src/audio/effects/'+name+'.mp3',import.meta.url)),name)
        assert.ok(gain>0&&gain<=1&&rate>0&&rate<=2&&Math.abs(pan)<=1,id)
      }
    }
  }
})

test('EV and electric-only hybrid shots cannot request combustion audio',()=>{
  assert.deepEqual(Object.keys(mix('model3',{film:true,time:1}).layers),['pump'])
  for(const [id,time] of [['rav4',52],['rav4',137],['juniper',94],['model3',32]]){
    const {layers,accent}=mix(id,{film:true,time,chapters:['all','engine','ev','hybrid']})
    assert.ok(layers.pump&&layers.rotor)
    assert.equal(layers.valves,undefined)
    assert.equal(layers.accessory,undefined)
    assert.equal(accent,undefined)
  }
  for(const id of ['model3','rav4']){
    const {layers}=mix(id,{mode:'hybrid'})
    assert.ok(layers.rotor.gain>10*layers.mesh.gain)
  }
  const {layers}=mix('rav4',{film:true,time:63})
  assert.ok(layers.rotor&&layers.powerSplit&&layers.accessory)
})

test('a four-stroke cycle has one accent per cylinder and no seek history',()=>{
  for(const n of [3,4,5,6,8,10,16])assert.equal(stroke(4*Math.PI,n),n)
  const view=engineTime=>mix('is500',{engineTime,mode:'engine'})
  assert.equal(view(.25).accent.beat,1)
  assert.equal(view(3.5).accent.beat,14)
  assert.equal(view(.25).accent.beat,1)
  assert.ok(view(1).layers.accessory.gain>mix('is500').layers.accessory.gain)
})

test('the orbit moves tailpipe and valve sounds in opposite directions and narration has headroom',()=>{
  const side=mix('is500',{orbit:{yaw:90}}).layers
  const rear=mix('is500',{orbit:{yaw:180}}).layers
  assert.ok(side.eight.pan>0 && side.accessory.pan<0)
  assert.ok(rear.eight.gain>mix('is500').layers.eight.gain)
  assert.ok(side.eight.gain>mix('is500',{film:true,time:4}).layers.eight.gain)
  assert.ok(tourGain('f150','en')<tourGain('f150','hi'))
  assert.ok(tourGain('crv','zh')<tourGain('crv','bn-BD'))
})

test('engine family, charging system, displacement and induction choose distinct idle recordings',()=>{
  const examples=['amggt3','grcorolla','civic','civictyper','tucson','accord','forester','wrx','rs3','supra','camry',
    'rs5','gx550','gt3rs','is500','f90','f150','rav4','crv','sonatahybrid','ls500h','4runner','everest']
  const voice=id=>engineSample(vehicleProfile(id))[0]
  assert.equal(new Set(examples.map(voice)).size,examples.length)
  assert.equal(voice('g90'),voice('f90'))
  assert.equal(voice('x6'),voice('f90'))
  assert.equal(voice('raptor'),voice('gx550'))
  assert.equal(voice('camryhybrid'),voice('rav4'))
  assert.equal(voice('zr1'),voice('f150'))
  assert.equal(voice('is350'),voice('camry'))
  assert.equal(vehicleProfile('rs5').liters,2.9)
  assert.equal(vehicleProfile('rs5').induction,'turbo')
  assert.ok(mix('gt3rs',{orbit:{yaw:90}}).layers.accessory.pan>0)
})

function tour(id,time){
  return mix(id,{film:true,time,chapters:tourChapters(id)}).layers
}

test('The Bugattis and STO use distinct W16 and V10 loops at idle and under load',()=>{
  for(const [id,sample] of [['chiron','w16'],['divo','w16'],['sto','v10']]){
    const idle=tour(id,15)
    const load=mix(id,{operation:startOperation(id,'launch')}).layers
    assert.equal(idle[sample].rate,1)
    assert.ok(load[sample].rate>idle[sample].rate)
    assert.ok(mix(id,{mode:'engine',orbit:{yaw:90}}).layers.accessory.pan>0)
    assert.equal(Boolean(load.air),sample==='w16')
  }
  assert.ok(tour('gt86',25).boxer)
  assert.ok(!mix('gt86',{operation:startOperation('gt86','launch')}).layers.air)
})

test('blower gear whine, turbo spool and liquid cooling follow their own chapters',()=>{
  const blower=tour('durango',24)
  assert.ok(blower.superEight&&blower.air&&blower.helical)
  assert.ok(!tour('durango',44).helical)
  assert.ok(tour('durango',34).pump&&tour('divo',34).pump&&tour('chiron',34).pump)
  for(const id of ['gt63','chiron','divo','velostern','grgt']){
    const turbo=tour(id,24)
    assert.ok(turbo.air&&!turbo.helical,id)
    assert.ok(!tour(id,14).air,id)
  }
  const low=tour('divo',23),high=tour('divo',27.4)
  assert.ok(high.w16.rate>low.w16.rate&&high.air.rate>low.air.rate)
  assert.deepEqual(tour('divo',23),low)
  assert.ok(tour('velostern',48.1).sportFour.rate>tour('velostern',43).sportFour.rate)
})

test('hybrid torque fill, simulated EV shifts and parked charging retain the right power sources',()=>{
  const fill=tour('grgt',55)
  assert.ok(fill.turboEight&&fill.rotor&&fill.mesh)
  const before=tour('ioniq5n',34),shift=tour('ioniq5n',37.5)
  assert.ok(shift.rotor.gain<before.rotor.gain)
  assert.equal(shift.rotor.rate,before.rotor.rate)
  assert.equal(shift.mesh.rate,before.mesh.rate)
  assert.ok(tour('ioniq5n',61).rotor.rate>tour('ioniq5n',69).rotor.rate)
  const charging=mix('ioniq5n',{operation:startOperation('ioniq5n','charge')}).layers
  assert.deepEqual(Object.keys(charging),['pump'])
  assert.deepEqual(Object.keys(tour('ioniq5n',75)),['pump'])
  assert.ok(tour('ioniq5n',25).rotor)
})

test('petrol idle keeps valves, gear mesh and tappets well below the exhaust note',()=>{
  for(const id of ids){
    const profile=vehicleProfile(id)
    if(profile.kind==='ev')continue
    const {layers,accent}=mix(id,{engineTime:10})
    const body=layers[engineSample(profile)[0]]
    assert.ok(body&&accent,id)
    if(profile.kind==='diesel'){
      assert.ok(layers.valves&&layers.diesel)
      continue
    }
    assert.ok(!layers.valves&&!layers.diesel,id)
    assert.ok(layers.accessory.gain<body.gain*.14,id)
    assert.ok((layers.mesh?.gain??0)<body.gain*.02,id)
    assert.ok(accent.level<body.gain*.02,id)
  }
})

test('hybrid overviews fade to auxiliary hum with no residual engine or mechanical clatter',()=>{
  for(const id of ids.filter(id=>vehicleProfile(id).hybrid)){
    const at=engineTime=>mix(id,{engineTime}).layers
    const engine=engineSample(vehicleProfile(id))[0]
    const on=at(10),coast=at(13.8),off=at(16),start=at(8.15)
    assert.ok(coast[engine].gain<on[engine].gain&&coast[engine].rate<on[engine].rate)
    assert.deepEqual(Object.keys(off),['inverter','pump'])
    assert.deepEqual(at(0),off)
    assert.ok(off.inverter.gain+off.pump.gain<on[engine].gain*.25)
    assert.ok(on[engine].gain<mix(id,{mode:'engine'}).layers[engine].gain*.5)
    assert.equal(mix(id,{engineTime:16}).accent,undefined)
    assert.ok(on.rotor&&off.pump.gain<on.pump.gain)
    assert.ok(start[engine].gain>0&&start[engine].gain<on[engine].gain)
    assert.deepEqual(at(34),on)
  }
})

test('the F96 X6 retains combustion audio without electric-assist layers',()=>{
  for(const engineTime of [5,18,21]){
    const layers=mix('x6',{engineTime}).layers
    assert.ok(layers.turboEight)
    assert.ok(!layers.rotor&&!layers.inverter)
    assert.equal(vehicleActivity('x6',{engineTime,mode:'all'}).motor,0)
  }
})
