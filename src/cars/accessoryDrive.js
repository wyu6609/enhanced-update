import {X,Y,Z,circle,axis,lerp} from './castings.js'

const rubber=0x1b1f23,nylon=0x282d34,iron=0x495461,silver=0xb3bec5,cast=0x88969f
const brass=0xb88846,copper=0xb2673a,satin=0x343d48,steel=0x808990

// Viewer fits in mm, relative to the end of each crankshaft. Axial plane,
// damper radius, alternator centre, A/C centre, tensioner centre and body
// depth, then the two mounting centres on the front case. Both transverse
// fits measure laterally across the crank face along X instead of Z.
const drive={
  raptor:   [148,61,-164,114,164,54, 13,138,65,-93,67, 86,  3],
  everest:  [ 92,61,-164, 78,152,-6,-44,108,79,-93,58, 86,  3],
  explorer: [-16,62,-152,114,165,24,  6,146,59,-74,86, 78,  2],
  mustang:  [ 16,53,-188,  6,161,-43,-88,30,58,-85, 2, 84, -3],
  m2:       [ 56,52,-200, 18,152,-42,-84,47,59,-73,30, 73, 21],
  m3:       [ 20,61,-164,102,200,66, 13,112,62,-68,79, 68,121],
  f90:      [100,61,-164,114,116,126,13,157,81,-93,86, 90,112],
  x6:       [100,61,-164,114,152,-6, 13,139,81,-93,68, 86,  1],
  rs3:      [  8,16,-216,-45,-126,-102,-65,-132,45,-78,  3,-76,-40],
  rs5:      [ 60,52,-140, 90,140,-6, 13,112,55,-86,65, 82,  3],
  gt63:     [ 36,61,-236, 42,224,42, 13,137,63,-94,40, 87,  4],
  g700:     [ 28,61,-236, 42,224,42, 13, 93,57,-94,40, 87,  4],
  amggt3:   [ 92,61,-164,114,212,42, 13,136,79,-93,78, 87,  4],
  durango:  [ 66,61,-158,126,236,30, 54,130,64,-132,95,147, 58],
  captiva:  [100,27,-164,-18,164,-6,-94,-78,62,-79,  2,100,-36],
  zr1:      [140,61,-164,114,152,126,13,164,88,-142,119,141,122],
  gt3rs:    [  4,45,-140,162,116,162,0,184,58,-120,94,116,94],
}

// Get the two contact points at every exposed external tangent. A buried
// tangent would put the return run through a larger adjacent pulley.
function beltPath(wheels){
  const tau=2*Math.PI,events=[]
  for(const a of wheels)for(const b of wheels){
    if(a===b)continue
    const x=b[0]-a[0],y=b[1]-a[1]
    const t=Math.atan2(y,x)-Math.acos((a[2]-b[2])/Math.hypot(x,y))
    const project=p=>Math.cos(t)*p[0]+Math.sin(t)*p[1]+p[2]
    if(wheels.every(p=>project(p)<=project(a)+.001))events.push({wheel:b,t:(t+tau)%tau})
  }
  events.sort((a,b)=>a.t-b.t)
  const points=[]
  for(const [i,{wheel:[x,y,r],t}] of events.entries()){
    const stop=i+1<events.length?events[i+1].t:events[0].t+tau
    const count=Math.ceil(12*(stop-t))
    for(let j=0;j<=count;j++){
      const a=t+j*(stop-t)/count
      points.push([x+(r+1.9)*Math.cos(a),y+(r+1.9)*Math.sin(a)])
    }
  }
  points.push(points[0])
  return points
}

function housing(unit,p,n,[u,v],radius,length,generator){
  const at=d=>p(u,v,d)
  const front=20,back=front+length
  unit.disk(cast,at(17),n,.017,.023,16)
  unit.disk(generator?copper:iron,at((front+back)/2),n,radius*.86,length*.001,26)
  for(const d of [front+6,back-8])unit.disk(silver,at(d),n,radius,.014,24)
  unit.disk(nylon,at(back),n,radius*.69,.008,20)
  circle(generator?14:8,a=>{
    const q=d=>p(u+radius*899*Math.cos(a),v+radius*899*Math.sin(a),d)
    unit.rod(cast,q(front+5),q(back-7),.004,.004,7)
    if(generator)unit.disk(iron,q(front-1),n,.003,.004,7)
  })
  if(!generator){
    unit.disk(steel,at((front+back)/2),n,radius*.96,length*.00043,24)
    unit.box(iron,p(u,v+radius*920,back-19),[.029,.017,.023],.004)
    for(const d of [-1,1])unit.disk(silver,p(u+d*8,v+radius*1100,back-19),Y,.006,.011,6)
  }
}

export function accessories({id,transverse,crank,make}){
  const fit=drive[id]
  if(!fit)return
  const [depth,damper,u,v,a,b,i,j,length,gu,gv,cu,cv]=fit
  const rear=id==='gt3rs',sign=rear?1:-1,n=transverse?Z:X
  const plane=(transverse?crank.lo[2]:rear?crank.hi[0]:crank.lo[0])+sign*depth*.001
  const [x,y,z]=crank.mid
  const p=(u,v,w=0)=>transverse?[x+u*.001,y+v*.001,plane+w*.001]:
    [plane-sign*w*.001,y+v*.001,z+u*.001]
  const belt=make('accessory belt, crank damper and idler bearings','engine',transverse?[.05,-.23,-.71]:[sign*.61,-.17,.06])
  const gen=make('alternator rotor, rectifier and vented housing','engine',transverse?[-.47,.22,-.65]:[sign*.53,.26,-.32])
  const ac=make('A/C compressor, clutch hub and mounting ears','cooling',transverse?[.31,-.29,-.64]:[sign*.51,-.24,.53])
  const compact=length<63
  const wheels=[[0,0,damper],[u,v,compact?23:29],[i,j,21],[a,b,compact?26:35]]
  for(const [k,[du,dv,r]] of wheels.entries()){
    // Explorer routes around the original crank pulley.
    if(k===0&&depth<0)continue
    const radius=r*.001
    belt.disk(iron,p(du,dv),n,radius,.019,28)
    belt.disk(rubber,p(du,dv,-10),n,radius*.84,.004,26)
    belt.disk(cast,p(du,dv,-13),n,radius*.53,.006,22)
    belt.disk(steel,p(du,dv,-17),n,.008,.006,6)
    for(const d of [-6,0,6])belt.disk(satin,p(du,dv,d),n,radius+.0006,.002,28)
    if(k===0){
      if(r>34)circle(6,t=>belt.disk(steel,p(du+r*.36*Math.cos(t),dv+r*.36*Math.sin(t),-17),n,.004,.005,6))
      if(depth>9)belt.rod(iron,p(0,0,8),p(0,0,depth+3),.018,.013)
    }
  }
  const samples=beltPath(wheels)
  for(let k=1;k<samples.length;k++){
    belt.bar(rubber,p(...samples[k-1]),p(...samples[k]),transverse?.004:.016,transverse?.016:.004)
  }
  belt.disk(cast,p(i,j,depth<0?11:15),n,.014,depth<0?.009:.021,14)
  const pivot=({
    mustang:[-111,44],m2:[-59,64],rs3:[-76,-50],captiva:[-78,-40],gt3rs:[0,92]
  })[id]??[i*.96,j*.87]
  // The RS 3 idler shares the outboard compressor mounting stud.
  const pin=p(...pivot,depth+(id==='rs3'?11:32))
  belt.rod(iron,p(i,j,depth<0?12:21),pin,.01)
  belt.disk(cast,pin,n,.014,.012,14)
  const mounts=[[gen,u,v,compact?.035:.043,gu,gv],[ac,a,b,compact?.031:.039,cu,cv]]
  for(const [unit,du,dv,r,h,k] of mounts){
    housing(unit,p,n,[du,dv],r,length,unit===gen)
    for(const s of [-1,1]){
      const ear=p(du,dv+s*r*780,37)
      // On the Captiva the cradle runs alongside the timing case.
      // Reach the block directly on the outboard side of the cradle.
      const seat=depth+(id==='captiva'&&unit===ac?72:29)
      const anchor=p(h,k+s*10,seat)
      unit.rod(cast,ear,anchor,.008)
      unit.disk(iron,anchor,n,.010,.017,12)
      unit.disk(silver,p(h,k+s*10,seat-10),n,.005,.006,6)
    }
  }
  const wire=make('charging lead, ground strap and terminal boot','engine',[sign*.26,.4,-.55])
  const end=length+22
  wire.disk(0xb23027,p(u,v,end),n,.011,.012)
  const path=[p(u,v,end+4),p(u+17,v+14,end+6),p(u+33,v+21,end-3),
    p(u+42,v+15,end-22),p(u+42,v+8,42),p(gu,gv+10,depth+21)]
  wire.path(rubber,path,.005)
  for(const d of [0,2,4]){
    wire.disk(iron,lerp(path[d],path[d+1],.3),axis(path[d],path[d+1]),.007,.008)
  }
  wire.rod(brass,p(u,v-21,end-13),p(gu,gv-10,depth+21),.005)
}
