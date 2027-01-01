import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,Raycaster,Vector3} from 'three'
import {vehicles} from '../src/directory/vehicles.js'
import {directoryConfig} from '../src/directory/engineering.js'
import {loadAccordBody} from '../src/directory/accordImported.js'
import {createPanelMotion} from '../src/cars/panelMotion.js'
import {exterior} from '../src/directory/exterior.js'
import {surfaces} from '../src/directory/accordSections.js'

const id='accord',vehicle=vehicles[id],config=directoryConfig(id)
const near=(a,b,eps=.0001)=>assert.ok(Math.abs(a-b)<eps,a+' vs '+b)
const bounds=g=>new Box3().setFromObject(g,true)
const hits=(g,o,d)=>new Raycaster(new Vector3(...o),new Vector3(...d)).intersectObject(g,true)
const sample=(g,f)=>g.children.filter(m=>m.material.name===f)

test('Fallback LX bumper returns and deck align with the outer quarter edges',()=>{
  const {fx,rx,nose,tail,side,backlight,belt}=surfaces(config)
  for(const s of [-1,1]){
    for(const [edge,fn,lo] of [[fx,nose,.193],[rx,tail,.212]]){
      for(let i=0;i<=80;i++){
        const y=lo+i*(belt(edge)-lo)/80
        fn(s,y).forEach((v,k)=>near(v,side(s,edge,y)[k],1e-9))
      }
    }
    backlight(0,s).forEach((v,k)=>near(v,side(s,rx,belt(rx))[k],1e-9))
    near(backlight(0,s*.76)[2],s*.62)
  }
  near(nose(0,.433)[0],config.front)
  near(tail(0,.522)[0],config.rear)
})

for(const tier of ['Low','High']){
  test(tier+' fallback LX sedan has a closed roof, four door skins, concealed exhaust and two-level running lights',()=>{
    const shell=new Group(),mirrors=new Group(),parts=new Map()
    exterior({id,vehicle,config,profile:{tier},part(name,system,offset){
      assert.ok(!parts.has(name),name)
      const g=new Group()
      g.name=name
      parts.set(name,g)
      assert.ok(offset.every(Number.isFinite))
      if(system==='body')(/ mirror$/.test(name)?mirrors:shell).add(g)
      return g
    }})
    const b=bounds(shell),m=bounds(mirrors)
    near(b.min.x,config.front)
    near(b.max.x,config.rear)
    near(b.max.x-b.min.x,4.98094)
    near(b.max.z-b.min.z,1.86182)
    near(b.max.y,1.45034)
    assert.ok(b.min.y>=.13462)
    near(m.max.z-m.min.z,2.15,.0003)
    const get=name=>{
      const g=parts.get(name)
      assert.ok(g?.children.length,name)
      return g
    }
    const finish=(name,mat)=>{
      const [o]=sample(get(name),mat)
      assert.ok(o,name+' / '+mat)
      return o
    }
    const roof=finish('Roof panel','Metallic pearl')
    for(const x of [-.18,.34,.79,1.103])for(const z of [-.6,-.27,0,.27,.6]){
      const [p]=hits(roof,[x,2,z],[0,-1,0])
      assert.ok(p&&p.point.y>1.26,'open steel roof')
    }
    const hood=get('Aluminum hood')
    for(const z of [-.54,0,.54]){
      const line=[-2.094,-1.9,-1.66,-1.37,-1.171].map(x=>hits(hood,[x,1.31,z],[0,-1,0])[0].point.y)
      assert.ok(line.slice(1).every((y,i)=>y>line[i]),'reversed hood sweep')
    }
    const grill=finish('Upper grille and lower cooling intake','Accord triangular grille')
    assert.ok(bounds(grill).max.z>.406)
    const louvers=finish('Active grille shutter','Shutter vanes')
    assert.ok(bounds(louvers).min.x>bounds(grill).min.x)
    assert.ok(bounds(get('Fuel filler flap')).min.z>.82)
    assert.equal([...parts.keys()].filter(n=>/^Row \d seat/.test(n)).length,5)
    assert.ok(bounds(get('Trunk carpet and parcel shelf')).min.y>.4025)
    for(const s of [-1,1]){
      const name=s>0?'Left':'Right'
      const marker=finish(name+' headlamp','Side marker prism')
      assert.ok(bounds(marker).max.x>-1.79)
      const lens=finish(name+' headlamp','LED reflector cup')
      assert.equal(lens.geometry.index.count/3,3*2*6*2)
      const leds=finish(name+' tail lamp','Red LED running light')
      const ray=y=>hits(leds,[3,y,s*.58],[-1,0,0]).length
      assert.ok(ray(.859)&&!ray(.875)&&ray(.89))
      const [cover]=hits(get('Rear bumper and diffuser'),[3,.257,s*.585],[-1,0,0])
      assert.ok(cover&&cover.point.x>2.35,'exposed outlet')
      for(const row of ['front','rear']){
        const prefix=name+' '+row
        const door=finish(prefix+' door','Metallic pearl')
        const handle=get(prefix+' handle')
        assert.ok(bounds(door).intersectsBox(bounds(handle)))
        assert.ok(bounds(get(prefix+' door glass')).max.y>1.27)
      }
      // Door and quarter remain on the correct side of the wheel opening.
      const door=finish(name+' rear door','Metallic pearl')
      const p=door.geometry.attributes.position
      for(let i=0;i<p.count;i++)assert.ok(Math.hypot(p.getX(i)-config.axis,p.getY(i)-config.tire)>config.tire+.04)
    }
    const glass=get('Windshield')
    const mirror=get('Rearview mirror and camera')
    for(const x of [-.573,-.512]){
      const [wind]=hits(glass,[x,2,0],[0,-1,0])
      const [pad]=hits(mirror,[x,2,0],[0,-1,0])
      assert.ok(pad&&wind&&pad.point.y<=wind.point.y&&wind.point.y-pad.point.y<.04)
    }
    for(const g of parts.values())for(const m of g.children){
      for(const attr of Object.values(m.geometry.attributes))assert.ok(attr.array.every(Number.isFinite),g.name)
      m.geometry.dispose()
      m.material.dispose()
    }
  })
}

test('2021 EX-L imported sedan carries four windows, both mirrors and the trunk on their hinges',async()=>{
  const parts=[]
  const body=await loadAccordBody()
  assert.ok(body.includesCabin)
  body.install((name,system,offset)=>{
    const group=new Group()
    group.name=name
    parts.push({name,group,system,offset})
    return group
  },parts)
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
