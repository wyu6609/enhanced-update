import assert from 'node:assert/strict'
import * as T from 'three'

globalThis.self=globalThis
globalThis.requestAnimationFrame=fn=>setTimeout(fn,0)

// Sample the interior face of each door, clear of the seats, jambs and wheel arch.
// Limit ray depth to the trim layer so the outer skin cannot pass for a door card.
const openings={
  bronco2:{front:[-.25,.36]},
  broncosport:{front:[-.4,.02],rear:[.51,.85]}
}

for(const [id,spans] of Object.entries(openings)){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1.6,.01,100)
  const {loadCar}=await import('../src/'+id+'.js')
  const car=await loadCar({scene,camera,profile:{},progress(){},glassFade:{value:0},
    shadow:new T.Group(),grid:new T.Group(),preview:()=>false})
  const draw=doors=>{
    car.draw({mode:'all',amount:0,doors,engineTime:0},{yaw:50,pitch:12,zoom:1})
    scene.updateMatrixWorld(true)
  }
  draw({})
  // A dark insert or headrest on a shared seat material used to appear
  // through the glass. Verify the full seat height and both rows.
  for(const name of ['Driver seat','Passenger seat','Rear seat assembly']){
    const group=scene.children.find(g=>g.name.startsWith(name))
    const padded=group.children.filter(m=>m.material.name==='Bronco beige leather')
    assert.ok(padded.length>=2,id+' missing seat trim '+name)
    const bounds=new T.Box3()
    for(const mesh of padded){
      assert.equal(mesh.material.color.getHex(),0xd1ad83)
      assert.equal(mesh.material.vertexColors,false)
      bounds.expandByObject(mesh,true)
    }
    assert.ok(bounds.max.y>1.59&&bounds.min.y<.86,id+' cushion or headrest missing '+name)
    if(name==='Rear seat assembly')assert.ok(bounds.min.z<-.45&&bounds.max.z>.45)
  }
  for(const door of scene.children.filter(g=>g.userData.door)){
    assert.ok(door.children.some(m=>m.material.name==='Bronco beige leather'),id+' '+door.name+' missing beige lining')
  }
  // Probe the shell without the wheels. A tire can hide an opening
  // at one angle which reappears as soon as the camera is lowered.
  const axle=id==='bronco2'?1.27508:1.47447
  const shell=scene.getObjectByName('Body shell')
  const liners=shell.children.filter(m=>m.material.color?.getHex()===0x14171b)
  assert.ok(liners.length)
  for(const side of [-1,1])for(const end of [-1,1]){
    for(let i=-10;i<=10;i++)for(const y of [.345,.39,.411,.45,.49]){
      if(y<.407&&Math.abs(i)<8)continue // axle and wishbone openings
      const x=end*axle+i*.047
      const ray=new T.Raycaster(new T.Vector3(x,y,side*1.1),new T.Vector3(0,.045,-side).normalize(),0,.54)
      assert.ok(ray.intersectObjects(liners).length,id+' open wheelhouse '+x+','+y)
    }
  }
  const armor=scene.children.filter(g=>/sump guard|bash plate|deflector and bash|transfer shield/.test(g.name))
  for(let i=0;i<42;i++)for(const z of [-.274,0,.274]){
    const x=-axle-.52+i*.023
    const ray=new T.Raycaster(new T.Vector3(x,0,z),new T.Vector3(.03,1,0).normalize(),0,.37)
    assert.ok(ray.intersectObjects(armor,true).length,id+' open seam under motor '+x+','+z)
  }
  const probes=[]
  for(const [key,[start,end]] of Object.entries(spans))for(const side of [-1,1]){
    const door=scene.children.find(g=>g.userData.door===key&&g.userData.doorSide===side)
    assert.ok(door,id+' missing '+key+' door on side '+side)
    for(let i=0;i<=8;i++)for(let j=0;j<=7;j++){
      const origin=new T.Vector3(T.MathUtils.lerp(start,end,i/8),.765+.38*j/7,side*.675)
      const ray=new T.Raycaster(origin,new T.Vector3(0,0,side),0,.125)
      const label=id+' '+door.name+' at grid '+i+','+j
      probes.push({door,ray,label})
    }
  }
  for(const open of [false,true,false]){
    draw({front:Number(open),rear:Number(open)})
    const meshes=[]
    scene.traverseVisible(m=>{if(m.isMesh)meshes.push(m)})
    for(const probe of probes){
      const {door,ray,label}=probe
      const hit=ray.intersectObjects(meshes,false)[0]
      if(open){
        assert.ok(!hit,label+' blocked by '+hit?.object.parent.name)
        // The card must still be present at the hinge-transformed location.
        const moved=new T.Raycaster(ray.ray.origin.clone().applyMatrix4(door.matrixWorld),
          ray.ray.direction.clone().transformDirection(door.matrixWorld),0,ray.far)
        const card=moved.intersectObject(door,true)[0]
        assert.ok(card&&Math.abs(card.distance-probe.depth)<1e-5,label+' lost its liner on opening')
      }else{
        assert.ok(hit?.object.parent===door,label+' liner belongs to '+hit?.object.parent.name)
        probe.depth??=hit.distance
        assert.ok(Math.abs(hit.distance-probe.depth)<1e-5,label+' did not return flush')
      }
    }
  }
  console.log(id,probes.length,'liner samples passed closed, open and closed again')
  car.dispose()
}
