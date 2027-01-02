import {asiaHardware} from '../directory/asiaHardware.js'
import {detailedVehicle,wheelFasteners} from '../directory/serviceHardware.js'
import {damperInternals,fanConnector,waterCircuit} from './thermalAndDampers.js'
import {iceDrive} from './iceDrive.js'
import * as T from 'three'
import {factoryFitments} from './factoryFitments.js'
import {factoryFace,factoryFinish} from './factoryAlloy.js'
import {factoryTire} from './factoryTire.js'
import {nissanDrums,rearDrum} from './nissanDrum.js'
import {bmwAlloy} from './bmwAlloy.js'
import {lexusExhaustOutlets} from './lexusExhaust.js'
import {motorMounts} from './performanceMotor.js'
import {castingKit, Casting, mountingFace, tau, X, Y, Z, vec, axis, rot, add, lerp, radial, circle} from './castings.js'

// Common hard points come from the body and powertrain. Vehicle-specific
// wheel, suspension, brake and exhaust options live under config.running.
// Lengths are metres, with the exception of rim diameter (inches).
const black=0x131519, slate=0x343940, iron=0x515961
const steel=0x929ea6, silver=0xd8dddf, copper=0xb17b4e, gold=0xdca657
const isBronco=id=>id==='bronco2'||id==='broncosport'
const sides=[1,-1]
const side=s=>s>0?'Left ':'Right '
const metalMaterial=()=>new T.MeshStandardMaterial({vertexColors:true,metalness:.71,roughness:.345})

function axleSpec(c,front) {
  const {axis:a,trackFront,trackRear,tire,tireRear=tire,drive,running:r}=c
  const radius=front?tire:tireRear
  const rim=(front?r.rim:r.rimRear??r.rim)*.0127
  const width=front?r.width:r.widthRear??r.width
  const brake=front?r.rotor:r.rotorRear
  return {
    front, radius, width, rim, rimWidth:front?r.rimWidth:r.rimWidthRear??r.rimWidth, z:front?trackFront:trackRear,
    brake:Math.min(brake,rim-(r.radialClearance??.046)), x:front?-a:a, sign:front?-1 : 1,
    suspension:front?r.frontSuspension:r.rearSuspension,
    driven:front?drive!=='rwd':drive!=='fwd',
    pistons:front?r.pistons:r.pistonsRear,
    label:front?'Front ':'Rear ',
  }
}

// Wheel geometry is shared across each axle. The outer face is local +Z.
// Shape the tread right up to the rolling radius, even at low resolution.
function roadWheel({id,running:r,low,design,fit},{front,radius:R,rim:B,width:W,rimWidth}) {
  const lip=rimWidth?rimWidth*.0127:W*.42
  const size=(front?fit.front:fit.rear)?.size
  const root=new T.Group(), wheel=new Casting()
  root.add(factoryTire({R,B,W,lip,size,low,tread:fit.tread}))
  if(design?.alloy){
    root.add(typeof design.alloy==='function'
      ? design.alloy({B,lip,low,fit,running:r,front})
      : design.alloy.clone())
    return root
  }
  const bmw=r.style==='951M'||r.style==='818M'
  const bespoke=!!design?.wheel||bmw
  const [wall,paint,highlight]=factoryFinish(fit)
  const color=bespoke?r.finish:wall, edge=bespoke?r.edge??color:highlight
  wheel.lathe(color,[0,0,0],Z,[[B-.01,-lip],[B+.005,-lip],[B+.005,-lip+.008],[B,-lip+.016],
    [B,lip-.013],[B+.007,lip-.007],[B+.007,lip],[B-.012,lip],[B-.016,lip-.017],[B-.016,-lip+.017],[B-.01,-lip]],56)
  wheel.lathe(edge,[0,0,lip],Z,[[B-.007,-.002],[B+.003,-.002],[B+.003,.002],[B-.007,.002]],56)
  const hub=r.wheelOffset===undefined?lip*.53:r.wheelOffset+.0205
  wheel.disk(bespoke?color:paint,[0,0,hub],Z,r.lugs===6 ? .087:.078,.041,36)
  wheel.disk(black,[0,0,hub+.023],Z,.038,.008,24)
  wheel.disk(r.cap??iron,[0,0,hub+.029],Z,.032,.005,24)
  const lugCircle=r.lugRadius??(r.lugs===6 ? .069 : .056)
  if(r.lugs>1)circle(r.lugs,a=>{
    wheel.disk(black,radial(lugCircle,a,hub+.017),Z,.015,.014,12)
    if(!detailedVehicle(id))wheel.disk(silver,radial(lugCircle,a,hub+.026),Z,.01,.018,6)
  })

  if(detailedVehicle(id))wheelFasteners(root,r,hub,lugCircle)
  if(design?.wheel)design.wheel({wheel,low,R,B,W,lip,hub,color,edge,radial,rot,Z,fit})
  else if(bmw)bmwAlloy({wheel,B,lip,color,style:r.style})
  else factoryFace({wheel,id,fit,low,B,lip,hub})
  const valve=radial(B-.017,tau/fit.count*.163,lip-.007)
  wheel.disk(black,valve,Z,.005,.025,8)
  wheel.disk(iron,add(valve,Z,.013),Z,.0045,.006,8)
  wheel.bake(root,metalMaterial())
  return root
}

function standardCaliper({cal,pads,front,point,half,R,pistons,vented,r}){
  const direction=front?1 : -1
  const base=(h,w,rad=R-.024)=>point(direction*rad,h,w)
  const height=Math.min(R*.991,.168),faceWidth=vented?half:.006
  const fixed=pistons>=4
  const count=fixed?pistons/2:pistons
  const padHalf=height*.39
  for(const face of sides){
    // The friction surface follows the swept annulus. Leave the disc free
    // to turn between the two pads and the bridge outside the disc radius.
    const theta=Math.asin(padHalf/(R-.024))
    for(let j=-4;j<=4;j++){
      const a=j*theta/4.5
      const at=(radius,w)=>point(direction*radius*Math.cos(a),radius*Math.sin(a),w*face)
      const q=rot(Z,direction*a)
      pads.box(0x684e41,at(R-.025,faceWidth+.0045),[.04,.225*theta*(R-.025),.008],0,q)
      pads.box(iron,at(R-.025,faceWidth+.0105),[.045,.229*theta*(R-.025),.004],0,q)
    }
    cal.box(r.caliper,base(0,face*(faceWidth+.024)),[.058,height,.022],.009)
    for(const k of sides){
      if(face===1)cal.disk(steel,base(k*height*.36,0,R+.012),Z,.004,2*faceWidth+.073,8)
      cal.box(r.caliper,base(k*height*.34,face*(faceWidth+.023),R+.002),[.032,.029,.021],.004)
    }
    if(!fixed&&face===1)continue
    for(let j=0;j<count;j++){
      const h=height*.8*((j+.5)/count-.5),radius=Math.min(.026,height*.35/count)
      const d=face*(faceWidth+.033)
      cal.disk(r.caliper,base(h,d),Z,radius,.029,16)
      cal.disk(iron,base(h,d+face*.015),Z,radius*.71,.003,14)
      cal.disk(steel,base(h,d+face*.017),Z,radius*.46,.003,12)
    }
  }
  for(const u of sides){
    cal.box(r.caliper,base(u*height*.34,0,R+.011),[.018,.031,2*faceWidth+.065],.004)
    if(!fixed){
      cal.disk(steel,base(u*height*.402,-.048),Z,.008,.042,10)
      for(let i=0;i<3;i++)cal.disk(black,base(u*height*.402,-.044-.006*i),Z,.011,.004,12)
    }
  }
  cal.disk(gold,base(height*.41,-.052),Z,.005,.03,6)
  cal.disk(black,base(height*.41,-.069),Z,.006,.009,9)
  cal.disk(steel,base(.035,-.048),Z,.009,.033,8)
  cal.path(black,[base(.035,-.061),base(.084,-.102),point(.055,.131,-.192),point(.007,.119,-.238)],.005)
}

function brakes({item,running:r,low,design},{front,x,z,radius:y,brake:R,pistons,sign:d},s,label) {
  const point=(dx,dy,dz)=>[x+dx,y+dy,s*(z+dz)]
  const hub=point(0,0,0)
  const vented=front||r.ventedRear
  const disc=item(label+(vented?'ventilated rotor':'solid rotor'),'brakes',[d*.176,.013,s*.794],{pivot:hub,dir:Z})
  const lug=r.lugRadius??(r.lugs===6 ? .069 : .056)
  const bore=r.lugs===1?.035:.03
  const hat=Math.max(R*.52,lug+.013)
  // Use an open cup with a pierced face. The studs belong to the hub,
  // so the disc keeps its bolt holes when separated from the flange.
  disc.lathe(iron,hub,[0,0,s],[[hat-.007,-.012],[hat,-.012],[hat,.025],[hat-.007,.025],[hat-.007,-.012]],32)
  disc.put(mountingFace(hat,bore,r.lugs,lug,.013,low),steel,point(0,0,s>0?.024:.037))
  const n=low?30 : 52
  const half=front?(r.rotorThickness??.03)/2:vented?(r.ventedRearThickness??r.rotorRearThickness??.03)/2:(r.rotorRearThickness??.012)/2
  for(const k of vented?[-1,1]:[0]) {
    const w=vented ? half*4/15 : .006
    disc.lathe(r.discFinish??0x8b9197,point(0,0,k*(half-w)),Z,[[R*.463,-w],[R,-w],[R,w],[R*.463,w],[R*.463,-w]],n)
  }
  if(vented)circle(low?18 : 34,a=>{
    disc.box(iron,point(.73*R*Math.cos(a),.73*R*Math.sin(a),0),[.51*R,.004,half],0,rot(Z,a+.142))
  })
  if(r.drilled)circle(low?12 : 22,a=>{
    for(let j=0;j<3;j++) {
      const b=a+.071*j, rad=R*(.667+j*.126)
      disc.disk(slate,point(Math.cos(b)*rad,Math.sin(b)*rad,half+.0001),Z,.003,.0008,6)
    }
  })
  const cal=item(label+pistons+'-piston brake caliper','brakes',[-d*.282,.171,s*.598])
  const pads=item(label+'brake pads and backing plates','brakes',[-d*.211,-.114,s*.663])
  pads.userData.padCentre=hub[2]
  const buildCaliper=design?.caliper??standardCaliper
  buildCaliper({cal,pads,front,point,half,R,pistons,vented,r,s,low})
  const flange=item(label+'hub flange and wheel studs','suspension',[d*.085,-.061,.526*s],{pivot:hub,dir:Z})
  flange.disk(steel,point(0,0,-.048),Z,R*.412,.055)
  flange.disk(iron,point(0,0,.011),Z,bore-.001,.066,24)
  flange.disk(steel,point(0,0,.048),Z,r.lugs===1?.029:.018,.014,r.lugs===1?12:6)
  if(r.lugs>1)circle(r.lugs,a=>{
    const bolt=h=>point(lug*Math.cos(a),lug*Math.sin(a),h)
    flange.disk(iron,bolt(.006),Z,.006,.122,8)
    flange.disk(silver,bolt(.063),Z,.0055,.009,8)
  })
}

function coil(casting,color,start,end,r,low) {
  const dir=axis(start,end)
  const u=vec(dir).cross(vec(Z)).normalize(),v=vec(dir).cross(u)
  const turns=6, n=turns*(low?9 : 15), line=[]
  for(let i=0;i<=n;i++) {
    const t=i/n, a=t*tau*turns
    line.push(vec(lerp(start,end,t)).addScaledVector(u,r*Math.cos(a)).addScaledVector(v,r*Math.sin(a)).toArray())
  }
  casting.path(color,line,.008,n,low?5 : 7)
  for(const p of [start,end])casting.disk(iron,p,dir,r+.014,.013,18)
}

function joints(b,p,n) {
  b.disk(iron,p,n,.032,.05)
  b.disk(black,p,n,.023,.056)
  b.disk(silver,p,n,.012,.063,6)
}

function suspension({id,item,floor,style,running:r,low},{front,x,radius:y,z,width,sign:d,suspension:type},s,label) {
  const inside=z-width*.5
  const p=(dx,dy,w)=>[x+dx,y+dy,s*w]
  const pivot=inside-.037
  const upper=front ? r.tower??Math.max(y+.374,floor+(style==='roadster' ? .454 : .539)) : r.seat??Math.max(y+.297,floor+.334)
  const top=[x+(front ? .045 : .104),upper,s*(pivot-.046)]
  const base=p(front?0 : .104,front ? .043 : -.045,pivot)
  const fixed=type==='solid'
  const strut=type==='strut'
  const knuckle=item(label+(front?'steering knuckle':'rear hub carrier'),'suspension',[d*.058,.113,.393*s])
  knuckle.disk(iron,p(0,0,z-.099),Z,.068,.058,18)
  knuckle.bar(steel,p(0,0,z-.087),p(0,0,pivot),.061,.048)
  if(!fixed) {
    knuckle.rod(steel,p(.003,-.087,pivot),p(.003,.111,pivot),.027,.033)
    knuckle.disk(slate,p(0,-.09,pivot),Y,.034,.042)
    const split=front && r.doubleJoint
    const edge=front&&id==='edge'
    const arm=split?null:item(label+(edge?'lower L-arm and bushings':'lower wishbone and bushings'),'suspension',[d*.104,-.206,.255*s])
    if(edge){
      const leading=p(-.064,-.084,.433),trailing=p(.183,-.079,.433)
      const joint=p(.003,-.092,pivot),elbow=p(-.024,-.088,.524)
      for(const end of [leading,trailing,joint]){
        arm.bar(iron,elbow,end,.052,.039)
        arm.rod(steel,add(elbow,Y,.019),add(end,Y,.019),.008)
      }
      joints(arm,leading,X)
      joints(arm,trailing,Y)
    }else for(const sign of sides) {
      const a=p(sign*(front ? .155 : .077),-.053,front ? r.frontPivot??.308 : .308)
      const link=arm??item(label+(sign<0?'forward':'aft')+' lower ball joint and link','suspension',[sign*.174,-.206,.255*s])
      const offset=split?sign*.037:0
      link.bar(iron,a,p(offset,-.092,pivot),.042,.041)
      link.rod(steel,add(a,Y,.017),p(offset,-.074,pivot),.009)
      joints(link,a,Y)
      if(split){
        joints(link,p(offset,-.092,pivot),Y)
        knuckle.bar(slate,p(offset,-.076,pivot),p(0,-.064,pivot),.025,.039)
      }
    }
    if(!strut) {
      const multi=type==='multi'
      const links=item(label+(multi?'multi-link upper and toe arms':'upper wishbone'),'suspension',[d*.177,.197,s*.194])
      for(const sign of sides) {
        const a=p(.142*sign,.118,.372), b=p(multi ? .046*sign:.017,.106,pivot)
        links.path(iron,[a,p(.107*sign,.131,pivot-.093),b],.018)
        joints(links,a,X)
      }
      if(multi) {
        if(front || !r.rearSteer)links.rod(steel,p(.159,-.022,.317),p(.076,-.036,pivot),.015)
        if(!front&&r.integralLink){
          const vertical=item(label+'integral link and lower arm','suspension',[.11,.06,s*.277])
          const foot=p(-.095,-.073,pivot),head=p(-.095,.031,pivot)
          vertical.bar(slate,foot,head,.041,.046)
          vertical.bar(steel,p(-.167,-.056,.333),foot,.053,.039)
          knuckle.bar(steel,head,p(0,.031,pivot),.049,.035)
          for(const end of [head,foot])joints(vertical,end,Z)
        }else{
          links.bar(slate,p(-.409,-.066,pivot-.116),p(0,-.061,pivot),.045,.044)
          joints(links,p(-.409,-.066,pivot-.116),Z)
        }
      }
    }
  } else {
    // Two links per side plus a lateral Panhard rod constrain the live axle.
    for(const high of [false,true]) {
      const v=high ? .324 : .459
      const link=item(label+(high?'upper axle link':'lower trailing arm'),'suspension',[.12,high ? .095 : -.143,s*(high ? .171 : .283)])
      const a=p(high?(isBronco(id)?-.338:-.444) : -.691,high ? .067 : -.071,v)
      const b=p(-.026,high ? .071 : -.076,v+.056)
      link.rod(slate,a,b,high ? .021 : .028)
      link.bar(iron,b,p(0,0,v+.056),.051,.052)
      if(high&&isBronco(id))link.bar(iron,a,p(-.338,.065,r.rail),.04,.045)
      joints(link,a,Z)
      joints(link,b,Z)
    }
  }

  const damper=item(label+(r.leaf?'damper with magnetic ride control':r.airSpring?'air spring and adaptive damper':strut?'MacPherson strut and coil':'damper and coil spring'),'suspension',[d*.354,.165,s*.352])
  const dir=axis(base,top)
  damperInternals(item,damper,label,base,top,d,s,low,r.damper)
  for(let i=0;i<6;i++)damper.disk(black,lerp(base,top,.634+.034*i),dir,.024,.01)
  damper.disk(iron,top,Y,.062,.026,18)
  if(r.adaptive){
    damper.disk(black,add(top,Y,.024),Y,.033,.036,18)
    damper.box(slate,add(add(top,Y,.028),X,.034),[.026,.021,.026],.005)
    damper.path(black,[add(add(top,Y,.028),X,.04),add(add(top,Y,.029),X,.07),add(top,X,.104)],.004)
  }
  circle(3,a=>damper.disk(silver,[top[0]+.047*Math.cos(a),top[1]+.016,top[2]+.047*Math.sin(a)],Y,.009,.022,6))
  if(r.airSpring){
    const feet=lerp(base,top,.328),neck=lerp(base,top,.894)
    const length=vec(feet).distanceTo(vec(neck))
    damper.lathe(black,feet,dir,[[.038,0],[.063,.013],[.071,.033],
      [.069,length*.67],[.059,length-.013],[.042,length],[.036,length],[.038,0]],low?16:28)
    for(const f of [.09,.88])damper.disk(steel,lerp(feet,neck,f),dir,.070,.011,24)
    damper.path(black,[add(neck,Z,-.06*s),add(top,Z,-.11*s),add(top,Z,-.189*s)],.004)
    damper.disk(gold,add(neck,Z,-.06*s),Z,.009,.025,6)
  }else if(r.leaf){
    if(s===1){
      const spring=item((front?'Front':'Rear')+' transverse composite leaf spring','suspension',[d*.24,-.273,0])
      for(let i=-8;i<8;i++){
        const at=t=>[x+d*.078,y-.1+.043*(1-t*t),t*pivot]
        spring.bar(iron,at(i/8),at((i+1)/8),.079,.019)
      }
    }
  }else if(!front && (fixed||type==='multi')&&!isBronco(id)) {
    const a=p(0,fixed ? .046 : -.053,pivot-.122), b=[x,upper-.024,s*(pivot-.137)]
    coil(damper,r.spring,a,b,.061,low)
    damper.bar(iron,base,p(0,0,pivot),.046,.039)
  } else {
    coil(damper,r.spring,lerp(base,top,.292),lerp(base,top,.914),front?r.frontCoilRadius??.068:.068,low)
    if(fixed)damper.bar(iron,base,p(0,0,pivot),.046,.039)
  }
  if(r.terrain&&!front) {
    const a=add(lerp(base,top,.362),X,.089),b=add(lerp(base,top,.836),X,.089)
    damper.rod(silver,a,b,.026)
    damper.disk(r.spring,b,dir,.028,.017)
    damper.path(black,[b,add(b,Y,.037),add(top,X,.042),top],.007)
  }
  const mount=item(label+'suspension tower and top mount','frame',[d*.12,.197,s*.127])
  mount.disk(slate,add(top,Y,-.016),Y,.083,.017,18)
  for(const sign of sides)mount.bar(iron,p(sign*.131,.127,r.rail),add(top,Y,-.032),.043,.054)
}

// Approximate stamped underbody sections in metres. The ladder frame, F90 and
// M3 have their own structure. Keep the rising axle carriers, tank saddles
// and split battery bays clear. The centre tunnel stays open to the underside.
function floorLayout(c){
  if(c.running.rearSuspension==='solid'||c.id==='f90'||c.id==='m3'||c.id==='m2')return null
  const {axis:a,motor,tire,tireRear=tire}=c
  const start=-a+tire+.111,end=a-tireRear-.111
  const plug=motor.electric==='phev'
  // Saddle tank half-length is 220.5 mm. The Miata's custom tank sits above
  // the rear floor. Allow for the pack's lid flange on plug-in models.
  const stop=plug?motor.battery[0]-.478:c.running.tankFront??(c.design?.fuelTank?end:a-.94)
  const outer=plug ? .539:.471
  const braces=[start+.187,(start+end)/2,plug?end-.284:Math.min(end-.087,stop-.065)]
  const tunnel=c.drive==='fwd' ? .15:c.id==='miata' ? .266:c.motor.transverse ? .245:.225
  return {start,end,stop,outer,braces,tunnel}
}

function underfloor(c,layout){
  const {id,item,width,floor,low}=c
  const {start,end,stop,outer,braces,tunnel}=layout
  const sill=c.running.sillCenter??width*.387
  const sillLength=c.running.sillLength??(end-start+.053)
  const press=0x3f4853,edge=0x68727d,lining=0xabb1b6
  const mid=(start+end)/2
  for(const s of sides){
    const pan=item(side(s)+'pressed floor pan and reinforcement','frame',[.022,-.325,s*.495])
    const shield=item(side(s)+'tunnel heat shield','frame',[-.104,-.238,s*.283])
    const p=(x,y,z)=>[x,floor+y,s*z]
    // A full-length outboard strip carries the sill and the inboard panel
    // ends at the leading edge of the fuel tank or traction battery.
    const sheet=(a,b,u,v)=>{
      const x=(a+b)/2,w=v-u,l=b-a
      pan.box(press,p(x,-.043,(u+v)/2),[l,.016,w],.005)
      for(const z of [u+.012,v-.012])
        pan.box(edge,p(x,-.052,z),[l-.034,.007,.012],.003)
      const n=low?2:4
      for(let i=0;i<n;i++){
        const z=u+w*(i+1)/(n+1)
        const run=l-.112-.036*(i%2)
        pan.box(slate,p(x,-.055,z),[run,.014,.028],.006)
      }
      if(!low)for(const k of sides){
        const a=x+k*(l/2-.038)
        for(const z of [u+.029,v-.029]){
          pan.disk(iron,p(a,-.054,z),Y,.016,.009,14)
          pan.disk(steel,p(a,-.06,z),Y,.007,.007,6)
        }
      }
    }
    sheet(start,end,outer,sill)
    sheet(start,stop,tunnel,outer)
    // The RS5 already has side sills joined to its B-pillar reinforcements.
    if(id!=='rs5'){
      pan.box(slate,p(mid,-.036,sill),[sillLength,.076,.083],.011)
      pan.box(iron,p(mid,-.076,sill+.016),[sillLength-.02,.012,.034],.004)
      for(const x of [start+.124,end-.124]){
        pan.box(black,p(x,-.084,sill),[.115,.023,.074],.006)
        pan.box(iron,p(x,-.096,sill),[.073,.006,.032],.002)
      }
    }
    // Rolled lips and folded outer flanges protect the floor from the hot
    // centre exhaust while keeping the propeller shaft and catalyst visible.
    const centre=(start+stop)/2,span=stop-start
    shield.box(lining,p(centre,-.023,tunnel),[span,.089,.008],.003)
    shield.box(steel,p(centre,-.066,tunnel+.018),[span,.007,.043],.003)
    shield.box(iron,p(centre,.019,tunnel+.012),[span,.007,.027])
    for(const x of braces.filter(x=>x<stop)){
      shield.box(edge,p(x,-.056,tunnel+.047),[.044,.018,.078],.004)
      shield.disk(iron,p(x,-.07,tunnel+.024),Y,.011,.008,8)
    }
  }
}

// The CD4 transaxle and oil pan sit between the cradle arms. Arch the
// rear bridge over the propeller shaft and the exhaust downpipe.
function edgeFrontCradle(sub,p,r){
  for(const s of sides){
    sub.box(slate,p(-.025,-.082,s*.421),[.688,.049,.059],.011)
    for(const dx of [-.346,.292]){
      const foot=p(dx,-.08,s*(dx<0?.445:.421)),head=p(dx,dx<0?.078:.028,s*(dx<0?r.rail+.022:r.rail))
      sub.bar(iron,foot,head,.061,.061)
      joints(sub,head,Y)
    }
  }
  sub.path(slate,[p(-.345,-.083,-.421),p(-.381,-.11,-.295),p(-.389,-.117,0),
    p(-.381,-.11,.295),p(-.345,-.083,.421)],.026,24)
  sub.path(slate,[p(.295,-.079,-.421),p(.299,-.076,-.32),p(.302,.072,-.221),
    p(.302,.095,0),p(.302,.072,.221),p(.299,-.076,.32),p(.295,-.079,.421)],.024,32)
}

// T6 racks are ahead of the M190, CD4 racks behind the PTU. Anchor
// the boots along the tie-rod axes so each end stays on its knuckle.
function fordFrontLinks(c,axle,p,bar,sub){
  const truck=isBronco(c.id),v=uprightZ(axle)
  const rack=c.item('Steering rack, assist motor and tie rods','suspension',[.057,.026,.29])
  const column=c.item('Steering intermediate shaft and two universal joints','suspension',[-.061,.17,.37])
  const x=truck?-.174:.228,y=truck?.013:.104
  rack.disk(steel,p(x,y,0),Z,.028,.702,22)
  rack.disk(slate,p(x,y,.164),Z,.032,.194,22)
  rack.disk(iron,p(x,y+.058,.174),Z,.038,.174,22)
  const pinion=p(x+.026,y+.062,.288),joint=[c.base-.106,c.floor+.173,.271]
  rack.rod(iron,p(x,y,.265),pinion,.023)
  column.rod(silver,pinion,joint,.015)
  column.rod(iron,lerp(pinion,joint,.279),lerp(pinion,joint,.74),.019)
  for(const end of [joint,pinion]){
    column.disk(steel,end,Y,.012,.047)
    column.disk(slate,end,Z,.014,.052)
  }
  const sx=truck?-.298:.347,sy=truck?-.016:.078,radius=truck?.016:.012
  bar.disk(iron,p(sx,sy,0),Z,radius,.699)
  for(const s of sides){
    const inner=p(x,y,s*.338),outer=p(truck?-.112:.11,.028,s*(v-.034))
    rack.rod(steel,inner,outer,.012)
    rack.rod(iron,outer,p(truck?-.028:.026,.073,s*v),.019)
    rack.disk(steel,outer,Y,.021,.043)
    for(let i=0;i<8;i++)rack.disk(black,lerp(inner,outer,.043+i*.04),axis(inner,outer),.029-i*.0014,.009)
    const shoulder=p(x,y,s*.292)
    rack.disk(slate,shoulder,Z,.037,.033)
    sub.rod(iron,shoulder,truck?p(-.159,-.061,s*.306):p(.299,.022,s*.265),.018)
    const seat=p(sx,sy,s*.343)
    bar.disk(black,seat,Z,radius+.009,.048)
    sub.rod(steel,seat,truck?p(-.159,-.061,s*.306):p(.299,.009,s*.263),.014)
    const tip=truck?p(-.052,.028,s*(v-.092)):p(.124,.094,s*(v-.061))
    const bends=truck?[p(-.283,-.038,s*.473),p(-.166,-.052,s*.535),p(-.071,-.026,s*.556)]:
      [p(.33,.103,s*.444),p(.259,.078,s*.554),p(.196,.082,s*.582)]
    bar.path(iron,[seat,...bends,tip],radius,24)
    const end=truck?p(-.052,-.082,s*(v-.092)):p(.064,.153,s*(v-.043))
    bar.rod(steel,tip,end,.009)
    for(const q of [tip,end])bar.disk(slate,q,X,.016,.031)
  }
}

function structure(c) {
  const layout=c.floorLayout
  if(layout)underfloor(c,layout)
  const {running:r,axis:a,item,floor,base,front,rear}=c
  const ladder=r.rearSuspension==='solid'
  const sideMembers=item(ladder?'Boxed ladder frame rails':'Reinforced underfloor side members','frame',[0,.126,0])
  const cross=item(ladder?'Frame crossmembers':'Floor braces and crossmembers','frame',[0,-.124,0])
  const beamHeight=ladder ? .129 : .068
  const railY=floor-beamHeight*.55
  for(const s of sides) {
    const z=s*r.rail
    const stations=[[r.railFrontX??front+.176,c.tire+.124],[-a+.121,c.tire+.125],[-a+.487,railY],
      [a-.52,railY],[a-.151,(c.tireRear??c.tire)+.129],[(c.rearBumper??rear)-.176,(c.tireRear??c.tire)+.129]]
    for(let i=1;i<stations.length;i++) {
      const p=[...stations[i-1],z], q=[...stations[i],z]
      sideMembers.bar(slate,p,q,beamHeight,.079)
      sideMembers.bar(iron,add(p,Y,.45*beamHeight),add(q,Y,.45*beamHeight),.009,.083)
    }
    // The two Bronco wheelbases have dedicated through-members and mounts.
    for(const x of layout?.braces??(isBronco(c.id)?[]:[-.627,.08,.642])) {
      sideMembers.bar(slate,[x,railY,z],[x,floor-.015,s*c.width*.387],.047,.053)
      sideMembers.disk(iron,[x,railY,s*r.rail],Y,.029,.062)
      if(c.motor.electric==='phev' && Math.abs(x-c.motor.battery[0])<.48){
        // Carry the brace over the pack instead of passing through the lid.
        cross.bar(iron,[x,floor-.023,z],[x,floor-.023,s*.129],.018,.026)
      }else cross.bar(iron,[x,railY,z],[x,floor-.021,s*(layout?layout.tunnel+.026:.129)],.038,.037)
    }
  }
  for(const axle of c.axles) {
    const {x,radius:y,front:first,label,sign:d}=axle
    const point=(dx,dy,w)=>[x+dx,y+dy,w]
    const honda=first&&['accord','civic','hrv'].includes(c.id)
    if(honda){
      // Tie the rails together below the Honda cooling stack. The generic
      // member would intersect the passenger-side accessory drive.
      const x=r.radiatorX+(c.id==='accord'?0:.082)
      const height=c.id==='hrv'?.284:.269
      cross.box(iron,[x,height,0],[.051,.031,r.rail*2])
      for(const s of sides)cross.bar(slate,[x,height,s*r.rail],
        [x,c.tire+.124,s*r.rail],.059,.056)
    }else cross.box(iron,point(d*.413,.125,0),[.066,.077,r.rail*2])
    if(axle.suspension==='beam')continue
    const bar=item(label+'anti-roll bar and links','suspension',[d*.39,-.075,0])
    const ford=first&&(isBronco(c.id)||c.id==='edge')
    const edge=first&&c.id==='edge'
    if(c.design?.stabilizer)c.design.stabilizer(bar,axle,r)
    else if(!ford)bar.disk(iron,point(d*.253,.04,0),Z,.016,.711)
    const solid=axle.suspension==='solid'
    const sub=item(label+(solid?'lateral rod brackets':'suspension cradle and mounts'),'frame',[d*.233,-.211,0])
    if(edge)edgeFrontCradle(sub,point,r)
    if(ford)fordFrontLinks(c,axle,point,bar,sub)
    if(c.design?.cradle)c.design.cradle(sub,axle,r)
    if(solid&&c.design?.rearLocator)c.design.rearLocator(c,axle,sub)
    else if(solid) {
      const panhard=item('Rear Panhard rod','suspension',[.361,-.103,.03])
      const left=point(.167,.104,r.rail), right=point(.167,.009,-r.rail)
      panhard.rod(steel,left,right,.017)
      for(const p of [left,right])joints(panhard,p,X)
      sub.bar(slate,right,point(0,0,-r.rail),.049,.056)
      sub.bar(slate,left,point(.167,.138,r.rail),.053,.056)
    }
    const pivot=honda?(r.frontPivot??.307):.307
    for(const s of sides) {
      const v=uprightZ(axle)
      if(!ford&&!c.design?.stabilizer){
        bar.path(iron,[point(.253*d,.04,s*.332),point(.253*d,.04,s*(v-.07)),
          point(.176*d,.032,s*v),point(.076*d,.017,s*v)],.016)
        bar.rod(steel,point(.076*d,.017,s*v),point(.033*d,-.076,s*v),.011)
        bar.disk(black,point(.253*d,.04,s*r.rail),Z,.024,.047)
      }
      if(solid||edge||c.design?.cradle)continue
      sub.box(slate,point(0,-.066,s*pivot),[.388,.056,.069],.009)
      for(const t of sides) {
        const p=point(.159*t,-.061,s*(pivot-.001)), q=point(.159*t,.122,s*r.rail)
        sub.bar(iron,p,q,.066,.071)
        joints(sub,q,Y)
      }
    }
    if(solid)continue
    if(!edge&&!c.design?.cradle)for(const t of sides) {
      sub.path(slate,[point(.18*t,-.062,-pivot),point(.18*t,-.072,-.204),point(.18*t,-.122,0),
        point(.18*t,-.072,.204),point(.18*t,-.062,pivot)],.026)
    }
    if(!first && r.rearSteer) {
      // Rear spindle actuator and toe links share the outer knuckle hard points.
      // Neutral position. The viewer has no road speed or steering input.
      const unit=item(r.rearSteerName??'Integral Active Steering rear actuator','suspension',[.39,.166,0])
      unit.disk(slate,point(.159,-.022,0),Z,.041,.497,20)
      unit.disk(iron,point(.159,-.022,0),Z,.047,.182,20)
      unit.disk(steel,point(.213,.025,.024),Z,.036,.134,18)
      unit.box(iron,point(.189,.002,-.067),[.101,.106,.036],.01)
      for(const s of sides) {
        const v=uprightZ(axle)
        unit.box(slate,point(.159,-.04,s*.213),[.071,.071,.044],.008)
        unit.disk(steel,point(.159,-.022,s*.279),Z,.017,.097)
        for(let j=0;j<8;j++)unit.disk(black,point(.159,-.022,s*(.25+j*.009)),Z,.031-j*.0016,.006)
        const link=item('Rear '+side(s).toLowerCase()+'steering toe link','suspension',[.239,-.123,s*.28])
        const start=point(.159,-.022,s*.317),end=point(.076,-.036,s*v)
        link.rod(steel,start,end,.014)
        link.rod(iron,end,point(0,0,s*v),.019)
        for(const p of [start,end])joints(link,p,Y)
      }
    }
    if(first&&c.design?.steering)c.design.steering(c,axle)
    else if(first&&!ford) {
      const rack=item(r.hydraulic?'Hydraulic steering rack and tie rods':'Steering rack, assist motor and tie rods','suspension',[.057,.026,.29])
      const column=item('Steering intermediate shaft and two universal joints','suspension',[-.061,.17,.37])
      rack.disk(steel,point(.172,.046,0),Z,.029,.748)
      if(r.hydraulic) {
        rack.disk(slate,point(.172,.046,0),Z,.035,.384)
        for(const s of sides)rack.path(steel,[point(.172,.046,s*.17),point(.19,.086,s*.139),point(.217,.103,.271)],.004)
      } else rack.disk(slate,point(.19,.102,.159),Z,.039,.184)
      const pinion=point(.204,.113,.288), joint=[base-.106,floor+.173,.271]
      rack.rod(iron,point(.18,.048,.26),pinion,.023)
      column.rod(silver,pinion,joint,.015)
      column.rod(iron,lerp(pinion,joint,.279),lerp(pinion,joint,.74),.019)
      for(const end of [joint,pinion]) {
        column.disk(steel,end,Y,.012,.047)
        column.disk(slate,end,Z,.014,.052)
      }
      for(const s of sides) {
        const v=uprightZ(axle)
        rack.rod(steel,point(.173,.045,s*.35),point(.11,.015,s*v),.012)
        rack.rod(iron,point(.11,.015,s*v),point(.004,.022,s*v),.02)
        for(let i=0;i<8;i++)rack.disk(black,point(.172-i*.002,.044-i*.001,s*(.371+i*.012)),Z,.03-.0015*i,.01)
      }
    }
  }
  if(c.design?.fuelTank)return c.design.fuelTank(c)
  const tank=item('Saddle fuel tank, pump and straps','frame',[.241,-.207,-.293])
  const ty=floor+.03, tx=c.motor.electric==='phev'?a-.487:a-.698
  for(const s of sides) {
    tank.box(slate,[tx,ty,s*.309],[.441,.146,.266],.038)
    tank.disk(steel,[tx,ty+.066,s*.311],Y,.051,.018)
    for(const x of [tx-.107,tx+.107])tank.path(iron,[[x,ty+.032,s*.176],[x,ty-.068,s*.204],
      [x,ty-.075,s*.396],[x,ty-.069,s*.438],[x,ty+.054,s*.438]],.009)
  }
  tank.path(black,[[tx,ty+.051,-.224],[tx,ty+.08,0],[tx,ty+.051,.224]],.017)
}

const uprightZ=axle=>axle.z-axle.width*.5-.037

function shaft(c,label,from,to,speed,offset,radius=.028) {
  const dir=axis(from,to)
  const part=c.item(label,'drive',offset,{pivot:from,dir,speed})
  part.rod(steel,from,to,radius,radius,16)
  for(const k of [0,1]) {
    const f=k?-.028 : .028, p=add(k?to:from,dir,f)
    part.disk(slate,p,dir,radius+.017,.043)
    part.disk(silver,p,Z,.013,(radius+.021)*2)
    part.disk(iron,p,Y,.013,(radius+.021)*2)
    part.disk(iron,add(p,dir,f*2),dir,radius+.003,.019)
  }
}

// F90 M xDrive routes power from the through shaft to a chain-driven
// front output. The rear lock is a separate, axle-speed clutch.
// BMW F90 Complete Vehicle, sections 5.2 and 5.3. ATC13 architecture:
// https://bmwtechinfo.bmwgroup.com/tech_training_manual/ST1501%20G12%20Complete%20Vehicle.pdf#page=151
function mTransfer(c,center,ratio) {
  const {item}=c
  const driveName='M xDrive '
  const clutch=item(driveName+'variable multi-plate transfer clutch','drive',[.145,-.157,.151],
    {pivot:center,dir:X,speed:ratio})
  clutch.disk(steel,center,X,.023,.207)
  const hub=add(center,X,.014)
  for(let j=-4;j<=4;j++) {
    clutch.disk(j%2?copper:steel,add(hub,X,j*.0089),X,j%2 ? .062 : .058,.0065,24)
  }
  for(const s of sides)clutch.disk(iron,add(hub,X,s*.044),X,.065,.009,24)
  circle(10,a=>{
    const point=add(add(hub,Y,.058*Math.cos(a)),Z,.058*Math.sin(a))
    clutch.disk(silver,add(point,X,.052),X,.006,.011,6)
  })

  const plane=add(center,X,-.058), offset=.16, r=.043
  const chain=item(driveName+'transfer chain and guides','drive',[-.111,.054,.417])
  for(const s of sides) {
    const p=add(plane,Y,s*r)
    chain.bar(slate,p,add(p,Z,offset),.019,.007)
    for(let i=0;i<14;i++)chain.disk(steel,add(p,Z,offset*i/13),X,.004,.026,7)
  }
  for(const f of [0,1]) {
    const p=add(plane,Z,f*offset)
    const sprocket=item(driveName+(f?'front output':'input')+' sprocket','drive',[-.204,.087,.047+f*.167],
      {pivot:p,dir:X,speed:ratio})
    sprocket.disk(iron,p,X,.037,.021,24)
    sprocket.disk(copper,p,X,.027,.025,20)
    if(f)sprocket.disk(steel,add(p,X,-.011),X,.018,.038)
    circle(20,a=>{
      const point=add(add(p,Y,Math.cos(a)*.038),Z,Math.sin(a)*.038)
      sprocket.box(steel,point,[.018,.008,.006],0,rot(X,a))
    })
    const arc=[]
    for(let i=0;i<=12;i++) {
      const a=Math.PI*i/12
      const point=add(add(p,Y,r*Math.cos(a)),Z,(f?1:-1)*r*Math.sin(a))
      arc.push(point)
      chain.disk(steel,point,X,.004,.026,7)
    }
    chain.path(slate,arc,.005,12,6)
  }
  const actuator=item(driveName+'transfer clutch actuator','drive',[.177,.254,.032])
  const drive=add(add(center,Y,.082),Z,.083)
  actuator.disk(slate,drive,X,.034,.102,18)
  actuator.disk(steel,add(drive,X,.047),X,.036,.015)
  actuator.box(black,add(drive,X,-.054),[.044,.039,.043],.004)
  actuator.rod(iron,add(drive,X,.052),add(hub,X,.06),.016)
  actuator.disk(gold,add(hub,X,.057),X,.045,.009,24)
}

function mRearLock(c,center) {
  const diffName='Active M Differential '
  const lock=c.item(diffName+'locking clutch','drive',[.143,.102,-.231],{pivot:center,dir:Z})
  const hub=add(center,Z,.075)
  lock.disk(slate,hub,Z,.033,.106,20)
  for(let j=0;j<8;j++)lock.disk(j%2?steel:copper,add(center,Z,.031+j*.008),Z,j%2 ? .063 : .059,.0058,24)
  for(const z of [.022,.095])lock.disk(iron,add(center,Z,z),Z,.064,.009,24)

  const ramp=c.item(diffName+'ball ramp and pressure plate','drive',[.247,.223,.27])
  for(const z of [.104,.122])ramp.disk(steel,add(center,Z,z),Z,.058,.007,24)
  circle(6,a=>ramp.put(new T.SphereGeometry(.0061,8,6),gold,
    add(add(add(center,X,.046*Math.cos(a)),Y,.046*Math.sin(a)),Z,.113)))
  circle(24,a=>{
    const p=add(add(add(center,X,.058*Math.cos(a)),Y,.058*Math.sin(a)),Z,.104)
    ramp.box(copper,p,[.006,.008,.006],0,rot(Z,a))
  })
  const actuator=c.item(diffName+'electric actuator','drive',[.326,.307,-.038])
  const p=add(add(center,Y,.088),X,.019)
  actuator.disk(slate,add(p,Z,.045),Z,.033,.104,18)
  actuator.disk(steel,add(p,Z,.083),Z,.036,.014)
  actuator.box(black,add(p,Z,-.025),[.046,.041,.048],.007)
  actuator.disk(iron,add(p,Z,.104),Z,.027,.012,18)
  circle(12,a=>{
    const pos=add(add(add(p,X,.027*Math.cos(a)),Y,.027*Math.sin(a)),Z,.104)
    actuator.box(steel,pos,[.007,.007,.009],0,rot(Z,a))
  })
}

function differential(c,axle,center,ratio) {
  const {front,sign:d,suspension,z,label}=axle
  const live=suspension==='solid'
  const housing=c.item(c.id?.startsWith('bronco')?(live?'Rear differential - Dana 44 M220 and solid axle tubes':'Front differential - M190'):label+(live?'differential and solid axle tubes':'final drive housing'),'drive',[.278*d,-.137,0],{housing:true})
  const size=live ? .128 : .098
  housing.disk(iron,center,Z,size,.157,24)
  housing.disk(slate,center,Z,size*.76,.256,24)
  for(const s of sides) {
    housing.disk(steel,add(center,Z,.128*s),Z,.048,.043)
    if(live)housing.rod(slate,center,[center[0],center[1],s*(z-.096)],.052,.039)
    circle(9,a=>housing.disk(silver,add(add(add(center,Z,.08*s),Y,size*.842*Math.sin(a)),X,size*.842*Math.cos(a)),Z,.008,.014,6))
  }
  const nose=add(center,X,-d*.199)
  housing.rod(iron,nose,center,.046,.083,18)
  const split=!front&&c.running.torqueSplitter
  if(split)splitter(c,center,housing)
  const diff=c.item(label+(split?'torque splitter input and crown wheel':'differential carrier and crown wheel'),'drive',[d*.098,.15,.151],{pivot:center,dir:Z})
  if(c.design?.differential)c.design.differential(c,center)
  else diff.disk(steel,center,Z,.047,.191)
  diff.disk(copper,center,Z,size*.763,.023,32)
  const teeth=c.running.pinionTeeth??12
  const count=Math.round(ratio*teeth)
  circle(count,a=>{
    const r=size*.777,p=add(add(center,X,r*Math.cos(a)),Y,r*Math.sin(a))
    diff.box(silver,p,[.011,.007,.021],0,rot(Z,a).multiply(rot(Y,.252)))
  })
  if(!front&&c.activeM)mRearLock(c,center)
  const pinion=c.item(label+'drive pinion and flange','drive',[-d*.137,.081,-.142],{pivot:nose,dir:X,speed:ratio})
  pinion.rod(steel,nose,add(center,X,-d*.061),.017)
  pinion.disk(slate,nose,X,.043,.02)
  const gear=add(center,X,-d*.083)
  pinion.disk(gold,gear,X,.026,.027)
  circle(teeth,a=>pinion.disk(steel,add(add(gear,Y,.026*Math.cos(a)),Z,.026*Math.sin(a)),X,.004,.024,6))
  return nose
}

// Split the rear input between two driven clutch drums. Each output
// is coupled by its own plate stack rather than an open differential.
function splitter(c,center,housing) {
  for(const s of sides) {
    const hub=add(center,Z,s*.108)
    housing.disk(iron,hub,Z,.081,.086,24)
    const clutch=c.item('Rear torque splitter '+side(s).toLowerCase()+'wet clutch','drive',
      [.13,.136,s*.265],{pivot:hub,dir:Z})
    for(let i=-5;i<=5;i++)
      clutch.disk(i%2?copper:steel,add(hub,Z,i*.006),Z,i%2?.059:.067,.0045,22)
    clutch.disk(steel,hub,Z,.022,.097)
    const actuator=c.item('Rear torque splitter '+side(s).toLowerCase()+'actuator','drive',[.22,.17,s*.14])
    actuator.disk(slate,add(hub,Y,.091),X,.026,.089)
    actuator.box(iron,add(hub,Y,.071),[.063,.038,.043],.005)
  }
}

function drivetrain(c) {
  const {motor:m,drive,axles,item,running:r}=c
  const origin=m.output
  const awd=drive==='awd'||drive==='4wd'
  const ratio=r.finalDrive??m.finalDrive??3
  const transfer=add(origin,X,.086)
  // Offset the M190 input and transfer output together, clear of the 10R60.
  const drop=isBronco(c.id)?.222:.16
  if(awd) {
    const box=item(r.torqueSplitter?'Angle drive housing':r.quattroCenter?'Self-locking centre differential case':c.id==='edge'?'8F35 power transfer unit (PTU)':drive==='4wd'?'Two-speed transfer case':'All-wheel-drive transfer case','drive',[-.018,.22,.241],{housing:true})
    box.disk(iron,transfer,X,.094,.181,22)
    const z=m.transverse||m.frontOutput?0 : drop
    box.box(steel,add(transfer,Z,z/2),[.141,.134,z+.064],.023)
    if(r.torqueSplitter) {
      const bevel=item('Angle drive bevel gears','drive',[.083,.193,.16],{pivot:origin,dir:Z})
      bevel.disk(steel,origin,Z,.078,.024,28)
      const output=item('Angle drive pinion','drive',[.14,-.217,0],{pivot:origin,dir:X,speed:ratio})
      output.disk(steel,transfer,X,.018,.205)
      output.disk(copper,add(origin,X,.072),X,.036,.025,22)
    } else if(r.quattroCenter) {
      const carrier=item('Self-locking centre differential carrier','drive',[.085,-.16,0],{pivot:transfer,dir:X,speed:ratio})
      carrier.disk(iron,transfer,X,.023,.204)
      for(const s of sides)carrier.disk(copper,add(transfer,X,s*.047),X,.063,.012,24)
      circle(6,a=>{
        const pivot=add(add(transfer,Y,Math.cos(a)*.047),Z,Math.sin(a)*.047)
        carrier.disk(steel,pivot,X,.016,.082,16)
      })
      box.disk(iron,add(transfer,Z,z),X,.056,.162)
      const takeoff=item('Front output gears','drive',[.11,.23,.15],{pivot:origin,dir:X,speed:ratio})
      takeoff.disk(steel,add(origin,X,.021),X,.079,.019,28)
      const output=item('Front output flange','drive',[.11,.2,.24],{pivot:add(origin,Z,z),dir:X,speed:-ratio})
      output.disk(copper,add(add(origin,Z,z),X,.021),X,.081,.019,28)
    } else if(c.activeM) {
      box.disk(iron,add(transfer,Z,z),X,.057,.161)
      mTransfer(c,transfer,ratio)
    } else if(c.design?.transfer) {
      box.disk(iron,add(transfer,Z,z),X,.057,.161)
      c.design.transfer(c,transfer,ratio)
    } else {
      const clutch=item('Transfer shaft and clutch pack','drive',[.111,-.153,.157],{pivot:origin,dir:X,speed:ratio})
      clutch.disk(steel,transfer,X,.027,.207)
      for(let j=0;j<9;j++)clutch.disk(j%2?iron:copper,add(transfer,X,(j-4)*.013),X,.064,.01,18)
      if(!m.transverse&&!m.frontOutput) {
        box.disk(iron,add(transfer,Z,z),X,.057,.161)
        for(const sign of sides)clutch.disk(gold,add(transfer,X,.067*sign),X,.066,.01,20)
      }
    }
  }
  for(const axle of axles) {
    if(!axle.driven)continue
    const {front,x,radius:y,z,sign:d,label,suspension}=axle
    const internal=front&&(m.transverse||m.frontOutput)
    const diff=internal?(m.frontOutput??origin):[x,y,front ? drop : 0]
    if(!internal) {
      const nose=differential(c,axle,diff,ratio)
      if(front) {
        const takeoff=awd?add(origin,Z,drop):origin
        shaft(c,'Front propeller shaft and joints',nose,takeoff,ratio,[0,-.156,.297])
      } else {
        const tail=awd?add(transfer,X,.091):origin
        const needsSupport=!c.id?.startsWith('bronco')&&nose[0]-tail[0]>1.565
        if(needsSupport) {
          const mid=lerp(tail,nose,.53)
          shaft(c,'Intermediate propeller shaft',tail,mid,ratio,[-.102,-.165,-.121])
          shaft(c,'Rear propeller shaft and joints',mid,nose,ratio,[.089,-.169,-.123])
          const bearing=item('Propeller shaft centre bearing','drive',[0,.194,-.134])
          bearing.disk(iron,mid,X,.063,.062)
          bearing.disk(black,mid,X,.048,.069)
          bearing.box(slate,add(mid,Y,.053),[.058,.014,.227])
          // Bridge the bearing to the folded tunnel edges. In the PHEV the
          // support instead lands on a crossbar above each battery cover.
          if(c.floorLayout){
            const support=item('Centre bearing support brackets','frame',[.077,.216,-.093])
            const {stop,tunnel}=c.floorLayout
            for(const s of sides){
              const foot=[mid[0],c.floor+.016,s*(tunnel+.008)]
              const top=add(add(mid,Y,.053),Z,s*.103)
              support.bar(iron,top,foot,.025,.022)
              support.box(slate,foot,[.056,.011,.036],.003)
              support.disk(steel,add(foot,Y,.008),Y,.009,.009,6)
              if(mid[0]>stop && m.electric==='phev'){
                const seat=[mid[0],c.floor-.021,s*(tunnel+.008)]
                support.bar(iron,foot,seat,.034,.026)
                support.bar(slate,seat,[mid[0],seat[1],s*r.rail],.016,.036)
              }
            }
          }
        } else shaft(c,'Rear propeller shaft and joints',tail,nose,ratio,[0,-.184,-.141],.032)
      }
    }
    for(const s of sides) {
      const live=suspension==='solid'
      const a=add(diff,Z,s*(front?.15:(r.rearFlange??.15))), b=[x,y,s*(z-.064)]
      const dir=axis(a,b)
      const axleName=label+(s>0?'left ':'right ')+(live?'splined axle shaft':'CV half shaft and boots')
      const body=item(axleName,'drive',[d*.065,-.138,.279*s],{pivot:a,dir,speed:s})
      body.rod(steel,a,b,.018)
      for(const t of [0,1]) {
        const p=t?b:a
        const inward=t?-1 : 1
        body.disk(iron,add(p,dir,.026*inward),dir,.041,.056)
        if(!live) {
          body.disk(silver,add(p,dir,.051*inward),dir,.042,.011)
          for(let i=0;i<6;i++)body.disk(black,add(p,dir,(.064+i*.011)*inward),dir,.043-i*.004,.009)
        }
      }
    }
  }
}

function cooling(c) {
  const {front,motor:m,item,low,running:r}=c
  const oy=m.origin[1],ports=m.coolant
  const x=r.radiatorX??Math.min(front+.255,Math.min(...ports.map(p=>p[0]))-.139)
  const y=r.radiatorY??oy+.038
  const h=Math.min(.469,c.height*.271), w=r.radiatorWidth??c.width*.529
  const core=item('Radiator and pressure cap','cooling',[-.425,.146,0])
  core.box(slate,[x,y,0],[.031,h,w])
  const air=item('Air conditioning condenser','cooling',[-.535,-.086,0])
  air.box(slate,[x-.043,y,0],[.015,h*.932,w*.953])
  const fins=low?18 : 32
  for(let i=0;i<fins;i++) {
    const shift=h*((i+.5)/fins-.5)
    core.box(steel,[x-.019,y+shift,0],[.008,.005,w])
    air.box(iron,[x-.053,y+shift*.923,0],[.006,.005,w*.954])
  }
  const shroud=item('Fan shroud and motor mounts','cooling',[-.19,.232,0])
  waterCircuit(c,ports)
  const hose=item('Coolant supply and return hoses','cooling',[-.142,.158,-.307])
  for(const s of sides) {
    core.box(black,[x,y,w*.508*s],[.047,h+.028,.048],.008)
    core.box(iron,[x,y+h*.5*s,0],[.048,.014,w])
    const mount=ports[s>0?0 : 1]
    const start=[x+.018,y+h*.379*s,w*.514*(Math.sign(mount[2])||s)]
    const route=c.design?.coolantPath?.(start,mount,s>0)??[start,add(start,X,.056),
      [x+.102,mount[1],start[2]*.896],add(mount,X,-.042),mount]
    hose.path(black,route,.017,17,10)
    if(['corolla','corollahatch','is500'].includes(c.id))
      hose.userData[s>0?'hotPath':'returnPath']=s>0?[...route].reverse():route
    for(const p of [start,mount]){
      hose.disk(steel,p,X,.021,.017)
      for(const sign of sides)hose.disk(iron,add(p,X,sign*.007),X,.022,.002)
      hose.box(steel,add(p,Y,.021),[.014,.009,.014],.002)
      hose.disk(iron,add(add(p,Y,.021),Z,.008),Z,.003,.009,6)
    }
    const p=[x+.053,y,w*.238*s], rad=h*.441
    shroud.lathe(slate,p,X,[[rad,-.029],[rad+.01,-.029],[rad+.01,.029],[rad,.029],[rad,-.029]],32)
    shroud.disk(iron,add(p,X,.033),X,.044,.039)
    fanConnector(shroud,p,s)
    for(const k of sides)shroud.bar(slate,[x+.084,y-h*.44,p[2]-k*.129],[x+.084,y+h*.44,p[2]+k*.129],.009,.009)
    const fan=item(side(s)+'electric cooling fan','cooling',[-.293,-.187,s*.261],{pivot:p,dir:X,speed:9})
    fan.userData.radiatorFan=true
    fan.disk(black,p,X,.041,.032,16)
    circle(7,a=>{
      const base=add(add(p,Y,.031*Math.cos(a)),Z,.031*Math.sin(a))
      const outer=add(add(p,Y,(rad-.007)*Math.cos(a+.25)),Z,(rad-.007)*Math.sin(a+.25))
      fan.bar(slate,base,outer,.016,.047)
    })
  }
  if(c.design?.filler)c.design.filler(core,[x,y+h/2,0])
  else{
    core.disk(black,[x,y+h/2+.023,w*.505],Y,.03,.023)
    core.disk(gold,[x,y+h/2+.036,w*.505],Y,.019,.005)
  }
}

// Factory single outlet and two isolators. The centre pipe grows with
// wheelbase, while the rear bend stays local to the M220 and Panhard rod.
function broncoSilencer(item,a,join,r){
  const rear=item('Rear silencer and tailpipe','exhaust',[.36,-.117,0])
  const anchor=add(r.tip,X,-.109)
  const [,,z]=join
  const cx=a+.429, cy=.359
  rear.path(steel,[join,[a-.166,.422,z],[a-.045,.533,z],[a+.166,.546,z],
    [a+.255,.53,z],[a+.338,.39,z],[cx,.359,z]],.029,36,12)
  rear.disk(iron,[a+.148,.544,z],X,.036,.031,18)
  rear.box(steel,[cx,cy,0],[.196,.143,.62],.051)
  for(const s of sides){
    rear.box(silver,[cx,cy,s*.287],[.199,.146,.012],.006)
    rear.box(iron,[cx,cy,s*.195],[.201,.148,.017],.008)
    rear.rod(iron,[cx,.389,s*.207],[cx,.441,s*.253],.008)
    rear.disk(black,[cx,.454,s*.253],X,.024,.032,16)
    rear.rod(iron,[cx,.469,s*.253],[cx,.498,s*.253],.008)
  }
  rear.path(steel,[[cx,cy,.282],[cx,cy,.338],add(anchor,X,-.024),add(anchor,X,.014)],.028,16,10)
  const tip=item('Exhaust outlet trim','exhaust',[.549,-.052,0])
  const R=r.tipRadius
  tip.lathe(steel,anchor,X,[[.028,0],[R,.027],[R,.104],[R-.002,.109],
    [R-.005,.109],[R-.005,.02],[.028,0]],26)
  tip.disk(black,add(anchor,X,.025),X,R-.003,.004,26)
}

function exhaust({id,item,floor,axis:a,running:r,motor,drive,design}) {
  const bronco=isBronco(id)
  const h=bronco?.36:Math.max(.174,floor-.068,(r.groundClearance??0)+.066)
  const outlets=motor.exhaust
  const single=outlets.length===1
  const join=bronco?[a-.30,h,0]:[a-.272,h+.021,0]
  for(const [i,port] of outlets.entries()) {
    // On a twin-turbo straight six both downpipes emerge on the same side.
    // Separate the two catalyst positions before continuing down the tunnel.
    const parallel=!single && outlets[0][2]*outlets[1][2]>0
    const sign=single?-1:parallel?sides[i]:Math.sign(port[2])||sides[i]
    const z=sign*(bronco?.239:drive==='fwd'&&single ? .064 : .128)
    const prefix=single?'':'Bank '+(i+1)+' '
    const cat=item(prefix+'Downpipe and catalytic converter','exhaust',[-.129,-.126,.374*sign])
    const head=[Math.max(-a+.432,port[0]+.135),h,z]
    const path=[port,[port[0]+.059,lerp(port,head,.576)[1],port[2]],head]
    cat.path(copper,path,.029,14,10)
    cat.disk(iron,port,Y,.038,.02)
    for(let k=0;k<6;k++)cat.disk(steel,add(head,X,k*.012),X,.036,.008)
    const start=add(head,X,.079), end=add(head,X,.394)
    cat.rod(iron,head,start,.029)
    cat.rod(steel,start,add(start,X,.056),.029,.056)
    cat.disk(silver,lerp(start,end,.5),X,.056,.211,20)
    cat.rod(steel,add(end,X,-.056),end,.056,.029)
    cat.disk(iron,add(start,X,.098),Y,.008,.132,6)
    const center=item(prefix+'Centre pipe and resonator','exhaust',[.034,-.126,sign*.297])
    const mid=add(join,Z,z)
    center.rod(steel,end,mid,.029,.029,12)
    center.disk(silver,lerp(end,mid,.42),X,.043,.386,20)
    for(const x of [-.177,.177])center.disk(iron,add(lerp(end,mid,.42),X,x),X,.046,.011)
    if(single)join[2]=z
    else center.path(steel,[mid,[a-.194,h+.049,z*.871],[a-.166,h+.054,0]],.028)
  }
  if(!single) {
    join[0]=a-.166
    join[1]=h+.054
  }
  if(design?.silencer)return design.silencer({item,join,axis:a,running:r})
  if(bronco)return broncoSilencer(item,a,join,r)
  const [tx,ty,tz]=r.tip, count=r.tips
  const dual=count===2||count===4
  for(const s of dual?sides:[1]) {
    const offset=dual?Math.abs(tz)*s:tz
    const rear=item((dual?side(s):'')+'Rear silencer and tailpipe','exhaust',[.36,-.117,dual?s*.433 : 0])
    const cx=tx-.387, cy=ty+.037, cz=offset*.827
    const start=[cx-.174,cy,cz], end=[cx+.174,cy,cz]
    const clearance=Math.max(cy+.079,(r.rearSuspension==='solid' ? .172 : .138)+h)
    const over=[a,clearance,dual?s*.218:offset*.577-.202]
    rear.path(steel,[join,over,[a+.147,clearance-.026,over[2]],start],.028,23,10)
    rear.box(steel,[cx,cy,cz],[.356,.128,dual ? .211 : .332],.043)
    for(const dx of [-.155,.155])rear.box(silver,[cx+dx,cy,cz],[.012,.131,dual ? .214 : .336],.005)
    const tips=item((dual?side(s):'')+'Exhaust outlet trim','exhaust',[.549,-.052,dual?s*.516 : 0])
    const exits=lexusExhaustOutlets(id,s)
    if(exits) {
      // Branch inside the silencer. Each elbow meets a short rolled sleeve
      // squarely, including the lower outlet where the bumper tucks forward.
      for(const {center,radius:R} of exits) {
        const socket=lerp(end,center,.45)
        socket[0]=end[0]-.056
        rear.path(slate,[socket,add(socket,X,.025),add(center,X,-.065),add(center,X,-.045)],R-.009,16,16)
        tips.lathe(r.tipColor,center,X,[[R-.011,-.055],[R,-.04],[R,-.003],[R-.002,0],
          [R-.005,0],[R-.005,-.032],[R-.011,-.055]],32)
        tips.disk(black,add(center,X,-.035),X,R-.004,.004,32)
      }
      continue
    }
    const anchor=[tx-.109,ty,offset]
    rear.path(slate,[end,add(end,X,.041),add(anchor,X,-.029),anchor],.035)
    const n=dual?count/2:count
    for(let i=0;i<n;i++) {
      const rimRadius=r.tipRadius*(n===3&&i===1?(r.centerTipScale??1.15):1)
      const offset=(i-(n-1)*.5)*(r.tipPitch??r.tipRadius*2.25)
      const center=r.tipStack?add(add(anchor,Y,offset*.92),Z,-s*offset*.36):add(anchor,Z,offset)
      if(n===2&&offset*s>0)center[0]-=r.outerTipInset??0
      if(n>1)tips.rod(iron,anchor,add(center,X,.034),rimRadius*.727)
      tips.lathe(r.tipColor,center,X,[[rimRadius*.69,.01],[rimRadius,.027],[rimRadius,.104],[rimRadius-.003,.109],
        [rimRadius-.007,.109],[rimRadius-.007,.054],[rimRadius*.69,.01]],26)
      tips.disk(black,add(center,X,.058),X,rimRadius-.006,.006,26)
    }
  }
}

function settings(id,config) {
  const {front,rear,axis:a,width,height,tire,trackFront,trackRear,floor,base}=config
  const drive=(config.drive??'rwd').toLowerCase()
  const motor={...config.motor}
  const running={
    rim:19,width:.245,lugs:5,spokes:5,pattern:'split',finish:slate,
    caliper:0x315595,rotor:.171,rotorRear:.154,pistons:4,pistonsRear:1,ventedRear:true,
    frontSuspension:'strut',rearSuspension:'multi',rail:.436,damper:iron,spring:slate,
    tips:2,tip:[rear-.012,Math.max(.184,floor-.022),width*.323],tipRadius:.045,tipColor:silver,
    ...config.running,
  }
  if(id==='accord'||id==='civic')Object.assign(running,{rail:.489,frontPivot:.448})
  // Also support stand-alone chassis builds that supply their own spec.
  const fit=config.wheelFit??factoryFitments[id]??{
    pattern:running.pattern,count:running.spokes,finish:'silver',lugs:running.lugs,
    tread:running.slick?'slick':running.terrain?'terrain':'touring'
  }
  if(fit.front)Object.assign(running,{
    rim:fit.front.rim,rimRear:fit.rear.rim,width:fit.front.W,widthRear:fit.rear.W,
    rimWidth:fit.front.rimWidth,rimWidthRear:fit.rear.rimWidth,
    // Race castings can own their center lock instead of using hub studs.
    lugs:running.lugs===0?0:fit.lugs,
  })
  const validPoint=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)
  if(![front,rear,a,width,height,tire,trackFront,trackRear,floor,base].every(Number.isFinite)||
    front>=-a||rear<=a||!['rwd','awd','fwd','4wd'].includes(drive)||
    ![1,2,3,4].includes(running.tips)||!validPoint(running.tip)||
    !['wishbone','strut','multi'].includes(running.frontSuspension)||
    !(['wishbone','multi','solid','strut'].includes(running.rearSuspension)||
      (running.rearSuspension==='beam' && config.design?.rearSuspension))||
    !['split','straight','mesh','blade'].includes(running.pattern)||
    !validPoint(motor.origin))throw new Error('Invalid chassis settings for '+id)
  Object.assign(motor,motorMounts(motor))
  if(!validPoint(motor.output)||motor.coolant.length!==2||!motor.coolant.every(validPoint)||
    (![1,2].includes(motor.exhaust.length)&&!(motor.electric===true&&config.design?.exhaust))||!motor.exhaust.every(validPoint))throw new Error('Invalid chassis connection for '+id)
  return {...config,id,drive,motor,running,fit,tire:fit.front?.R??tire,tireRear:fit.rear?.R??config.tireRear??tire,activeM:['f90','g90','x6','m3','m2'].includes(id)}
}

export function performanceChassis({part,profile,id,config,collectExhaust}) {
  const kit=castingKit(part)
  const c={...settings(id,config),...kit,part,low:profile?.tier==='Low'}
  collectExhaust?.(c.running)
  c.axles=[axleSpec(c,true),axleSpec(c,false)]
  c.floorLayout=floorLayout(c)
  const templates=new Map()
  for(const axle of c.axles) {
    const {x,z,radius:y,rim,width,sign}=axle
    const key=[y,rim,width,axle.rimWidth].join('/')
    // Imported wheel sets fill the rotating hubs during body installation.
    if(!config.importedWheels&&!templates.has(key))templates.set(key,roadWheel(c,axle))
    for(const s of sides) {
      const label=axle.label+side(s).toLowerCase()
      const tire=part(label+Math.round(rim/.0127)+'-inch wheel and tire','wheels',[sign*.299,.054,s*1.16])
      const mesh=config.importedWheels?new T.Group():templates.get(key).clone()
      mesh.position.set(x,y,s*z)
      if(s<0)mesh.rotation.y=Math.PI
      tire.add(mesh)
      kit.rotate(mesh,Z,1)
      const buildBrakes=!axle.front&&nissanDrums[id]?rearDrum:(axle.front&&c.design?.frontBrakes)||c.design?.brakes||brakes
      buildBrakes(c,axle,s,label)
      const buildSuspension=(!axle.front && c.design?.rearSuspension)||suspension
      buildSuspension(c,axle,s,label)
      kit.finish()
    }
  }
  for(const build of [structure,c.design?.drivetrain??drivetrain,c.design?.cooling??cooling,c.design?.exhaust??exhaust]) {
    build(c)
    kit.finish()
  }
  if(c.design?.auxiliaries){
    c.design.auxiliaries(c)
    kit.finish()
  }
  asiaHardware(c)
  kit.finish()
  const rate=c.motor.wheelRate?? .33
  return function animate(seconds,amount,phase,operation) {
    kit.spin(iceDrive(id,seconds,operation?.key,c.motor)??c.design?.wheelAngle?.(seconds,phase,operation)??seconds*tau*rate)
    c.auxiliaryPose?.(seconds,amount,phase,operation)
  }
}
