import test from 'node:test'
import assert from 'node:assert/strict'
import {read,persist} from '../src/storage.js'

test('Enhanced Update preferences never overwrite the original site',()=>{
 const previous=globalThis.localStorage
 const values=new Map([['autoschema3d-language-v1','"en"'],['autoschema3d-featured-vehicle-v1','"rav4"']])
 globalThis.localStorage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)}
 try{
  assert.equal(read('featuredVehicle','supra'),'supra')
  assert.equal(persist('language','cmn'),true)
  assert.equal(read('language','en'),'cmn')
  assert.equal(values.get('autoschema3d-language-v1'),'"en"')
  assert.equal(values.get('autoschema3d-featured-vehicle-v1'),'"rav4"')
 }finally{if(previous===undefined)delete globalThis.localStorage;else globalThis.localStorage=previous}
})
