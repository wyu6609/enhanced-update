import test from 'node:test'
import assert from 'node:assert/strict'
import {advanceOrbit,interruptOrbit,returnToOrbit} from '../src/showroomMotion.js'
import {showroomFinish} from '../src/animation/transparency.js'

const home={yaw:50,pitch:11.5,zoom:1}
function scene(){
  return {spin:true,orbit:{yaw:164,pitch:44,zoom:2.2},reducedMotion:{matches:false}}
}

test('the gesture holds the camera, then restores pitch and distance without resetting azimuth',()=>{
  const s=scene()
  s.handling=true
  assert.equal(advanceOrbit(s,500,.15,home),false)
  assert.equal(s.orbit.yaw,164)
  s.handling=false
  returnToOrbit(s,500,home)
  advanceOrbit(s,500,0,home)
  assert.deepEqual(s.orbit,scene().orbit)
  for(let t=520;t<=1300;t+=20)advanceOrbit(s,t,.02,home)
  assert.equal(s.orbit.pitch,home.pitch)
  assert.equal(s.orbit.zoom,home.zoom)
  assert.ok(s.orbit.yaw>164&&s.orbit.yaw<184)
  const angle=s.orbit.yaw
  advanceOrbit(s,1400,.1,home)
  assert.ok(Math.abs(s.orbit.yaw-angle-1.2)<1e-6)
})

test('pausing partway through a return prevents all further automatic camera movement',()=>{
  const s=scene()
  returnToOrbit(s,0,home)
  advanceOrbit(s,100,.1,home)
  const stopped={...s.orbit}
  interruptOrbit(s)
  s.spin=false
  returnToOrbit(s,120,home)
  assert.equal(advanceOrbit(s,1500,.1,home),false)
  assert.deepEqual(s.orbit,stopped)
})

test('preset dwells, then rotates only when enabled, and never advances in the guided tour',()=>{
  for(const spin of [true,false]){
    const s=scene()
    s.spin=spin
    s.glide={from:{...s.orbit},to:{...home,yaw:90},start:0,duration:600}
    advanceOrbit(s,600,.04,home)
    advanceOrbit(s,1200,.04,home)
    assert.equal(s.orbit.yaw,90)
    advanceOrbit(s,2600,.04,home)
    assert.equal(s.orbit.yaw>90,spin)
    s.film=true
    assert.equal(advanceOrbit(s,2800,.04,home),false)
  }
})

test('zero uses painted materials without clearing inspection or changing camera or separation',()=>{
  for(const target of [{mode:'suspension',context:true},{mode:'all',xray:true},{mode:'engine',context:true,xray:true}]){
    const s={...scene(),...target,selected:{name:'Test'},amount:0,transparency:0}
    const applied=showroomFinish(s)
    assert.equal(applied.mode,'all')
    assert.equal(applied.context,false)
    assert.equal(applied.xray,false)
    assert.equal(applied.selected,null)
    assert.equal(applied.orbit,s.orbit)
    assert.equal(applied.amount,s.amount)
    assert.equal(s.mode,target.mode)
    assert.equal(s.selected.name,'Test')
    for(const transparency of [undefined,1,75,100]){
      s.transparency=transparency
      assert.equal(showroomFinish(s),s)
    }
  }
  const film={film:true,context:true,transparency:0}
  assert.equal(showroomFinish(film),film)
})

test('automatic showroom rotation completes one revolution every 30 seconds',()=>{
  const s=scene()
  s.orbit.yaw=0
  for(let frame=1;frame<=600;frame++)advanceOrbit(s,frame*1000/60,1/60,home)
  assert.ok(Math.abs(s.orbit.yaw-120)<1e-8)
  for(const flag of ['film','handling','look']){
    const paused=scene()
    paused[flag]=true
    const before={...paused.orbit}
    assert.equal(advanceOrbit(paused,100,.1,home),false)
    assert.deepEqual(paused.orbit,before)
  }
})
