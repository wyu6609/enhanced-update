import test from 'node:test'
import assert from 'node:assert/strict'
import {updateBearingDisplay} from '../src/bearingDisplay.js'
function controls(){
  const current={textContent:'',dataset:{}},compass={style:{}},writes=[]
  const children=[0,50,90,180].map(angle=>({dataset:{angle:String(angle)},pressed:null,
    getAttribute(){return this.pressed},setAttribute(key,value){writes.push([angle,value]);this.pressed=value}}))
  return {current,compass,views:{children},writes}
}
test('orbit updates the bearing without rewriting unchanged preset states',()=>{
  const c=controls(),update=(a,s)=>updateBearingDisplay(c.current,c.compass,c.views,a,s)
  update(0,true);c.writes.length=0
  for(let angle=1;angle<360;angle++)update(angle,true)
  assert.equal(c.writes.length,0)
  assert.equal(c.current.textContent,'359\u00b0')
  assert.equal(c.compass.style.transform,'rotate(359deg)')
  update(50,false);assert.deepEqual(c.writes,[[50,'true']])
  c.writes.length=0;update(50,false);assert.equal(c.writes.length,0)
  update(90,false);assert.deepEqual(c.writes,[[50,'false'],[90,'true']])
  c.writes.length=0;update(90,true);assert.deepEqual(c.writes,[[90,'false']])
})
test('a newly mounted dock receives the current state, including a zero-degree view',()=>{
  const c=controls();updateBearingDisplay(c.current,c.compass,c.views,0,false)
  assert.equal(c.current.textContent,'0\u00b0')
  assert.equal(c.views.children[0].pressed,'true')
  assert.doesNotThrow(()=>updateBearingDisplay(null,null,null,50,false))
})
