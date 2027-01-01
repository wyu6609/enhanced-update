import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,PerspectiveCamera,Scene,Vector3} from 'three'
import {renderProfile} from '../src/renderQuality.js'
import {createJuniperAnnotations} from '../src/animation/tourAnnotations.js'
import {localizedPart} from '../src/partText.js'

const markers=()=>({
  clientWidth:390,clientHeight:440,dataset:{language:'en'},
  children:Array.from({length:3},()=>({
    style:{},firstElementChild:{style:{}},lastElementChild:{style:{}},
  })),
})
const labels=m=>m.children.filter(t=>!t.hidden).map(t=>t.lastElementChild.textContent)
const xy=tag=>tag.style.transform.match(/[-+e\d.]+(?=px)/g).map(Number)

async function film(t,id){
  const {loadCar}=await import('../src/'+id+'.js')
  const scene=new Group(),world=new Scene(),camera=new PerspectiveCamera(18)
  world.add(scene)
  const layer=markers(),orbit={yaw:0,pitch:0,zoom:1}
  const renderer={
    domElement:layer,setDrawingBufferSize(){},setViewport(){},
    render(){world.updateMatrixWorld();camera.updateMatrixWorld()},
  }
  const previous=globalThis.requestAnimationFrame
  globalThis.requestAnimationFrame=queueMicrotask
  t.after(()=>{globalThis.requestAnimationFrame=previous})
  const profile=renderProfile({dpr:1,cores:4,memory:4},'Low')
  const car=await loadCar({scene,camera,renderer,profile,progress(){},grid:{},shadow:{}})
  t.after(()=>car.dispose())
  const paint=(time,fade)=>car.renderFilm(time,orbit,0,layer,null,true,fade)
  return {paint,layer,scene,camera}
}

test('GR Corolla callouts follow the moving piston, switch languages and clear on chapter changes',async t=>{
  const {paint,layer,scene,camera}=await film(t,'grcorolla')
  paint(0)
  assert.deepEqual(labels(layer),[])
  paint(6)
  assert.deepEqual(labels(layer),['Engine','Rear axle'])
  paint(0,0)
  assert.deepEqual(labels(layer),['Wheel'])
  for(const time of [14,34,66]){
    paint(time,0)
    assert.deepEqual(labels(layer),['Wheel'])
    scene.traverseVisible(node=>{
      if(node.isMesh)assert.ok(!node.material.uniforms?.fade,'Unexpected X-ray on '+node.name)
    })
  }
  const piston=scene.getObjectByName('Cylinder 1 piston and rings').getObjectByProperty('isMesh',true)
  const points=[]
  for(const time of [14,14.25,14.5]){
    paint(time)
    assert.deepEqual(labels(layer),['Piston','Crankshaft'])
    const projected=piston.geometry.boundingBox.getCenter(new Vector3()).applyMatrix4(piston.matrixWorld).project(camera)
    const [x,y]=xy(layer.children[0])
    assert.ok(Math.abs(x-(1+projected.x)*layer.clientWidth/2)<1e-5)
    assert.ok(Math.abs(y-(1-projected.y)*layer.clientHeight/2)<1e-5)
    points.push(y)
  }
  assert.ok(Math.max(...points)-Math.min(...points)>1)
  for(const language of ['cmn','zh','hi','bn-BD']){
    layer.dataset.language=language
    paint(14)
    assert.ok(labels(layer).every(text=>text && !/[a-z]/i.test(text)))
  }
  layer.dataset.language='en'
  layer.clientWidth=844
  layer.clientHeight=196
  paint(34)
  assert.deepEqual(labels(layer),['Turbocharger'])
  layer.clientWidth=403
  layer.clientHeight=104
  paint(14)
  assert.deepEqual(labels(layer),['Piston'])
  const [dotX,dotY]=xy(layer.children[0])
  const [offsetX,offsetY]=xy(layer.children[0].lastElementChild)
  assert.ok(dotY+offsetY>=35 && dotY+offsetY<=layer.clientHeight-14)
  assert.ok(dotX+offsetX>=0 && dotX+offsetX+105<=layer.clientWidth)
})

test('Juniper updates a batched part anchor before rendering and hides it outside the camera',()=>{
  const camera=new PerspectiveCamera(45,1),layer=markers(),node=new Group()
  const annotate=createJuniperAnnotations(new Map([['fl_caliper',{node}]]))
  node.position.set(0,0,-5)
  annotate(layer,'cut',camera,140,true)
  assert.deepEqual(labels(layer),['Caliper'])
  assert.deepEqual(xy(layer.children[0]),[195,220])
  camera.position.x=1
  annotate(layer,'cut',camera,140,true)
  assert.ok(xy(layer.children[0])[0]<195)
  node.position.z=1
  annotate(layer,'cut',camera,140,true)
  assert.deepEqual(labels(layer),[])
})

test('Juniper moves the pointer from front to rear dampers and from socket to converter',()=>{
  const camera=new PerspectiveCamera(45,1),layer=markers()
  const annotate=createJuniperAnnotations(new Map(['fl_damper','rl_damper','inlet','pcs'].map((key,i)=>{
    const node=new Group()
    node.position.set(i%2?1:-1,0,-5)
    return [key,{node}]
  })))
  for(const [t,mode,label,right] of [[28,'suspension','Damper',false],[32,'suspension','Damper',true],
    [58,'charging','Charge port',false],[66,'charging','Converter',true]]){
    layer.style={opacity:'1'}
    annotate(layer,mode,camera,t,true)
    assert.deepEqual(labels(layer),[label])
    assert.equal(xy(layer.children[0])[0]>195,right)
  }
  annotate(layer,'charging',camera,61,true)
  assert.equal(layer.style.opacity,'0')
})

for(const id of ['model3','cybertruck','taycanct'])test(id+' localizes selectable parts and shows callouts for every film chapter',async t=>{
  const {paint,layer,scene}=await film(t,id)
  const overview=['Battery','Rear motor']
  const chapters=[overview,['Battery'],['Front motor','Rear motor'],['Reduction gears'],['Half shaft'],
    [id==='model3'?'Damper':'Air spring'],['Caliper'],['Charge port'],overview]
  for(const lang of ['en','cmn','zh','hi','bn-BD']){
    layer.dataset.language=lang
    for(const {name} of scene.children){
      if(!name||lang==='en')continue
      assert.notEqual(localizedPart(name,lang),name,id+' '+lang+' '+name)
    }
    for(const [index,expected] of chapters.entries()){
      paint(index*10+5)
      assert.deepEqual(labels(layer),expected.map(label=>localizedPart(label,lang)))
      if(lang!=='en')assert.ok(labels(layer).every(label=>!/[a-z]/i.test(label)))
    }
    paint(0,0)
    assert.deepEqual(labels(layer),[localizedPart('Wheel',lang)])
  }
})
