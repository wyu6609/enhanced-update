import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,Raycaster,Vector3} from 'three'
import {loadTaycanCT} from '../src/cars/taycanctImported.js'
import {createPanelMotion} from '../src/cars/panelMotion.js'

test('taycanct badges sit on the correct surfaces and travel with the panels',async()=>{
  const body=await loadTaycanCT()
  const parts=[]
  body.install((name,system)=>{
    const group=new Group()
    group.name=name
    parts.push({name,system,group})
    return group
  },parts)
  for(const part of parts)part.bounds=new Box3().setFromObject(part.group)
  const hood=parts.find(p=>p.name==='Hood').group
  const gate=parts.find(p=>p.name==='Liftgate').group
  const probe=(panel,origin,direction)=>new Raycaster(new Vector3(...origin),new Vector3(...direction))
    .intersectObject(panel,true).map(hit=>hit.object)

  // The center is raised, but the lower corners outside the shield are paint.
  const [crest]=probe(hood,[-2.2267,1,0],[0,-1,0])
  assert.equal(crest.material.name,'Porsche hood crest')
  assert.ok(!hood.children.some(mesh=>mesh.material.name==='Enamel badge'))
  for(const z of [-.021,.021])assert.ok(probe(hood,[-2.254,1,z],[0,-1,0])[0].material.userData.bodyPaint)

  // Probe the H under the lens and the script's leading T on the painted hatch.
  const [lens,letters,trim]=probe(gate,[3,.86538,-.164],[-1,0,0])
  assert.deepEqual([lens,letters,trim].map(m=>m.material.name),
    ['Clear lens','PORSCHE glass lettering','Shadowline trim'])
  const [script,paint]=probe(gate,[3,.813,.16],[-1,0,0])
  assert.equal(script.material.name,'Taycan turbo S script')
  assert.ok(paint.material.userData.bodyPaint)

  const motion=createPanelMotion(parts,'taycanct')
  const center=mesh=>mesh.localToWorld(mesh.geometry.boundingBox.getCenter(new Vector3()))
  const badges=[crest,letters,script]
  const closed=badges.map(center)
  motion.set({hood:1,hatch:1})
  badges.forEach((m,i)=>assert.ok(center(m).distanceTo(closed[i])>.5))
  motion.restore()
  badges.forEach((m,i)=>assert.ok(center(m).distanceTo(closed[i])<1e-6))
})
