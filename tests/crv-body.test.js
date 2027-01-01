import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,Raycaster,Vector3} from 'three'
import {loadCRVBody} from '../src/cars/crvImported.js'
import {createPanelMotion} from '../src/cars/panelMotion.js'
import {body} from '../src/cars/hondaBody.js'
import {config,surfaces} from '../src/cars/crvSections.js'

const near=(a,b,eps=.0001)=>assert.ok(Math.abs(a-b)<eps,a+' vs '+b)
const bounds=g=>new Box3().setFromObject(g,true)
const hits=(g,o,d)=>new Raycaster(new Vector3(...o),new Vector3(...d)).intersectObject(g,true)

test('RS6 US dimensions, estimated overhangs and continuous bumper and glass joints',()=>{
  near(config.axis,1.35001)
  near(config.trackFront,.80391)
  near(config.trackRear,.81153)
  near(config.tire,.37055)
  near(config.clearance,.20828)
  near(-config.front-config.axis,1.9939*995/2000)
  near(config.rear-config.axis,1.9939*1005/2000)
  const {fx,rx,nose,tail,side,screen,backlight,belt,cowl}=surfaces
  for(const s of [-1,1]){
    for(const [edge,fn,lo] of [[fx,nose,.281],[rx,tail,.321]]){
      for(let i=0;i<=80;i++){
        const y=lo+i*(belt(edge)-lo)/80
        fn(s,y).forEach((v,k)=>near(v,side(s,edge,y)[k],1e-9))
      }
    }
    screen(0,s).forEach((v,k)=>near(v,side(s,cowl,belt(cowl))[k],1e-9))
    backlight(0,s).forEach((v,k)=>near(v,side(s,rx,belt(rx))[k],1e-9))
  }
  near(nose(0,.46)[0],config.front)
  near(tail(0,.47)[0],config.rear)
})

for(const tier of ['Low','High']){
  test(tier+' RS6 Sport Touring AWD preserves separate panels, apertures and trim',()=>{
    const shell=new Group(),mirrors=new Group(),parts=new Map()
    body({profile:{tier},part(name,system,offset){
      assert.ok(!parts.has(name),name)
      const g=new Group()
      g.name=name
      parts.set(name,g)
      assert.ok(offset.every(Number.isFinite),name)
      if(system==='body')(/ mirror$/.test(name)?mirrors:shell).add(g)
      return g
    }})
    const b=bounds(shell),m=bounds(mirrors)
    near(b.min.x,config.front)
    near(b.max.x,config.rear)
    near(b.max.x-b.min.x,4.69392)
    near(b.max.z-b.min.z,1.8669,.0002)
    near(b.max.y,1.6891)
    assert.ok(b.min.y>=config.clearance)
    near(m.max.z-m.min.z,2.15)
    const get=name=>{
      const g=parts.get(name)
      assert.ok(g?.children.length,name)
      return g
    }
    const finish=(name,mat)=>{
      const o=get(name).children.find(m=>m.material.name===mat)
      assert.ok(o,name+' / '+mat)
      return o
    }
    for(const g of parts.values()){
      for(const m of get(g.name).children){
        assert.ok(m.geometry.attributes.position.array.every(Number.isFinite),g.name)
      }
    }
    const roof=get('Steel roof and drain channels')
    const glass=finish('Power moonroof and seal','Solar glass')
    for(const z of [-.38,0,.38]){
      assert.equal(hits(roof,[.18,2,z],[0,-1,0]).length,0)
      assert.ok(hits(glass,[.18,2,z],[0,-1,0]).length)
      assert.ok(hits(roof,[.88,2,z],[0,-1,0]).length)
    }
    get('Power tailgate')
    get('Sculpted hood')
    get('Steering wheel and column')
    finish('Hybrid sport mesh grille','Berlina black grille cells')
    finish('Sport bumper and lower intake','Satin intake surround')
    finish('Rear valance and finishers','Chromed finisher')
    for(const s of [-1,1]){
      const label=s>0?'Driver':'Passenger'
      assert.equal(hits(get('Rear valance and finishers'),[3,.345,s*.692],[-1,0,0]).length,0)
      get(label+' power mirror')
      get(label+' amber arch marker')
      near(bounds(get(label+' gloss black roof rail')).max.y,config.height)
      finish(label+' LED headlamp','Daytime running lights')
      finish(label+' vertical tail lamp','Tail LED light guide')
      finish(label+' vertical tail lamp','Clear rear optics')
      finish(label+' fixed quarter window','Rear privacy glass')
      for(const front of [true,false]){
        const prefix=label+(front?' front':' rear')
        const x=front?-config.axis:config.axis
        const panel=get(prefix+(front?' fender':' quarter panel'))
        const arch=get(prefix+' arch molding')
        const door=get(prefix+' door')
        get(prefix+' door glass')
        for(const a of [.15,.57,.98,1.51,2.15,2.62,3]){
          const origin=[x+config.tire*Math.cos(a),config.tire*(1+Math.sin(a)),s*1.2]
          for(const g of [panel,arch,door]){
            assert.equal(hits(g,origin,[0,0,-s]).length,0,g.name+' intrudes on tire')
          }
        }
      }
    }
  })
}

test('Glossy CR-V body carries the matching hybrid cabin trim and glass through the opening cycle',async()=>{
  const parts=[]
  const part=(name,system,offset)=>{
    const group=new Group()
    group.name=name
    parts.push({name,group,system,offset})
    return group
  }
  const shell=await loadCRVBody()
  assert.equal(shell.includesCabin,false)
  body({part,cabinOnly:true,profile:{tier:'Low'}})
  shell.install(part,parts)
  for(const p of parts){
    p.bounds=bounds(p.group)
    assert.ok(!p.bounds.isEmpty(),p.name)
  }
  const get=name=>parts.find(p=>p.name===name).group
  const finish=get('Hood').children.find(m=>m.material.userData.bodyPaint).material
  assert.ok(finish.clearcoat>.8&&finish.roughness<.25)
  const panels=createPanelMotion(parts,'crv')
  for(const amount of [0,.25,.5,1,0]){
    panels.set({front:amount,rear:amount,hood:amount,hatch:amount})
    for(const side of ['Driver','Passenger'])for(const row of ['front','rear']){
      const prefix=side+' '+row+' ',door=get(prefix+'door')
      assert.equal(door.quaternion.w===1,!amount)
      for(const label of ['door glass','interior door panel']){
        assert.ok(door.matrix.equals(get(prefix+label).matrix))
      }
      if(row==='front')assert.ok(door.matrix.equals(get(side+' side mirror').matrix))
    }
    for(const key of ['Liftgate','Hood'])assert.equal(get(key).quaternion.w===1,!amount)
    assert.ok(get('Liftgate').matrix.equals(get('Rear windshield').matrix))
    assert.equal(get('Laminated windshield').quaternion.w,1)
  }
})

for(const tier of ['Low','High'])test(tier+' Sport Touring bolsters, restraints and bench clear the console and door cards',()=>{
  const seats=new Map()
  body({cabinOnly:true,profile:{tier},part(name){
    const g=new Group()
    if(/seat/i.test(name))seats.set(name,g)
    return g
  }})
  assert.equal(seats.size,5)
  for(const [name,g] of seats){
    const {min,max}=bounds(g)
    assert.ok(min.y>=.389 && max.y<1.53,name)
    assert.ok(Math.max(Math.abs(min.z),Math.abs(max.z))<.667,name)
    if(name.includes('sport'))assert.ok(min.z>.12 || max.z<-.12,name)
    if(name.startsWith('Centre'))continue
    const byFinish=label=>g.children.find(m=>m.material.name===label)
    const insert=byFinish('Perforated leather')
    assert.ok(byFinish('Orange stitching') && byFinish('Belt release'),name)
    assert.ok(bounds(insert).max.y>1 && bounds(insert).min.y<.7,name)
    assert.ok(bounds(byFinish('Charcoal leather')).max.y>1.4,name)
    if(tier==='Low')assert.ok(g.children.reduce((n,m)=>n+m.geometry.index.count/3,0)<9000)
  }
})
