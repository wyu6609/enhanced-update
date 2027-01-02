import {X,Y,Z} from './castings.js'

const alloy=0xc3c8d0,iron=0x636975,black=0x1b1d21,copper=0xbb8252
const sides=[1,-1]

export function wheel({wheel,B,lip,color,edge,radial,low,fit}){
  // ND3 black metallic wheel. Paired spokes fan outward from a four-lug hub.
  const ring=lip*.53
  for(let i=0;i<fit.count;i++){
    const a=(i+.5)*2*Math.PI/fit.count
    for(const s of sides){
      const p=radial(.065,a+s*.048,ring+.013)
      const q=radial(.11,a+s*.119,lip-.014)
      const tip=radial(B-.008,a+s*.154,lip-.008)
      wheel.bar(color,p,q,.014,.019)
      wheel.bar(color,q,tip,.015,.018)
      if(!low)wheel.rod(edge,[q[0],q[1],q[2]+.009],[tip[0],tip[1],tip[2]+.009],.002)
    }
  }
  const face=ring+.035
  wheel.disk(black,[0,0,face-.003],Z,.031,.005,22)
  wheel.path(alloy,Array.from({length:21},(_,i)=>[.021*Math.cos(i*Math.PI/10),.017*Math.sin(i*Math.PI/10),face]),.0018)
  wheel.path(alloy,[[-.019,.006,face],[0,-.005,face],[.019,.006,face]],.002)
}

export function auxiliaries({axis:a,item,motor,tire:ty,running,base,trackFront}){
  // The core already supplies the crank pulley. Fit the belt using the two
  // external common tangents of unequal circles in the transverse plane.
  const [cx,cy]=motor.origin,xp=cx-motor.crankEnd*.001-.058
  const hub=[xp,cy+.089,.156],r=.034,R=.062
  const angle=Math.atan2(hub[2],hub[1]-cy)
  const reach=Math.acos((R-r)/Math.hypot(hub[2],hub[1]-cy))
  const alternator=item('Alternator and mounting bracket','engine',[-.273,.144,.256])
  const pulley=item('Alternator pulley and fan','engine',[-.384,.134,.242],
    {pivot:hub,dir:X,speed:R/(r*(motor.wheelRate??.33))})
  const belt=item('Accessory belt','engine',[-.417,.059,.192])
  const point=(p,d,t)=>[xp,p[1]+d*Math.cos(t),p[2]+d*Math.sin(t)]
  alternator.disk(alloy,[xp+.088,hub[1],hub[2]],X,.059,.102,24)
  alternator.bar(iron,[cx-.155,cy+.048,.076],[xp+.096,hub[1],hub[2]],.043,.052)
  pulley.disk(iron,hub,X,r,.035,24)
  pulley.disk(alloy,[xp-.022,hub[1],hub[2]],X,.01,.013,6)
  for(let i=0;i<12;i++){
    const p=point(hub,.047,i*Math.PI/6),q=point(hub,.038,i*Math.PI/6+.153)
    pulley.bar(iron,[xp+.024,p[1],p[2]],[xp+.024,q[1],q[2]],.014,.012)
    alternator.rod(copper,[xp+.038,p[1],p[2]],[xp+.066,p[1],p[2]],.007)
  }
  const crank=[xp,cy,0]
  const wrap=(o,rad,from,to)=>Array.from({length:19},(_,i)=>point(o,rad,from+(to-from)*i/18))
  const path=[...wrap(hub,r,angle-reach,angle+reach),...wrap(crank,R,angle+reach,angle+2*Math.PI-reach)]
  for(let i=0;i<path.length;i++)belt.rod(black,path[i],path[(i+1)%path.length],.004)

  const brace=item('Club shock tower brace','suspension',[-.23,.56,0])
  const tower=trackFront-running.width/2-.083
  const x=-a+.045,y=running.tower+.027
  brace.bar(black,[base-.055,y,-.22],[base-.055,y,.22],.044,.018)
  for(const s of sides){
    const foot=[x,y,s*tower]
    brace.disk(black,foot,Y,.063,.014,18)
    brace.disk(alloy,foot,Y,.017,.021,6)
    brace.path(black,[foot,[x+.124,y+.008,s*(tower-.104)],[base-.188,y+.015,s*.302],[base-.057,y,s*.208]],.017)
  }
  // The aluminum PPF joins the gearbox casing to the differential alongside
  // the rotating driveshaft. Its flanges have fixed anchors at both ends.
  const ppf=item('Aluminum Power Plant Frame','drive',[.134,-.24,.342])
  const [out,h]=motor.output
  const length=a-out+.045
  ppf.box(iron,[out+length/2-.117,(h+ty)/2,.111],[length,.126,.013],.005)
  for(const s of sides){
    ppf.bar(alloy,[out-.121,h+s*.065,.095],[a-.069,ty+s*.065,.095],.062,.012)
    const end=s<0?out-.076:a-.073
    ppf.box(alloy,[end,s<0?h:ty,.076],[.122,.147,.081],.008)
    for(const d of sides)ppf.disk(black,[end+d*.041,s<0?h:ty,.08],Y,.013,.165,6)
  }
  // Cones turn with the differential. Cam faces are illustrative.
  const pivot=[a,ty,0]
  const diff=item('Rear differential asymmetric cam and cone clutches','drive',[.174,.161,-.22],{pivot,dir:Z})
  for(const s of sides){
    diff.lathe(copper,pivot,Z,[[.047,.026],[.07,.056],[.063,.056],[.042,.026],[.047,.026]].map(([r,z])=>[r,z*s]),26)
    diff.disk(iron,[a,ty,.066*s],Z,.073,.009,26)
    for(let i=0;i<4;i++){
      const t=i*Math.PI/2
      const p=(u,z)=>[a+.058*Math.cos(t+u),ty+.058*Math.sin(t+u),z*s]
      diff.bar(alloy,p(-.52,.026),p(0,.014),.012,.008)
      diff.bar(alloy,p(0,.014),p(.29,.026),.012,.008)
    }
  }
}

export function fuelTank({item,axis:a}){
  const tank=item('Fuel tank behind seats and filler neck','frame',[.42,-.212,.335])
  const x=a-.285
  tank.box(black,[x,.507,0],[.24,.278,1.039],.062)
  tank.disk(iron,[x,.641,.19],Y,.078,.019,16)
  for(const s of sides)tank.box(iron,[x,.501,.34*s],[.25,.29,.034],.014)
  tank.path(iron,[[x,.582,.45],[x+.067,.665,.58],[a,.747,.674],[a+.106,.746,.687],[a+.351,.734,.672]],.026)
}

// Two adjacent passenger-side finishers fed by one cross-car muffler.
export function exhaust({item,axis:a,motor,running:r}){
  const cat=item('Downpipe and catalytic converter','exhaust',[-.157,-.191,-.349])
  const end=[-.367,.207,-.155]
  cat.path(iron,[motor.exhaust[0],[-.554,.205,-.204],end],.026)
  cat.disk(copper,[-.344,.207,-.155],X,.063,.188,20)
  // Retaining bands at the converter and resonator shoulders.
  for(const x of [-.423,-.265])cat.disk(iron,[x,.207,-.155],X,.066,.011,20)
  const mid=item('Centre pipe and resonator','exhaust',[.102,-.236,-.37])
  const rear=[a+.265,.265,-.24]
  mid.path(iron,[end,[.34,.186,-.118],[a-.314,.207,-.146],[a,.241,-.211],rear],.027,26)
  mid.disk(alloy,[.217,.19,-.12],X,.05,.343,18)
  for(const x of [.058,.376])mid.disk(iron,[x,.19,-.12],X,.053,.009,18)
  const box=item('Transverse rear silencer','exhaust',[.381,-.095,-.16])
  box.box(iron,[a+.4,.269,0],[.288,.161,.894],.067)
  for(const s of sides)box.box(alloy,[a+.4,.269,.278*s],[.297,.168,.028],.012)
  const tips=item('Twin right exhaust outlets','exhaust',[.536,-.075,-.436])
  const [x,y,z]=r.tip,R=r.tipRadius
  for(const s of sides){
    const w=z+s*R*1.161,origin=[x-.114,y,w]
    tips.path(iron,[[a+.519,.267,w],[x-.211,y+.009,w],origin],.027)
    tips.lathe(alloy,origin,X,[[.027,0],[R,.041],[R,.114],[R-.004,.114],[R-.004,.044]],24)
    tips.disk(black,[x-.039,y,w],X,R-.004,.003,22)
  }
}
