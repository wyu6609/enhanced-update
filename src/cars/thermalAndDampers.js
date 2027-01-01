import {X,Y,Z,add,axis,circle,lerp,vec} from './castings.js'

const alloy=0xadb9c4,steel=0x788795,brass=0xd6a654,iron=0x505d70,rubber=0x222c37,copper=0xae6545

// The piston is attached to the upper mount, not to the wheel. Preserve
// a real bore in the tube for the full stroke of the suspension cutaway.
export function damperInternals(item,damper,label,base,top,sign,side,low,finish){
  const dir=axis(base,top),n=low?12:24
  const length=vec(top).distanceTo(vec(base)),h=length*.591
  damper.lathe(finish,base,dir,[[.001,0],[.029,0],[.029,h],[.024,h],[.024,.008],[.001,.008]],n)
  const guide=lerp(base,top,.591)
  damper.lathe(steel,guide,dir,[[.0113,-.01],[.024,-.01],[.024,.003],[.0113,.003],[.0113,-.01]],n)
  damper.lathe(rubber,guide,dir,[[.011,.003],[.021,.003],[.019,.009],[.011,.006],[.011,.003]],n)
  const rod=item(label+'piston rod and damper valve stack','suspension',[sign*.354,.38,side*.58])
  const p=lerp(base,top,.318)
  rod.rod(alloy,p,top,.011,.011,n)
  rod.disk(iron,p,dir,.0238,.014,n)
  rod.disk(rubber,p,dir,.024,.006,n)
  for(const side of [-1,1]){
    for(let i=0;i<3;i++)rod.disk(i===0?brass:alloy,add(p,dir,side*(.0078+.0014*i)),dir,.022-.002*i,.0012,n)
    rod.disk(steel,add(p,dir,side*.013),dir,.013,.006,6)
  }
  rod.disk(steel,add(top,dir,.014),dir,.015,.01,6)
}

// Both variants use a wax valve. The M20A also has heater terminals and
// separate coolant control for the CVT warmer. The package is schematic.
export function waterCircuit(c,ports){
  const {id,item,low,motor}=c
  const m20a=['corolla','corollahatch'].includes(id)
  if(!m20a&&id!=='is500')return
  const [hot,inlet]=ports
  const housing=item('Water inlet and thermostat housing','cooling',[-.21,-.18,.19],{housing:true})
  const valve=item(m20a?'Heated thermostat and wax element':'Thermostat and wax element','cooling',[-.34,-.28,.26])
  const p=add(inlet,X,-.036)
  housing.lathe(iron,p,X,[[.018,-.046],[.022,-.046],[.034,-.022],[.034,.023],[.024,.032],
    [.02,.032],[.029,.021],[.029,-.019],[.018,-.039],[.018,-.046]],24)
  housing.lathe(alloy,p,X,[[.029,.018],[.041,.018],[.041,.024],[.029,.024],[.029,.018]],24)
  circle(3,a=>housing.disk(steel,[p[0]+.019,p[1]+.036*Math.sin(a),p[2]+.036*Math.cos(a)],X,.005,.013,6))
  valve.disk(brass,p,X,.009,.039,16)
  valve.disk(alloy,add(p,X,.012),X,.028,.003,24)
  valve.disk(steel,add(p,X,-.023),X,.003,.032)
  const spring=Array.from({length:51},(_,i)=>[p[0]-.024+i*.00068,p[1]+.016*Math.cos(i*Math.PI/5),p[2]+.016*Math.sin(i*Math.PI/5)])
  valve.path(steel,spring,.0014,low?36:65,5)
  if(!m20a)return
  housing.box(rubber,add(p,Y,.037),[.024,.021,.022],.003)
  for(const s of [-1,1])housing.disk(brass,[p[0],p[1]+.05,p[2]+s*.005],Y,.0018,.011,7)
  const block=item('CVT fluid warmer and coolant valve','cooling',[-.13,.33,.45])
  const [x,y,z]=motor.output
  const mid=[x-.082,y+.131,z]
  for(let i=0;i<10;i++)block.box(i%2?steel:alloy,add(mid,Y,i*.005),[.105,.004,.075],.002)
  block.box(iron,add(mid,Y,-.005),[.114,.009,.084],.003)
  const t=add(mid,Y,.063)
  const feed=add(t,Z,-.022),out=add(t,Z,.022)
  for(const port of [feed,out])block.disk(alloy,port,Y,.009,.041)
  const v=lerp(hot,feed,.57)
  block.path(rubber,[hot,add(hot,Y,.038),v,add(feed,Y,.03),feed],.008,21)
  block.path(rubber,[out,add(out,Y,.048),[inlet[0]-.033,out[1]+.039,out[2]],add(inlet,Z,.055),inlet],.008,21)
  block.disk(iron,v,axis(hot,feed),.018,.064,16)
  block.box(rubber,add(v,Y,.02),[.039,.026,.037],.004)
  for(const s of [-1,1])block.disk(copper,[v[0]+.023,v[1]+.021,v[2]+s*.005],X,.002,.012,7)
}

export function fanConnector(shroud,p,s){
  shroud.box(iron,add(p,X,.054),[.024,.039,.052],.004)
  shroud.box(rubber,add(p,X,.069),[.018,.026,.031],.003)
  for(const k of [-1,1]){
    const start=[p[0]+.079,p[1],p[2]+.006*k]
    shroud.disk(brass,start,X,.0025,.012,8)
    shroud.path(k===1?iron:rubber,[start,add(start,X,.013),add(start,Y,.04),add(add(start,Y,.083),Z,s*.06)],.0024,10,5)
  }
  shroud.box(rubber,[p[0]+.079,p[1]+.083,p[2]+s*.06],[.019,.023,.032],.003)
}
