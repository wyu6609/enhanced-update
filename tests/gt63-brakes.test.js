import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Color,Group,Vector3} from 'three'
import {collectionSystems} from '../src/cars/collectionSystems.js'
import {operatingFlow} from '../src/cars/operatingFlow.js'

const near=(a,b,label,tolerance=.00005)=>assert.ok(Math.abs(a-b)<tolerance,label+' '+a+' vs '+b)

// Restrict a caliper triangle to the two disc planes. Checking vertices
// alone misses a bridging pin or web crossing the entire friction ring.
function clip(poly,face,half){
  const result=[]
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length]
    const da=a.z*face-half,db=b.z*face-half
    if(da<=0)result.push(a)
    if((da>0)!==(db>0))result.push(a.clone().lerp(b,da/(da-db)))
  }
  return result
}

function checkClamp(mesh,hub,radius,half,label){
  const {index,attributes:{position,color}}=mesh.geometry
  const yellow=new Color(0xf6b819)
  let painted=0
  const points=Array.from({length:position.count},(_,i)=>{
    const p=new Vector3().fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld).sub(hub)
    const tint=new Color().fromBufferAttribute(color,i)
    if(Math.abs(tint.r-yellow.r)+Math.abs(tint.g-yellow.g)+Math.abs(tint.b-yellow.b)<.001){
      painted++
      assert.ok(p.x>0,label+' caliper must trail the axle')
    }
    assert.ok(Math.hypot(p.x,p.y)<.237,label+' caliper touches the 238 mm barrel')
    return p
  })
  assert.ok(painted>0,label+' missing yellow casting')
  for(let i=0;i<index.count;i+=3){
    const tri=[points[index.getX(i)],points[index.getX(i+1)],points[index.getX(i+2)]]
    const cut=clip(clip(tri,1,half),-1,half)
    for(let k=0;k<cut.length;k++){
      const a=cut[k],b=cut[(k+1)%cut.length],x=b.x-a.x,y=b.y-a.y
      const t=Math.min(1,Math.max(0,-(a.x*x+a.y*y)/(x*x+y*y||1)))
      assert.ok(Math.hypot(a.x+t*x,a.y+t*y)>radius,label+' bridge cuts into the rotor')
    }
  }
}

for(const tier of ['Low','High'])test('GT 63 S calipers clear rotating discs and pads clamp both faces on '+tier,()=>{
  const root=new Group(),parts=[]
  function part(name,system){
    const group=new Group()
    group.name=name
    root.add(group)
    parts.push({group,name,system})
    return group
  }
  const animate=collectionSystems('gt63').chassis({part,profile:{tier}})
  root.updateMatrixWorld(true)
  const pads=parts.filter(p=>p.group.userData.padCentre!=null)
  assert.equal(pads.length,4)
  const flow=operatingFlow(root,pads.map(p=>({...p,meshes:[{mesh:p.group.children[0]}]})))
  flow.show({key:'brake',time:1},'brakes',false)
  animate(.17,0)
  for(const front of [true,false])for(const side of [1,-1]){
    const label=(front?'Front ':'Rear ')+(side===1?'left ':'right ')
    const find=suffix=>{
      const g=root.getObjectByName(label+suffix)
      assert.ok(g,label+suffix)
      return g.children[0]
    }
    const rotor=find('ventilated rotor'),hub=rotor.position
    const cal=find((front?6:1)+'-piston brake caliper')
    const pad=find('brake pads and backing plates')
    const half=front?.018:.013,radius=front?.195:.180
    assert.ok(rotor.quaternion.w!==1 && find('hub flange and wheel studs').quaternion.w!==1)
    assert.equal(cal.quaternion.w,1)
    assert.equal(pad.quaternion.w,1)
    checkClamp(cal,hub,radius,half,label)
    near(pad.parent.userData.padCentre,hub.z,label+' pad centre')
    assert.equal(pad.morphTargetInfluences[0],1)
    const faces=[new Box3(),new Box3()]
    const p=new Vector3(),g=pad.geometry
    for(let i=0;i<g.attributes.position.count;i++){
      p.fromBufferAttribute(g.attributes.position,i).applyMatrix4(pad.matrixWorld).sub(hub)
      const face=p.z>0?1:0
      near(g.morphAttributes.position[0].getZ(i),face?-.0005:.0005,label+' piston travel')
      p.z=Math.abs(p.z)
      faces[face].expandByPoint(p)
    }
    for(const {min,max} of faces){
      assert.ok(min.x>0,label+' pad must trail the axle')
      near(min.z,half+.0005,label+' running clearance')
      near(max.z-min.z,front?.017:.018,label+' pad thickness',.0005)
      near(max.y-min.y,front?.189:.146,label+' pad width',.001)
      near(max.x-min.x,front?.093:.059,label+' pad height',.001)
    }
  }
  flow.dispose()
})
