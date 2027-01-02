import {Matrix4,Shape,Vector2,ExtrudeGeometry} from 'three'
import {factoryFitments} from './factoryFitments.js'
import {addFactoryTire} from './factoryTire.js'
import {centerCap} from '../model/wheelCap.js'
import {bydMark} from './sealEnds.js'
import {mechanicalViewer} from './mechanicalViewer.js'
import {teslaChassis} from './tesla2026Systems.js'
import {Casting,circle} from './castings.js'
import {electricShell} from './electricShell.js'

const metal=0xaeb4b9,dark=0x282b31,black=0x15171b,Z=[0,0,1]
// Build one outboard face in the XY plane. Profiles use bead-radius units,
// with a recessed casting under the raised machined edges.
function wheelFace(fit,toyota,low){
  const wheel=new Casting(),{B,lip}=fit.front,face=lip+.009
  const n=low?44:88,bright=0xd4d8dc
  const center=[0,0,0],at=d=>[0,0,face+d]
  wheel.lathe(dark,center,Z,[[B-.014,-lip-.008],[B+.004,-lip-.008],[B+.004,-lip],
    [B,-lip],[B,lip],[B+.004,lip],[B+.005,face],[B-.012,face],[B-.016,lip],[B-.014,-lip-.008]],n)
  wheel.lathe(metal,at(0),Z,[[B+.004,0],[B+.003,.001],[B+.001,.001],[B,0]],n)
  wheel.disk(dark,at(-.029),Z,.074,.058,32)
  const plates=[]
  const plate=(color,outline,z,depth)=>{
    const shape=new Shape(outline.map(([u,v])=>new Vector2(u*B,v*B)))
    const bevel=depth>.01&&!low
    const geo=new ExtrudeGeometry(shape,{depth,bevelEnabled:bevel,bevelSegments:1,
      bevelSize:.001,bevelThickness:.001}).translate(0,0,face+z-depth)
    plates.push([geo,color])
  }
  if(toyota){
    // Limited: five split spokes with a black well inside each machined fork.
    for(const s of [-1,1]){
      const mirror=points=>points.map(([u,v])=>[u,s*v])
      plate(black,mirror([[.18,0],[.34,.052],[.88,.083],[.96,.074],[.945,.32],
        [.845,.314],[.498,.173],[.2,.104]]),0,.02)
      plate(bright,mirror([[.18,.066],[.853,.21],[.918,.226],[.948,.31],
        [.848,.326],[.774,.281],[.42,.149],[.18,.088]]),.002,.0014)
      plate(metal,mirror([[.175,.061],[.89,.17],[.916,.193],[.172,.079]]),.0025,.001)
    }
    plate(dark,[[.845,-.14],[.982,-.15],[.982,.15],[.845,.14]],-.004,.015)
  }else{
    // Seal Excellence: one swept arm per sector with a ribbed aero insert.
    const blade=[[.14,-.072],[.64,-.092],[.681,-.041],[.989,-.041],[.974,.205],
      [.898,.419],[.77,.627],[.258,.627],[.238,.485],[.566,.37],[.633,.092],[.14,.064]]
    plate(black,blade,0,.022)
    plate(bright,[[.141,-.045],[.641,-.058],[.69,-.012],[.977,-.012],[.957,.2],
      [.884,.415],[.753,.597],[.268,.597],[.269,.535],[.692,.53],[.755,.399],
      [.814,.077],[.648,.058],[.141,.033]],.002,.0014)
    plate(dark,[[.714,.034],[.944,.034],[.923,.202],[.845,.399],[.731,.55],[.34,.55],
      [.59,.418],[.69,.101]],.003,.0013)
    if(!low)for(let j=0;j<9;j++){
      const v=.087+j*.05,u=.716-.31*Math.pow(j/8,3),end=Math.sqrt(.922**2-v*v)
      plate(0x454951,[[u,v],[end,v],[end,v+.011],[u,v+.011]],.0036,.0007)
    }
  }
  circle(fit.count,a=>{
    const angle=a+(toyota?Math.PI/2:0)
    for(const [geo,color] of plates)wheel.put(geo.clone().rotateZ(angle),color)
    const d=toyota?.05715:.060,t=angle+(toyota?0:Math.PI/5)
    const boltAt=h=>[d*Math.cos(t),d*Math.sin(t),face+h]
    wheel.disk(black,boltAt(.001),Z,.014,.006,14)
    wheel.disk(0x575b62,boltAt(.004),Z,.009,.006,6)
  })
  wheel.disk(black,at(.002),Z,.03,.007,32)
  if(toyota){
    wheel.put(centerCap().translate(0,0,-96).scale(.00096,.00096,.00096),bright,at(.0055))
  }else{
    wheel.lathe(metal,at(.005),Z,[[.029,0],[.028,.001],[.027,0]],32)
    const bead=(c,points,r)=>wheel.path(c,points,r,points.length*2,5)
    bydMark({bead},bright,(u,v)=>[u,v,face+.006],.0038)
  }
  return wheel.merge()
}

function wheelBuilder(id){
  const fit=factoryFitments[id]
  let face
  return (wheel,{hub,s,profile})=>{
    const low=profile?.tier==='Low'
    addFactoryTire(wheel,hub,s,fit.front,fit.tread,low)
    face??=wheelFace(fit,id==='bz4x',low)
    const casting=face.clone()
    if(s<0)casting.rotateY(Math.PI)
    wheel.parts.push(casting.translate(...hub))
  }
}

function brakes(disc,clamp,{hub,s,front}){
  const [x,y,z]=hub,r=front?.164:.158
  const point=(q,a,h)=>[x+q*Math.cos(a),y+q*Math.sin(a),z+s*h]
  disc.lathe(metal,hub,Z,[[.086,-.013],[r,-.013],[r,-.006],[r-.009,-.006],[r-.009,.006],[r,.006],[r,.013],[.086,.013]],52)
  disc.disk(0x656b70,hub,Z,.089,.063,28)
  disc.disk(0x909cae,hub,Z,.052,.096,20)
  circle(5,a=>disc.disk(black,point(.059,a,.036),Z,.008,.015,8))
  for(const side of [-1,1]){
    clamp.path(0x646c74,[-.45,-.29,0,.29,.45].map(a=>point(.145,a,.045*side)),.026,18,9)
    for(const a of [-.348,.348]){
      clamp.bar(0x747d85,point(.177,a,-.05),point(.177,a,.05),.029,.026)
      clamp.disk(metal,point(.145,a,.069*side),Z,.009,.009,6)
    }
  }
}

const charging=({port:[x,y,z],portSlope,suv},id)=>item=>{
  const s=Math.sign(z)
  const socket=item((suv?'Front left':'Rear right')+' charging socket','charging',[x*.28,.27,s*.49])
  socket.box(black,[x,y,z-s*.026],[.139,.137,.061],.017)
  socket.disk(0x444850,[x,y+.017,z+s*.005],Z,.047,.016,24)
  for(const q of [-1,1])socket.disk(dark,[x+.023*q,y-.039,z+s*.008],Z,.015,.012,14)
  circle(5,t=>socket.disk(metal,[x+.031*Math.cos(t),y+.017+.031*Math.sin(t),z+s*.013],Z,.007,.008,10))
  if(portSlope){
    // Fit housing, inlet and contacts to the same tangent as the cover.
    const [u,v]=portSlope
    const fit=new Matrix4().set(1,0,0,0, 0,1,0,0, u,v,.42,.58*z-u*x-v*y-.003, 0,0,0,1)
    for(const geometry of socket.parts)geometry.applyMatrix4(fit)
  }
  if(id==='seal'){
    // The charger and converter sit on the rear 8-in-1 unit.
    const feed=item('Rear charge inlet to power distribution unit','charging',[.372,.093,-.32])
    for(const t of [-1,1]){
      // Stay below the luggage floor until past the right wheelhouse liner.
      const path=[[1.663+t*.047,.657,-.301],[1.663+t*.046,.654,-.499],
        [x+t*.041,.675,-.585],[x+t*.032,.789,-.639],
        [x+t*.026,y-.019,-.702],[x+t*.021,y,z+.036]]
      feed.path(0xeb6a10,path,.011,22)
      if(t>0)feed.userData.chargePath=path
    }
    return
  }
  const ac=item('Onboard charger and high voltage link','charging',[x*.25,.39,s*.29])
  ac.box(0x69747c,[x,.67,.298*s],[.295,.11,.33],.023)
  for(let j=0;j<14;j++)ac.box(metal,[x-.132+j*.02,.73,.298*s],[.01,.013,.292])
  const path=[[-1.009,.313,-.22],[-1.039,.417,-.17],[x,.635,s*.36],[x,.665,s*.48],
    [x,y-.011,s*.58],[x,y,z-s*.05]]
  ac.path(0xeb6a10,path,.015,15)
  ac.userData.chargePath=path
}

export function batteryCar(studio,id,dimensions,ends,buildMotor,fitBody){
  return mechanicalViewer(studio,{
    id,fitBody,chapters:['all','battery','hybrid','gearbox','drive','suspension','brakes','charging','all'],
    motor:p=>buildMotor({...p,dimensions}),
    chassis:p=>teslaChassis({...p,dimensions,wheelBuilder:wheelBuilder(id),brakeBuilder:brakes,chargeBuilder:charging(dimensions,id)}),
    exterior:p=>electricShell(p,dimensions,ends),
    tourSpans:{battery:3.31,hybrid:4.17,gearbox:4.14,drive:4.14,charging:1.521},
  })
}
