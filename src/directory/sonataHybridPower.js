import {CatmullRomCurve3,Mesh,MeshBasicMaterial,SphereGeometry,Vector3} from 'three'
import {joint} from '../cars/motorCore.js'
import {X,Y,Z} from '../cars/castings.js'

const iron=0x424c58,steel=0x9baab4,silver=0xd1d9de,black=0x171d24
const bronze=0xad713c,copper=0xe28531,orange=0xff6416,blue=0x4288b7
const sides=[-1,1],tau=2*Math.PI
export const sonataHybridChapters=['all','engine','hybrid','pack','gearbox','drive','suspension','regen','all']

// DN8 HEV, North American Blue. Hyundai's 2026 specifications give the
// motor and pack ratings. The transmission, HSG belt and module packaging
// are schematic. Motor-core coordinates are mm, +Z toward the transaxle.
// https://www.hyundaiusa.com/us/en/vehicles/2026-sonata/blue-hybrid
// https://www.hyundai.com/worldwide/en/brand-journal/lifestyle/new-hybrid
export function sonataHybridPower(rig){
  const {crankEnd,make,surface,moving}=rig
  const start=crankEnd+31,z=start+77
  const hybrid=(label,offset,housing)=>make('hybrid',label,offset,housing)
  const clutch=joint(hybrid('Engine disconnect clutch',[-.16,-.158,.084]),0,0,start)
  const plates=joint(clutch)
  surface(clutch,({disk,sleeve,circle})=>{
    disk(steel,0,0,0,95,12)
    sleeve(iron,0,0,17,97,91,24)
    circle(silver,0,0,-5,83,10,9,10,12)
    for(let i=0;i<3;i++)sleeve(bronze,0,0,8+i*7,89,39,3)
  })
  surface(plates,({sleeve,disk})=>{
    for(let i=0;i<3;i++)sleeve(steel,0,0,11.5+i*7,88,34,3)
    disk(iron,0,0,18,35,22)
    disk(steel,0,0,31,24,6)
  })
  const rotor=joint(hybrid('39 kW traction motor rotor',[.14,-.245,.176]),0,0,z)
  surface(rotor,({disk,circle})=>{
    disk(iron,0,0,0,72,63)
    disk(steel,0,0,0,24,84)
    for(const s of sides){
      circle(s>0?blue:0xd95543,0,0,0,74,6,25,63,8,s*Math.PI/16)
      circle(silver,0,0,s*32,52,18,8,4,12)
    }
  })
  surface(hybrid('Traction motor stator and copper windings',[-.218,.103,.161]),({sleeve,circle})=>{
    sleeve(iron,0,0,z,116,99,65)
    circle(copper,0,0,z,91,17,15,74,30)
    for(const s of sides)circle(bronze,0,0,z+s*37,91,17,17,5,30)
  })
  surface(hybrid('Motor water jacket and clutch housing',[.226,.208,.064],true),({sleeve,circle})=>{
    sleeve(steel,0,0,z,128,117,85)
    sleeve(iron,0,0,start+14,129,115,41)
    circle(silver,0,0,z,127,6,9,87,18)
  })
  moving.push(({theta,shaft,running})=>{
    clutch.rotation.z=theta
    rotor.rotation.z=shaft
    plates.rotation.z=shaft-theta
    plates.position.z=running?0:1.5
  })
  starterGenerator(rig)
  transaxle(rig,z+44)
  batteryCircuit(rig,z)
}

function starterGenerator({crankEnd,make,surface,moving}){
  const z=-crankEnd-65,x=-193,y=-24
  const hsg=make('hybrid','Belt-driven hybrid starter-generator',[-.19,.11,-.212],true)
  surface(hsg,({disk,sleeve,circle,beam})=>{
    sleeve(steel,x,y,z+79,65,51,109)
    circle(iron,x,y,z+79,64,6,13,106,16)
    circle(copper,x,y,z+79,46,10,9,111,24)
    sleeve(iron,x,y,z+136,62,17,6)
    // External tangents join the crank and HSG pulleys. The centerlines
    // run 2 mm beyond each pitch radius to show the belt thickness.
    const phi=Math.atan2(y,x),alpha=Math.acos((62-31)/Math.hypot(x,y)),path=[]
    const arc=(u,v,r,a,b)=>{
      for(let i=0;i<=16;i++){
        const angle=a+(b-a)*i/16
        path.push([u+r*Math.cos(angle),v+r*Math.sin(angle),z])
      }
    }
    arc(0,0,64,phi+alpha,phi+tau-alpha)
    arc(x,y,33,phi-alpha,phi+alpha)
    path.push(path[0])
    for(let i=1;i<path.length;i++)beam(black,z,path[i-1],path[i],4,16)
  })
  const pulley=joint(make('hybrid','Starter-generator pulley and shaft',[-.107,-.104,-.28]),x,y,z)
  surface(pulley,({disk,circle})=>{
    disk(iron,0,0,0,31,20)
    disk(steel,0,0,62,15,151)
    disk(blue,0,0,76,38,102)
    circle(silver,0,0,-11,22,7,5,3,6)
  })
  moving.push(({theta})=>{pulley.rotation.z=theta*2})
}

// Demonstrate locked direct fifth gear (1:1), then a 3.51:1 axle reduction.
// Both input and output keep turning as the engine decouples on overrun.
function transaxle({make,surface,moving,output,spec},start){
  const [x,y,z]=output,gear=(name,offset,housing)=>make('gearbox',name,offset,housing)
  const shell=gear('6-speed automatic case and bellhousing',[.17,.208,.534],true)
  surface(shell,({sleeve,circle,box,beam})=>{
    for(const [a,b] of [[start,z-18],[z+18,start+196]]){
      sleeve(steel,0,0,(a+b)/2,111,101,b-a)
      circle(iron,0,0,(a+b)/2,112,6,8,b-a-4,16)
    }
    for(const s of sides){
      sleeve(iron,x,y,z+s*26,89,79,20)
      for(const h of sides)beam(steel,z+s*23,[65,h*84],[x,y+h*81],13,8)
    }
    box(iron,0,-114,start+98,114,20,178)
  })
  const shaft=gear('6-speed automatic input shaft',[0,.142,.381])
  surface(shaft,({disk,gear})=>{
    disk(steel,0,0,start+95,15,196)
    gear(iron,z,74/spec.finalDrive,20,17)
  })
  const packs=gear('Hydraulic valve body and clutch packs',[0,-.314,.313])
  surface(packs,({box,sleeve,disk})=>{
    box(steel,0,-88,start+98,103,10,167)
    for(let i=0;i<5;i++){
      disk(iron,37,-82,start+34+i*31,6,26,'x')
      disk(bronze,51,-82,start+34+i*31,6,6,'x')
    }
    for(const j of [1,109,176])for(let i=0;i<4;i++)
      sleeve(i%2?bronze:iron,0,0,start+j+i*4,81,54,3)
  })
  for(const [i,dz] of [27,143].entries()){
    const stage=joint(gear('Planetary gearset '+(i+1),[i?.24:-.24,-.217,.37+i*.145]),0,0,start+dz)
    surface(stage,({gear,sleeve,beam,disk})=>{
      sleeve(iron,0,0,0,81,75,22)
      gear(bronze,0,27,18)
      for(let j=0;j<3;j++){
        const a=tau*j/3,u=51*Math.cos(a),v=51*Math.sin(a)
        beam(steel,-10,[0,0],[u,v],17,5)
        disk(steel,u,v,0,7,27)
      }
    })
    for(let j=0;j<3;j++){
      const a=tau*j/3
      surface(joint(stage,51*Math.cos(a),51*Math.sin(a)),({gear})=>gear(steel,0,24,16))
    }
    moving.push(({shaft})=>{stage.rotation.z=shaft})
  }
  const dist=Math.hypot(x,y),r=(dist-74-74/spec.finalDrive)*.5,t=(dist-74-r)/dist
  const middle=joint(gear('Final reduction idler',[.26,-.102,.326]),x*t,y*t,z)
  surface(middle,({gear})=>gear(bronze,0,r,Math.round(r/74*70),17))
  const differential=joint(gear('Front differential and output stubs',[.32,-.117,.137]),x,y,z)
  surface(differential,({disk,gear,circle})=>{
    gear(steel,0,74,70,17)
    disk(iron,0,0,0,46,68)
    disk(silver,0,0,0,19,300)
    for(const s of sides){
      disk(iron,0,0,s*134,27,32)
      circle(steel,0,0,s*34,35,10,9,8,8)
    }
  })
  moving.push(({drive,shaft:a})=>{
    shaft.rotation.z=a
    middle.rotation.z=-drive*74/r
    differential.rotation.z=drive
  })
}

// Under-seat pack placement follows the DN8 HEV owner's manual. The module
// divisions and cable routing illustrate the circuit, not cell service data.
// https://ownersmanual.hyundai.com/full_webhelp/dn8hev/2025/en_us/topic_cpz_qsz_rvb.html
function batteryCircuit({surface,make,local,mounts,moving,crankEnd},z){
  const center=local(mounts.battery)
  const pack=(name,offset,housing)=>joint(make('battery',name,offset,housing),...center)
  surface(pack('270 V lithium battery tray',[0,-.259,0],true),({box})=>{
    box(iron,0,-52,0,410,10,1072)
    for(const s of sides){
      box(iron,201*s,0,0,8,100,1072)
      box(iron,0,0,532*s,399,100,8)
    }
  })
  surface(pack('Battery cover and ribbed seal',[.12,.501,0],true),({box,disk})=>{
    box(steel,0,52,0,410,7,1072)
    for(const s of sides){
      box(black,s*200,47,0,11,3,1064)
      for(let i=-6;i<=6;i++)disk(silver,s*197,57,i*84,5,4,0,6)
    }
    for(let i=-3;i<=3;i++)box(iron,i*48,56,0,11,6,987)
    box(orange,-95,56,0,109,3,67)
  })
  // DN8 HEV pack option 37501. The nine 37512A modules have eight
  // high-voltage cells each. The low-voltage 37507 sits separately.
  const bus=pack('Module interconnects and copper bus bars',[.074,.234,.016])
  for(let j=0;j<9;j++){
    const k=(j-4)*95+(j<4?-47:47)
    const group=pack('Hybrid battery module '+(j+1),[.08,.102,k*.00055])
    surface(group,({box,disk})=>{
      box(black,16,-41,k,324,9,93)
      for(const s of sides)box(iron,16,-4,k+45*s,324,79,4)
      for(let i=0;i<8;i++){
        const z=k+(i-3.5)*10.5
        box(i%2?steel:blue,16,-6,z,312,70,9.7)
        box(silver,16,30,z,308,2,9.7)
        for(const s of sides)disk(copper,16+s*121,34,z,3.6,8,0,6)
      }
    })
    surface(bus,({box})=>{
      for(let i=0;i<7;i++)box(copper,16+(i%2?-121:121),37,k+(i-3)*10.5,10,3,17)
      if(j!==8){
        const gap=j===3?94:0
        box(copper,-105,37,k+47.5+gap/2,11,3,29+gap)
      }
    })
  }
  surface(pack('Integrated 12 V lithium battery and protection relay',[.203,.126,-.21]),({box,disk})=>{
    box(iron,89,-5,-47,176,73,84)
    box(black,89,33,-47,176,6,84)
    for(const s of sides)disk(s>0?0xc74029:steel,89+s*66,39,-47,7,10,0,8)
    box(black,76,39,-47,52,10,56)
  })
  surface(pack('Battery air inlet, blower and duct',[-.211,.16,-.025]),({box,disk,circle,sleeve})=>{
    box(black,-152,-6,-48,118,49,72)
    box(iron,-215,-6,0,23,71,153)
    for(let j=-3;j<=3;j++)box(black,-228,-6+j*9,0,6,4,136)
    disk(black,-61,-2,-80,42,7,'z',28)
    sleeve(iron,-61,-2,-48,42,37,58)
    circle(steel,-61,-2,-48,27,16,4,49,21)
    disk(black,-61,-2,-48,13,53)
  })
  surface(pack('High-voltage contactors and pre-charge relay',[-.16,.146,.24]),({box,disk})=>{
    box(black,-171,-9,250,45,56,428)
    for(const k of [121,210,299]){
      box(iron,-171,18,k,41,41,73)
      for(const s of sides)disk(copper,-171,39,k+24*s,6,7,0,6)
    }
    box(orange,-171,19,413,45,45,89)
  })
  surface(pack('Battery management board and sensing harness',[-.146,.318,-.212]),({box})=>{
    box(0x236360,-171,-5,-291,41,5,362)
    for(let j=-4;j<=4;j++){
      box(black,-174,3,-291+j*38,21,14,26)
      box(silver,-157,5,-291+j*38,8,14,23)
    }
    box(iron,-139,37,0,11,6,956)
  })
  const inverter=make('hybrid','Hybrid power control unit and inverter',[-.135,.352,.253],true)
  surface(make('hybrid','HPCU switching bridge and coolant plate',[-.184,.14,.15]),({box,disk})=>{
    box(blue,16,192,z+111,195,14,214)
    for(const j of [-1,0,1]){
      box(black,16+j*59,211,z+111,51,23,183)
      for(const s of sides)disk(copper,16+j*59,224,z+111+s*66,9,8,0,8)
    }
  })
  surface(inverter,({box,disk,tube})=>{
    for(const s of sides){
      box(steel,16+s*108,203,z+111,7,103,239)
      box(steel,16,203,z+111+s*116,216,103,7)
    }
    box(iron,16,245,z+111,231,8,246)
    for(let i=-5;i<=5;i++)box(silver,16+17*i,260,z+111,8,13,204)
    for(const s of sides){
      for(const t of sides)disk(iron,16+s*101,255,z+111+t*109,6,11,0,6)
    }
    for(const t of [-1,0,1]){
      box(orange,t*21,157,z+7,17,17,25)
      tube(orange,7,[[t*21,124,z],[t*21,139,z],[t*21,156,z+7]])
    }
    // Separate belt-machine leads along the forward side of the engine.
    for(const s of sides)tube(orange,7,[[-94,181+s*10,z+96],[-290,160+s*10,z+56],
      [-288,116+s*10,-72],[-274,35+s*10,-crankEnd+14],[-239,-12+s*10,-crankEnd+14]])
  })
  const wire=make('hybrid','High-voltage battery cables to inverter',[.06,-.169,.275])
  const [x,y,w]=center
  const route=[[123,193,z+154],[206,188,z+174],[292,152,z+171],
    ...[[-1.215,.537,.384],[-1.078,.415,.466],[-.974,.309,.596],[-.904,.292,.595],[-.47,.282,.59],[.128,.282,.59],[.362,.285,.575]].map(local),
    [x-265,y-42,w+477],[x-204,y,w+448]]
  surface(wire,({tube,box})=>{
    for(const s of sides)tube(orange,9,route.map(([u,v,q])=>[u,v,q+s*12]))
    for(const p of [route[0],route.at(-1)])box(orange,...p,33,30,52)
  })
  const path=new CatmullRomCurve3(route.map(p=>new Vector3(...p)))
  const material=new MeshBasicMaterial({color:0xffaa17,toneMapped:false,depthTest:false,depthWrite:false,transparent:true})
  const sphere=new SphereGeometry(22,10,7)
  const pulses=Array.from({length:5},()=>{
    const bead=new Mesh(sphere,material)
    bead.name='Energy pulse'
    bead.renderOrder=10
    wire.add(bead)
    return bead
  })
  moving.push(({phase,seconds,operation,spread})=>{
    const charging=phase==='regen'
    material.color.setHex(charging?0x00b47e:0xffaa17)
    for(const [i,pulse] of pulses.entries()){
      pulse.visible=(!operation||!spread)&&(charging||phase==='pack'||phase==='ev'||phase==='combined'||phase==='hybrid')
      const t=(seconds*.41+i/pulses.length)%1
      path.getPointAt(charging?t:1-t,pulse.position)
    }
  })
}

export function sonataSilencer({item,join,axis,running:r}){
  const [tx,ty,tz]=r.tip
  const rear=item('Rear silencer and tailpipe','exhaust',[.319,-.11,-.35])
  const muffler=[tx-.34,ty+.055,tz+.07]
  const [x,y,z]=muffler
  rear.path(iron,[join,[axis,.214,-.119],[axis+.21,.236,-.223],[x-.261,y,z],[x-.155,y,z]],.026,22,10)
  rear.box(steel,muffler,[.318,.136,.235],.047)
  const tips=item('Twin exhaust outlet trim','exhaust',[.45,-.093,-.474])
  for(const s of sides){
    const a=tz+s*.034,axis=[.8,-.6,0]
    rear.path(iron,[[x+.15,y,z+s*.035],[x+.193,y,z+s*.035],[tx-.096,ty+.054,a],[tx-.05,ty+.0375,a]],.024)
    tips.lathe(iron,[tx,ty,a],axis,[[.024,-.08],[.03,-.063],[.03,0],[.026,0],[.025,-.071]],26)
    tips.disk(black,[tx-.036,ty+.027,a],axis,.025,.005,24)
  }
}

// Control-arm pivots and crossmembers are estimated around the hybrid
// transaxle. Leave a low bridge underneath the motor, clear of its case.
export function sonataCradle(sub,{front,x,radius:y},r){
  const side=front?r.frontPivot:.308,span=front?.155:.077
  for(const s of sides){
    const anchor=(a,h,z)=>[x+a,h,s*z]
    for(const t of sides){
      const pin=anchor(span*t,y-.053,side)
      const head=anchor(.175*t,y+.12,r.rail)
      sub.bar(steel,pin,head,.043,.043)
      sub.disk(iron,pin,Y,.035,.05,20)
      sub.disk(black,head,Y,.031,.073,16)
      sub.disk(silver,head,Y,.013,.091,6)
    }
    sub.bar(iron,anchor(-span,y-.05,side),anchor(span,y-.05,side),.049,.06)
  }
  for(const t of sides){
    const h=front?.162:.244
    const dx=t*(front?.164:.094)
    for(const s of sides)sub.bar(iron,[x+dx,h,s*side],[x+t*span,y-.053,s*side],.036,.04)
    sub.bar(steel,[x+dx,h,-side],[x+dx,h,side],.033,.042)
  }
}

export function sonataStabilizer(bar,{x,front,z,width},r){
  const u=front?-.319:.24,y=front?.167:.364,end=z-width/2-.037
  bar.disk(steel,[x+u,y,0],Z,.012,.834)
  for(const s of sides){
    const p=(dx,dy,v)=>[x+dx,dy,s*v]
    const link=p(front?-.075:.08,.32,end)
    bar.path(steel,[p(u,y,.414),p(u,y,r.rail+.034),p(u*.63,.254,end-.017),link],.012,14,8)
    bar.rod(steel,link,p(.032,.263,end),.008)
    bar.disk(black,p(u,y,r.rail),Z,.019,.037)
  }
}

export function sonataTank({item,axis}){
  const tank=item('Saddle fuel tank, pump and straps','frame',[.24,-.19,-.31])
  const x=axis-.7,y=.278
  for(const s of sides){
    tank.box(iron,[x,y,s*.31],[.441,.145,.262],.044)
    tank.disk(steel,[x,y+.069,s*.309],Y,.054,.017)
    for(const a of [-.134,.134])tank.path(steel,[[x+a,y+.039,s*.18],[x+a,y-.065,s*.194],
      [x+a,y-.076,s*.385],[x+a,y-.063,s*.435],[x+a,y+.045,s*.439]],.008)
  }
  tank.path(black,[[x,y+.044,-.227],[x,y+.066,0],[x,y+.044,.227]],.009)
}
