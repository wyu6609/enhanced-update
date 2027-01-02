import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,PerspectiveCamera,Box3,Raycaster,Vector3} from 'three'
import {loadCar} from '../src/amggt3.js'
import {renderProfile} from '../src/renderQuality.js'

for(const tier of ['High','Low'])test('amggt3 fitted vent, sills and moving panels on '+tier,async t=>{
  const previous=globalThis.requestAnimationFrame
  globalThis.requestAnimationFrame=fn=>queueMicrotask(fn)
  t.after(()=>{
    if(previous)globalThis.requestAnimationFrame=previous
    else delete globalThis.requestAnimationFrame
  })
  const scene=new Scene(),camera=new PerspectiveCamera(18,1.5)
  const car=await loadCar({scene,camera,grid:{},shadow:{},progress(){},
    profile:renderProfile({dpr:1,cores:4,memory:4},tier)})
  t.after(()=>car.dispose())
  const draw=v=>{
    car.draw({mode:'all',amount:0,doors:{front:v,hatch:v,hood:v}},{yaw:34,pitch:26,zoom:1})
    scene.updateMatrixWorld(true)
  }
  draw(0)
  const get=name=>scene.getObjectByName(name)
  const bounds=g=>new Box3().setFromObject(g,true)
  const hood=get('Hood'),wing=get('Rear wing and uprights'),lid=get('Trunk lid')
  const duct=get('Carbon radiator outlet duct'),core=get('Radiator and pressure cap')
  const fan=get('Electric cooling fan'),guard=get('Fan shroud and motor mounts')
  const ray=(x,z)=>new Raycaster(new Vector3(x,1.5,z),new Vector3(0,-1,0))
  const rest=bounds(hood),fixed=bounds(duct)
  // Sweep the rotating blade envelope inside the stationary guard.
  const rotor=fan.children[0],points=rotor.geometry.attributes.position
  for(let i=0;i<points.count;i++){
    assert.ok(Math.hypot(points.getX(i),points.getZ(i))<.096)
    const y=points.getY(i)+rotor.position.y
    assert.ok(y>.564&&y<.593)
  }
  assert.ok(bounds(wing).min.y>.79)
  for(const s of [-1,1]){
    const pipe=get((s>0?'Left':'Right')+' side silencer and tailpipe')
    assert.ok(bounds(pipe).max.x<.32)
    assert.ok(new Raycaster(new Vector3(.27,.181,s*1.2),new Vector3(0,0,-s)).intersectObject(pipe).length)
  }
  const cage=get('Welded safety cage'),floor=get('Cabin floor and insulation')
  const cageRest=cage.matrixWorld.clone()
  const jamb=get('Body shell and wheel arches').children.find(m=>m.material.name==='Hinge pillar lining')
  const jambRest=jamb.matrixWorld.clone()
  // The plate undersides must meet the sill, main floor and rear deck.
  for(const s of [-1,1])for(const [x,z,y] of [[-.275,.748,.2925],[.842,.68,.1595],[1.49,.536,.794]]){
    const up=new Raycaster(new Vector3(x+.031,y-.025,s*z),new Vector3(0,1,0))
    const bottom=up.intersectObject(cage).find(hit=>hit.object.material.name==='Graphite').point.y
    const deck=ray(x+.031,s*z).intersectObject(floor).find(h=>Math.abs(h.point.y-y)<.002)
    assert.ok(deck&&Math.abs(bottom-deck.point.y)<.002,'cage foot '+[x,z])
  }
  const shell=car.assemblies.filter(p=>p.system==='body').map(p=>p.group)
  for(const m of cage.children){
    const points=m.geometry.attributes.position
    for(let i=0;i<points.count;i+=4){
      const y=points.getY(i)
      if(y<.75)continue
      const top=ray(points.getX(i),points.getZ(i)).intersectObjects(shell)[0]
      assert.ok(top&&top.point.y>y+.01,'upper tube clears roof and glass')
    }
  }
  const seat=get('Race seat and six-point harness')
  for(const w of [.33,.482])for(const y of [.48,.69,.76]){
    const hit=new Raycaster(new Vector3(.22,y,w),new Vector3(1,0,0)).intersectObject(seat)[0]
    assert.equal(hit.object.material.name,'Contrast stitching','shoulder belt clears padding')
  }
  const mesh=hood.children.find(m=>m.material.name==='Graphite grille mesh')
  assert.ok(mesh&&bounds(mesh).min.y>bounds(guard).max.y)
  assert.ok(hood.children.some(m=>m.material.name==='Clear-coated carbon twill'&&m.material.map))
  for(const part of [hood,get('Roof panel and side frames'),lid,wing]){
    assert.ok(part.children.some(m=>m.material.name==='Clear-coated carbon twill'&&m.material.map))
    assert.ok(!part.children.some(m=>m.material.userData.bodyPaint))
  }
  const vents=get('Hood vent screens'),bolts=get('Hood liner fasteners')
  assert.ok(bounds(vents).min.z<-.6&&bounds(vents).max.z>.6)
  assert.ok(bounds(bolts).min.y>.79)
  const body=get('Body shell and wheel arches')
  for(const m of body.children){
    const p=m.geometry.attributes.position
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=Math.abs(p.getZ(i))
      assert.ok(!(x>1.9&&y>1&&z>.91),'wing endplate left on shell')
    }
  }
  for(const side of ['Driver','Passenger']){
    assert.ok(bounds(get(side+' rear lamp')).max.y<.76,'pylon fasteners left on lamp')
  }
  for(const z of [-.25,0,.25])assert.ok(ray(2.04,z).intersectObject(floor)[0].point.y<.61)
  assert.ok(bounds(hood).max.z<.76)
  const front=get('Front bumper and grille'),rear=get('Rear bumper')
  const weave=hood.children.find(m=>m.material.name==='Clear-coated carbon twill').material.map
  for(const name of ['Carbon side splitters','Carbon rear splitters']){
    const blade=get(name)
    assert.equal(blade.material.map,weave)
    assert.ok(bounds(blade).min.z<-1&&bounds(blade).max.z>1)
  }
  assert.equal(front.children.filter(m=>m.material.map===weave).length,2)
  assert.ok(get('Rear diffuser').children.every(m=>m.material.map===weave))
  // Look into the vents in profile and from the rear quarter.
  for(const s of [-1,1])for(const dx of [0,.7,1.2]){
    for(const [x,y] of [[-.68,.395],[-.71,.49],[-.76,.575]]){
      const start=new Vector3(x+.55*dx,y+.13,s*1.45)
      const direction=new Vector3(-dx,-.13/.55,-s).normalize()
      const hit=new Raycaster(start,direction).intersectObjects(scene.children)[0]
      assert.ok(['Recessed side vent liner','Graphite grille mesh'].includes(hit.object.material.name),
        'side vent '+[x,y,s,dx]+' reveals '+hit.object.parent.name)
    }
  }
  const planes=front.getObjectByName('Twin carbon canards')
  for(const s of [-1,1]){
    const hits=ray(-2.028,s*.795).intersectObject(planes)
    assert.ok(hits.some(h=>h.point.y>.27)&&hits.some(h=>h.point.y<.23))
    const insert=new Raycaster(new Vector3(-3,.333,s*.8),new Vector3(1,0,0)).intersectObjects(scene.children)[0]
    assert.equal(insert.object.name,'Lower bumper infill')
    assert.ok(insert.object.material.userData.bodyPaint)
  }
  for(const z of [-.75,-.68,-.6,-.47,.47,.6,.68,.75]){
    for(const y of [.22,.29,.37]){
      const hit=new Raycaster(new Vector3(-3,y,z),new Vector3(1,0,0)).intersectObjects(scene.children)[0]
      assert.ok(hit.object.parent===front||hit.object.parent.name.endsWith('LED headlight'),hit.object.parent.name)
    }
  }
  for(const z of [-.51,-.31,0,.31,.51]){
    const hit=new Raycaster(new Vector3(3,.33,z),new Vector3(-1,0,0)).intersectObjects(scene.children)[0]
    assert.equal(hit.object.parent.name,rear.name)
  }
  for(const x of [-1.77,-1.71,-1.65,-1.58])for(const z of [-.15,0,.15]){
    assert.ok(ray(x,z).intersectObject(hood).every(hit=>hit.object===mesh))
    const hit=ray(x,z).intersectObjects(scene.children).find(h=>h.object!==mesh)
    assert.ok([duct,core,fan,guard].includes(hit.object.parent),hit.object.parent.name)
  }
  for(const v of [.05,.25,.5,.75,1,0]){
    draw(v)
    assert.ok(cage.matrixWorld.equals(cageRest))
    assert.ok(jamb.matrixWorld.equals(jambRest))
    if(v===1)for(const s of [-1,1]){
      for(const [y,z] of [[.32,.8],[.5,.807],[.68,.85],[.72,.89],[.77,.855]]){
        const hit=new Raycaster(new Vector3(-.255,y,s*z),new Vector3(-1,0,0)).intersectObjects(scene.children)[0]
        assert.ok(hit&&hit.point.x>-.5&&hit.object.parent===jamb.parent,'open door firewall '+[s,y,z])
      }
    }
    assert.ok(bounds(duct).equals(fixed))
    assert.ok(wing.matrixWorld.equals(lid.matrixWorld))
    for(const m of [vents,bolts])assert.ok(m.matrixWorld.equals(hood.matrixWorld))
    for(const m of get('High-mounted rear light').children)assert.ok(m.matrixWorld.equals(lid.matrixWorld))
    assert.equal(bounds(hood).equals(rest),v===0)
    for(const side of ['Driver','Passenger']){
      const door=get(side+' front door')
      assert.ok(door.matrixWorld.equals(get(side+' front door glass').matrixWorld))
      const cap=door.getObjectByName('Carbon mirror cover')
      assert.equal(cap.material.map,weave)
      assert.ok(cap.matrixWorld.equals(door.matrixWorld))
      if(!v)assert.ok(bounds(door).min.x>-.5)
    }
  }
})
