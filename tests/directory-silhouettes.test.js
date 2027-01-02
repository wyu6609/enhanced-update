import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,Matrix4} from 'three'
import {createPanelMotion} from '../src/cars/panelMotion.js'
import {vehicles} from '../src/directory/vehicles.js'
import {directoryConfig} from '../src/directory/engineering.js'
import {exterior} from '../src/directory/exterior.js'
import {showroomColors} from '../src/paint.js'
import {styleFor} from '../src/directory/styles.js'
import {bodySurfaces} from '../src/directory/surfacing.js'

const close=(a,b,msg)=>assert.ok(Math.abs(a-b)<.0005,msg+' '+a+' vs '+b)

test('Directory axle stations use the measured bumper offsets where available',()=>{
  for(const [id,mm] of Object.entries({corolla:935,elantra:895,kona:860,tucson:895,venue:790,sportage:904,
    cx5:965,cx50:960,outback:1021,pilot:1018.54,palisade:965,santafe:915,sonata:950,explorer:856})){
    const c=directoryConfig(id)
    close(-c.axis-c.front,mm*.001,id)
  }
})

test('Extra records accept a profile and have a class fallback',()=>{
  const v={...vehicles.tucson}
  assert.equal(styleFor('extra',v).face,'vee')
  const values=[0xf1eded,.281,.451,.537,.756,.852,.817,.923,.623,.677,'hex','strip',.124,.061,.037,.271,.9,.061]
  assert.deepEqual(Object.values(styleFor('extra',{...v,style:values})),values)
  const c=directoryConfig('extra',{...v,spokes:9,split:.44})
  assert.equal(c.running.spokes,9)
  close(-c.front-c.axis,(c.length-2*c.axis)*.44,'extra overhang')
})

test('Directory side elevations keep the tires clear and roof tangents continuous',()=>{
  for(const [id,v] of Object.entries(vehicles)){
    const c=directoryConfig(id),st=styleFor(id,v),suv=['wagon','suv'].includes(v.kind)
    const coupe=v.kind==='coupe'
    const {base,top,end,deck,rail,belt,opening,rearCut,radiusX,pillar}=bodySurfaces({
      ...c,id,st,suv,coupe,front:c.front+.039,rear:c.rear-.043,
      H:c.height,W:c.width/2,low:c.clearance+(suv?.073:.052),
    })
    assert.equal(showroomColors[id],st.color,id+' showroom and viewer finishes')
    assert.ok(base<top&&top<pillar&&pillar<end&&end<deck,id+' roof ordering')
    if(!coupe)assert.ok(c.axis-radiusX<rearCut&&rearCut<c.axis,id+' rear door misses the wheel housing')
    for(const x of [top,end]){
      const h=.00001
      close((rail(x)-rail(x-h))/h,(rail(x+h)-rail(x))/h,id+' glass tangent')
    }
    close(rail(base),belt(base),id+' cowl')
    close(rail(deck),belt(deck),id+' deck')
    for(let step=0;step<=100;step++){
      const t=step/100,X=base+t*(deck-base)
      assert.ok(rail(X)+1e-7>=belt(X),id+' inverted glass')
      for(const axle of [-c.axis,c.axis]){
        const [x,y]=opening(axle,t*Math.PI)
        assert.ok(Math.hypot(x-axle,y-c.tire)>c.tire+.04,id+' tire interference')
        assert.ok(belt(x)>y+st.lip,id+' arch exceeds shoulder')
      }
    }
  }
})

// Reuse the assembled shells below. On cars where one pick target owns the
// whole glasshouse, only the corresponding pane and seals move with a door.
function checkDoorGlass(id,parts){
  const glazing=parts.filter(p=>p.name.endsWith(' side glass and pillars'))
  if(!glazing.length)return
  assert.equal(glazing.length,2,id)
  const doors=parts.filter(p=>/ (front|rear) door$/.test(p.name))
  const motion=createPanelMotion([...doors,...glazing].map(group=>({
    group,name:group.name,bounds:new Box3().setFromObject(group)
  })),id)
  const closed=new Matrix4()
  motion.set({front:.8,rear:.4})
  for(const group of glazing){
    const side=group.name.split(' ')[0]
    assert.ok(group.matrix.equals(closed),group.name)
    for(const row of ['front','rear']){
      const door=doors.find(g=>g.name===side+' '+row+' door')
      const moving=group.children.filter(m=>m.userData.door===row)
      if(!door){assert.equal(moving.length,0,id);continue}
      assert.ok(!door.matrix.equals(closed),id+' '+door.name)
      assert.ok(moving.some(m=>m.material.transparent),id+' '+row+' glass')
      assert.ok(moving.some(m=>!m.material.transparent),id+' '+row+' seals')
      assert.ok(moving.every(m=>m.matrix.equals(door.matrix)),id+' '+row+' alignment')
    }
    const fixed=group.children.filter(m=>!m.userData.door)
    assert.ok(fixed.some(m=>!m.material.transparent),id+' pillars')
    if(id!=='mazda3hatch')assert.ok(fixed.some(m=>m.material.transparent),id+' quarter pane')
    assert.ok(fixed.every(m=>m.matrix.equals(closed)),id+' fixed glass')
  }
  motion.restore()
  for(const group of glazing)assert.ok(group.children.every(m=>m.matrix.equals(closed)),id)
}

test('Assembled directory skins preserve overall dimensions, door count and paint',()=>{
  for(const [id,vehicle] of Object.entries(vehicles)){
    const parts=[]
    const part=(name,system)=>{
      const g=new Group()
      g.name=name
      g.userData.system=system
      parts.push(g)
      return g
    }
    const config=directoryConfig(id)
    exterior({id,part,config,vehicle,profile:{tier:'Low'}})
    checkDoorGlass(id,parts)
    const bounds=new Box3()
    for(const group of parts){
      if(group.userData.system==='body'&&!group.name.includes('mirror')&&!(id==='venue'&&group.name==='Flexible roof antenna'))bounds.expandByObject(group)
      for(const child of group.children){
        assert.ok(child.geometry.attributes.position.array.every(Number.isFinite),id+' '+group.name)
        child.geometry.dispose()
        child.material.dispose()
      }
    }
    const radius=config.tire+(['suv','wagon'].includes(vehicle.kind)?.071:.043)
    for(const s of [-1,1]){
      const fender=parts.find(p=>p.name===(s<0?'Left front fender':'Left rear quarter panel'))
      // Some stamped wheel openings have distinct front and rear radii.
      const openings={edge:[.446,.451],pilot:[.458,.465],elantra:[.374,.371],kona:[.402,.408],palisade:[.448,.477],santafe:[.439,.455],sonata:[.392,.398],tucson:[.426,.438],venue:[.371,.379]}
      const opening=openings[id]?.[s<0?0:1]??radius
      const x=s*(config.axis+opening)
      const candidates=id==='broncosport'&&s>0?[fender,...parts.filter(p=>p.name==='Left rear door')]:[fender]
      const hit=candidates.flatMap(g=>g.children).some(({geometry})=>{
        const pos=geometry.attributes.position
        for(let i=0;i<pos.count;i++){
          if(Math.hypot(pos.getX(i)-x,pos.getY(i)-config.tire)<.0005)return true
        }
        return false
      })
      assert.ok(hit,id+' wheel opening moved by bumper rounding')
    }
    const seats=parts.filter(p=>/^Row \d seat/.test(p.name))
    assert.equal(seats.length,vehicle.seats,id+' seat count')
    const st=styleFor(id,vehicle),suv=['suv','wagon'].includes(vehicle.kind)
    const {rail}=bodySurfaces({...config,id,st,suv,coupe:vehicle.kind==='coupe'||id==='bronco2',
      front:config.front+.039,rear:config.rear-.043,H:config.height,W:config.width/2})
    for(const seat of seats){
      const box=new Box3().setFromObject(seat)
      assert.ok(box.max.y<rail(box.max.x),id+' '+seat.name+' intersects roof')
    }
    const doors=parts.filter(p=>/ door$/.test(p.name))
    assert.equal(doors.length,vehicle.kind==='coupe'||id==='bronco2'?2:4,id)
    assert.ok(doors.every(g=>g.children.some(m=>m.material.name==='Metallic pearl')),id+' paint')
    close(bounds.min.x,config.front,id+' front')
    close(bounds.max.x,config.rear,id+' rear')
    close(bounds.max.y,config.height,id+' height')
    close(bounds.max.z,config.width/2,id+' left side')
    close(bounds.min.z,-config.width/2,id+' right side')
  }
})
