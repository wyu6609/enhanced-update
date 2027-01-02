import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,Matrix4} from 'three'
import {createPanelMotion} from '../src/cars/panelMotion.js'
import {vehicles} from '../src/directory/vehicles.js'
import {directoryConfig} from '../src/directory/engineering.js'
import {exterior} from '../src/directory/exterior.js'
import {importedCivic} from '../src/directory/civicImported.js'

const fixed=new Matrix4()
const lidDetails={
  altima:['Trunk lid','Trunk return and plate relief'],
  corolla:['Trunk outer panel','Trunk lid'],
  brz:['Ducktail decklid','Trunk return','Trunk applique and plate inset','Deck oval'],
  cx5:['Rear emblem'],
  elantra:['Trunk lid lamp garnish'],
  kona:['Rear license bracket and camera','Rear badge and lettering'],
  palisade:['Rear license bracket and camera','Rear badge and lettering'],
  santafe:['Rear defroster','Rear badge and lettering'],
  sonatahybrid:['Trunk lid','Trunk return','Sonata trunk lettering','Hybrid lettering on passenger lamp garnish','Rear Hyundai emblem'],
  tucson:['Tucson script'],
}

for(const [id,vehicle] of Object.entries(vehicles))test(id+' keeps windows and trim with the correct moving panels',async t=>{
  const parts=[],root=new Group()
  const part=(name,system,offset)=>{
    const group=new Group()
    group.name=name
    root.add(group)
    parts.push({name,group,system,offset})
    return group
  }
  if(id==='civic'){
    const body=await importedCivic()
    t.after(()=>body.dispose())
    body.exterior({part})
  }else exterior({part,id,vehicle,config:directoryConfig(id),profile:{tier:'Low'}})
  root.updateMatrixWorld(true)
  for(const p of parts)p.bounds=new Box3().setFromObject(p.group)
  const motion=createPanelMotion(parts,id)
  const rows=vehicle.kind==='coupe'||id==='bronco2'?['front']:['front','rear']
  assert.deepEqual(motion.keys,[...rows,'hatch','hood'])

  // Freeze the first chapter at the time the viewer sees both doors open.
  motion.apply(3)
  root.updateMatrixWorld(true)
  for(const [side,sign] of [['Left',1],['Right',-1]]){
    const panels=parts.filter(p=>p.name.startsWith(side+' '))
    for(const row of rows){
      const rear=row==='rear'
      const door=panels.find(p=>/ (?:front |rear |frameless )?door$/.test(p.name)&&p.name.includes(' rear ')===rear)
      assert.ok(door&&sign*door.group.rotation.y<-.4,side+' '+row+' door did not swing outward')
      const follows=node=>node.matrixWorld.equals(door.group.matrixWorld)
      let window=false
      for(const p of panels){
        // A stray floor mat, parcel shelf or adjacent window must never
        // travel with this door. Allow overhang for mirrors and raked glass.
        if(p.group.rotation.y&&p.name.includes(' rear ')===rear){
          assert.ok(follows(p.group),p.name+' pivot')
          const {min,max}=p.bounds
          assert.ok(sign*min.z>.4&&sign*max.z>.4,p.name+' includes cabin center')
          assert.ok(min.x>=door.bounds.min.x-.17&&max.x<=door.bounds.max.x+.17,p.name+' extends beyond its door')
        }
        p.group.traverse(node=>{
          if(node.userData.door===row)assert.ok(follows(node),p.name+' '+row+' attachment')
          if(node.material?.transparent&&follows(node))window=true
        })
      }
      assert.ok(window,door.name+' glass stayed behind')
      if(!rear)assert.ok(follows(panels.find(p=>/ mirror$/.test(p.name)).group),side+' mirror')
      if(id==='hrv'||id==='cx5'){
        const name=side+' '+row+(id==='hrv'?' interior trim':' lower door garnish')
        assert.ok(follows(root.getObjectByName(name)),name)
      }
    }
  }
  motion.set({hatch:1})
  root.updateMatrixWorld(true)
  const lid=parts.find(p=>p.group.rotation.z>1)
  assert.ok(lid,'missing trunk or liftgate')
  for(const name of lidDetails[id]??[]){
    assert.ok(root.getObjectByName(name)?.matrixWorld.equals(lid.group.matrixWorld),name+' detached from lid')
  }
  if(['rogue','sportage','seltos','forester','outback','highlander','telluride','kicks',
      'murano','pathfinder','soul','sorento','impreza','mazda3hatch'].includes(id)){
    const bumper=root.getObjectByName('Rear bumper and diffuser')
    const face=bumper.children.find(m=>m.material.name==='Metallic pearl'&&m.userData.door==='hatch')
    assert.ok(face&&face.matrixWorld.equals(lid.group.matrixWorld),'painted lower gate missing or stuck')
    const box=new Box3().setFromBufferAttribute(face.geometry.attributes.position)
    assert.ok(box.max.y-box.min.y>.4,'liftgate must extend below the backlight')
    assert.ok(bumper.matrixWorld.equals(fixed),'bumper moved with hatch')
  }
  if(id==='sonatahybrid'){
    assert.ok(root.getObjectByName('Recessed rear number plate mount').matrixWorld.equals(fixed))
    for(const side of ['Left','Right']){
      const lamp=root.getObjectByName(side+' tail lamp')
      for(const mesh of lamp.children){
        const mount=mesh.userData.door==='hatch'?lid.group.matrixWorld:fixed
        assert.ok(mesh.matrixWorld.equals(mount),side+' rear optics')
      }
    }
  }
  motion.restore()
  root.updateMatrixWorld(true)
  for(const {name,group} of parts)assert.ok(group.matrixWorld.equals(fixed),name+' did not reset')
})
