// Node 22.15+ from the repository root: node tests/fleet-hardware.mjs [--profile] [edge juniper ...]
// This exercises the real loaders and draw functions without a WebGL renderer.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
import {fileURLToPath} from 'node:url'
import * as T from 'three'
import {loaders} from '../src/vehicleLoaders.js'
import {ids, models} from '../src/cars/models.js'

process.chdir(fileURLToPath(new URL('../',import.meta.url)))
globalThis.self=globalThis
globalThis.requestAnimationFrame=fn=>setImmediate(fn)
assert.deepEqual(Object.keys(loaders).sort(),[...ids].sort(),'catalog and vehicle loaders disagree')
assert.ok(ids.length>=105,'incomplete vehicle catalog')
const args=new Set(process.argv.slice(2))
const profile=args.delete('--profile')
const requested=[...args]
for(const id of requested)assert.ok(ids.includes(id),'Unknown vehicle ID: '+id)
const vehicles=requested.length?requested:ids

// Vite resolves extensionless relative imports in the legacy RAV4 modules.
if(vehicles.includes('rav4'))registerHooks({
  resolve(path,context,next){
    return next(/^\.{1,2}\/[^.]+$/.test(path)?path+'.js':path,context)
  }
})
// Juniper streams the same compressed archive as the local development server.
globalThis.fetch=async path=>{
  assert.match(path,/^\.\/juniper\/juniper-v\d+\.(dat|json)$/)
  return new Response(readFileSync('public/'+path))
}

function studioFor(id){
  const studio={
    scene:new T.Scene(),camera:new T.PerspectiveCamera(32,1.6,.01,100),profile:{},
    environment:null,glassFade:{value:0},shadow:new T.Mesh(),grid:new T.Group(),
    preview:()=>false,progress(){},
    build(steps,report){
      // Only the procedural cabin and license plate need a canvas. Keep the
      // file loader in Node mode and omit the texture pixels, not the meshes.
      if(id==='rav4'){
        const context=new Proxy({},{get:()=>()=>({addColorStop(){}})})
        globalThis.document={createElement:()=>({getContext:()=>context})}
        globalThis.Path2D=class{}
      }
      try{
        let result=steps.next()
        while(!result.done){report?.(result.value);result=steps.next()}
        return result.value
      }finally{
        if(id==='rav4'){delete globalThis.document;delete globalThis.Path2D}
      }
    }
  }
  if(id==='rav4'){
    studio.renderer={domElement:{},renderLists:{dispose(){}}}
    delete studio.grid
  }
  return studio
}

function finite(values,label){
  for(let i=0;i<values.length;i++){
    if(!Number.isFinite(values[i]))throw Error(label+' non-finite value at '+i)
  }
}

function validateGeometry(geometry,label){
  const {attributes,index,morphAttributes}=geometry
  assert.ok(attributes.position?.itemSize===3,label+' missing positions')
  for(const [name,attribute] of Object.entries(attributes))finite(attribute.array,label+' '+name)
  for(const [name,targets] of Object.entries(morphAttributes)){
    for(const target of targets)finite(target.array,label+' morph '+name)
  }
  if(index){
    const limit=attributes.position.count
    const values=index.array
    for(let i=0;i<values.length;i++)if(values[i]>=limit)throw Error(label+' vertex index out of bounds')
  }
}

// Count visible assemblies backed by triangles, independent of material splits,
// empty groups, hidden cells and draw-call batching.
function snapshot(id,studio,seen){
  const {scene,camera}=studio
  scene.updateMatrixWorld(true)
  camera.updateMatrixWorld(true)
  finite(camera.matrixWorld.elements,'camera')
  finite(camera.projectionMatrix.elements,'projection')
  const parts=new Map(),matrix=new T.Matrix4()
  let transparent=0,opaque=0,triangles=0
  scene.traverseVisible(mesh=>{
    if(!mesh.isMesh)return
    const {geometry,userData:data}=mesh
    let group=mesh
    while(group.parent!==scene)group=group.parent
    const name=group.name||mesh.name||data.key||'mesh '+mesh.id
    finite(mesh.matrixWorld.elements,name)
    if(mesh.morphTargetInfluences)finite(mesh.morphTargetInfluences,name+' morph')
    if(mesh.isInstancedMesh)finite(mesh.instanceMatrix.array,name+' instances')
    if(!seen.has(geometry)){
      validateGeometry(geometry,name)
      seen.add(geometry)
    }
    const record=(key,pose,count)=>{
      if(!key||count<3)return
      if(!parts.has(key))parts.set(key,new T.Vector3().setFromMatrixPosition(pose))
      triangles+=Math.floor(count/3)
      const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material]
      for(const mat of materials){
        assert.ok(Number.isFinite(mat.opacity),name+' material opacity')
        if(mat.transparent&&mat.opacity<1)transparent++
        else if(mat.visible)opaque++
      }
    }
    if(mesh.isBatchedMesh){
      // Juniper stores its movable parts in per-instance matrices.
      data.keys.forEach((key,i)=>{
        if(!mesh.getVisibleAt(i))return
        mesh.getMatrixAt(i,matrix)
        matrix.premultiply(mesh.matrixWorld)
        finite(matrix.elements,key)
        record(key,matrix,mesh.getGeometryRangeAt(mesh.getGeometryIdAt(i)).count)
      })
      return
    }
    const {start,count}=geometry.drawRange
    const size=Math.min(count,(geometry.index?.count??geometry.attributes.position.count)-start)
    if(id==='juniper')record(data.key,mesh.matrixWorld,size)
    else if(id==='rav4'){
      if(data.ranges?.length)record(mesh.name+'/'+data.assemblyKey,mesh.matrixWorld,size)
    }else if(group.isGroup&&group.name){
      record(group,group.matrixWorld,size*(mesh.isInstancedMesh?mesh.count:1))
    }
  })
  return {parts,triangles,transparent,opaque}
}

function systems(id){
  if(id==='juniper')return ['front','rear','pack','charging','thermal','suspension','brakes']
  if(id==='rav4')return ['engine','transaxle','hybrid','battery','cooling','suspension','brakeSystem']
  const modes=models[id].systems?.map(([mode])=>mode)??['engine','gearbox','drive']
  return [...new Set([...modes,'suspension','brakes'])]
}

// Optional CPU-side geometry storage, excluding textures, animation buffers,
// GPU allocations and allocator overhead. Count shared buffers once per car.
function geometryStats(scene){
  const seen=new Set()
  let bytes=0,vertices=0
  scene.traverse(mesh=>{
    const geometry=mesh.geometry
    if(!mesh.isMesh||!geometry?.attributes.position||seen.has(geometry))return
    seen.add(geometry)
    vertices+=geometry.attributes.position.count
    for(const attribute of [...Object.values(geometry.attributes),geometry.index]){
      if(!attribute||seen.has(attribute.array))continue
      seen.add(attribute.array)
      bytes+=attribute.array.byteLength
    }
  })
  return {bytes,vertices}
}

async function check(id){
  const studio=studioFor(id)
  const start=performance.now()
  const car=await (await loaders[id]()).loadCar(studio)
  const stats=profile?{loadMs:Math.round(performance.now()-start),...geometryStats(studio.scene)}:{}
  const seen=new WeakSet()
  function draw(mode='all',amount=0,xray=false){
    car.draw({mode,amount,xray,doors:{},engineTime:0},{yaw:47,pitch:19,zoom:1})
    return snapshot(id,studio,seen)
  }
  try{
    const assembled=draw(),n=assembled.parts.size
    assert.ok(n>=70,'too few assembled parts: '+n)
    if(id==='rav4')assert.ok(assembled.parts.has('shell/sideCageLeft'),'missing imported XA50 shell')
    const xray=draw('all',0,true)
    assert.ok(xray.transparent>assembled.transparent&&xray.opaque>0,'missing X-ray contrast')
    const midway=draw('all',.5),spread=draw('all',1)
    // RAV4 uses fixed reference meshes and staged releases. Juniper also
    // has a delayed undertray. For the other vehicles require motion at
    // both sample points, including small offsets in the bZ4X pack stack.
    const anchors=new Set(id==='rav4'?[
      'chassis/chassis','distribution/distribution','shell/shell','hitch/hitch',
      'frontLeft/mount','frontRight/mount','rearLeft/mount','rearRight/mount','liftgate/mount'
    ]:[])
    let moved=0
    for(const [key,pos] of assembled.parts){
      const half=midway.parts.get(key),end=spread.parts.get(key)
      const name=key.name??key
      assert.ok(half&&end,'assembly disappeared during separation: '+name)
      if(anchors.has(key)&&end.distanceTo(pos)<.001)continue
      assert.ok(end.distanceTo(pos)>.001,'stuck at full separation: '+name)
      if(id!=='rav4'&&!(id==='juniper'&&key==='undertray')){
        assert.ok(half.distanceTo(pos)>.001&&half.distanceTo(end)>.001,'no intermediate motion: '+name)
      }
      moved++
    }
    const modes=systems(id)
    for(const mode of modes){
      const component=draw(mode)
      assert.ok(component.parts.size>0&&component.parts.size<n,mode+' did not isolate components')
    }
    const closed=draw()
    assert.equal(closed.parts.size,n,'assemblies changed after reassembly')
    assert.equal(closed.transparent,assembled.transparent,'unrestored transparency')
    for(const [key,pos] of assembled.parts){
      assert.ok(closed.parts.get(key)?.distanceTo(pos)<1e-5,'failed to reassemble '+(key.name??key))
    }
    return {...stats,assemblies:n,moved,triangles:assembled.triangles,filters:modes.length}
  }finally{
    car.dispose()
    studio.shadow.geometry?.dispose()
    studio.shadow.material?.dispose()
  }
}

// Keep one live vehicle at a time. Report every failure and fail the process.
let passed=0
const total={assemblies:0,moved:0,triangles:0,filters:0}
if(profile)Object.assign(total,{bytes:0,vertices:0,loadMs:0})
for(const id of vehicles){
  try{
    const result=await check(id)
    for(const key of Object.keys(total))total[key]+=result[key]
    console.log(id,JSON.stringify(result))
    passed++
  }catch(error){
    console.error(id,'FAILED',error.stack)
    process.exitCode=1
  }
  globalThis.gc?.()
}
console.log(passed+'/'+vehicles.length+' vehicles passed',JSON.stringify(total))
