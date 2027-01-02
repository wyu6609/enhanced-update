import test from 'node:test'
import assert from 'node:assert/strict'
import {BoxGeometry,CylinderGeometry,Quaternion,Vector3} from 'three'
import {Casting,Y,rot} from '../src/cars/castings.js'

test('repeated castings preserve Three.js triangle order, positions, normals and tint',()=>{
  const fast=new Casting(),reference=new Casting()
  const a=[.028,.03,.071],b=[.126,.278,.094],tint=0x738290
  const p=new Vector3(...a),q=new Vector3(...b)
  const mid=p.clone().lerp(q,.5).toArray()
  const direction=new Vector3().subVectors(q,p).normalize()
  const aim=new Quaternion().setFromUnitVectors(new Vector3(...Y),direction)
  const rotation=rot(Y,.194)
  for(const dims of [[.072,.139,.05],[.041,.818,.01]]){
    fast.box(tint,mid,dims,0,rotation)
    reference.put(new BoxGeometry(...dims),tint,mid,rotation)
  }
  // Exercise the closing seam, cap centres, a repeated layout at another
  // radius, and the tapered and high-segment fallbacks.
  for(const [n,r,end=r] of [[3,.008],[6,.002],[12,.029],[12,.038],[37,.172],[64,.3],[9,.02,.012],[80,.091]]){
    fast.rod(tint,a,b,r,end,n)
    const ref=new CylinderGeometry(end,r,p.distanceTo(q),n)
    reference.put(ref,tint,mid,aim)
  }
  const g=fast.merge(),ref=reference.merge()
  assert.deepEqual(g.index.array,ref.index.array)
  for(const key of ['position','normal','color'])
    assert.deepEqual(g.attributes[key].array,ref.attributes[key].array,key)
})

test('mutating one casting leaves its template and siblings intact',()=>{
  const c=new Casting(),add=()=>c.disk(0x736651,[.4,.25,.07],Y,.018,.015,8)
  add()
  add()
  const original=c.parts[0].clone()
  c.parts[0].rotateZ(.32).translate(3,2,1)
  c.parts[0].index.setX(0,99)
  add()
  for(const copy of c.parts.slice(1)){
    assert.deepEqual(copy.index.array,original.index.array)
    for(const key of ['position','normal'])
      assert.deepEqual(copy.attributes[key].array,original.attributes[key].array)
  }
})
