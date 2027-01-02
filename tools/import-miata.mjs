// Build from the original Ddiaz Design GLB. See docs/references/39-miata.md.
import {gzipSync} from 'node:zlib'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {Vector3,Matrix4,Matrix3,Quaternion,Box3} from 'three'
const cfg={},buf=fs.readFileSync(process.argv[2])
assert.equal(createHash('sha256').update(buf).digest('hex'),'f9d41945b235e4dd9ac474006eab3dbbcac37646a8e3f4754148fd1ae6213422')
const end=20+buf.readUInt32LE(12),d=JSON.parse(buf.subarray(20,end))
function view(i){
  const v=d.bufferViews[i],a=end+8+(v.byteOffset||0)
  return buf.subarray(a,a+v.byteLength)
}
function data(k){
  const a=d.accessors[k],b=view(a.bufferView),Type={5126:Float32Array,5125:Uint32Array,5123:Uint16Array}[a.componentType]
  const stride={SCALAR:1,VEC2:2,VEC3:3}[a.type]
  assert.equal(d.bufferViews[a.bufferView].byteStride||stride*Type.BYTES_PER_ELEMENT,stride*Type.BYTES_PER_ELEMENT)
  return new Type(b.buffer,b.byteOffset+(a.byteOffset||0),a.count*stride)
}
const raw=[],bounds=new Box3(),v=new Vector3()
function visit(index,parent){
  const node=d.nodes[index]
  const m=parent.clone().multiply(node.matrix?new Matrix4().fromArray(node.matrix):
    new Matrix4().compose(new Vector3(...(node.translation||[])),new Quaternion(...(node.rotation||[])),new Vector3(...(node.scale||[1,1,1]))))
  if(node.mesh!=null)for(const p of d.meshes[node.mesh].primitives){
    const pos=data(p.attributes.POSITION).slice(),norm=data(p.attributes.NORMAL).slice()
    const normal=new Matrix3().getNormalMatrix(m)
    for(let j=0;j<pos.length;j+=3){
      v.fromArray(pos,j).applyMatrix4(m).toArray(pos,j)
      bounds.expandByPoint(v)
      v.fromArray(norm,j).applyNormalMatrix(normal).toArray(norm,j)
    }
    raw.push({pos,norm,uv:p.attributes.TEXCOORD_0==null?null:data(p.attributes.TEXCOORD_0),
      ix:data(p.indices),mat:p.material,mesh:node.mesh,
      // Some mirrored panels already have their winding reversed in the source.
      flip:(m.determinant()<0)!==Boolean(cfg.reverseMeshes?.includes(node.mesh))})
  }
  for(const child of node.children||[])visit(child,m)
}
for(const i of d.scenes[0].nodes)visit(i,new Matrix4())
// Keep doors and lids independent. Omit the static engine texture, wheels,
// baked-in steering wheel and exhaust in favor of live parts.
const groups=[
  [2,3,5,6,9,25,62,63,64,65,66,95,96,97,98],
  [12,13,14],[77],[19,21],[26,27,28,30,31,32,33],
  [34,35,37,38,39,40,41,42],[54,55,56,57],[58,59,60,61],
  [67,68,69,70,71],[72,73,74,75,76],[99,100,101,102],[103,104,105,106],
  [44,45,46,1],[47,49,50,11],[79,80,83,84,85,86],[81,82,87,88,89,90],[91,92,93,94]
]
const chunks=[]
for(const [group,ids] of groups.entries()){
  const batches=new Map()
  for(const id of ids){
    const {pos,norm,ix,mat,flip}=raw.find(r=>r.mesh===id)
    const slot=group>=14&&mat===2?12:mat===8?2:mat===13||mat===7||mat===3?0:mat
    if(!batches.has(slot))batches.set(slot,{vertices:[],indices:[]})
    const {vertices,indices}=batches.get(slot),base=vertices.length/6
    for(let j=0;j<pos.length;j+=3){
      // Source +Z points forward. Align to the measured axle midpoint.
      const x=.0045-pos[j+2]*100
      const u=x< -1.155?-1.155+(x+1.155)*1.003:x>1.155?1.155+(x-1.155)*.999:x
      const z=pos[j]*100
      const w=Math.abs(z)>.87?Math.sign(z)*(.87+(Math.abs(z)-.87)*.89):z
      vertices.push(...[u,pos[j+1]*100-.008,w].map(n=>Math.round(n*10000)),
        ...[-norm[j+2],norm[j+1],norm[j]].map(n=>Math.round(n*32767)))
    }
    for(let j=0;j<ix.length;j+=3)indices.push(base+ix[j],base+ix[j+(flip?2:1)],base+ix[j+(flip?1:2)])
  }
  for(const [slot,{vertices,indices}] of batches){
    assert(vertices.length/6<65536&&indices.length<65536)
    chunks.push(Buffer.from(new Uint16Array([group,slot,vertices.length/6,indices.length]).buffer),
      Buffer.from(new Int16Array(vertices).buffer),Buffer.from(new Uint16Array(indices).buffer))
  }
}
fs.writeFileSync(new URL('../src/cars/miata.bin',import.meta.url),gzipSync(Buffer.concat(chunks),{level:9}))
