import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,Mesh,MeshStandardMaterial,PlaneGeometry,Vector3} from 'three'
import {createPanelMotion} from '../src/cars/panelMotion.js'
import {finishFleetExterior,hoodFittings} from '../src/cars/fleetExteriorFinish.js'
import {hoodContour} from '../src/cars/hoodContour.js'

function panel(id,vent=false){
  const geometry=new PlaneGeometry(1.34,1.66,32,40).rotateX(-Math.PI/2)
  const {position}=geometry.attributes
  const index=Array.from(geometry.index.array)
  if(vent)geometry.setIndex(index.filter((_,i)=>{
    const v=index[i-i%3]
    return Math.abs(position.getX(v))>.25||Math.abs(position.getZ(v))>.17
  }))
  const mesh=new Mesh(geometry,new MeshStandardMaterial())
  mesh.position.set(-1.65,1.03,0)
  mesh.rotation.z=.23
  const group=new Group()
  group.add(mesh)
  const hood={group,name:'Hood',system:'body',bounds:new Box3().setFromObject(group)}
  const ctx={parts:[hood],id}
  finishFleetExterior(ctx)
  return {ctx,hood,mesh}
}

test('Fitted inner panels stay below a sloping outer skin and leave the center vents open',()=>{
  const {hood,mesh,ctx}=panel('fk8',true)
  const liner=hood.group.getObjectByName('Bonnet inner pressing and retainers')
  assert.ok(liner)
  const count=hood.group.children.length
  finishFleetExterior(ctx)
  assert.equal(hood.group.children.length,count)
  const p=liner.geometry.attributes.position,v=new Vector3()
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i)
    mesh.worldToLocal(v)
    assert.ok(v.y<0,'retainers recessed under the painted face')
    assert.ok(Math.abs(v.x)>.25||Math.abs(v.z)>.17,'clear air path')
  }
  const surface=new Group()
  surface.add(mesh)
  assert.equal(hoodContour(surface).point(16,0),undefined)
})

test('Telescopic stays keep a fixed foot, track the bonnet and restore exact local transforms',()=>{
  const {ctx,hood}=panel('model3')
  const stays=hood.group.children.filter(m=>m.userData.liftStay)
  assert.equal(stays.length,4)
  const panels=createPanelMotion(ctx.parts,ctx.id)
  for(const t of [.3,.65,1,.54,.1,0]){
    panels.set({hood:t})
    hood.group.updateMatrixWorld(true)
    for(const mesh of stays){
      const {tip,base,barrel}=mesh.userData.liftStay
      const anchor=new Vector3(...base),socket=new Vector3(...tip).applyMatrix4(hood.group.matrixWorld)
      const a=new Vector3(...base).applyMatrix4(mesh.matrixWorld)
      const b=new Vector3(...tip).applyMatrix4(mesh.matrixWorld)
      assert.ok((barrel?socket.distanceTo(b):anchor.distanceTo(a))<1e-6)
      assert.ok(socket.distanceTo(anchor)<a.distanceTo(b)*1.88)
      assert.ok(socket.sub(anchor).normalize().dot(b.sub(a).normalize())>.999999)
      if(!t){
        assert.equal(mesh.position.length(),0)
        assert.equal(mesh.quaternion.w,1)
      }
    }
  }
})

test('Independent hinge solvers retain their own motion and can reuse the contour fittings',()=>{
  for(const id of ['models','modelx']){
    const {hood}=panel(id)
    assert.ok(hood.group.getObjectByName('Bonnet inner pressing and retainers'))
    assert.equal(hood.group.children.some(m=>m.userData.liftStay),false)
  }
  for(const id of ['juniper','rav4']){
    const group=new Group()
    group.add(new Mesh(new PlaneGeometry(1.2,1.5).rotateX(-Math.PI/2).translate(-1.6,1,0)))
    const c=hoodFittings(hoodContour(group),id)
    assert.ok(c.parts.length>1)
    assert.ok(c.merge().attributes.position.count>0)
  }
})
