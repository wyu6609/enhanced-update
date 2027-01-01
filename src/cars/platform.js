import {factoryFitments} from './factoryFitments.js'
import {factoryTire} from './factoryTire.js'
import {camryDrive} from './iceDrive.js'
import {crvService} from './crvService.js'
import {crvBattery} from './crvBattery.js'
import {crvRatio,crvMotorRate} from './hybridFlow.js'
import * as T from 'three'
import {sportTouringWheel, crvFuelTank, crvStabilizer, hybridExhaust, repairKit, auxiliaryBattery} from './crvRunning.js'
import { castingKit, Casting, tau, X, Y, Z, vec, axis, rot, add, lerp, radial, circle } from './castings.js'

// Metres from the centre of the wheelbase, +Z on the driver's side. The
// packaging is illustrative. Axle and hose datums are shared with the body
// and transverse powertrains. Model references:
// https://hondanews.com/en-US/releases/release-f09141ba9e0061c24e5e5b0bb317a176-the-best-keeps-getting-better-award-winning-honda-cr-v-adds-more-standard-tech-and-new-trailsport-hybrid-trim
// https://pressroom.toyota.com/2024-toyota-camry-style-and-performance-in-americas-best-selling-midsize-sedan/
const dimensions = {
  crv: {axle:1.35001, track:[.80391,.81153], floor:.37, tower:.925, seat:.665, tip:[2.158,.345,.692]},
  camry2020: {xle:true, axle:1.412, track:[.79,.8], floor:.25, tower:.826, seat:.617, tip:[2.342,.269,.616]},
  camry: {axle:1.412, track:[.79,.8], floor:.24, tower:.816, seat:.607, tip:[2.475,.191,.662]},
}
const black=0x131619, carbon=0x25292e, iron=0x414951, steel=0x818b94, alloy=0xc7d0d4
const bronze=0xae8455, red=0xd51a27
function camryWheel({fitment,low,xle}) {
  const root=new T.Group(), rim=new Casting()
  root.add(factoryTire({...fitment,low}))
  const {B,lip}=fitment, paint=xle?0xb9c1c9:0x27292d
  // Keep the five 114.3 mm studs in hub coordinates on both wheel sizes.
  // The barrel seats and spoke tips change independently of that bolt circle.
  rim.lathe(paint,[0,0,0],Z,[[B-.009,-lip-.006],[B+.006,-lip-.006],[B+.006,-lip],[B,-lip],
    [B-.008,-lip+.04],[B-.012,.019],[B,lip-.021],[B,lip],[B+.006,lip],[B+.006,lip+.006],
    [B-.006,lip+.006],[B-.018,.022],[B-.015,-lip+.041],[B-.009,-lip-.006]],low?48:80)
  rim.disk(paint,[0,0,.062],Z,.077,.035,40)
  rim.disk(black,[0,0,.085],Z,.036,.013,32)
  circle(5,a=>{
    rim.disk(black,radial(.05715,a,.077),Z,.017,.016,16)
    rim.disk(alloy,radial(.05715,a,.087),Z,.011,.019,6)
  })

  // Shape the arms before extruding so beveled edges follow each fork.
  const tip=B-.005
  function spoke(points) {
    const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
    const rib=new T.ExtrudeGeometry(shape,{depth:.017,bevelSegments:1,bevelThickness:.0018,bevelSize:.0016})
    const pos=rib.attributes.position
    for(let i=0;i<pos.count;i++) {
      const t=(Math.hypot(pos.getX(i),pos.getY(i))-.064)/(tip-.064)
      pos.setZ(i,pos.getZ(i)+.057+t*(lip-.075)+.011*Math.sin(t*Math.PI))
    }
    rib.computeVertexNormals()
    return rib
  }
  if(xle){
    // Ten narrow pairs with machined silver faces and a chrome oval cap.
    const rib=spoke([[.064,-.009],[.112,-.006],[tip,-.009],[tip,.009],[.112,.006],[.064,.009]])
    circle(10,a=>{
      for(const side of [-1,1])rim.put(rib.clone(),paint,null,rot(Z,a+side*.078))
    })
    rib.dispose()
    for(const [w,h,y] of [[.026,.017,0],[.008,.016,0],[.019,.006,.007]]){
      rim.put(new T.TorusGeometry(.017,.0018,5,28).scale(w/.017,h/.017,1),alloy,[0,y,.093])
    }
  }else{
    // PT758-03200-02. Fourteen arms branch around five small hub openings.
    circle(5,a=>{
      const b=a+Math.PI/5
      rim.box(paint,radial(.109,b,.082),[.011,.056,.016],.002,rot(Z,b))
    })
    for(const [tipDeg,footDeg] of [[11,18],[34,25],[58,48],[82,91],[106,96],[143,120],[168,168]]){
      for(const side of [-1,1]){
        const a=side*(tipDeg-footDeg)*Math.PI/180
        const end=w=>[tip*Math.cos(a)-w*Math.sin(a),tip*Math.sin(a)+w*Math.cos(a)]
        const arm=spoke([[.07,-.009],[.105,-.008],end(-.0055),end(.0055),[.105,.008],[.07,.009]])
        rim.put(arm,paint,null,rot(Z,side*footDeg*Math.PI/180))
      }
    }
    // Small red three-letter centre cap inlay.
    for(const [x,y,w,h] of [[-.016,.006,.013,.003],[-.016,0,.003,.014],[-.006,0,.003,.014],
      [-.001,.006,.011,.003],[-.001,0,.011,.003],[.004,.003,.003,.007],[.003,-.004,.003,.007],
      [.011,0,.003,.014],[.015,.006,.009,.003],[.015,-.006,.009,.003],[.021,0,.003,.011]]) {
      rim.box(red,[x,y,.093],[w,h,.003])
    }
  }
  rim.bake(root,new T.MeshStandardMaterial({vertexColors:true,metalness:xle ? .7:.48,roughness:xle ? .31:.49}))
  return root
}

function corner(c,isFront,s,template) {
  const {honda,xle,axle,track,radius:y,item,rotate,part,tower,seat,low}=c
  const d=isFront?-1 : 1, x=d*axle, z=track[isFront?0 : 1]
  const name=(isFront?'Front ':'Rear ')+(s>0?'left ':'right ')
  const p=(dx,dy,w)=>[x+dx,y+dy,s*w]
  const hub=p(0,0,z)
  const tire=part(name+(honda?'Sport Touring wheel and 235/55R19 tire':xle?'XLE alloy wheel and 235/45R18 tire':'TRD wheel and 235/40R19 tire'),'wheels',[d*.27,.035,s*1.09])
  const assembly=template.clone()
  assembly.position.fromArray(hub)
  if(s<0)assembly.rotation.y=Math.PI
  tire.add(assembly)
  rotate(assembly,Z,1)

  const r=isFront ? (honda ? .16002 : xle ? .15494 : .16383) : (honda ? .15494 : .14)
  const rotor=item(name+(isFront?'ventilated brake disc':'solid brake disc'),'brakes',[d*.18,.022,s*.755],{pivot:hub,dir:Z})
  rotor.disk(iron,p(0,0,z+.014),Z,.076,honda ? .06:.067,28)
  rotor.disk(steel,p(0,0,z+(honda ? .036:.042)),Z,.085,.018,28)
  const faces=isFront?[-.01,.01]:[0]
  for(const delta of faces) {
    const w=isFront ? .004 : .006
    rotor.lathe(alloy,p(0,0,z+delta),Z,[[.073,-w],[r,-w],[r,w],[.073,w],[.073,-w]],low?28 : 44)
  }
  if(isFront)circle(low?18 : 30,a=>rotor.box(iron,p(.12*Math.cos(a),.12*Math.sin(a),z),[r-.085,.005,.013],0,rot(Z,a+.12)))
  const caliper=item(name+(!honda&&!xle&&isFront?'TRD twin-piston caliper':'brake caliper and pads'),'brakes',[-d*.243,.181,s*.562])
  const shade=honda||xle?steel:red
  for(const face of [-1,1]) {
    caliper.box(black,p(-d*(r-.022),0,z+.017*face),[.041,.1,.007])
    caliper.box(shade,p(-d*(r-.022),0,z+.032*face),[.057,.139,.027],.012)
  }
  caliper.box(shade,p(-d*(r+.008),0,z),[.022,.113,.075],.009)
  for(const h of (!honda&&!xle&&isFront?[-.029,.029]:[0])) {
    caliper.disk(shade,p(-d*(r-.024),h,z-.054),Z,.028,.04)
    caliper.disk(iron,p(-d*(r-.024),h,z-.076),Z,.008,.013,6)
  }
  caliper.path(black,[p(-d*.126,.028,z-.066),p(-d*.112,.103,z-.09),p(-d*.073,.147,.629),p(-d*.027,.117,.597)],.005)
  if(!isFront)caliper.disk(black,p(-.122,0,z-.094),Z,.023,.054)
  const bearing=item(name+'wheel bearing and five-stud hub','suspension',[d*.072,.015,.459*s],{pivot:hub,dir:Z})
  bearing.disk(iron,p(0,0,z-.051),Z,.06,.071,20)
  circle(5,a=>{
    const theta=honda?a+Math.PI/2:a
    bearing.disk(steel,p(.05715*Math.cos(theta),.05715*Math.sin(theta),z+.028),Z,.006,.12,7)
  })

  if(isFront||honda) {
    const a=p(isFront ? .04 : 0,0,isFront ? .31 : .135), b=p(0,0,z-.063), dir=axis(a,b)
    const cv=item(name+'CV drive axle and boots','drive',[d*.115,-.147,s*.326],{pivot:a,dir,speed:s})
    cv.rod(alloy,a,b,.017)
    for(const f of [0,1]) {
      const end=lerp(a,b,f), inward=f?-1 : 1
      cv.disk(iron,add(end,dir,inward*.033),dir,.044,.067)
      cv.disk(steel,add(end,dir,inward*.064),dir,.045,.009)
      for(let i=0;i<6;i++)cv.disk(black,add(end,dir,inward*(.076+i*.011)),dir,.045-i*.0046,.009)
    }
  }
  const knuckle=item(name+'upright and ball joint','suspension',[d*.12,.14,s*.382])
  knuckle.disk(iron,p(0,0,z-.104),Z,.071,.053,18)
  knuckle.rod(steel,p(0,-.097,.666),p(0,.123,.648),.029,.035)
  knuckle.disk(iron,p(0,-.09,.666),Y,.036,.049)
  const arm=item(name+(isFront?'lower control arm':'rear lower spring arm'),'suspension',[d*.104,-.213,s*.243])
  for(const sign of [-1,1]) {
    const a=p(sign*(isFront ? .157 : .059),-.066,honda&&isFront ? .463 : .336)
    arm.bar(iron,a,p(0,-.092,.666),.044,.039)
    arm.disk(carbon,a,Y,.036,.055)
    arm.disk(alloy,a,Y,.015,.073,6)
  }
  if(!isFront) {
    if(honda)arm.bar(iron,p(-.115,-.079,.56),p(0,-.087,.56),.092,.035)
    const links=item(name+(honda?'multi-link locating arms':'double-wishbone upper and toe links'),'suspension',[.157,.025,s*.273])
    for(const sign of [-1,1]) {
      const a=p(sign*.132,.112,.373), b=p(0,.097,.652)
      links.rod(iron,a,b,.018)
      links.disk(black,a,X,.03,.05)
    }
    links.rod(steel,p(.153,-.02,.345),p(.074,-.036,.676),.014)
    links.bar(iron,p(-.406,-.061,.536),p(0,-.061,.636),.051,.048)
    links.disk(black,p(-.406,-.061,.536),Z,.032,.072)
  }
  const spring=item(name+(isFront?'MacPherson strut and coil':'coil spring and separate damper'),'suspension',[d*.318,.192,s*.301])
  const bottom=p(isFront?0 : .109,isFront ? .04 : -.049,.644)
  const top=isFront ? [x+.045,tower,s*.594] : [x+.108,seat+.014,s*.61]
  const shaft=axis(bottom,top)
  spring.rod(carbon,bottom,lerp(bottom,top,.61),.027)
  spring.rod(alloy,lerp(bottom,top,.606),top,.011)
  for(let i=0;i<6;i++)spring.disk(black,lerp(bottom,top,.62+i*.033),shaft,.025,.012)
  spring.disk(iron,top,Y,.068,.026,18)
  circle(3,a=>spring.disk(alloy,[top[0]+.048*Math.cos(a),top[1]+.014,top[2]+.048*Math.sin(a)],Y,.009,.019,6))
  const base=isFront?lerp(bottom,top,.334):honda?p(-.115,-.063,.56):p(-.011,-.063,.536)
  const crown=isFront?lerp(bottom,top,.924):honda?[x-.112,seat,s*.562]:[x+.032,seat,s*.538]
  const n=axis(base,crown), u=vec(n).cross(vec(Z)).normalize(), v=vec(n).cross(u)
  const path=[], samples=low?54 : 84
  for(let i=0;i<=samples;i++) {
    const t=i/samples, a=t*tau*6
    path.push(vec(lerp(base,crown,t)).addScaledVector(u,.063*Math.sin(a)).addScaledVector(v,.063*Math.cos(a)).toArray())
  }
  spring.path(honda||xle?iron:red,path,.008,samples,low?5 : 7)
  for(const mount of [base,crown])spring.disk(carbon,mount,n,.076,.014,18)
}

function underbody({honda,xle,item,axle,floor,radius:y,tower,seat}) {
  // The cabin panel belongs to the body. These stampings sit underneath it,
  // with the centre left open for the exhaust and (on the Honda) prop shaft.
  const rails=item('Underfloor reinforcements and side members','frame',[0,-.135,0])
  for(const s of [-1,1]) {
    const z=.606*s
    rails.box(iron,[0,floor-.037,z],[2*axle-.87,.064,.091],.009)
    rails.box(steel,[0,floor-.004,z],[2*axle-.87,.009,.099])
    for(const d of [-1,1]) {
      const front=d<0, x=d*axle, h=front?tower:seat
      const frameZ=front ? (honda ? .526 : .506) : .436
      rails.bar(iron,[x-(honda&&front ? .402 : .48)*d,floor-.035,z],[x-.157*d,y+.109,s*frameZ],.081,.07)
      rails.box(iron,[x+(honda&&front ? .077 : .149)*d,y+.108,s*frameZ],[honda&&front ? .571 : .715,.072,.084])
      const mount=honda&&!front?-.112:.032
      rails.bar(iron,[x+(honda&&!front?mount:.02),y+.112,s*frameZ],[x+(honda?mount:.048),h-.036,s*(honda ? .496:.548)],.085,.062)
      rails.disk(steel,[x+(front ? .045 : mount),h-.031,s*(front ? .594 : (honda ? .562:.538))],Y,.081,.02,20)
    }
  }
  for(const x of (honda?[-.647,-.19,.306]:[-.647,-.19,.306,.803])) {
    for(const s of [-1,1])rails.box(carbon,[x,floor-.03,.418*s],[.056,.042,.416])
  }
  const tank=item('Moulded fuel tank and retaining bands','frame',[.18,-.18,-.392])
  if(honda)crvFuelTank(tank)
  else {
    const tankY=.257
    for(const s of [-1,1]) {
      const outer=.504
      const centre=(.19+outer)/2
      tank.box(carbon,[.706,tankY,centre*s],[.536,.169,outer-.19],.045)
      tank.disk(steel,[.714,tankY+.083,s*centre],Y,.054,.016)
      for(const x of [.561,.861])tank.path(iron,[[x,tankY+.041,s*.193],[x,tankY-.076,s*.211],[x,tankY-.09,s*.273],
        [x,tankY-.09,s*(outer-.059)],[x,tankY-.074,s*(outer-.013)],[x,tankY+.042,s*outer]],.011)
    }
    tank.path(black,[[.712,tankY+.056,.245],[.724,tankY+.078,0],[.712,tankY+.056,-.245]],.02)
  }
  for(const d of [-1,1]) {
    const front=d<0,x=d*axle, label=front?'Front ':'Rear '
    const frame=item(label+'suspension cradle and isolators','frame',[d*.249,-.214,0])
    const bar=item(label+'stabilizer bar and end links','suspension',[d*.398,-.091,0])
    const pos=(dx,dy,w)=>[x+dx,y+dy,w]
    const hybridFront=honda&&front
    for(const s of [-1,1]) {
      frame.box(carbon,pos(0,hybridFront?-.089:-.065,s*(hybridFront ? .463:.331)),[.437,.056,.08],.018)
      for(const t of [-1,1]) {
        const lower=pos(t*.189,-.055,s*(hybridFront ? .502:.338))
        const upper=pos(t*.189,.108,s*(hybridFront ? .526:front ? .506:.436))
        frame.bar(iron,lower,upper,.061,.07)
        frame.disk(black,upper,Y,.043,.062)
        frame.disk(alloy,upper,Y,.018,.078,6)
      }
      if(!honda) {
        bar.path(xle?iron:red,[pos(.26*d,.048,s*.329),pos(.26*d,.048,s*.503),pos(.204*d,.041,s*.568),pos(.09*d,.006,s*.612)],.016)
        bar.rod(steel,pos(.09*d,.006,s*.612),pos(.047*d,-.082,s*.613),.011)
        bar.disk(black,pos(.26*d,.048,s*.409),Z,.024,.043)
      }
    }
    for(const t of [-1,1]) {
      if(honda) {
        // Dropped bridges under the prop shaft. The rear one sets the
        // unladen clearance. Front members sit above the service plate.
        const base=front ? (t<0 ? .263 : .251) : .20828+.024, size=front ? .015:.024
        frame.disk(iron,[x+.195*t,base,0],Z,size,.404,16)
        for(const side of [-1,1])frame.rod(iron,[x+.195*t,base,.20*side],
          pos(.195*t,front?-.091:-.066,(front ? .465:.332)*side),size)
        continue
      }
      frame.path(iron,[pos(.195*t,-.066,-.332),pos(.195*t,-.07,-.195),pos(.195*t,-.129,0),
        pos(.195*t,-.07,.195),pos(.195*t,-.066,.332)],.027,16)
    }
    if(honda)crvStabilizer(bar,front,x)
    else bar.disk(xle?iron:red,pos(.26*d,.048,0),Z,.016,.669)
    if(!front)continue
    const rack=item('Electric steering rack and tie rods','suspension',[.052,.024,.286])
    const rx=honda ? .3:.173, ry=honda ? .086:.045
    rack.disk(steel,pos(rx,ry,0),Z,.031,.757)
    rack.disk(iron,pos(rx+.01,ry+.056,.173),Z,.041,.217)
    const pinion=pos(rx+.025,ry+.099,.338)
    rack.rod(steel,pos(rx+.008,ry+.014,.291),pinion,.021)
    // Match the angled column coming out of the bulkhead in bodyKit.
    const column=honda?[-.871,.885,.39]:[-.974-.106,floor+.173,.271]
    const shaft=item('Intermediate steering shaft and universal joints','suspension',[-.058,.137,.352])
    shaft.rod(steel,pinion,column,.014)
    shaft.rod(iron,lerp(pinion,column,.38),lerp(pinion,column,.745),.019)
    for(const end of [column,pinion]) {
      shaft.disk(iron,end,axis(pinion,column),.023,.036)
      shaft.disk(alloy,end,Z,.011,.053,8)
      shaft.disk(steel,end,Y,.011,.052,8)
    }
    for(const s of [-1,1]) {
      rack.rod(steel,pos(rx,ry,s*.37),pos(.115,.014,s*.683),.012)
      rack.rod(iron,pos(.115,.014,s*.683),pos(honda ? .056:.01,.021,s*.682),.021)
      for(let i=0;i<8;i++)rack.disk(black,pos(rx-.001-i*(honda ? .006:.002),ry-i*(honda ? .002:.001),s*(.382+i*.012)),Z,.029-.0015*i,.011)
    }
  }
  if(!honda&&!xle) {
    const braces=item('TRD underbody V braces','frame',[0,-.256,.067])
    for(const s of [-1,1]) {
      braces.bar(iron,[-.683,floor-.048,s*.587],[-.218,floor-.064,s*.113],.042,.019)
      braces.bar(iron,[.845,floor-.056,s*.588],[.398,floor-.062,s*.111],.042,.019)
      for(const x of [-.218,.398])braces.disk(steel,[x,floor-.065,s*.112],Y,.019,.029,6)
    }
  }
}

function realTimeAWD({item,axle,radius:y}) {
  const pto=item('Power transfer bevel drive','drive',[-.183,.185,-.245],{housing:true})
  pto.box(iron,[-axle+.112,y,0],[.169,.146,.151],.033)
  pto.disk(steel,[-axle+.205,y,0],X,.064,.074,22)
  const carrier=item('Centre support bearing and rubber mount','drive',[0,-.134,-.22])
  carrier.disk(iron,[0,.304,0],X,.062,.074,20)
  carrier.disk(black,[0,.304,0],X,.047,.082,20)
  carrier.box(steel,[0,.357,0],[.057,.016,.229])
  const mid=[0,.304,0], nose=[-axle+.234,y,0], tail=[axle-.252,y,0]
  for(const [label,a,b,d] of [['Front',nose,mid,-1],['Rear',mid,tail,1]]) {
    const dir=axis(a,b)
    const shaft=item(label+' AWD propeller shaft and joints','drive',[d*.101,-.126,.144],{pivot:a,dir,speed:2.533})
    shaft.rod(steel,a,b,.026,.026,16)
    for(const t of [.027,.973]) {
      const p=lerp(a,b,t)
      shaft.disk(carbon,p,dir,.041,.057)
      shaft.disk(alloy,p,Z,.012,.089)
      shaft.disk(iron,p,Y,.012,.089)
    }
  }
  const diff=item('Rear differential and clutch housing','drive',[.391,.14,0],{housing:true})
  diff.disk(iron,[axle,y,0],Z,.102,.194,22)
  diff.disk(steel,[axle-.154,y,0],X,.076,.206,24)
  for(const s of [-1,1]) {
    diff.disk(steel,[axle,y,.108*s],Z,.059,.057)
    circle(8,a=>diff.disk(alloy,[axle+.08*Math.cos(a),y+.08*Math.sin(a),s*.099],Z,.007,.016,6))
  }
  const clutch=item('Rear differential wet clutch pack','drive',[.117,.056,-.237],{pivot:tail,dir:X,speed:2.533})
  clutch.disk(steel,[axle-.179,y,0],X,.022,.175)
  for(let i=0;i<10;i++)clutch.disk(i%2?bronze:iron,[axle-.222+i*.011,y,0],X,.059,.008,20)
  const gear=item('Rear ring gear and differential carrier','drive',[.173,-.146,.054],{pivot:[axle,y,0],dir:Z})
  gear.disk(steel,[axle,y,0],Z,.048,.169)
  gear.disk(bronze,[axle,y,0],Z,.073,.025,30)
  circle(38,a=>gear.box(alloy,[axle+.074*Math.cos(a),y+.074*Math.sin(a),0],[.009,.007,.026],0,rot(Z,a)))
}

function cooling({honda,item,axle,low}) {
  const x=-axle-(honda ? .647:.583), y=honda ? .546 : .447, height=honda ? .434 : .381
  const core=item('Radiator core and coolant end tanks','cooling',[-.422,.034,.026])
  core.box(iron,[x,y,0],[.039,height,1.016])
  for(const s of [-1,1]) {
    core.box(carbon,[x,y,s*.522],[.064,height+.026,.061],.011)
    core.box(steel,[x,y+s*height/2,0],[.054,.024,1.05])
    core.disk(black,[x,y-height/2-.024,s*.416],Y,.027,.037)
  }
  const n=low?18 : 35
  for(let i=0;i<n;i++)core.box(steel,[x-.021,y+height*((i+.5)/n-.5),0],[.006,.004,1.006])
  const condenser=item('Air conditioning condenser and receiver','cooling',[-.634,-.089,0])
  condenser.box(iron,[x-.049,y,0],[.013,height-.02,.974])
  for(let i=0;i<n;i++)condenser.box(steel,[x-.057,y+height*((i+.5)/n-.5),0],[.004,.004,.974])
  condenser.disk(alloy,[x-.052,y,-.503],Y,.021,height-.03)
  condenser.path(steel,[[x-.058,y-.111,-.49],[x-.065,y-.115,-.549],[x+.066,y-.128,-.561],[x+.177,y-.091,-.527]],.009)
  const shroud=item('Twin cooling fan shroud and supports','cooling',[-.197,.218,0])
  const radius=height*.439
  for(const s of [-1,1]) {
    const center=[x+.057,y,s*.243]
    shroud.lathe(carbon,center,X,[[radius,-.035],[radius+.012,-.035],[radius+.012,.034],[radius,.034],[radius,-.035]],36)
    circle(4,a=>{
      const angle=a+Math.PI/4
      shroud.bar(iron,[center[0]+.031,y,s*.243],[center[0]+.031,y+radius*1.2*Math.sin(angle),
        s*.243+radius*1.2*Math.cos(angle)],.009,.012)
    })
    shroud.disk(iron,add(center,X,.037),X,.054,.045,16)
    shroud.box(carbon,[x+.05,y+height*.44,s*.242],[.047,.016,.509])
    const fan=item((s>0?'Left':'Right')+' electric radiator fan','cooling',[-.206,-.183,s*.275],
      {pivot:center,dir:X,speed:9})
    fan.disk(black,center,X,.048,.036,20)
    circle(7,a=>{
      const b=add(add(center,Y,.039*Math.cos(a)),Z,.039*Math.sin(a))
      const tip=add(add(center,Y,(radius-.008)*Math.cos(a+.26)),Z,(radius-.008)*Math.sin(a+.26))
      fan.bar(carbon,b,tip,.018,.053)
    })
  }
  const pipes=item('Upper and lower radiator hoses','cooling',[-.122,.222,-.303])
  const upper=honda?[-1.635,.721,-.33]:[-1.728,.648,-.276]
  const lower=honda?[-1.643,.457,-.304]:[-1.724,.392,-.341]
  for(const [dir,mount] of [[1,upper],[-1,lower]]) {
    const p=[x+.029,y+dir*height*.394,-.521]
    pipes.path(black,[p,add(p,X,.066),[x+.14,mount[1],-.489],add(mount,X,-.066),mount],.019,18,10)
    for(const point of [p,mount])pipes.disk(steel,point,X,.022,.023)
  }
  if(honda){
    const tank=item('Engine coolant reserve tank and lid','cooling',[-.34,.37,-.53])
    tank.box(0xa7c7db,[-1.875,.763,-.443],[.093,.112,.075],.015)
    tank.box(0xe1e5df,[-1.875,.812,-.443],[.098,.036,.081],.009)
    tank.disk(carbon,[-1.875,.842,-.443],Y,.024,.022,18)
    return
  }
  const bottle=item('Coolant recovery tank and pressure cap','cooling',[-.266,.287,.446])
  const pos=[x+.112,y+.122,.532]
  bottle.box(0xa7c7db,pos,[.108,.133,.104],.02)
  bottle.disk(carbon,add(pos,Y,.077),Y,.03,.026,16)
  bottle.disk(0xf6be2d,add(pos,Y,.091),Y,.016,.004)
  bottle.path(black,[add(pos,Y,-.057),[x+.119,y+.025,.545],[x+.056,y,.541],[x+.012,y+.059,.518]],.008)
}

function camryExhaust({item,tip,xle,trdBody}) {
  const inlet=item('V6 Y-pipe and underfloor catalyst','exhaust',[-.112,-.118,-.321])
  const y=.181,z=0
  const rear=[-1.136,.255,-.126]
  const junction=[-.94,y,z]
  inlet.path(0x9e896f,[rear,[-1.051,y,-.124],junction],.028)
  inlet.disk(steel,rear,X,.043,.013,12)
  {
    const front=[-1.851,.248,-.265]
    inlet.path(0x9e896f,[front,[-1.741,.177,-.269],[-1.434,.16,-.195],[-1.117,.161,-.106],junction],.027,22,10)
    inlet.disk(steel,front,X,.044,.017)
  }
  const p=(x,h=0)=>[x,y+h,z]
  inlet.rod(steel,junction,p(-.838),.031)
  for(let i=0;i<7;i++)inlet.disk(iron,p(-.928+.011*i),X,.036,.007)
  inlet.rod(steel,p(-.838),p(-.775),.032,.056)
  inlet.disk(alloy,p(-.677),X,.056,.203,20)
  inlet.rod(steel,p(-.576),p(-.518),.056,.031)
  inlet.disk(iron,p(-.672),Y,.01,.133,6)
  const center=item('Exhaust resonator and centre pipe','exhaust',[0,-.144,-.452])
  center.rod(steel,p(-.518),p(.989),.029)
  center.disk(alloy,p(.021),X,.047,.512,18)
  for(const x of [-.221,.263,.521,.872])center.disk(iron,p(x),X,x<.31 ? .049 : .033,.014)
  const split=[1.727,.215,0]
  center.path(steel,[p(.989),[1.125,y+.034,z],[1.346,.262,0],[1.607,split[1],z],split],.029,22,10)
  for(const s of [-1,1]) {
    const label=s>0?'Left ':'Right '
    const muffler=item(label+(xle?'rear silencer and tailpipe':'TRD cat-back muffler and polished tip'),'exhaust',[.375,-.099,s*.437])
    const x=xle?1.987:trdBody?1.998:2.08, h=xle?.351:trdBody?.30:.219, w=.553
    const start=[x-.171,h,w*s], end=[x+.171,h,w*s]
    muffler.path(steel,[split,[1.766,h,s*.235],[x-.205,h,w*s*.853],start],.028,18,10)
    muffler.box(steel,[x,h,w*s],[.356,.147,.23],.049)
    for(const dx of [-.154,.154])muffler.box(alloy,[x+dx,h,w*s],[.012,.149,.232],.005)
    const outlet=[tip[0]-.114,tip[1],tip[2]*s]
    muffler.path(steel,[end,add(end,X,.042),add(outlet,X,-.021),outlet],.032,12,12)
    if(xle){
      // Rolled lips sit below the outer corners of the XLE valance.
      muffler.lathe(alloy,outlet,X,[[.032,-.016],[.042,.012],[.042,.11],[.039,.114],[.035,.114],[.035,.012],[.032,-.016]],32)
      muffler.disk(black,add(outlet,X,.065),X,.036,.006,28)
    }else{
      muffler.lathe(alloy,outlet,X,[[.033,-.016],[.055,.009],[.055,.108],[.051,.114],[.047,.114],[.047,.012],[.033,-.016]],32)
      muffler.disk(black,add(outlet,X,.032),X,.048,.011,28)
    }
  }
}

export function platform({part,profile,id,trdBody=false,collectExhaust}) {
  if(!Object.hasOwn(dimensions,id))throw new Error('Unknown vehicle platform '+id)
  const {item,rotate,finish,spin}=castingKit(part)
  const {front,tread}=factoryFitments[id]
  const c={...dimensions[id],fitment:{...front,tread},radius:front.R,part,item,rotate,honda:id==='crv',low:profile?.tier==='Low'}
  // The imported TRD has higher recesses and a deeper center diffuser.
  // Keep the live exhaust on the chassis even when the bumper separates.
  if(id==='camry'&&trdBody)Object.assign(c,{trdBody,tip:[2.382,.271,.637]})
  // The CR-V's left finisher is a blank.
  const [x,y,z]=c.tip
  collectExhaust?.({tip:[x,y,c.honda?-z:z],tips:c.honda?1:2})
  const template=c.honda?sportTouringWheel(c):camryWheel(c)
  for(const front of [true,false])for(const s of [-1,1]) {
    corner(c,front,s,template)
    finish()
  }
  for(const step of [underbody,cooling,c.honda?hybridExhaust:camryExhaust]) {
    step(c)
    finish()
  }
  if(c.honda) {
    realTimeAWD(c)
    crvBattery(c)
    repairKit(c)
    auxiliaryBattery(c)
    crvService(c)
    finish()
  }
  // Keep road wheels and half shafts phased with the output stubs of the
  // transaxle in powertrain.js, including the hybrid's EV and regen modes.
  return function animate(seconds,amount,phase,operation) {
    const wheel=c.honda?seconds*tau*crvMotorRate(phase)/crvRatio.motor/crvRatio.final:
      camryDrive(seconds,operation?.key)??seconds*tau*.54*.46
    spin(wheel)
  }
}
