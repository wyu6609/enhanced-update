import assert from 'node:assert/strict'
import test from 'node:test'
import {Box3,Group,Raycaster,Vector3} from 'three'
import {bodyFinish} from '../src/paint.js'
import {vehicles} from '../src/directory/vehicles.js'
import {directoryConfig} from '../src/directory/engineering.js'
import {corollaExterior} from '../src/directory/corollaImported.js'
import {createPanelMotion} from '../src/cars/panelMotion.js'
import {exterior} from '../src/directory/exterior.js'
import {performanceChassis} from '../src/cars/performanceChassis.js'

const bounds=group=>new Box3().setFromObject(group,true)
const near=(v,x)=>assert.ok(Math.abs(v-x)<.0005,'expected '+x+', got '+v)
const ray=(x,y,z)=>new Raycaster(new Vector3(x,y,z),new Vector3(-Math.sign(x),0,0))
const finish=(part,name)=>{
  const target=part.children.filter(m=>m.material.name===name)
  assert.equal(target.length,1,part.name+' '+name)
  return target[0]
}

// One lens grid must run continuously from the inner point to the
// outer return. A second disconnected piece in the same batch also fails.
function continuousLens(part,name){
  const g=finish(part,name).geometry
  const links=Array.from({length:g.attributes.position.count},()=>[])
  for(let i=0;i<g.index.count;i+=3){
    const [a,b,c]=g.index.array.subarray(i,i+3)
    links[a].push(b,c)
    links[b].push(a,c)
    links[c].push(a,b)
  }
  const seen=new Set([0])
  for(const i of seen)for(const j of links[i])seen.add(j)
  assert.equal(seen.size,links.length,part.name+' detached lens')
  const box=bounds(finish(part,name))
  assert.ok(box.max.x-box.min.x>.21,part.name+' lacks side return')
  assert.ok(box.max.z-box.min.z>.32,part.name+' lacks inner blade')
  assert.ok(box.max.y-box.min.y>.15,part.name+' lacks lower hook')
}

for(const id of ['corolla','corollahatch'])for(const tier of ['Low','Medium','High']){
  test(id+' '+tier+' E210 shell, linked lamps and trim-specific openings',()=>{
    const hatch=id==='corollahatch',root=new Group(),config=directoryConfig(id)
    const part=(name,system,offset)=>{
      const g=new Group()
      g.name=name
      g.userData={system,offset}
      root.add(g)
      return g
    }
    const get=name=>{
      const list=root.children.filter(o=>o.name===name)
      assert.equal(list.length,1,name)
      return list[0]
    }
    const args={id,vehicle:vehicles[id],config,part,profile:{tier}}
    exterior(args)
    performanceChassis(args)(0,0,'all')
    root.updateMatrixWorld(true)
    const body=root.children.filter(o=>o.userData.system==='body')
    const shell=new Box3()
    for(const g of body){
      if(!g.name.includes('mirror'))shell.union(bounds(g))
      assert.ok(g.userData.offset.every(Number.isFinite),g.name)
      for(const child of g.children){
        for(const attr of ['position','normal'])assert.ok(child.geometry.attributes[attr].array.every(Number.isFinite),g.name)
      }
    }
    near(shell.min.x,config.front)
    near(shell.max.x,config.rear)
    near(shell.max.y,config.height)
    near(shell.max.z-shell.min.z,config.width)
    assert.equal(config.running.rim,hatch?16:18)
    assert.equal(config.running.spokes,id==='corolla'?8:12)
    assert.equal(config.running.tips,1)
    assert.ok(bounds(get('Exhaust outlet trim')).max.x<config.rear-.08)
    for(const side of ['Left','Right']){
      continuousLens(get(side+' headlamp'),'Headlamp lens')
      continuousLens(get(side+' tail lamp'),'Tail lamp lens')
    }
    const bumper=get('Front bumper cover'),grille=get('Upper grille and lower cooling intake')
    finish(grille,hatch?'SE grille lattice':'LE grille slats')
    for(const z of [-.33,0,.33]){
      const trace=ray(-3,.406,z)
      assert.equal(trace.intersectObject(bumper).length,0,'paint spans intake')
      const opening=trace.intersectObject(finish(grille,'Intake shadow'))[0]
      assert.ok(opening.point.x>config.front+.06,'no return depth')
    }
    const platePart=get(hatch?'Rear bumper and diffuser':'Trunk outer panel')
    const plate=bounds(finish(platePart,hatch?'Liftgate plate recess':'Trunk plate recess'))
    const mid=(plate.min.y+plate.max.y)/2
    assert.ok(hatch?mid<.47:mid>.61)
    // Read the pocket in the actual face, independent of the plate mesh.
    const material=finish(platePart,hatch?'Black chrome':'Metallic pearl')
    const read=z=>ray(3,mid,z).intersectObject(material)[0].point.x
    assert.ok(read(.335)-read(0)>.028,'flat plate well')
    const backlight=bounds(get('Rear glass'))
    if(hatch){
      assert.equal(root.getObjectByName('Trunk lid'),undefined)
      const gate=bounds(get('Liftgate lower panel'))
      assert.ok(Math.abs(backlight.max.x-gate.max.x)<.135,'sedan shelf behind hatch glass')
      assert.ok(backlight.max.x-backlight.min.x<.65)
      assert.ok(bounds(get('Rear wiper')).intersectsBox(backlight))
      assert.ok(bounds(get('Liftgate roof extension and stop light')).intersectsBox(backlight))
    }else{
      assert.ok(bounds(get('Trunk lid')).max.x-backlight.max.x>.45)
      assert.equal(root.getObjectByName('Rear wiper'),undefined)
      assert.equal(root.getObjectByName('Liftgate roof extension and stop light'),undefined)
      for(const y of [.235,.292,.317,.363]){
        assert.equal(ray(3,y,0).intersectObject(get('Rear bumper and diffuser'))[0].object.material.name,'Black chrome')
      }
    }
    const color=0xe41248
    bodyFinish(root,id).apply(color)
    for(const part of body)for(const m of part.children){
      assert.equal(m.material.color.getHex()===color,m.material.name==='Metallic pearl',part.name)
    }
    root.traverse(m=>{
      if(m.isMesh){
        m.geometry.dispose()
        m.material.dispose()
      }
    })
  })
}

test('2020 SE imported sedan carries four windows, both mirrors and the trunk on their hinges',async()=>{
  const id='corolla',vehicle=vehicles[id],config=directoryConfig(id),parts=[]
  await corollaExterior({vehicle,config,part(name,system,offset){
    const group=new Group()
    group.name=name
    parts.push({name,group,system,offset})
    return group
  }})
  for(const item of parts){
    item.bounds=bounds(item.group)
    assert.ok(!item.bounds.isEmpty(),item.name)
    assert.ok(item.offset.every(Number.isFinite),item.name)
  }
  const get=name=>parts.find(p=>p.name===name).group
  const panels=createPanelMotion(parts,id)
  for(const amount of [0,.25,.5,1,0]){
    panels.set({front:amount,rear:amount,hood:amount,hatch:amount})
    for(const side of ['Driver','Passenger'])for(const row of ['front','rear']){
      const door=get(side+' '+row+' door')
      const glass=get(door.name+' glass')
      assert.ok(glass.children.some(m=>m.material.transparent))
      assert.equal(door.quaternion.w===1,!amount)
      assert.ok(door.matrix.equals(glass.matrix))
      if(row==='front')assert.ok(door.matrix.equals(get(side+' side mirror').matrix))
    }
    for(const key of ['Trunk lid','Hood'])assert.equal(get(key).quaternion.w===1,!amount)
    for(const key of ['Laminated windshield','Rear windshield'])assert.equal(get(key).quaternion.w,1)
  }
})
