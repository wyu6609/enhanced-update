import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,Matrix4,Raycaster,Vector3} from 'three'
import {createPanelMotion} from '../src/cars/panelMotion.js'

function installedParts(body){
  const parts=[]
  body.install((name,system)=>{
    const group=new Group()
    group.name=name
    parts.push({name,system,group})
    return group
  })
  for(const part of parts)part.bounds=new Box3().setFromObject(part.group)
  return parts
}

const vertical=new Vector3(0,1,0),lateral=new Vector3(0,0,1)
function rotation(panel,axis,fraction){
  const {doorHinge:p,doorAngle}=panel.userData
  assert.ok(p?.isVector3&&Math.abs(doorAngle)>.5,panel.name+' needs a hinge and opening angle')
  return new Matrix4().makeTranslation(p)
    .multiply(new Matrix4().makeRotationAxis(axis,doorAngle*fraction))
    .multiply(new Matrix4().makeTranslation(-p.x,-p.y,-p.z))
}

function checkPose(group,expected=new Matrix4()){
  group.updateMatrixWorld(true)
  assert.ok(group.matrixWorld.elements.every((v,i)=>Math.abs(v-expected.elements[i])<1e-7),
    group.name+' is off its expected hinge path')
}

// The donor may bake the mirror into the door skin. Locate its outer
// corner geometrically so that both imported and procedural mirrors count.
function mirrorCorner(door,side){
  let point,mesh
  const v=new Vector3()
  door.traverse(node=>{
    if(!node.isMesh)return
    const pos=node.geometry.attributes.position
    for(let i=0;i<pos.count;i++){
      v.fromBufferAttribute(pos,i).applyMatrix4(node.matrixWorld)
      if(v.y>.9&&v.x<0&&v.z*side>(point?point.z*side:.93)){
        point=v.clone()
        mesh=node
      }
    }
  })
  assert.ok(point,door.name+' must carry its outside mirror')
  const local=mesh.worldToLocal(point.clone())
  return transform=>{
    const actual=mesh.localToWorld(local.clone())
    assert.ok(actual.distanceTo(point.clone().applyMatrix4(transform))<1e-6,door.name+' mirror detached')
  }
}

for(const id of ['r34','r35'])test(id+' body panels track manual and film scrubs without drift',async t=>{
  const {prepareBody}=await import('../src/'+id+'.js')
  const body=await prepareBody()
  t.after(()=>body.dispose())
  const parts=installedParts(body)
  const group=name=>{
    const part=parts.find(p=>p.name===name)
    assert.ok(part&&!part.bounds.isEmpty(),'Missing '+name)
    return part.group
  }
  const motion=createPanelMotion(parts,id)
  const lid=group('Trunk lid'),hood=group('Hood'),wing=group('Rear wing')
  const sides=['Left','Right'].map((side,i)=>{
    const door=group(side+' front door'),sign=i?-1:1
    return {door,sign,mirror:mirrorCorner(door,sign),
      pane:group(side+' front door glass'),quarter:group(side+' quarter glass')}
  })

  const roof=group('Roof and quarter panels')
  const seals=roof.getObjectByName('Coupe sill finishers and aperture seals')
  if(id==='r34')assert.ok(seals,'Sill seals should stay on the body')

  function check(front=0,hatch=0,bonnet=0){
    for(const {door,sign,mirror,pane,quarter} of sides){
      const swing=rotation(door,vertical,-sign*front)
      checkPose(door,swing)
      mirror(swing)
      if(id==='r35'&&front>=.12)swing.elements[13]-=.012
      checkPose(pane,swing)
      checkPose(quarter)
    }
    const lift=rotation(lid,lateral,hatch)
    checkPose(lid,lift)
    checkPose(wing,lift)
    checkPose(hood,rotation(hood,lateral,bonnet))
    checkPose(group('Rear glass'))
    checkPose(roof)
    if(seals)checkPose(seals)
  }

  motion.set({front:1,hatch:1,hood:1})
  check(1,1,1)
  assert.ok(lid.rotation.z>0&&hood.rotation.z<0,'Lid and hood must lift')
  for(const {door,sign} of sides)assert.ok(door.rotation.y*sign<0,'Door must swing out')
  // A downward ray from inside the open luggage compartment must hit the
  // raised carpet, not the spare wheel, underbody or empty space.
  for(const z of [-.24,0,.24]){
    const ray=new Raycaster(new Vector3(1.94,.84,z),new Vector3(0,-1,0))
    const [hit]=ray.intersectObjects(parts.map(p=>p.group),true)
    const floor=id==='r34'?.514:.591
    assert.ok(hit&&Math.abs(hit.point.y-floor)<.025,'Uncovered luggage floor at z='+z)
  }
  motion.set({front:.25,hatch:.62,hood:.37})
  check(.25,.62,.37)
  motion.set({hood:1})
  check(0,0,1)
  for(const time of [3,9,4,0,3]){
    motion.apply(time)
    check(time===3||time===4?1:0)
  }
  motion.restore()
  check()
})
