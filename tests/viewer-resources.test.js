import test from 'node:test'
import assert from 'node:assert/strict'
import {Group, Mesh, MeshStandardMaterial, Texture} from 'three'
import {disposeTree} from '../src/model/renderResources.js'
import {decode} from '../src/flux.js'

test('cancelling a partial vehicle preserves assets of detached warm cars',()=>{
  const world=new Group(),warm=new Group(),partial=new Group()
  const texture=new Texture(),body=new Mesh()
  const paint=new MeshStandardMaterial({map:texture})
  warm.add(body,new Mesh(undefined,paint))
  const borrowed=new Mesh(body.geometry,new MeshStandardMaterial({map:texture}))
  const own=new Mesh()
  partial.add(borrowed,own)
  const released=[]
  for(const resource of [texture,paint,body.geometry,borrowed.material,own.geometry,own.material]){
    resource.addEventListener('dispose',()=>released.push(resource))
  }
  disposeTree(partial,world,warm)
  assert.deepEqual(new Set(released),new Set([borrowed.material,own.geometry,own.material]))
  disposeTree(warm)
  assert.equal(released.length,6)
  assert.ok(released.includes(texture))
})

test('Juniper delta decoding resets each channel and retains signed wraps and local indices',()=>{
  const buffer=new ArrayBuffer(4*6*2+3*4)
  const channels=new Int16Array(buffer,0,24)
  for(let i=0;i<6;i++)channels.set([32767,1+i,-2,-i],4*i)
  new Int32Array(buffer,48).set([1,2,-1])
  const read=decode({vertices:4,indices:3},buffer)
  const {position,normal,index}=read({first:1,length:3,start:0,count:3})
  const expected=[-32768,-32767,-32766,32766,32767,-32768,32766,32766,32766]
  assert.deepEqual(position,Float32Array.from(expected,n=>n/12000))
  assert.deepEqual(normal,new Int16Array([-32765,-32764,-32763,-32767,-32766,-32765,32766,32766,32766]))
  assert.deepEqual(index,new Uint16Array([0,2,1]))
})
