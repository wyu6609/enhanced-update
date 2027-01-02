import test from 'node:test'
import assert from 'node:assert/strict'
import {panelValues} from '../src/model/panelValues.js'

test('panel expansion preserves all signed archive values, normals and UV scales',()=>{
  const source=new Int16Array(65538)
  const data=source.subarray(1,-1)
  for(let i=0;i<data.length;i++)data[i]=i-32768
  assert.deepEqual(panelValues(data),Float32Array.from(data,v=>v*.0001))
  for(const units of [10000,12000,32767,4096,3187]){
    assert.deepEqual(panelValues(data,units),Float32Array.from(data,v=>v/units))
  }
  assert.equal(source[0],0)
  assert.equal(source.at(-1),0)
  assert.deepEqual(panelValues(data.subarray(1,1)),new Float32Array(0))
})
