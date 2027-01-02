import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,PerspectiveCamera,Quaternion,Scene,Vector3} from 'three'
import {renderProfile} from '../src/renderQuality.js'
import {createGlassFade} from '../src/animation/transparency.js'

const bounds=g=>new Box3().setFromObject(g,true)
const center=g=>bounds(g).getCenter(new Vector3())

async function fixture(t,id){
  const prev=globalThis.requestAnimationFrame
  globalThis.requestAnimationFrame=fn=>queueMicrotask(fn)
  t.after(()=>{
    if(prev)globalThis.requestAnimationFrame=prev
    else delete globalThis.requestAnimationFrame
  })
  const {loadCar}=await import('../src/'+id+'.js')
  const world=new Scene(),scene=new Group(),camera=new PerspectiveCamera(18,1.5)
  world.add(scene)
  const renderer={domElement:{clientWidth:810,clientHeight:540},setDrawingBufferSize(){},clear(){},setViewport(){},
    render(){world.updateMatrixWorld();camera.updateMatrixWorld()}}
  const car=await loadCar({scene,camera,renderer,grid:{},shadow:{},progress(){},glassFade:createGlassFade(),
    profile:renderProfile({dpr:1,cores:4,memory:4},'Low')})
  t.after(()=>car.dispose())
  const find=re=>scene.children.filter(g=>g.visible&&re.test(g.name))
  const get=re=>{
    const [g]=find(re)
    assert.ok(g,id+' missing '+re)
    return g
  }
  function draw(mode,amount=0,engineTime=0){
    car.draw({mode,amount,engineTime},{yaw:39,pitch:23,zoom:1})
    world.updateMatrixWorld(true)
    for(const g of find(/./)){
      const box=bounds(g)
      assert.ok([...box.min.toArray(),...box.max.toArray()].every(Number.isFinite),g.name)
    }
  }
  function checkMotion(mode,pattern){
    draw(mode)
    const mesh=get(pattern).getObjectByProperty('isMesh',true)
    const angle=()=>mesh.getWorldQuaternion(new Quaternion())
    const home=angle()
    draw(mode,.76,.127)
    assert.ok(angle().angleTo(home)>.01,id+' stationary '+pattern)
    draw(mode)
    assert.ok(angle().angleTo(home)<1e-6,id+' failed to rewind '+pattern)
  }
  return {draw,find,get,checkMotion}
}

for(const id of ['seal','u9']){
  test(id+' separates drive units and retains output motion on reverse seek',async t=>{
    const {draw,get,find,checkMotion}=await fixture(t,id)
    draw('battery')
    const tray=get(/Blade battery structural tray/),lid=get(/kWh battery cover/)
    const rest=center(lid).y-center(tray).y
    assert.ok(get(/Battery disconnect/)&&get(/management board/))
    if(id==='seal'){
      const banks=find(/LFP blades/)
      // Count distinct end planes along the bottom of each actual blade
      // rather than trusting the number in the group name.
      const blades=banks.reduce((n,g)=>{
        const p=g.children[0].geometry.attributes.position
        const z=new Set(),base=bounds(g).min.y
        for(let i=0;i<p.count;i++)if(Math.abs(p.getY(i)-base)<1e-6)z.add(p.getZ(i))
        return n+z.size/2
      },0)
      assert.equal(blades,172)
    }else{
      assert.equal(find(/Blade sample/).length,4)
      assert.ok(center(get(/Upper direct cooling/)).y>center(get(/Lower cooling/)).y)
    }
    draw('battery',1)
    assert.ok(center(lid).y-center(tray).y>rest+.5)
    for(const view of ['frontUnit','rearUnit']){
      draw(view)
      const sign=view==='frontUnit'?-1:1,n=id==='seal'?1:2
      const rotors=find(/motor rotor$/)
      assert.equal(rotors.length,n)
      assert.equal(find(/countershaft/).length,n)
      assert.equal(find(/differential$/).length,id==='seal'?1:0)
      assert.equal(find(/8-in-1 onboard/).length,id==='seal'&&sign===1?1:0)
      for(const g of rotors)assert.equal(Math.sign(center(g).x),sign)
      checkMotion(view,/motor rotor$/)
      checkMotion(view,/countershaft/)
    }
  })
}

for(const id of ['g90','rs7r']){
  test(id+' locates its electrification relative to the powertrain',async t=>{
    const {draw,get,find,checkMotion}=await fixture(t,id)
    draw('battery')
    const box=get(/battery enclosure/i)
    assert.ok(get(/management board/))
    if(id==='g90'){
      assert.equal(find(/cell module .*double/).length,2)
      assert.equal(find(/cell module .*single/).length,1)
      assert.ok(bounds(box).max.y<.315)
    }else assert.ok(center(box).x>1.6)
    draw('gearbox')
    assert.equal(find(/^Planetary gearset/).length,4)
    if(id==='g90'){
      assert.ok(get(/Engine disconnect/))
      assert.equal(find(/torque converter/i).length,0)
    }
    draw('hybrid')
    if(id==='rs7r'){
      assert.ok(get(/Ribbed starter belt/))
      assert.ok(center(get(/starter-generator rotor/i)).x<-1.8)
    }
    checkMotion('hybrid',/motor rotor|starter-generator rotor/i)
  })
}

for(const [id,count] of [['nx350h',70],['ls500h',84]]){
  test(id+' has the intended battery and hybrid transmission',async t=>{
    const {draw,get,find,checkMotion}=await fixture(t,id)
    draw('battery')
    const stacks=find(/Cell stack .*Li-ion cells/)
    assert.equal(stacks.reduce((n,g)=>n+Number(g.name.match(/(\d+) Li-ion/)[1]),0),count)
    if(id==='nx350h')assert.ok(center(get(/cooling blower/)).z<0)
    else assert.equal(find(/rear seatback cooling intake/).length,2)
    draw('gearbox')
    if(id==='nx350h'){
      assert.ok(get(/P810 input damper/))
      draw('drive')
      assert.equal(find(/propeller shaft/i).length,0)
      checkMotion('drive',/Q610 countershaft/)
    }else{
      assert.equal(find(/friction stack/).length,4)
      assert.ok(get(/F1 one-way/) && get(/L310F torsional/))
      checkMotion('gearbox',/output shaft and flange/)
    }
  })
}

test('Sonata keeps the integrated 12 V unit separate from its nine traction modules',async t=>{
  const {draw,get,find}=await fixture(t,'sonatahybrid')
  draw('battery')
  const modules=find(/^Hybrid battery module/)
  assert.equal(modules.length,9)
  for(const g of modules)assert.ok(bounds(get(/^270 V lithium battery tray/)).containsBox(bounds(g)))
  assert.ok(get(/Integrated 12 V/)&&get(/pre-charge relay/) && get(/blower and duct/))
  draw('hybrid')
  assert.ok(get(/HPCU switching/))
})
