import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,Raycaster,Vector3} from 'three'
import {vehicles} from '../src/directory/vehicles.js'
import {directoryConfig} from '../src/directory/engineering.js'
import {exterior} from '../src/directory/exterior.js'
import {surfaces} from '../src/directory/elantraSections.js'

const id='elantra',config=directoryConfig(id),vehicle=vehicles[id]
const bounds=g=>new Box3().setFromObject(g,true)
const hit=(g,o,d)=>new Raycaster(new Vector3(...o),new Vector3(...d)).intersectObject(g,true)
const near=(a,b,e=.0001)=>assert.ok(Math.abs(a-b)<e,a+' vs '+b)

test('CN7 PE fascia returns, steep rear glass and door folds meet across cuts',()=>{
  const {fx,rx,nose,tail,side,cowl,screen,backlight,belt,sill,crease,valley,kick,width}=surfaces(config)
  for(const s of [-1,1]){
    for(const [x,face] of [[fx,nose],[rx,tail]])for(let i=0;i<=80;i++){
      const y=sill(x)+i*(belt(x)-sill(x))/80
      face(s,y).forEach((v,j)=>near(v,side(s,x,y)[j],1e-9))
    }
    screen(0,s).forEach((v,j)=>near(v,side(s,cowl,belt(cowl))[j],1e-9))
    backlight(0,s).forEach((v,j)=>near(v,side(s,rx,belt(rx))[j],1e-9))
  }
  near(nose(0,.284)[0],-2.255)
  near(tail(0,.492)[0],2.42)
  near(config.clearance,.135)
  near(valley(-.295),kick(-.295))
  for(const x of [-.12,.145,.37,.56]){
    assert.ok(crease(x)>valley(x)&&valley(x)>kick(x))
    assert.ok(width(x,crease(x))-width(x,valley(x))>.018)
  }
})

for(const tier of ['Low','Medium','High'])test(tier+' Elantra SE envelope, cloth bench, compound arches and lamp apertures',()=>{
  const parts=new Map(),body=new Group(),cab=new Group(),mirrors=new Group()
  exterior({id,config,vehicle,profile:{tier},part(name,system,offset){
    assert.ok(!parts.has(name),name)
    assert.ok(offset.every(Number.isFinite),name)
    const group=new Group()
    group.name=name
    parts.set(name,group)
    if(system==='cab')cab.add(group)
    else if(system==='body')(/ mirror$/.test(name)?mirrors:body).add(group)
    return group
  }})
  const get=name=>{
    const g=parts.get(name)
    assert.ok(g?.children.length,name)
    return g
  }
  const material=(name,mat)=>{
    const mesh=get(name).children.find(o=>o.material.name===mat)
    assert.ok(mesh,name+' / '+mat)
    return mesh
  }
  for(const g of parts.values()){
    for(const m of get(g.name).children){
      for(const attr of ['position','normal'])assert.ok(m.geometry.attributes[attr].array.every(Number.isFinite),g.name)
    }
  }
  const b=bounds(body),m=bounds(mirrors)
  near(b.min.x,config.front)
  near(b.max.x,config.rear)
  near(b.max.x-b.min.x,4.675)
  near(b.max.y,1.415)
  near(b.max.z-b.min.z,1.825)
  near(m.max.z-m.min.z,1.96)
  assert.ok(b.min.y>=config.clearance)
  const roof=material('Solid steel roof','Metallic pearl')
  for(const z of [-.32,0,.32])for(const x of [-.129,.206,.513,.755]){
    assert.ok(hit(roof,[x,2,z],[0,-1,0])[0]?.point.y>1.28)
  }
  const names=[...parts.keys()]
  assert.ok(!names.some(n=>/fog lamp|moonroof|sunroof|roof rail|hitch|Row 3/i.test(n)))
  for(const [row,count] of [[1,2],[2,3]]){
    assert.equal(names.filter(n=>n.startsWith('Row '+row+' seat')).length,count)
    for(let j=1;j<=count;j++)material('Row '+row+' seat '+j,'SE woven panels')
  }
  get('Full-width rear seatback frame and folding hinges')
  material('Console and selector','SE IVT leatherette')
  material('Steering wheel and tilt column','SE urethane wheel')
  material('Dashboard and climate controls','SE radio LCD strip')
  material('Upper grille and lower cooling intake','CN7 graphite grille facets')
  material('Rear badge and lettering','Chrome lettering')
  assert.ok(bounds(get('Circular fuel filler flap')).min.z>.86)
  for(const s of [-1,1]){
    const label=s>0?'Left':'Right'
    material(label+' headlamp','CN7 projector cups')
    material(label+' headlamp','CN7 LED blades')
    material(label+' C pillar and sail trim','Gloss black')
    material(label+' mirror','Mirror glass')
    material(label+' front door glass','Laminated glass')
    material(label+' rear door glass','Tinted safety glass')
    for(const [z,y,finish] of [[.508,.834,'Clear lens'],[.72,.822,'Clear lens'],
      [.73,.88,'Red bulb lens'],[0,.873,'Dark red garnish'],[.705,.476,'Red reflector']]){
      assert.equal(hit(body,[3,y,z*s],[-1,0,0])[0]?.object.material.name,finish,[y,z*s].join('/'))
    }
    for(const fore of [true,false]){
      const prefix=label+(fore?' front':' rear'),x=fore?-config.axis:config.axis
      const panels=[get(prefix+' door'),get(prefix+' formed arch lip'),get(prefix+(fore?' fender':' quarter panel'))]
      const [px,y]=surfaces(config).pulls[fore?0:1]
      const eye=[px,y,s*1.31],dir=[0,0,-s]
      assert.ok(hit(get(prefix+' handle'),eye,dir)[0].distance<hit(panels[0],eye,dir)[0].distance)
      for(let i=0;i<=60;i++){
        const a=Math.PI*i/60
        const o=[x+config.tire*Math.cos(a),config.tire*(1+Math.sin(a)),s*1.243]
        for(const g of panels)assert.equal(hit(g,o,dir).length,0,g.name+' covers tire')
      }
    }
  }
  for(const z of [-.58,-.54,-.285,0,.285,.54,.58])for(let j=0;j<=16;j++){
    const eye=[3,.58+.02625*j,z],ray=[-1,0,0]
    const skin=hit(body,eye,ray)[0],lining=hit(cab,eye,ray)[0]
    assert.ok(skin&&(!lining||skin.distance<lining.distance),'exposed trunk at '+eye)
  }
})
