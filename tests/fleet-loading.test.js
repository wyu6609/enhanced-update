import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {BackSide,BoxGeometry,BufferAttribute,BufferGeometry,DoubleSide,FrontSide,
  Group,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {moveIslands} from '../src/cars/fleetFit.js'
import {decodeBody} from '../src/cars/importedBody.js'
import {projectTrim} from '../src/cars/trimProjection.js'
import {prepareVehicle} from '../src/progressiveLoad.js'

test('a variant starts one abortable donor request before its module resolves',async()=>{
  const controller=new AbortController(),options={},requests=[]
  const previous=globalThis.fetch
  globalThis.document={}
  globalThis.fetch=(url,{signal})=>new Promise((resolve,reject)=>{
    requests.push({url,signal})
    signal.addEventListener('abort',()=>reject(signal.reason),{once:true})
  })
  try{
    prepareVehicle('is500',{tier:'Low'},controller.signal,options)
    assert.equal(requests.length,1)
    assert.equal(requests[0].url,'./is350/body.bin')
    assert.equal(requests[0].signal,controller.signal)
  }finally{
    delete globalThis.document
    globalThis.fetch=previous
  }
  const body=options.takeBody()
  controller.abort()
  await assert.rejects(body,{name:'AbortError'})
  await assert.rejects(options.module,{name:'AbortError'})
  options.finishBody()
  assert.equal(options.takeBody,undefined)
})

test('stock panels retry only the selected car after a failed archive request',async()=>{
  // Load the modules before substituting browser fetch in this Node test.
  const {loaders}=await import('../src/vehicleLoaders.js')
  await loaders.wrx()
  const previous=globalThis.fetch,requests=[]
  const bytes=readFileSync('public/wrx/body.bin')
  globalThis.document={}
  globalThis.fetch=async (url,{signal})=>{
    requests.push([url,signal])
    return requests.length===1?new Response(null,{status:503}):new Response(bytes)
  }
  try{
    for(const retry of [false,true]){
      const options={},controller=new AbortController()
      prepareVehicle('wrx',{tier:'High'},controller.signal,options)
      assert.equal(requests.length,retry?2:1)
      assert.equal(requests.at(-1)[0],'./wrx/body.bin')
      assert.equal(requests.at(-1)[1],controller.signal)
      const body=options.takeBody()
      if(retry){
        const ready=await body
        assert.equal(ready.includesCabin,true)
        assert.equal(typeof ready.install,'function')
        assert.equal(requests.length,2)
        ready.dispose()
      }else await assert.rejects(body,/Missing body wrx/)
      await options.module
      options.finishBody()
      assert.equal(options.takeBody,undefined)
    }
  }finally{
    delete globalThis.document
    globalThis.fetch=previous
  }
})

test('parallel door and seat projections retain the nearest Three.js hit at every sample',()=>{
  const vectors=[[1,0,0],[0,-1,0],[0,0,1],[0,0,-1]]
  for(const side of [DoubleSide,FrontSide,BackSide]){
    const material=new MeshBasicMaterial({side})
    const box=new BoxGeometry(2,2,2,3,3,3)
    const panel=new Mesh(box,material)
    const inner=new Mesh(new BoxGeometry(.7,.5,.3).toNonIndexed(),material)
    const detail=new Mesh(new BoxGeometry(.15,.15,.15),material)
    detail.position.set(.2,.1,-1.2)
    detail.updateMatrixWorld()
    for(const meshes of [[panel],[inner],[inner,panel,detail]])for(const d of vectors){
      const direction=new Vector3(...d)
      // Unsorted samples, duplicate coordinates, misses and edge hits.
      const points=[.2,0,1,-1,1.01,-.1,.2].map(x=>new Vector3(x,.1,x).addScaledVector(direction,-3))
      points.push(new Vector3(),new Vector3(.2,.1,-3))
      const hits=projectTrim(meshes,points,direction)
      for(const [i,origin] of points.entries()){
        const expected=new Raycaster(origin,direction).intersectObjects(meshes,false)[0]
        assert.deepEqual(hits[i]?.point,expected?.point)
        assert.equal(hits[i]?.distance,expected?.distance)
      }
    }
  }
})

test('hood probes use the preferred face winding before choosing the nearest point',()=>{
  const g=new BoxGeometry(2,2,2)
  const shell=new Mesh(g,new MeshBasicMaterial({side:DoubleSide}))
  const translated=shell.clone()
  translated.position.set(.5,3,0)
  translated.updateMatrixWorld()
  const origins=[new Vector3(0,-2,0),new Vector3(1.3,-2,0),new Vector3(-.7,0,0),new Vector3(2,-2,0)]
  const up=new Vector3(0,1,0),meshes=[shell,translated]
  for(const sign of [1,-1]){
    const rank=n=>sign*n.y<-.2?2:sign*n.y>.2?1:0
    const hits=projectTrim(meshes,origins,up,rank)
    for(const [i,origin] of origins.entries()){
      const all=new Raycaster(origin,up).intersectObjects(meshes,false)
      const expected=all.find(h=>rank(h.face.normal)===2)??all.find(h=>rank(h.face.normal)===1)
      assert.deepEqual(hits[i]?.point,expected?.point)
      assert.deepEqual(hits[i]?.face.normal,expected?.face.normal)
    }
  }
  assert.ok(!projectTrim(meshes,origins,up,()=>0).some(Boolean))
})

test('panel welds classify once per island and retain vertex order, UV seams and tint bytes',()=>{
  for(const weld of [true,false]){
    const from=new Group(),to=new Group(),g=new BufferGeometry()
    // First two faces meet at a coincident seam. The third is a distinct
    // point one entire packed coordinate range away and must never alias it.
    const coords=[0,.0001,0, -1,1,0, -1,0,0,
      0,.0001,.00004, 1,0,0, 1,1,0,
      0,0,13.1072, 0,1,13, 1,0,13]
    g.setAttribute('position',new BufferAttribute(new Float32Array(coords),3))
    g.setAttribute('uv',new BufferAttribute(Float32Array.from({length:18},(_,i)=>i/18),2))
    g.setAttribute('color',new BufferAttribute(Uint8Array.from(coords,(_,i)=>255-i),3,true))
    g.setIndex([2,0,1, 4,3,5, 8,6,7])
    const mesh=new Mesh(g)
    from.add(mesh)
    let count=0
    moveIslands(from,to,null,b=>{count++;return b.min.x<0},{weld})
    assert.equal(count,weld?2:3)
    const split=weld?6:3
    for(const [group,source] of [[to,g.index.array.slice(0,split)],[from,g.index.array.slice(split)]]){
      assert.equal(group.children.length,1)
      const piece=group.children[0]
      assert.equal(piece.material,mesh.material)
      const geo=piece.geometry
      assert.equal(geo.index.count,source.length)
      for(const [name,a] of Object.entries(g.attributes)){
        const out=geo.attributes[name]
        assert.equal(out.normalized,a.normalized)
        for(const [i,src] of source.entries()){
          const dst=geo.index.getX(i)
          assert.deepEqual(out.array.subarray(dst*a.itemSize,(dst+1)*a.itemSize),
            a.array.subarray(src*a.itemSize,(src+1)*a.itemSize))
        }
      }
    }
  }
})

test('packed body sections retain exact indices at both index widths',async()=>{
  const bytes=readFileSync('public/chiron/body.bin')
  const size=bytes.readUInt32LE(0)
  const {sections}=JSON.parse(bytes.subarray(4,4+size))
  const mat=new MeshBasicMaterial()
  const panels=await decodeBody(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),()=>mat)
  const widths=new Set(),offsets=new Map()
  let cursor=4+size
  for(const [key,,count,,length,v,f] of sections){
    cursor+=v
    const expected=new Uint32Array(length)
    MeshoptDecoder.decodeIndexBuffer(new Uint8Array(expected.buffer),length,4,bytes.subarray(cursor,cursor+f))
    cursor+=f
    const offset=offsets.get(key)??0
    offsets.set(key,offset+1)
    const g=panels.get(key).children[offset].geometry
    const index=g.index.array
    widths.add(index.BYTES_PER_ELEMENT)
    assert.equal(g.attributes.position.count,count)
    assert.equal(index.BYTES_PER_ELEMENT,count<=65535?2:4)
    assert.deepEqual(new Uint32Array(index),expected,key)
  }
  assert.deepEqual(widths,new Set([2,4]))
})
