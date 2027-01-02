import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group} from 'three'
import {loadFleet} from '../src/cars/fleetBody.js'
import {createPanelMotion} from '../src/cars/panelMotion.js'

// Lower bounds on the hood and rear panel heights, maximum half width of
// the rear panel. A misplaced fascia, fender, quarter lamp or cargo bracket
// exceeds these limits even when the closed car still looks correct.
const limits={
  captiva:[.98,.65,.8],sienna:[.91,.58,.82],
  grcorolla:[.68,.65,.65],gryaris:[.72,.63,.71],bz4x:[.90,.65,.66],
  civictyper:[.76,.60,.69],fk8:[.72,.65,.75],rs7r:[.68,.59,.61],
  gx550:[1.09,.70,.72],is350:[.68,.64,.76],m2:[.68,.63,.65],
  zr1:[.57,.91,.78],seal:[.65,.71,.80],
  camry2020:[.74,.65,.69],elantran:[.62,.67,.79]
}
const bounds=g=>new Box3().setFromObject(g,true)
for(const [id,[hoodY,lidY,width]] of Object.entries(limits)){
  test(id+' opens and reseats the imported hood and rear panel without moving fixed bodywork',async t=>{
    const body=await loadFleet(id),parts=[]
    t.after(()=>body.dispose())
    body.install((name,system)=>{
      const group=new Group()
      parts.push({name,system,group})
      return group
    })
    for(const p of parts)p.bounds=bounds(p.group)
    const find=name=>parts.find(p=>p.name===name)
    const hood=find('Hood'),lid=parts.find(p=>/^(Liftgate|Trunk lid)/.test(p.name))
    assert.ok(hood.bounds.min.y>hoodY&&hood.bounds.max.x-hood.bounds.min.x>.8)
    // The Type R hood includes the lower front reinforcement; its outer skin stays above .74 m.
    if(id==='fk8')assert.ok(bounds(hood.group.children[0]).min.y>.74)
    assert.ok(lid.bounds.min.y>lidY&&lid.bounds.min.z> -width&&lid.bounds.max.z<width)
    assert.ok(lid.bounds.max.z-lid.bounds.min.z>.8)
    if(id==='zr1')assert.ok(hood.bounds.min.z>-.75&&hood.bounds.max.z<.75)
    if(id==='captiva')assert.ok(lid.bounds.max.y>1.64&&find('Roof panel and side frames').bounds.max.x<1.7)
    if(id==='bz4x')assert.ok(find('Rear glass').bounds.max.x>2.2)
    if(id==='seal')assert.equal(parts.filter(p=>p.name==='Panoramic roof glass').length,1)
    const motion=createPanelMotion(parts,id)
    const fixed=parts.filter(p=>/^(Body shell|Roof panel|Panoramic roof|Front bumper|Rear windshield)|front fender$/.test(p.name))
    for(const amount of [.5,1]){
      motion.set({hood:amount,hatch:amount})
      assert.ok(bounds(hood.group).max.y>hood.bounds.max.y+.1)
      assert.ok(bounds(lid.group).max.y>lid.bounds.max.y+.1)
      for(const p of fixed)assert.ok(bounds(p.group).equals(p.bounds),p.name)
      const glass=find('Rear glass')
      if(glass)assert.ok(glass.group.matrix.equals(lid.group.matrix))
      for(const lamp of parts.filter(p=>p.name.endsWith('rear lamp'))){
        assert.ok(lamp.group.children.some(m=>!m.userData.door))
        for(const m of lamp.group.children){
          if(m.userData.door==='hatch')assert.ok(m.matrix.equals(lid.group.matrix))
        }
      }
    }
    motion.restore()
    for(const p of parts)assert.ok(bounds(p.group).equals(p.bounds),p.name+' failed to reseat')
  })
}
