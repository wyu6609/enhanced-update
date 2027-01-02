import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,Raycaster,Vector3} from 'three'
import {loadFleet} from '../src/cars/fleetBody.js'
import {performanceChassis} from '../src/cars/performanceChassis.js'
import {directoryConfig} from '../src/directory/engineering.js'
import {createPanelMotion} from '../src/cars/panelMotion.js'
import {bodyFinish,showroomColors} from '../src/paint.js'

async function build(t,id){
  const body=await loadFleet(id),root=new Group()
  t.after(()=>body.dispose())
  const part=(name,system)=>{
    const g=new Group()
    g.name=name
    g.userData.system=system
    root.add(g)
    return g
  }
  body.install(part)
  root.updateMatrixWorld(true)
  return {root,part,hood:root.getObjectByName('Hood')}
}

test('IS 500 reshapes both layers of the IS 350 hood and retains independent paint and hinges',async t=>{
  const donor=await build(t,'is350'),{root,hood}=await build(t,'is500')
  const front=r=>new Box3().setFromObject(r,true).min.x
  assert.ok(Math.abs(front(donor.root)+2.285)<.001)
  assert.ok(Math.abs(front(root)+2.323)<.001)
  const height=(panel,x,z,skin)=>{
    const ray=new Raycaster(new Vector3(x,1.5,z),new Vector3(0,-1,0))
    return ray.intersectObject(panel).find(h=>!!h.object.material.userData.bodyPaint===skin).point.y
  }
  const lift=(x,z,skin=true)=>height(hood,x,z,skin)-height(donor.hood,x,z,skin)
  for(const sign of [1,-1]){
    assert.ok(Math.abs(lift(-1.52,.33*sign)-.049)<.003)
    assert.ok(Math.abs(lift(-1.52,.58*sign))<.001)
    assert.ok(lift(-1.52,.12*sign,false)>.041)
    assert.ok(lift(-1.52,.12*sign)>.043)
    assert.ok(lift(-1.13,.12*sign)<.012)
  }
  const skin=h=>h.children.find(m=>m.material.userData.bodyPaint).material
  bodyFinish(root,'is500').apply(0x1a4cd4)
  assert.equal(skin(hood).color.getHex(),0x1a4cd4)
  assert.equal(skin(donor.hood).color.getHex(),showroomColors.is350)
  const parts=root.children.map(group=>({group,name:group.name,bounds:new Box3().setFromObject(group,true)}))
  const motion=createPanelMotion(parts,'is500')
  const fixed=root.getObjectByName('Front bumper and grille')
  const original=hood.matrixWorld.clone()
  motion.set({hood:1})
  root.updateMatrixWorld(true)
  assert.ok(!hood.matrixWorld.equals(original))
  assert.ok(hood.children.every(m=>m.matrixWorld.equals(hood.matrixWorld)))
  assert.ok(fixed.matrixWorld.equals(original))
  motion.restore()
  root.updateMatrixWorld(true)
  assert.ok(hood.matrixWorld.equals(original))
})

test('IS 500 cooling pack stays behind both headlamps and the wheelhouse liners cover all four arches',async t=>{
  const {root,part}=await build(t,'is500')
  performanceChassis({id:'is500',part,config:directoryConfig('is500'),profile:{tier:'High'}})
  root.updateMatrixWorld(true)
  for(const sign of [1,-1]){
    const side=sign>0?'Driver':'Passenger'
    for(const h of [.635,.639,.644]){
      const ray=new Raycaster(new Vector3(-3,h,sign*.502),new Vector3(1,0,0))
      assert.equal(ray.intersectObject(root)[0].object.parent.name,side+' LED headlight')
    }
    for(const end of [-1,1]){
      const r=end<0 ? .335 : .334
      const tub=root.getObjectByName(side+(end<0?' front':' rear')+' wheelhouse liner')
      for(let deg=18;deg<=162;deg+=9)for(const gap of [.021,.067]){
        const a=Math.PI*deg/180
        const origin=new Vector3(1.4*end+(r+gap)*Math.cos(a),r+(r+gap)*Math.sin(a),sign*.8464)
        const ray=new Raycaster(origin,new Vector3(0,0,-sign),0,.27)
        assert.ok(ray.intersectObjects([tub,root.getObjectByName('Body shell and wheel arches'),
          root.getObjectByName(side+' front fender'),root.getObjectByName('Front bumper and grille'),
          root.getObjectByName('Rear bumper')]).length,side+' '+end+' '+deg+' '+gap)
      }
    }
  }
})
