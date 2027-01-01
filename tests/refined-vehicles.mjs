import assert from 'node:assert/strict'
import * as T from 'three'
globalThis.self=globalThis
globalThis.requestAnimationFrame=f=>setTimeout(f,0)
for(const id of ['bronco2','broncosport','edge','mazda3hatch']){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1.6,.01,100)
 const car=await (await import('../src/'+id+'.js')).loadCar({scene,profile:{},camera,progress(){},glassFade:{value:0},shadow:new T.Group(),grid:new T.Group(),preview:()=>false})
 const groups=scene.children.filter(g=>g.userData.explodeOffset)
 const draw=(amount,xray=false,mode='all')=>car.draw({mode,amount,xray,doors:{},engineTime:0},{yaw:47,pitch:19,zoom:1})
 draw(0)
 assert.ok(groups.length>150)
 let instances=0
 scene.traverse(m=>{if(m.isInstancedMesh)instances++})
 assert.ok(instances>=6)
 const names=groups.map(g=>g.name)
 const doors=groups.filter(g=>g.userData.door)
 assert.equal(doors.length,id==='bronco2'?2:4)
 if(id.startsWith('bronco')){
  assert.equal(names.filter(n=>/roof panel/i.test(n)).length,id==='bronco2'?3:4)
  for(const door of doors){
   const box=new T.Box3().setFromObject(door,true)
   assert.ok(door.userData.doorSide>0?box.min.z>.55:box.max.z<-.55,door.name)
  }
 }
 for(const key of ['front','rear','hood','hatch']){
  car.draw({mode:'all',amount:0,doors:{[key]:1},engineTime:0},{yaw:50,pitch:12,zoom:1})
  const moved=groups.filter(g=>g.quaternion.w!==1)
  assert.equal(moved.length,key==='front'?2:key==='rear'?doors.length-2:key==='hatch'&&id.startsWith('bronco')?2:1,id+' '+key)
  draw(0)
  assert.ok(moved.every(g=>g.quaternion.w===1&&g.position.lengthSq()===0))
 }
 const bounds=re=>{
  const g=groups.find(g=>re.test(g.name))
  assert.ok(g,id+' missing '+re)
  return new T.Box3().setFromObject(g,true)
 }
 if(id.startsWith('bronco')){
  const cover=bounds(/Inline valve cover/),hood=bounds(/^Hood$/)
  assert.ok(cover.max.y>1.01&&cover.max.y<hood.min.y,id+' valve cover height')
  assert.ok(bounds(/^Air cleaner/).max.z<0)
  assert.ok(bounds(/^AGM battery/).max.x<bounds(/^Power distribution box/).min.x)
  assert.ok(bounds(/^Expansion reservoir/).max.z<0)
  const glass=groups.find(g=>g.name==='Rear liftglass')
  const gate=groups.find(g=>g.name==='Liftgate')
  const paneBounds=()=>{
   const b=new T.Box3()
   glass.updateMatrixWorld(true)
   for(const m of glass.children)if(!m.userData.liftStay)b.expandByObject(m,true)
   return b
  }
  const closed=paneBounds()
  for(const hatch of [.52,1,.62,0]){
   car.draw({mode:'all',amount:0,doors:{hatch},engineTime:0},{yaw:45,pitch:15,zoom:1})
   assert.equal(glass.quaternion.z>0,hatch>0)
   assert.equal(Math.abs(gate.quaternion.y)>0,hatch>0)
   if(hatch===1)assert.ok(paneBounds().min.y>closed.min.y+.18)
  }
  assert.ok(paneBounds().min.distanceTo(closed.min)<1e-6)
  if(id==='bronco2'){
   bounds(/Left rear folding seat frame/)
   bounds(/Right rear folding seat frame/)
   assert.ok(!names.includes('Center MIC roof panel'))
  }
 }
 if(id!=='mazda3hatch'){
  for(const re of [/charge pipe/i,/core support shroud/i,/shock tower/i,/cold air snorkel/i,/fender wiring/i,/turbocharger turbine heat shield/i,/serpentine belt/i,/heater core hoses/i])bounds(re)
 }
 const required=['crankshaft','ABS','Expansion reservoir','High-pressure fuel','alternator','fuel tank|polymer tank','Exhaust flange','caliper','shaft','electronic parking']
 if(id.startsWith('bronco'))required.push('M190','M220','10R60','propeller shaft','bash plate','Panhard','MIC roof','transfer case','upper wishbone')
 if(id==='edge')required.push('8F35','disconnect','centre bearing','integral','rear silencer')
 if(id==='mazda3hatch')required.push('torsion beam','4-2-1','SKYACTIV','transverse rear muffler')
 for(const re of required)assert.ok(names.some(n=>new RegExp(re,'i').test(n)),id+' missing '+re)
 for(const g of groups){
  const b=new T.Box3().setFromObject(g)
  assert.ok([...b.min,...b.max].every(Number.isFinite),id+' '+g.name)
 }
 for(const t of [.5,1,.5,0]){
  draw(t)
  for(const g of groups)assert.ok(g.position.distanceTo(g.userData.explodeOffset.clone().multiplyScalar(t))<1e-5,id+' '+g.name)
 }
 draw(0,true)
 for(const g of groups)g.traverse(m=>{
  if(!m.isMesh||!m.visible)return
  const mat=m.material
  if(g.name==='Body shell')assert.ok(mat.transparent&&mat.opacity===.15&&!mat.depthWrite)
  if(/crankshaft|gear|engine|axle|fuel|pump|radiator|clutch/i.test(g.name))assert.ok(!mat.transparent&&mat.opacity===1,g.name)
 })
 for(const mode of ['engine','drive','gearbox','cooling','exhaust','brakes','frame','suspension','cab','headlights','taillights','cockpit','seats','wheels','valves','intake']){
  draw(0,false,mode)
  assert.ok(groups.some(g=>g.visible),id+' '+mode)
 }
 draw(0)
 console.log(id,groups.length,'assemblies passed')
 car.dispose()
}
