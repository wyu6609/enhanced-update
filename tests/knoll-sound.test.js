import test from 'node:test'
import assert from 'node:assert/strict'
import {knollBuffer} from '../src/audio/knollSound.js'
import {vortex,vortexTravel} from '../src/knollLayout.js'

const context={
  createBuffer(count,length,rate){
    const channels=Array.from({length:count},()=>new Float32Array(length))
    return {length,duration:length/rate,getChannelData:i=>channels[i]}
  }
}

test('the knoll sweep follows the orbit and reverses at the same pose',()=>{
  const forward=knollBuffer(context,true)
  const back=knollBuffer(context,false)
  assert.equal(forward.duration,vortex.duration/1000)
  assert.equal(vortexTravel(0),0)
  assert.equal(vortexTravel(.75),1)
  assert.equal(vortexTravel(1),1)
  for(const side of [0,1]){
    const data=forward.getChannelData(side)
    assert.deepEqual(data,back.getChannelData(side).reverse())
    assert.ok(Math.abs(data[0])<1e-6&&Math.abs(data.at(-1))<1e-6)
    assert.ok(data.every(x=>Math.abs(x)<.5),'leave room for the effects volume boost')
  }
})

test('the air crosses the stereo field and recedes before the mechanical lock',()=>{
  const cue=knollBuffer(context,true)
  function power(side,start,end){
    const slice=cue.getChannelData(side).subarray(start*cue.length,end*cue.length)
    return slice.reduce((sum,v)=>sum+v*v,0)/slice.length
  }
  assert.ok(power(1,.15,.3)>power(0,.15,.3))
  assert.ok(power(0,.38,.5)>power(1,.38,.5))
  for(const side of [0,1]){
    assert.ok(power(side,.3,.5)>10*power(side,.87,1))
  }
})
