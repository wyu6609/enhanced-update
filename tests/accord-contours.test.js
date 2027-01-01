import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'

const asset=new URL('../public/accord/body.bin',import.meta.url)

function batches(){
  const buffer=gunzipSync(readFileSync(asset))
  const size=buffer.readUInt32LE(0)
  const metadata=JSON.parse(buffer.subarray(4,4+size))
  let offset=4+size+size%2
  const result=new Map()
  for(const [part,finish,vertices,indices] of metadata){
    const positions=offset
    const faces=positions+vertices*6
    const normals=faces+indices*2
    offset=normals+vertices*3+vertices%2
    result.set(part+'/'+finish,{vertices,indices,positions,faces,normals,buffer})
  }
  assert.equal(offset,buffer.length)
  return result
}

test('Accord painted panels retain separate normals across folded trim lips and seams',()=>{
  const model=batches()
  for(const part of ['hood','front','rear','roof','gate','doorFL','doorFR','doorRL','doorRR','fenderL','fenderR','quarterL','quarterR']){
    const {vertices,indices,positions,faces,normals,buffer}=model.get(part+'/paint')
    const groups=new Map()
    const p=i=>[0,2,4].map(k=>buffer.readInt16LE(positions+i*6+k))
    let split=0
    for(let i=0;i<vertices;i++){
      const normal=[0,1,2].map(k=>buffer.readInt8(normals+i*3+k)/127)
      assert.ok(Math.abs(Math.hypot(...normal)-1)<.013,part+' normal')
      const key=p(i).join(',')
      const others=groups.get(key)||[]
      if(others.some(n=>n.reduce((dot,v,j)=>dot+v*normal[j],0)<.65))split++
      others.push(normal)
      groups.set(key,others)
    }
    // A spatial-only weld destroys these hard-edge normal splits and
    // produces the dented reflections around the hood and door seams.
    assert.ok(split>=30,part+' lost its folded-edge normals')
    for(let i=0;i<indices;i+=3){
      const ids=[0,2,4].map(k=>buffer.readUInt16LE(faces+i*2+k))
      assert.ok(ids.every(id=>id<vertices),part+' invalid index')
      const [a,b,c]=ids.map(p)
      const u=b.map((v,k)=>v-a[k]),v=c.map((n,k)=>n-a[k])
      assert.ok(u[1]*v[2]-u[2]*v[1]||u[2]*v[0]-u[0]*v[2]||u[0]*v[1]-u[1]*v[0],part+' collapsed face')
    }
  }
})

test('Accord refined asset keeps the existing indexed material batches',()=>{
  const model=batches()
  assert.equal(model.size,132)
  assert.ok([...model.values()].every(b=>b.vertices<65536&&b.indices%3===0))
  assert.ok(readFileSync(asset).length<4.25*1024*1024)
  assert.ok([...model.values()].reduce((s,b)=>s+b.indices/3,0)<500000)
})
