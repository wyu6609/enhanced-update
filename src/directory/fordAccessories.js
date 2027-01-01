import {ExtrudeGeometry,Path,Shape} from 'three'
import {X,Y,Z,axis,circle,lerp,rot} from '../cars/castings.js'

const alloy=0xb4bec4,steel=0x899aa4,iron=0x465360,poly=0x303940,rubber=0x171e23,copper=0xc9854b

// External tangents join the wrap arcs without cutting across a pulley face.
// The inner and outer profiles have the same tangent angles.
function beltProfile(wheels){
 const angles=wheels.map(([x,y,r],i)=>{
  const [u,v,s]=wheels[(i+1)%wheels.length]
  return Math.atan2(v-y,u-x)-Math.acos((r-s)/Math.hypot(u-x,v-y))
 })
 const profile=new Shape(),inside=new Path()
 for(const [path,extra] of [[profile,.005],[inside,0]]){
  wheels.forEach(([u,v,r],i)=>path.absarc(u,v,r+extra,angles.at(i-1),angles[i],false))
  path.closePath()
 }
 profile.holes.push(inside)
 return new ExtrudeGeometry(profile,{depth:.018,curveSegments:8,bevelEnabled:false})
}

export function fordAccessories(c,{rx,ry,w,fw}){
 const {item,motor:m}=c,[x,y,z]=m.origin,edge=m.transverse
 const shaft=edge?Z:X,turn=edge?undefined:rot(Y,Math.PI/2)
 const local=(u,v,l)=>edge?[x+u,y+v,z+l]:[x+l,y+v,z-u]
 // motorCore supplies the rotating crank damper. Centre the belt on its rim.
 const plane=-(m.crankEnd+58)*.001
 const face=(u,v,d=0)=>local(u,v,plane+d)
 const drive=item('Serpentine belt, crank pulley, idler and automatic tensioner','engine',edge?[-.08,-.12,-.68]:[-.61,-.17,.11])
 const crank=[0,0,.062],alt=[edge?.17:-.17,.072,.031],ac=[edge?-.194:.176,.01,.051]
 const idler=[-.023,.156,.033],tension=[.088,.135,.031]
 drive.put(beltProfile([crank,edge?alt:ac,tension,idler,edge?ac:alt]),rubber,face(0,0,-.009),turn)
 drive.disk(steel,face(0,0,-.011),shaft,.063,.002,40)
 function pulley(kit,[u,v,r]){
  kit.disk(iron,face(u,v),shaft,r,.023,32)
  kit.disk(steel,face(u,v,-.012),shaft,r+.002,.002,32)
  kit.disk(poly,face(u,v,-.014),shaft,r-.004,.003,24)
  kit.disk(alloy,face(u,v,-.017),shaft,.011,.008,6)
 }
 for(const wheel of [idler,tension])pulley(drive,wheel)
 drive.disk(alloy,face(idler[0],idler[1],.013),shaft,.021,.019,16)
 drive.disk(steel,face(.056,.09,.012),shaft,.03,.026,20)
 drive.disk(iron,face(.056,.09,-.006),shaft,.018,.012,16)
 drive.rod(alloy,face(.056,.09,.017),face(tension[0],tension[1],.017),.018,.013)

 const gen=item('Vented alternator, stator and regulator','engine',edge?[.34,.12,-.52]:[-.42,.09,.51])
 const [au,av]=alt
 pulley(gen,alt)
 const core=d=>face(au,av,d)
 gen.disk(steel,core(.025),shaft,.019,.033)
 gen.disk(copper,core(.084),shaft,.052,.087,24)
 gen.disk(iron,core(.084),shaft,.056,.028,24)
 gen.disk(poly,core(.139),shaft,.046,.028,20)
 for(const d of [.035,.128])gen.disk(alloy,core(d),shaft,.059,.013,24)
 circle(12,a=>{
  const u=au+.056*Math.cos(a),v=av+.056*Math.sin(a)
  gen.rod(alloy,face(u,v,.037),face(u,v,.127),.005)
  gen.rod(iron,face(u,v,.029),face(au+.027*Math.cos(a),av+.027*Math.sin(a),.029),.004)
 })
 for(const d of [.048,.117])gen.rod(steel,face(au,av,d),face(Math.sign(au)*.086,.036,d),.017)
 gen.disk(0x9e3129,face(au,av+.027,.154),shaft,.012,.018)
 gen.path(rubber,[face(au,av+.027,.162),face(au,av+.058,.177),local(au*.62,.177,0),local(au*.5,.214,.08)],.006,18)

 const start=item('Starter motor, pinion housing and solenoid','engine',edge?[-.34,-.31,.23]:[.18,-.32,.51])
 start.disk(iron,local(-.142,.011,.145),shaft,.041,.13,24)
 start.disk(steel,local(-.142,.011,.083),shaft,.043,.016,20)
 start.rod(alloy,local(-.142,.011,.202),local(-.128,.011,.241),.045,.023,18)
 start.disk(steel,local(-.142,.068,.163),shaft,.023,.09,16)
 start.disk(poly,local(-.142,.068,.112),shaft,.024,.015)
 for(const u of [-.153,-.131])start.disk(copper,local(u,.068,.099),shaft,.006,.013,6)

 const pump=item('A/C compressor, clutch and service manifold','cooling',[-.47,-.22,-.41])
 const [cu,cv]=ac
 pulley(pump,ac)
 pump.disk(steel,face(cu,cv,-.017),shaft,.036,.006,24)
 pump.disk(iron,face(cu,cv,.025),shaft,.044,.028,24)
 pump.disk(alloy,face(cu,cv,.093),shaft,.057,.12,28)
 for(const d of [.042,.131])pump.disk(iron,face(cu,cv,d),shaft,.059,.009,24)
 circle(6,a=>{
  const u=cu+.055*Math.cos(a),v=cv+.055*Math.sin(a)
  pump.rod(steel,face(u,v,.034),face(u,v,.15),.005)
  pump.disk(iron,face(u,v,.031),shaft,.007,.007,6)
 })
 for(const d of [.058,.123])pump.rod(steel,face(cu,cv,d),face(Math.sign(cu)*.093,-.014,d),.016)
 pump.box(steel,face(cu,cv+.054,.114),edge?[.044,.026,.073]:[.073,.026,.044],.005)
 const high=face(cu,cv+.069,.094),low=face(cu,cv+.069,.135)
 for(const p of [high,low])pump.disk(alloy,p,Y,.014,.014,6)

 const hvac=item('HVAC evaporator, blower and expansion valve','cooling',[.19,.31,-.48])
 const hy=y+.301
 hvac.box(poly,[fw+.091,hy,-.187],[.203,.218,.382],.032)
 hvac.disk(iron,[fw+.101,hy,-.398],Y,.092,.157,24)
 hvac.disk(poly,[fw+.101,hy-.086,-.398],Y,.059,.035,20)
 hvac.box(rubber,[fw-.014,hy,-.278],[.024,.082,.111],.011)
 hvac.box(alloy,[fw-.034,hy,-.278],[.031,.055,.079],.006)
 const lines=item('Refrigerant suction, discharge and condenser liquid lines','cooling',[-.03,.13,-.77])
 const inlet=[rx-.043,ry+.094,-w*.47],outlet=[rx-.043,ry-.094,-w*.47]
 for(const port of [inlet,outlet])lines.disk(alloy,port,Z,.015,.043,6)
 const suction=[fw-.05,hy,-.255],liquid=[fw-.05,hy,-.3]
 for(const p of [suction,liquid])lines.disk(steel,p,X,.015,.019,6)
 const side=-w*.5-.024
 const rise=(p,h)=>[p[0],p[1]+h,p[2]]
 const discharge=[high,rise(high,.031),[high[0]-.074,y+.136,-.337],[rx+.135,ry+.075,side+.068],
  [rx+.038,ry+.094,side],[rx-.043,ry+.094,side],inlet]
 const feed=[outlet,[rx-.043,ry-.094,side],[rx+.029,ry-.094,side],[rx+.158,ry-.052,-.463],
  [x-.13,y+.171,-.453],[x+.113,y+.258,-.437],[fw-.138,hy,-.335],liquid]
 const back=[low,rise(low,.054),[low[0]+.024,y+.165,-.353],[x-.085,y+.216,-.419],
  [x+.134,y+.288,-.416],[fw-.151,hy+.027,-.282],suction]
 for(const [route,r,color] of [[discharge,.008,rubber],[feed,.006,alloy],[back,.011,rubber]]){
  lines.path(color,route,r,36)
  for(const [a,b] of [[route[0],route[1]],[route.at(-1),route.at(-2)]])
   lines.disk(steel,lerp(a,b,.28),axis(a,b),r+.003,.017,12)
 }

 // A pressed, double-lipped shield wraps the hot turbine scroll, leaving
 // the inlet, bypass valve and cold compressor housing accessible.
 const shield=item('Turbocharger turbine heat shield','boost',edge?[.55,.47,.06]:[.06,.47,-.55],{housing:true})
 const section=new Shape()
 section.absarc(0,0,.086,.32,2.06,false)
 section.absarc(0,0,.082,2.06,.32,true)
 section.closePath()
 const arch=(d,depth,tint)=>{
  const center=m.compressor.map((n,i)=>n+shaft[i]*(.064+d))
  shield.put(new ExtrudeGeometry(section,{depth,curveSegments:12,bevelEnabled:false}),tint,center,turn)
 }
 arch(-.009,.108,0xbba892)
 for(const d of [-.015,.099])arch(d,.006,0x908378)
 const h=m.compressor[1]-y
 for(const l of [.009,.082]){
  shield.disk(steel,local(.201,h+.069,l),Y,.007,.041)
  shield.disk(alloy,local(.201,h+.088,l),Y,.011,.007,6)
 }
}
