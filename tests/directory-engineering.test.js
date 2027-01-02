import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,PerspectiveCamera,Scene,Vector3} from 'three'
import {renderProfile} from '../src/renderQuality.js'
import {vehicles} from '../src/directory/vehicles.js'
import {links} from '../src/directory/links.js'
import {exterior} from '../src/directory/exterior.js'
import {chapters,directoryConfig,loadDirectoryCar} from '../src/directory/engineering.js'
import {variatorGeometry,secondaryAngle} from '../src/directory/transaxle.js'

const close=(a,b,tolerance=1e-6)=>assert.ok(Math.abs(a-b)<tolerance,a+' expected '+b)
const {PI}=Math

test('assembled shells meet the listed exterior datums without mirrors and have diagram sources',()=>{
  for(const [id,vehicle] of Object.entries(vehicles)){
    const config=directoryConfig(id),body=new Group()
    function part(name,system){
      const g=new Group()
      g.name=name
      // The QX drawing gives the roof panel height below its flexible aerial.
      const mast=id==='venue'&&name==='Flexible roof antenna'
      if(system==='body'&&!mast&&!/mirror/i.test(name))body.add(g)
      return g
    }
    exterior({id,part,vehicle,config,profile:{tier:'Low'}})
    const {min,max}=new Box3().setFromObject(body,true)
    close(min.x,config.front,.0005)
    close(max.x,config.rear,.0005)
    close(max.y,vehicle.height/1000,.0005)
    close(max.z,vehicle.width/2000,.0005)
    close(min.z,-vehicle.width/2000,.0005)
    assert.match(links[vehicle.name]?.url,/^https:\/\//,id)
  }
})

test('CVT pulleys change ratio without changing belt length or drifting on seek',()=>{
  const length=2*166+2*PI*62
  for(let i=0;i<=80;i++){
    const t=i/10
    const {a,b,span,angle}=variatorGeometry(t)
    assert.ok(Math.min(a,b)>46 && Math.max(a,b)<77)
    close(2*span+a*(PI-2*angle)+b*(PI+2*angle),length)
    const speed=(secondaryAngle(t+.001)-secondaryAngle(t-.001))/.002
    close(speed/(2*PI),a/b)
  }
})

test('the 53 installations preserve axle, wheel, bore, and bumper measurements',()=>{
  assert.equal(Object.keys(vehicles).length,53)
  const geometry=new Map()
  for(const [id,v] of Object.entries(vehicles)){
    const c=directoryConfig(id)
    const [width,ratio,rim]=v.tire.split(/[/R]/).map(Number)
    close(c.rear-c.front,v.length/1000)
    close(c.axis,v.wheelbase/2000)
    close(c.trackFront,v.frontTrack/2000)
    close(c.trackRear,v.rearTrack/2000)
    close(c.tire,(rim*12.7+width*ratio/100)/1000)
    close(c.running.width,width/1000)
    const {layout,bore,stroke}=c.motor
    close(Math.PI*bore**2*stroke*Number(layout[1])/4000,v.cc,3)
    const key=[c.axis,c.trackFront,c.trackRear,c.tire,c.length,c.height].join('/')
    if(!geometry.has(key))geometry.set(key,[])
    geometry.get(key).push(id)
  }
  // Shared axle geometry and envelope. Fascia overhangs are trim-specific.
  const shared=[...geometry.values()].filter(ids=>ids.length>1).map(ids=>ids.sort())
  assert.deepEqual(shared,[['brz','gr86']])
  assert.notDeepEqual(vehicles.brz.style,vehicles.gr86.style)
  for(const [id,mm] of [['brz',861],['outback',1021],['sportage',904]]){
    const c=directoryConfig(id)
    close(-c.front-c.axis,mm/1000)
  }
})

test('all directory cars restore their real wheel stations, animate engine and suspension and seek all nine shots',async t=>{
  const previous=globalThis.requestAnimationFrame
  globalThis.requestAnimationFrame=fn=>queueMicrotask(fn)
  t.after(()=>{if(previous)globalThis.requestAnimationFrame=previous
    else delete globalThis.requestAnimationFrame})
  const profile=renderProfile({dpr:1,cores:4,memory:4},'Low')
  for(const [id,v] of Object.entries(vehicles)){
    const parent=new Scene(),scene=new Group(),camera=new PerspectiveCamera(18,1.5)
    parent.add(scene)
    const renderer={domElement:{clientWidth:900,clientHeight:600},setDrawingBufferSize(){},setViewport(){},
      render(root,cam){
        assert.equal(root,parent)
        assert.ok([...cam.projectionMatrix.elements,...cam.position].every(Number.isFinite),id)
        root.updateMatrixWorld(true)
      }}
    const car=await loadDirectoryCar({renderer,profile,scene,camera,grid:{},shadow:{},progress(){}},id)
    const c=directoryConfig(id), all=scene.children,find=re=>all.find(g=>re.test(g.name))
    const orbit={yaw:44,pitch:20,zoom:1}
    function draw(engineTime=0,amount=0,mode='all',xray=false){
      car.draw({mode,amount,xray,engineTime},orbit)
      scene.updateMatrixWorld(true)
      assert.ok(all.some(g=>g.visible),id+' '+mode)
    }
    draw()
    assert.equal(all.filter(g=>/piston and rings/.test(g.name)).length,Number(c.motor.layout[1]),id)
    assert.equal(!!find(/Primary CVT/),c.motor.transmission==='cvt')
    assert.equal(!!find(/Rear torsion beam/),v.rearSuspension==='Torsion beam')
    assert.equal(!!find(/Front left CV half/),v.drive!=='RWD')
    assert.equal(!!find(/Rear left CV half/),v.drive!=='FWD'&&v.rearSuspension!=='Solid axle',id)
    assert.equal(!!find(/Rear propeller shaft/),v.drive!=='FWD')
    assert.equal(!!find(/lower ball joint/),id==='mustang')
    assert.equal(!!find(/integral link/),v.rearSuspension==='Integral-link',id)
    assert.equal(!!find(/lower link and control rod/),id==='rogue')
    assert.equal(!!find(/Direct Shift launch gear/),['corolla','corollahatch'].includes(id),id)
    if(id==='wrx'||id==='ascent'){
      assert.ok(find(/Top-mounted charge air intercooler/),id)
      assert.equal(!!find(/Centre differential and viscous coupling/),id==='wrx',id)
    }
    if(id==='brz'||id==='gr86'){
      assert.equal(c.motor.frontOutput,undefined)
      assert.ok(c.motor.origin[0]>-c.axis)
      assert.equal(c.motor.transmission,'manual')
    }
    if(id==='santafe')assert.equal(c.motor.transmission,'dct')
    const wheel=find(/^Rear left .*wheel and tire/)
    const hub=wheel.children[0]
    close(hub.position.x,c.axis)
    close(hub.position.z,c.trackRear)
    close(hub.position.y,c.tireRear)
    const crank=find(/crankshaft/).children[0]
    const slider=find(/^Cylinder 1 piston/).children[0].children[0]
    const start=slider.getWorldPosition(new Vector3())
    draw(.5,0,'engine',true)
    const moved=slider.getWorldPosition(new Vector3()).sub(start)
    if(id!=='rogue')close(moved.length()*1000,c.motor.stroke)
    else {
      // At either limit of the control shaft the rocker must deliver
      // approximately the specified stroke while shifting piston height.
      function range(second) {
        const positions=[]
        for(let i=0;i<180;i++){
          draw(second+i/180,0,'engine',true)
          positions.push(slider.position.y)
        }
        const top=Math.max(...positions)
        return {top,stroke:top-Math.min(...positions)}
      }
      const high=range(0),low=range(5)
      close(high.stroke,90.1,.1)
      close(low.stroke,88.9,.1)
      assert.ok(high.top-low.top>5)
      draw(.5,0,'engine',true)
    }
    if(c.motor.layout==='H4')close(Math.abs(moved.z)*1000,c.motor.stroke)
    close(crank.rotation.z,PI)
    for(const mode of new Set([...chapters,'wheels','brakes','frame','cooling','cab','headlights','taillights'])){
      draw(.2,1,mode,true)
    }
    draw(0,1)
    assert.ok(wheel.position.length()>.5)
    for(let chapter=0;chapter<chapters.length;chapter++) {
      car.renderFilm(chapter*10+5,orbit,.016)
      if(chapter===6) {
        assert.ok(Math.abs(hub.position.y-c.tire)>.001)
        const beam=find(/Rear torsion beam/)
        if(beam)assert.ok(Math.abs(beam.children[0].morphTargetInfluences[0])>.01)
      }
      scene.traverse(node=>assert.ok(node.matrixWorld.elements.every(Number.isFinite),id+' '+node.name))
    }
    draw()
    close(hub.position.y,c.tireRear)
    close(wheel.position.length(),0)
    close(slider.getWorldPosition(new Vector3()).distanceTo(start),0)
    const bounds=new Box3().setFromObject(scene)
    close(bounds.min.y,0,.001)
    car.dispose()
    assert.equal(scene.children.length,0)
  }
})


test('Lexus IS variants preserve distinct V8 and V6 layouts, staggered tires, and brakes',()=>{
  const ultimate=directoryConfig('is500'),sport=directoryConfig('is350')
  assert.equal(ultimate.motor.layout,'V8')
  assert.equal(sport.motor.layout,'V6')
  for(const c of [ultimate,sport]){
    assert.equal(c.drive,'rwd')
    assert.equal(c.motor.transmission,'automatic')
    assert.equal(c.motor.gears,8)
    assert.equal(c.motor.turbos,0)
    assert.equal(c.motor.dualInjection,true)
    assert.equal(c.running.frontSuspension,'wishbone')
    close(c.running.width,.235)
    close(c.running.widthRear,.265)
    close(c.tireRear,19*.0127+.265*.35)
  }
  assert.equal(ultimate.running.pistons,6)
  close(ultimate.running.rotor,.19)
  assert.equal(ultimate.running.tipStack,true)
  assert.equal(ultimate.running.tips,4)
  assert.equal(sport.running.tips,2)
  assert.notEqual(ultimate.front,sport.front)
})
