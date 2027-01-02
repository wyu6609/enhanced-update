import {LatheGeometry,Vector2} from 'three'
import {joint} from './motorCore.js'
import {X,Y,Z} from './castings.js'

// AMG GT3 Evo. The model uses the M159's cylinder dimensions, two
// wishbones at each corner and forged 18-inch wheels with 325/680 and
// 325/705 racing slicks. Gear pairs follow the standard homologation
// in Mercedes-AMG Drivetrain Manual D, section 4.
// https://www.mercedes-amg.com/en/mercedes-amg-gt3
const carbon=0x24282e,iron=0x565d65,aluminium=0x9da5ac,silver=0xd7dee6
const bronze=0xc39357,gold=0xc79c41,black=0x0c1014
const sides=[-1,1]

export function transmission({make,surface,crankEnd,output,moving}){
  const gearbox=(name,offset,housing)=>make('gearbox',name,offset,housing)
  const [,rise,end]=output,start=end-438,first=crankEnd+87
  const clutch=make('drive','Racing flywheel and multi-plate clutch',[.053,.213,-.284])
  surface(clutch,({disk,circle,sleeve})=>{
    disk(iron,0,0,crankEnd+10,114,17)
    for(let i=0;i<7;i++)disk(i%2?bronze:silver,0,0,crankEnd+24+7*i,80,6)
    sleeve(iron,0,0,crankEnd+48,102,88,58)
    circle(silver,0,0,crankEnd+78,94,9,9,8,12)
  })
  surface(make('drive','Carbon torque tube',[0,-.261,.101],true),({sleeve,circle})=>{
    sleeve(carbon,0,0,(start+first)/2,63,57,start-first)
    for(const z of [first+18,start-18]){
      sleeve(iron,0,0,z,79,54,23)
      circle(silver,0,0,z,71,8,8,29,8)
    }
  })
  const shaft=make('drive','Driveshaft inside carbon torque tube',[0,-.119,.144])
  surface(shaft,({disk})=>{
    disk(iron,0,0,(start+first)/2,23,start-first+41)
    for(const z of [first+19,start-19])disk(aluminium,0,0,z,42,34)
  })
  const input=gearbox('6-speed sequential input shaft',[0,.159,.116])
  const counter=joint(gearbox('Constant mesh countershaft',[.279,-.137,0]),100)
  const pairs=[[12,36],[16,34],[18,30],[21,29],[24,29],[24,26]]
  const free=[]
  surface(input,({gear,disk})=>{
    disk(silver,0,0,start+214,18,428)
    for(let i=0;i<6;i++){
      const [teeth,other]=pairs[i]
      gear(i===5?gold:aluminium,start+44+i*58,teeth*100/(teeth+other),teeth,26)
    }
  })
  surface(counter,({disk,circle})=>{
    disk(iron,0,0,start+218,17,419)
    for(const z of [start+26,start+370])circle(silver,0,0,z,24,5,6,14,14)
  })
  // Only one gear pair is locked to the output shaft. The unused ratios
  // freewheel at their own mesh speeds, even when the user scrubs the tour.
  for(let i=0;i<6;i++){
    const [drive,teeth]=pairs[i],gearNode=joint(counter.parent,100,0,start+44+i*58)
    surface(gearNode,({gear,circle})=>{
      gear(i===5?gold:iron,0,teeth*100/(teeth+drive),teeth,26,Math.PI/teeth)
      circle(silver,0,0,i%2?-15:15,30,9,9,7,8)
    })
    free.push({node:gearNode,ratio:drive/teeth})
  }
  const dogs=[]
  for(let i=0;i<3;i++){
    const pair=(1+2*i)+'-'+(2+2*i)
    const dog=joint(gearbox(pair+' sliding dog ring and splined hub',[.10,-.23,-.20+.22*i]),
      100,0,start+73+i*116+(i===2?4:0))
    surface(dog,({sleeve,circle})=>{
      sleeve(bronze,0,0,0,34,16,17)
      circle(silver,0,0,0,30,6,6,23,8,Math.PI/8)
      for(const s of [-1,1])sleeve(aluminium,0,0,s*6,38,32,4)
    })
    dogs.push(dog)
  }
  const back=gearbox('Reverse gear train and idler',[-.21,-.22,.14])
  const direction=Math.acos((100**2+45**2-81.25**2)/(2*100*45))
  const reverse=joint(back,100,0,start+14)
  const idler=joint(back,45*Math.cos(direction),-45*Math.sin(direction),start+14)
  surface(input,({gear})=>gear(bronze,start+14,17*1.25,17,15))
  surface(idler,({gear})=>gear(silver,0,19*1.25,19,15))
  surface(reverse,({gear})=>gear(iron,0,46*1.25,46,15))
  const selector=gearbox('Sequential shift drum and dog forks',[.12,.225,.25])
  surface(selector,({disk,box,sleeve})=>{
    disk(iron,85,103,start+199,20,362)
    for(let i=0;i<3;i++){
      const z=start+73+i*116
      sleeve(aluminium,85,103,z,27,20,27)
      box(iron,97,61,z,15,57,10)
      sleeve(silver,100,0,z,41,35,10)
    }
  })
  surface(gearbox('Shift cylinder and Festo valve block',[-.19,.32,-.24]),({disk,box,tube})=>{
    disk(aluminium,-8,110,start+155,22,122)
    disk(silver,-8,110,start+227,10,69)
    box(iron,17,110,start+255,54,16,11)
    box(black,-54,92,start+161,33,46,101)
    for(const s of [-1,1]){
      const z=start+155+s*43
      disk(gold,-54,117,z,9,24,0)
      tube(iron,4,[[-54,126,z],[-50,149,z],[-11,148,z],[-8,130,z]])
    }
  })
  surface(gearbox('Barrel position potentiometer and connector',[.09,.29,.43]),({box,disk})=>{
    disk(black,85,103,start+396,24,28)
    disk(bronze,85,103,start+411,13,7)
    box(iron,109,103,start+397,29,18,23)
  })
  surface(gearbox('Transmission oil lines and expansion reservoir',[-.25,-.12,.42]),({disk,tube})=>{
    disk(iron,-93,70,start+283,31,95,0)
    disk(aluminium,-93,120,start+283,23,13,0)
    for(const s of [-1,1])tube(bronze,6,[[-79,-13,start+195+88*s],
      [-115,-12,start+195+88*s],[-121,15,start+259+15*s],[-93,26,start+283+14*s]])
  })
  const outputNode=joint(gearbox('Transaxle output gear and flange',[-.168,.089,.228]),0,rise,end-42)
  const transferRadius=Math.hypot(100,rise)/2
  surface(outputNode,({disk,gear})=>{
    gear(aluminium,0,transferRadius,34,23)
    disk(silver,0,0,23,35,44)
  })
  surface(counter,({gear})=>gear(iron,end-42,transferRadius,34,23,Math.PI/34))
  surface(gearbox('Rear sequential transaxle housing',[.49,.45,-.17],true),({disk,box,sleeve})=>{
    for(const x of [0,100]){
      sleeve(iron,x,0,start+201,88,81,399)
      for(let i=0;i<8;i++)sleeve(aluminium,x,0,start+17+49*i,92,85,7)
    }
    box(iron,81,92,start+199,94,82,397)
    disk(iron,0,rise,end-39,72,66)
  })
  moving.push(({theta,shaft:rotation,operation})=>{
    clutch.rotation.z=shaft.rotation.z=input.rotation.z=theta
    for(const [i,dog] of dogs.entries()){
      const key=operation?.key
      const slide=key==='idle'?0:key==='launch'?(i===0?-4:0):(i===2?4:0)
      dog.rotation.z=-rotation
      dog.position.z=start+73+i*116+slide
    }
    idler.rotation.z=-theta*17/19
    reverse.rotation.z=theta*17/46
    counter.rotation.z=-rotation
    outputNode.rotation.z=rotation
    for(const gear of free)gear.node.rotation.z=-theta*gear.ratio
  })
}

export function wheel({wheel,B,lip,hub,radial,color,edge,fit}){
  // Ten pairs of spokes converge on the single captive lock.
  for(let j=0;j<fit.count;j++)for(const s of [-1,1]){
    const a=(j+.5)*Math.PI*2/fit.count
    const foot=radial(.061,a+s*.073,hub+.01)
    const elbow=radial(.119,a+s*.091,hub+.031)
    const tip=radial(B-.004,a+s*.12,lip-.011)
    wheel.bar(color,foot,elbow,.013,.023)
    wheel.bar(color,elbow,tip,.012,.018)
    wheel.bar(edge,radial(.118,a+s*.091,hub+.041),radial(B-.004,a+s*.12,lip-.002),.003,.002)
  }
  wheel.disk(iron,[0,0,hub+.038],Z,.055,.019,30)
  wheel.disk(gold,[0,0,hub+.051],Z,.046,.027,6)
  wheel.disk(silver,[0,0,hub+.065],Z,.031,.004,24)
  wheel.disk(black,[0,0,hub+.068],Z,.024,.004,24)
  wheel.disk(iron,[0,0,hub+.07],Z,.013,.004,10)
}

export function exhaust({item,motor,running}){
  const [x,y,reach]=running.tip
  for(const s of sides){
    const label=s>0?'Left ':'Right '
    const pipe=item(label+'centre pipe and heat shield','exhaust',[-.186,-.156,s*.524])
    const inlet=motor.exhaust.find(p=>Math.sign(p[2])===s)
    if(running.donorExhaust){
      // Meet the inlet of the imported side silencer behind the vented sill.
      const end=[-.273,.143,s*.904]
      pipe.path(aluminium,[inlet,[-.551,.176,s*.561],[-.443,.15,s*.768],end],.034)
      const silencer=item(label+'side silencer and tailpipe','exhaust',[.269,-.154,s*.859])
      silencer.disk(iron,end,X,.038,.024,18)
      continue
    }
    const mid=[-.232,y,s*.817]
    pipe.path(aluminium,[inlet,[-.551,.176,s*.561],[-.443,y,s*.768],mid],.042)
    pipe.disk(iron,mid,X,.058,.031,18)
    const silencer=item(label+'side silencer and tailpipe','exhaust',[.269,-.154,s*.859])
    silencer.disk(aluminium,[.079,y,s*.817],X,.069,.621,24)
    for(const a of [-.182,.015,.334])silencer.disk(iron,[a,y,s*.817],X,.074,.022,24)
    silencer.path(iron,[[.381,y,s*.817],[.542,y,s*.824],[x-.022,y,s*.87],[x,y,s*.94]],.042)
    const oval=(mat,profile)=>{
      const geometry=new LatheGeometry(profile.map(([r,z])=>new Vector2(r,z)),32)
      geometry.rotateX(s*Math.PI/2).scale(2.06,1,1)
      silencer.put(geometry,mat,[x,y,s*reach])
    }
    oval(aluminium,[[.024,-.092],[.0475,-.036],[.0475,0],[.041,0],[.041,-.055]])
    oval(black,[[.041,-.006],[0,-.006]])
  }
}

export function fuelTank({item}){
  const tank=item('Safety fuel cell and straps','frame',[.441,.314,-.285])
  tank.box(carbon,[1.214,.626,0],[.455,.234,1.016],.036)
  for(const s of sides){
    tank.box(iron,[1.214,.746,s*.336],[.436,.017,.049],.006)
    tank.disk(silver,[1.214,.753,s*.155],Y,.063,.022,20)
  }
}

export function auxiliaries({item,axles}){
  const oil=item('Dry sump oil reservoir and scavenge lines','engine',[-.122,.297,.638])
  oil.disk(aluminium,[-.911,.422,.482],Y,.079,.314,26)
  oil.disk(black,[-.911,.59,.482],Y,.034,.025,16)
  for(const s of sides){
    oil.path(iron,[[-.911,.344+s*.049,.482],[-.842,.289,.373+s*.04],[-.917,.166,.126+s*.036]],.012)
    const label=s>0?'Left ':'Right '
    const duct=item(label+'front brake cooling duct','brakes',[-.393,.076,.532*s])
    duct.path(carbon,[[-1.933,.287,.681*s],[-1.854,.263,.689*s],
      [-1.622,.312,.586*s],[axles[0].x-.143,.341,.714*s]],.049,21,12)
  }
}

// Narrow radial bridges keep the six-piston front calipers clear of the
// 18-inch rim while preserving the GT3's 390 / 355 mm floating discs.
export function brakes({item,running,low},{front,x,z,radius:y,pistons,sign},s,label){
  const R=front?running.rotor:running.rotorRear
  const at=(r,a,w)=>[x-sign*r*Math.cos(a),y+r*Math.sin(a),s*(z+w)]
  const pivot=at(0,0,0)
  const rotor=item(label+'ventilated rotor','brakes',[sign*.176,.013,s*.794],{pivot,dir:Z})
  const n=low?40:64
  for(const d of sides)rotor.lathe(aluminium,at(0,0,d*.012),Z,
    [[R*.57,-.004],[R,-.004],[R,.004],[R*.57,.004],[R*.57,-.004]],n)
  for(let i=0;i<n;i++){
    const a=2*Math.PI*i/n
    rotor.bar(iron,at(.593*R,a,0),at(.983*R,a+.091,0),.004,.015)
    if(i%(n/8)===0){
      rotor.bar(iron,at(.604*R,a,.016),at(.949*R,a+.095,.016),.003,.002)
      rotor.disk(bronze,at(.56*R,a,.018),Z,.007,.008,8)
    }
  }
  rotor.disk(iron,pivot,Z,R*.584,.043,36)
  const hub=item(label+'centre-lock hub flange','suspension',[sign*.085,-.061,.526*s],{pivot,dir:Z})
  hub.disk(iron,pivot,Z,.056,.112,24)
  hub.disk(silver,at(0,0,.074),Z,.033,.075,18)
  const cal=item(label+pistons+'-piston brake caliper and pads','brakes',[-sign*.282,.171,s*.598])
  const metal=running.caliper
  const arc=(r,w)=>Array.from({length:9},(_,i)=>at(r,(i-4)*.108,w))
  for(const d of sides){
    cal.path(black,arc(R-.028,d*.024),.008,16,8)
    for(const r of [R-.041,R-.019])cal.path(metal,arc(r,d*.038),.013,16,10)
    for(let i=0;i<pistons/2;i++){
      const a=(i+.5-pistons/4)*1.66/pistons
      cal.disk(metal,at(R-.033,a,d*.039),Z,.024,.037,18)
      cal.disk(iron,at(R-.033,a,d*.059),Z,.012,.004,16)
      cal.disk(silver,at(R-.033,a,d*.062),Z,.006,.004,6)
    }
  }
  for(const a of [-.352,0,.352]){
    cal.path(metal,[at(R-.019,a,-.037),at(R+.009,a,-.024),
      at(R+.009,a,.024),at(R-.019,a,.037)],.009,10,8)
  }
  cal.path(black,[at(R-.023,.29,-.053),at(R-.011,.491,-.087),
    at(R-.054,.839,-.166),at(R-.041,1.12,-.235)],.005)
}
