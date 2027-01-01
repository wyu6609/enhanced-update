import {CylinderGeometry,InstancedMesh,Matrix4,MeshStandardMaterial} from 'three'
import {X,Y,Z} from '../cars/castings.js'

const alloy=0xb4bec4,iron=0x465360,steel=0x899aa4,hose=0x1c242a,poly=0x303940,copper=0xc9854b,hot=0xb49172
const sides=[-1,1]
export const detailedVehicle=id=>['edge','mazda3hatch','bronco2','broncosport'].includes(id)

// Coordinates in metres, based on the installed axle, rail and accessory locations.
// The package envelopes and routing are illustrative, not service dimensions.
export function storage(c){
 const {axis:a,id,item,floor}=c,truck=id.startsWith('bronco'),long=id==='broncosport'
 const liters=truck?(long?78.7:64):id==='edge'?70:50
 const t=item((truck?'In-rail polymer tank':'Saddle fuel tank')+' · '+liters+' L, pump and straps','frame',[.31,-.65,-.35])
 const length=truck?(long?1.19:.97):id==='edge'?.65:.52
 const x=a-.39-length/2,y=truck?.365:floor+.014
 const ports=truck?[.229]:[-.341,.341]
 for(const z of ports){
  const w=truck?.318:.326,h=truck?.218:id==='edge'?.174:.156
  t.box(poly,[x,y,z],[length,h,w],.035)
  t.disk(alloy,[x,y+h/2,z],Y,.057,.014,24)
  for(const u of [-.31,.31]){
   t.path(steel,[[x+length*u,y+.06,z-w/2],[x+length*u,y-h/2,z-w*.44],
    [x+length*u,y-h/2-.008,z+w*.44],[x+length*u,y+.06,z+w/2]],.01)
  }
 }
 if(!truck)t.path(hose,[[x,y,.34],[x,y+.1,.13],[x,y+.1,-.13],[x,y,-.34]],.024)
 const fuel=item('Filler neck, EVAP charcoal canister and fuel feed','frame',[.42,-.26,.81])
 const side=id==='edge'?-1:1
 fuel.path(steel,[[x,y,ports[0]],[x+.15,y+.12,side*.42],[a-.29,y+.21,side*.57],[a,y+.34,side*.65],[a+.13,y+.45,side*(c.width/2-.055)]],.024,26)
 fuel.box(poly,[x-.13,y+.12,ports[0]],[.16,.071,.12],.013)
 for(const dz of [0,.019])fuel.path(dz?hose:steel,[[x,y+.09,ports[0]],[x-.13,y+.138,ports[0]], [x-.36,y,.39+dz],[-a+.4,y,.39+dz],[-a+.18,c.motor.origin[1]+.22,.27],c.motor.pump],.005,38)
}

// Reuse one geometry and one draw per independently moving fastener family.
function bolts(group,points,axis,r=.006){
 const mesh=new InstancedMesh(new CylinderGeometry(r,r,r*1.4,6),new MeshStandardMaterial({color:alloy,metalness:.7,roughness:.45}),points.length)
 const m=new Matrix4()
 if(axis===Z)m.makeRotationX(Math.PI/2)
 if(axis===X)m.makeRotationZ(Math.PI/2)
 points.forEach((p,i)=>mesh.setMatrixAt(i,m.setPosition(...p)))
 mesh.name='Hex fasteners'
 group.add(mesh)
}
function ring(p,axis,n,r){
 return Array.from({length:n},(_,i)=>{
  const a=i*2*Math.PI/n,u=r*Math.cos(a),v=r*Math.sin(a)
  return [p[0]+(axis===X?0:u),p[1]+v,p[2]+(axis===X?u:0)]
 })
}
export function accessories(c){
 const {id,item,part,axis:a,running:r,motor:m,front,rear,tire,floor}=c
 const truck=id.startsWith('bronco'),edge=id==='edge',long=id==='broncosport'
 const [x,y,z]=m.origin,rx=r.radiatorX??Math.min(front+.255,Math.min(...m.coolant.map(p=>p[0]))-.139)
 const ry=r.radiatorY??y+.038,w=r.radiatorWidth??c.width*.529
 const fw=truck?(long?-.84:-.72):edge?-1.03:-.99
 const top=y+(truck?.358:edge?.331:.339)
 const hosePack=item('Coolant hose clamps and radiator end connections','cooling',[-.28,.22,.39])
 for(const p of m.coolant)hosePack.disk(alloy,p,X,.021,.012,20)
 const pump=item('High-pressure fuel pump, regulator and injector feed','engine',[-.13,.49,.42])
 pump.disk(alloy,m.pump,Y,.035,.083,18)
 pump.disk(iron,[m.pump[0],m.pump[1]+.046,m.pump[2]],Y,.027,.025)
 pump.path(steel,[m.pump,[x-.062,y+.35,z+.07],[x-.082,y+.3,z],[x-.082,y+.28,z-.06]],.006)
 const cover=item('Engine shroud and oil filler cap','engine',[-.12,.69,.06],{housing:true})
 cover.box(poly,[x,top,z],truck?[.439,.032,.213]:[.213,.032,.439],.012)
 cover.disk(hose,[x+.055,top+.022,z+.06],Y,.027,.024,20)
 for(let k=-3;k<=3;k++)cover.box(iron,[x+k*.017,top+.017,z-.063],[.007,.006,.079])
 const fast=part('Valve cover bolts','engine',[.04,.79,.08])
 bolts(fast,sides.flatMap(s=>[-.18,-.09,0,.09,.18].map(u=>[x+(truck?u:s*.093),top+.018,z+(truck?s*.093:u)])),Y)
 const cool=item('Expansion reservoir, cap and bleed hoses','cooling',[-.39,.45,-.48])
 const reservoir=[rx+.29,ry+.133,-.493]
 cool.box(0xc4d3ce,reservoir,[.152,.109,.135],.026)
 cool.disk(hose,[rx+.29,ry+.192,-.493],Y,.029,.019,18)
 cool.path(hose,[reservoir,[rx+.123,ry+.112,-.484],[rx,ry+.136,-w/2]],.01)
 const tc=item('Transmission oil cooler, supply and return lines','gearbox',[-.55,.15,.54])
 tc.box(iron,[rx-.071,ry+.101,0],[.023,.115,.42],.009)
 for(let j=0;j<9;j++)tc.box(alloy,[rx-.084,ry+.055+j*.011,0],[.004,.004,.396])
 for(const s of sides)tc.path(steel,[[rx-.071,ry+.1,s*.2],[rx-.06,ry+.09,s*.46],[rx+.08,y,s*.49],[x,y-.06,s*.37],[m.output[0]-.12,m.output[1]+s*.035,m.output[2]]],.006,28)
 const electric=item('12 V battery, hold-down tray, fuse box and wiring loom','engine',[-.47,.37,.75])
 const bx=x-.131,by=truck?.861:y+.211
 electric.box(iron,[bx,by-.096,.464],[.267,.018,.186])
 electric.box(poly,[bx,by,.464],[.248,.179,.168],.012)
 electric.box(hose,[bx+.207,by,.464],[.137,.139,.163],.012)
 for(const s of sides){
  electric.disk(s===1?0xb92724:alloy,[bx+s*.085,by+.099,.506],Y,.013,.024)
  electric.path(s===1?0x923729:hose,[[bx+s*.085,by+.106,.506],[bx+.16*s,by+.105,.53],[bx+.21,by+.06,.49],[x+.16,y+.15,.305],[x+.12,y+.056,z+.19]],.008,32)
 }
 const ac=item('HVAC evaporator, compressor and refrigerant lines','cooling',[.09,.35,-.72])
 ac.box(poly,[fw+.091,y+.301,-.187],[.203,.218,.382],.032)
 ac.disk(alloy,[x-.116,y,z-.165],truck?X:Z,.061,.117)
 for(const s of sides)ac.path(s===1?alloy:hose,[[rx-.043,ry+s*.094,-w*.45],[rx+.11,y,-.473],[x-.116,y,z-.165],[x+.16,y+.16,-.36+s*.025],[fw,y+.301,-.187+s*.041]],.008,32)
 const aux=item('Alternator, serpentine drive, tensioner and starter','engine',[-.36,-.08,-.55])
 const end=(u,v,d)=>truck?[x-.228-d,y+v,z-u]:[x+u,y+v,z-.228-d]
 for(const [u,v,radius] of [[0,0,.062],[-.135,.13,.035],[.114,.056,.041]]){
  aux.disk(alloy,end(u,v,-.044),truck?X:Z,radius+.012,.076,26)
  aux.disk(iron,end(u,v,0),truck?X:Z,radius,.027,26)
  aux.disk(copper,end(u,v,.015),truck?X:Z,.012,.006)
 }
 for(const d of [-.006,.006])aux.path(hose,[[0,-.061],[-.061,-.032],[-.169,.116],[-.148,.162],[-.091,.159],[.127,.094],[.154,.049],[.127,.017],[0,-.061]].map(([u,v])=>end(u,v,d)),.006,48)
 aux.disk(steel,truck?[x+.23,y+.04,.139]:[x+.14,y+.04,z+.22],truck?X:Z,.043,.146)
 const epb=item('Rear electronic parking brake actuators and cables','brakes',[.56,.22,.45])
 for(const s of sides){
  epb.disk(iron,[a+.102,c.tireRear+.062,s*(c.trackRear-.134)],Z,.039,.102)
  epb.path(hose,[[a+.102,c.tireRear+.062,s*(c.trackRear-.134)],[a+.06,floor+.143,s*.56],[a-.273,floor+.025,s*.44]],.006)
 }
 const flange=part('Exhaust flange studs','exhaust',[-.35,-.29,.45])
 bolts(flange,ring(m.exhaust[0],X,6,.033),X,.005)
 const protection=item('Exhaust heat shields and upstream oxygen probe','exhaust',[.19,-.42,-.44])
 const [px,py,pz]=m.exhaust[0]
 protection.disk(alloy,[px+.035,py+.032,pz],Y,.011,.088,6)
 protection.path(hose,[[px+.035,py+.07,pz],[px+.12,py+.12,pz+.057],[fw,y+.192,.18]],.004)
 protection.box(steel,[-a+.63,floor+.052,truck||edge?-.128:-.064],[.403,.009,.189],.004)
 if(truck)armor(c,long)
 if(edge){
  const coupling=item('Rear drive unit disconnect, actuator and wet clutch','drive',[.62,.24,-.34])
  for(let k=0;k<11;k++)coupling.disk(k%2?copper:steel,[a-.242+k*.008,tire,0],X,.071,.006,26)
  coupling.box(iron,[a-.212,tire+.083,0],[.119,.059,.079],.009)
  for(const u of [-a+.195,a-.28])coupling.disk(hose,[u,tire,u<0?.128:0],X,.059,.021,24)
 }
 if(!truck){
  const support=item('Intermediate shaft support bearing and bracket','drive',[-.31,-.19,-.55])
  support.disk(iron,[-a,tire,-.33],Z,.044,.035)
  support.disk(alloy,[-a,tire,-.33],Z,.032,.042)
  support.rod(steel,[-a,tire,-.33],[x,y+.02,-.29],.014)
 }
}
function armor(c,long){
 const {axis:a,item,running:r,front,rear,floor}=c
 const mounts=item('Rubber body isolators and outrigger brackets','frame',[.22,.38,.82])
 const rail=floor-.071
 const cross=item('Boxed center crossmembers','frame',[.1,-.44,.11])
 const spans=long?[-.84,-.42,0,.42,.84]:[-.68,-.24,.24,.68]
 for(const x of spans){
  cross.box(iron,[x,rail+.062,0],[.071,.052,r.rail*2],.008)
  for(const s of sides){
   mounts.bar(steel,[x,rail,s*r.rail],[x,rail+.01,s*.625],.047,.065)
   mounts.disk(hose,[x,rail+.061,s*.625],Y,.044,.061)
   mounts.disk(alloy,[x,rail+.095,s*.625],Y,.032,.007)
  }
 }
 for(const s of sides){
  const hooks=item((s>0?'Rear':'Front')+' recovery eyes','frame',[s*.88,-.27,.14])
  const x=s>0?rear-.49:front+.29
  for(const d of sides){
   const z=d*r.rail
   hooks.path(iron,[[x,.52,z-.04],[x+s*.135,.455,z-.04],[x+s*.169,.451,z],[x+s*.135,.455,z+.04],[x,.52,z+.04]],.017,24)
  }
 }
 for(const [name,x,y,z,l,w] of [['Front bash plate',front+.369,.319,0,.37,.78],
  ['Engine sump guard',-a+.107,.245,0,.51,.64],['Transmission and transfer shield',-a+.83,.234,0,.87,.675],
  ['Fuel tank skid plate',a-(long?.985:.875),.231,.229,long?1.23:1.01,.356]]){
  const guard=item(name,'frame',[x*.31,-.83,z+.1])
  guard.box(iron,[x,y,z],[l,.014,w],.006)
  for(const d of sides){
   guard.box(steel,[x,y+.015,z+d*w*.477],[l,.038,.013])
   for(const q of sides){
    const u=x+q*l*.394
    guard.disk(alloy,[u,y-.009,z+d*w*.411],Y,.011,.012,6)
    guard.bar(iron,[u,y,z+d*w*.48],[u,rail,d*r.rail],.032,.014)
   }
  }
 }
 const planetary=item('Low-range planetary reduction and sliding dog collar','drive',[.18,.43,.58])
 const [x,y]=c.motor.output
 for(let j=0;j<4;j++){
  const t=j*Math.PI/2
  planetary.disk(copper,[x+.073,y+.048*Math.sin(t),.048*Math.cos(t)],X,.021,.035,16)
 }
 planetary.disk(steel,[x+.107,y,0],X,.059,.025,26)
}

export function wheelFasteners(root,r,hub,lugCircle){
 bolts(root,ring([0,0,hub+.027],Z,r.lugs,lugCircle),Z,.01)
}
export function transverseSilencer({item,join,axis,running}){
 const [x,y,z]=running.tip
 const can=item('Transverse rear muffler and inlet','exhaust',[.46,-.34,0])
 can.path(steel,[join,[axis,.418,-.12],[axis+.203,.38,-.12],[x-.28,y+.073,-.12]],.027,28)
 can.box(steel,[x-.28,y+.073,0],[.26,.152,.861],.066)
 for(const s of sides){
  const out=item((s>0?'Left':'Right')+' rolled chrome outlet','exhaust',[.76,-.28,s*.55])
  out.path(hot,[[x-.28,y+.073,s*.414],[x-.244,y+.043,s*z],[x-.1,y,s*z],[x-.02,y,s*z]],.03,20)
  out.lathe(alloy,[x,y,s*z],X,[[.03,-.11],[.045,-.08],[.045,0],[.042,0],[.042,-.036]],28)
  out.disk(hose,[x-.033,y,s*z],X,.042,.002)
 }
}
