import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Vector3} from 'three'
import {pack,pose,profile,vortex} from '../src/knollLayout.js'

const names=['Left front door','Right front door','Rear left wheel','Rear right wheel','Engine','Floor','Seat','Glass']
const parts=Array.from({length:160},(_,i)=>{
  const size=new Vector3(.04+i*7%27/14,.03+i*11%19/13,.01+i*3%31/14)
  const box=new Box3().setFromCenterAndSize(new Vector3(i%9,1-i%5,3-i%8),size)
  return {...profile(names[i%8]+' '+Math.floor(i/8),'',box),box}
})
for(const aspect of [.42,.82,1,1.8,2.64,5]){
  test('Flat lay seats and separates all assemblies at aspect '+aspect,()=>{
    const fit=pack(parts,aspect,.13)
    const seen=[]
    for(const p of parts){
      assert.ok(p.box.clone().applyMatrix4(pose(p,0)).equals(p.box))
      const b=p.box.clone().applyMatrix4(pose(p,1))
      assert.ok(Math.abs(b.min.y)<1e-8)
      assert.ok(b.max.y<=fit.height+1e-8)
      assert.ok(Math.max(-b.min.x,b.max.x)<=fit.width/2-.129)
      assert.ok(Math.max(-b.min.z,b.max.z)<=fit.depth/2-.129)
      b.expandByScalar(.06499)
      for(const other of seen)assert.ok(!b.intersectsBox(other))
      seen.push(b)
    }
  })
}
test('Four matching wheels occupy consecutive positions',()=>{
  const wheels=['Front left','Front right','Rear left','Rear right'].map(label=>
    profile(label+' wheel','wheels',new Box3(new Vector3(),new Vector3(.8,.8,.25))))
  pack([...parts,...wheels],2)
  for(let i=1;i<wheels.length;i++)assert.ok(Math.abs(wheels[i].target.distanceTo(wheels[i-1].target)-.94)<1e-8)
})

test('Vortex path is reversible and settles vertically without horizontal drift',()=>{
  pack(parts,.7)
  for(const p of parts){
    const local=u=>(u*(vortex.duration-vortex.staggerMs)+p.swirl.delay)/vortex.duration
    const steps=[0,.15,.35,.55,.75,.88,.98,1]
    const forward=steps.map(u=>pose(p,local(u)))
    let lastY=Infinity
    for(const u of [...steps].reverse()){
      const mat=pose(p,local(u))
      assert.ok(mat.equals(forward.pop()))
      assert.ok(Math.abs(mat.determinant()-1)<1e-8)
      if(u>=.75){
        const position=p.center.clone().applyMatrix4(mat)
        assert.ok(Math.abs(position.x-p.target.x)<1e-8&&Math.abs(position.z-p.target.z)<1e-8)
        assert.ok(position.y>=p.target.y-1e-8)
        if(u!==1)assert.ok(position.y>lastY)
        lastY=position.y
      }
    }
    assert.ok(p.center.clone().applyMatrix4(pose(p,1)).distanceTo(p.target)<1e-8)
    for(const phase of [.35,.75]){
      const before=p.center.clone().applyMatrix4(pose(p,local(phase-1e-7)))
      const after=p.center.clone().applyMatrix4(pose(p,local(phase+1e-7)))
      assert.ok(before.distanceTo(after)<1e-4)
    }
  }
})
