// Run with node tests/casting-geometry.mjs. Compare rendered triangles rather
// than array layout, since the optimized boxes share the corner vertices.
import assert from 'node:assert/strict'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {bevelBox} from '../src/cars/bevelBox.js'
import {Casting} from '../src/cars/castings.js'

for(const [w,h,d,r] of [[1,1,1,.04],[.004,.48,.026,.012],[.135,.015,.026,.005]]){
  const old=new RoundedBoxGeometry(w,h,d,1,r)
  const box=bevelBox(w,h,d,r)
  assert.equal(box.attributes.position.count,56)
  assert.equal(old.attributes.position.count,box.index.count)
  for(const key of ['position','normal']){
    const src=old.attributes[key],compact=box.attributes[key]
    for(let i=0;i<src.count;i++)for(let j=0;j<3;j++){
      const actual=compact.getComponent(box.index.getX(i),j)
      assert.equal(actual,src.getComponent(i,j),key+' at '+i)
    }
  }
}

// Verify that a non-indexed extrusion following an indexed part still uses
// its own positions and normals, including the WebGL 16-bit index boundary.
for(const n of [3,65532]){
  const cast=new Casting()
  cast.box(0xffffff,[0,0,0],[1,1,1],.08)
  const last=new T.BufferGeometry()
  last.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3))
  last.setAttribute('normal',new T.BufferAttribute(new Float32Array(n*3),3))
  last.attributes.position.setXYZ(n-1,1,2,3)
  last.attributes.normal.setXYZ(n-1,0,0,1)
  cast.put(last,0xff0000)
  const {geometry:g}=cast.bake(new T.Group(),new T.MeshStandardMaterial(),[0,1,0])
  assert.ok(g.index.array instanceof (n===3?Uint16Array:Uint32Array))
  assert.equal(g.index.count,n+324)
  const tail=g.index.array.at(-1)
  assert.equal(tail,n+55)
  for(const [key,expected] of [['position',[1,1,3]],['normal',[0,0,1]],['color',[1,0,0]]]){
    assert.deepEqual(new T.Vector3().fromBufferAttribute(g.attributes[key],tail).toArray(),expected)
  }
}
console.log('Bevel triangles, normals, pivot, color and index widths passed')
