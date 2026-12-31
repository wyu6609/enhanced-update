import test from 'node:test'
import assert from 'node:assert/strict'
import {BatchedMesh,BoxGeometry,MeshBasicMaterial,PerspectiveCamera,Matrix4} from 'three'
import {setBatchCulling} from '../src/batchCulling.js'

test('overview reuses the draw list and restores culled and hidden parts correctly',()=>{
  const geometry=new BoxGeometry(),material=new MeshBasicMaterial(),mesh=new BatchedMesh(2,24,36,material)
  mesh.sortObjects=false
  const g=mesh.addGeometry(geometry),a=mesh.addInstance(g),b=mesh.addInstance(g)
  mesh.setMatrixAt(b,new Matrix4().makeTranslation(100,0,0))
  const camera=new PerspectiveCamera(50,1,.1,200);camera.position.z=4;camera.updateMatrixWorld();mesh.updateMatrixWorld()
  const draw=()=>mesh.onBeforeRender(null,null,camera,mesh.geometry,material)
  draw();assert.equal(mesh._multiDrawCount,1)
  setBatchCulling(mesh,false);draw();assert.equal(mesh._multiDrawCount,2)
  const version=mesh._indirectTexture.version
  setBatchCulling(mesh,false);draw();assert.equal(mesh._indirectTexture.version,version)
  mesh.setVisibleAt(a,false);draw();assert.equal(mesh._multiDrawCount,1)
  setBatchCulling(mesh,true);draw();assert.equal(mesh._multiDrawCount,0)
  setBatchCulling(mesh,false);draw();assert.equal(mesh._multiDrawCount,1)
  assert.equal(mesh.getVisibleAt(a),false);assert.equal(mesh.getVisibleAt(b),true)
  mesh.dispose();geometry.dispose();material.dispose()
})
