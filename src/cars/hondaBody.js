import {builder,curve,material,mix,seq,spline} from './bodyKit.js'
import {registerTrim} from './panelTools.js'
import {continuousTrim} from '../directory/continuousTrim.js'
import {between,surfaces} from './crvSections.js'
import {crvFront} from './crvFront.js'
import {crvRear} from './crvRear.js'
import {crvControls} from './crvControls.js'

// RS6. Coordinates in metres, X rearward, Z to the driver's side.
// Source drawings, reference photos and inferred stations in 14-crv.md.
const span=(a,b,n)=>seq(n,t=>mix(a,b,t))
const label=s=>s>0?'Driver':'Passenger'
const arc=t=>Math.PI*2*t
const gauss=(x,w)=>Math.exp(-((x/w)**2))
const soft=x=>Math.sign(x)*Math.abs(x)**.53
const cutA=spline([[.341,-.829],[.53,-.865],[.864,-.872],[1.032,-.868],[1.139,-.769]])
const cutB=spline([[.335,.216],[.495,.207],[.783,.21],[1.017,.222],[1.16,.25]])
const cutC=spline([[.336,.811],[.487,.846],[.614,.907],[.703,.983],
  [.818,1.138],[.928,1.237],[1.054,1.316],[1.163,1.293]])
const lower=spline([[-1.851,.281],[-1.775,.299],[-.937,.327],[-.751,.335],
  [-.22,.342],[.647,.349],[.937,.341],[1.776,.313],[1.887,.321]])
const rocker=x=>.293+.007*curve(-.758,.957,x)

function flanks(c,s){
  const {begin,box,skin,bead,paint,trim,black,seal,liner,config,side,width,belt,step,
    fx,rx,short}=c
  const axis=config.axis,h=config.tire
  const n=m=>short?Math.ceil(m*.722):m
  const word=label(s)
  const plane=([x,y])=>{
    const d=.00025,nx=width(x-d,y)-width(x+d,y),ny=width(x,y-d)-width(x,y+d)
    const r=Math.hypot(nx,ny,2*d)
    return [nx/r,ny/r,2*s*d/r]
  }
  const wall=(mat,grid)=>skin(mat,s>0?grid:grid.reverse(),plane)
  // The upper wheel eyebrow is flattest above the centre. Its plastic
  // molding finishes in a deeper straight extension at the sill.
  const rxF=.426,rxR=.427
  function opening(hub,a,d=0){
    const u=Math.cos(a),v=Math.sin(a),front=hub<0
    const offset=front?-.007:.0035
    return [hub+((front?rxF:rxR)+d)*u*(1+.033*v*v)+offset*v**3,
      h+((front?.438:.443)+d)*v*(1+.038*u*u)]
  }
  const turn=.902
  const levels=seq(n(57),t=>mix(h,turn,t))
  const pillar=(p,u)=>{
    let x=p(turn)
    for(let i=0;i<4;i++)x=p(mix(turn,belt(x),u))
    return x
  }
  // Horizontal sections run from an opening to its adjacent panel seam.
  // Both door leaves and the shoulders use identical edge samples.
  function leaf(a,b,k,hub,forward){
    const across=seq(n(k),t=>t)
    const line=(l,r,fn)=>across.map(t=>{
      const x=mix(l,r,t)
      return side(s,x,fn(x))
    })
    const sill=seq(6,t=>line(a(h),b(h),x=>mix(lower(x),h,t)))
    const grid=[...sill]
    if(hub){
      const [top,height]=opening(hub,Math.PI/2)
      const left=forward?a:()=>top,right=forward?()=>top:b
      for(const theta of span(forward?Math.PI:0,Math.PI/2,n(62)).slice(1)){
        const [x,y]=opening(hub,theta)
        grid.push(line(forward?a(y):x,forward?x:b(y),()=>y))
      }
      a=left
      b=right
      for(const y of span(height,turn,12).slice(1))grid.push(line(a(y),b(y),()=>y))
    }else for(const y of levels.slice(1))grid.push(line(a(y),b(y),()=>y))
    for(const u of seq(n(38),t=>t).slice(1)){
      grid.push(line(pillar(a,u),pillar(b,u),x=>mix(turn,belt(x),u)))
    }
    const edges=[0,across.length-1].map(i=>grid.map(row=>row[i]))
    wall(paint,grid)
    return edges
  }
  const hem=path=>{
    skin(paint,[path,path.map(([x,y,z])=>[x,y,z-.046*s])])
    bead(seal,path,.0026)
  }
  for(const front of [true,false]){
    const hub=front?-axis:axis,d=front?rxF:rxR
    const name=word+(front?' front':' rear'),sign=front?-1:1
    begin(name+(front?' fender':' quarter panel'),[sign*.569,.241,s*1.152])
    leaf(front?()=>fx:cutC,()=>hub-d,front?36:32,hub,true)
    leaf(()=>hub+d,front?cutA:()=>rx,front?28:36,hub,false)
    const path=(depth,rise)=>{
      const first=hub-d-depth,last=hub+d+depth
      const lip=(x,y)=>side(s,x,y,rise)
      return [...seq(10,t=>lip(first,mix(lower(first),h,t))).slice(0,-1),
        ...span(Math.PI,0,n(62)*2).map(a=>lip(...opening(hub,a,depth))),
        ...seq(10,t=>lip(last,mix(h,lower(last),t))).slice(1)]
    }
    begin(name+' arch molding',[sign*.53,.131,s*1.246])
    const depth=front?.062:.067
    skin(trim,[path(depth,.0004),path(depth-.008,.002),path(.018,.0042),
      path(.007,.0046),path(0,.003),path(0,-.024)])
    bead(seal,path(depth,.0005),.0012)
    if(front){
      begin(word+' amber arch marker',[-.752,.166,1.279*s])
      const marker=material('Amber marker',0xd8650f,.34,.201,0x612000)
      const strip=(a,d,k)=>side(s,...opening(hub,a,d),k)
      skin(black,span(2.465,2.891,26).map(a=>[strip(a,.013,.008),strip(a,.047,.007)]))
      skin(marker,span(2.486,2.869,22).map(a=>[strip(a,.018,.01),strip(a,.042,.009)]))
      for(const a of span(2.497,2.863,15))bead(marker,[strip(a,.021,.011),strip(a,.039,.01)],.0016)
    }
    begin(name+' wheelhouse liner',[sign*.484,-.205,s*.958])
    const edge=path(0,-.02)
    const inner=edge.map(([x,y])=>[x,y,s*(.665+.022*gauss(x-hub,.188)*curve(.631,.817,y))])
    skin(liner,[edge,inner])
    // Open returns beside the upright and suspension tower. The inboard
    // upper apron blocks the sightline into the opposite wheelhouse.
    for(const lead of [true,false]){
      const w=lead?-1:1
      const wing=inner.filter(([x])=>(x-hub)*w>(front?.167:.19))
      if(!lead)wing.reverse()
      const contour=wing.map(([x,y])=>[x,y])
      contour.push([hub+w*.199,.561],[hub+w*.326,.461],[hub+w*.369,.346])
      c.panel(liner,contour,(x,y,d)=>[x,y,s*(.665-d)],.01)
    }
    skin(liner,span(hub-(front?.178:.353),hub+.361,32).map(x=>{
      const apron=front?.477-.051*curve(-1.414,-1.371,x):.484
      const y=front?.985:.939
      return [[x,.677,s*apron],[x,y,s*apron],[x,y-.029,s*.668]]
    }))
    if(!front){
      // Continue the textured bumper up to its inboard arch return.
      begin(word+' quarter bumper extension',[.716,-.073,s*1.066])
      skin(trim,span(.314,.585,25).map(y=>{
        const a=Math.asin(Math.min(1,Math.max(0,(y-h)/.51)))
        const start=opening(hub,a,.062)[0]
        return span(start,rx,14).map(x=>side(s,x,Math.max(y,lower(x)),.0026*curve(rx,rx-.024,x)))
      }))
    }else{
      begin(word+' front bumper extension',[-.694,-.048,s*1.045])
      skin(black,span(.281,.367,9).map(y=>span(fx,-1.83,7).map(x=>side(s,x,Math.max(y,lower(x)),.0015))))
    }
    begin(name+' air deflector',[sign*.405,-.214,s*1.182])
    box(trim,hub-d-.021,.299,s*.785,.029,.064,.188,.009)
  }
  for(const front of [true,false]){
    const a=front?cutA:cutB,b=front?cutB:cutC
    const name=word+(front?' front':' rear')
    begin(name+' door',[front?-.316:.296,.102,1.34*s])
    const [l,r]=leaf(a,b,front?76:68)
    hem(l)
    if(!front)hem(r)
    hem(span(a(h),b(h),39).map(x=>side(s,x,lower(x))))
    begin(name+' protective cladding',[front?-.28:.245,-.082,s*1.398])
    const rows=span(a(h)+.003,b(h)-.003,56).map(x=>{
      const y=step(x)-.017,z=width(x,y)
      return [side(s,x,y,.001),side(s,x,y-.008,.01),
        [x,lower(x)+.026,s*(z+.012)],[x,lower(x),s*(z+.006)],side(s,x,lower(x),-.013)]
    })
    skin(trim,rows)
    bead(black,rows.map(r=>r[0]),.0039)
    begin(name+' handle',[front?-.317:.304,.253,s*1.467])
    const [x,y]=c.pulls[front?0:1]
    const pull=(u,v,d)=>side(s,x+u,y+v+.013*u,d)
    const grip=[[-.138,.004,.004],[-.123,.018,.009],[-.083,.022,.018],
      [-.041,.019,.031],[.052,.019,.03],[.083,.021,.022],[.126,.016,.008],[.136,.002,.002]]
    skin(paint,grip.map(([u,r,d])=>seq(22,t=>pull(u,r*soft(Math.sin(arc(t))),d+.009*Math.cos(arc(t))))))
    bead(seal,seq(12,t=>pull(.091,.019*Math.sin(Math.PI*(t-.5)),.019+.009*Math.sin(Math.PI*t))),.0014)
    bead(black,seq(20,t=>pull(.082*Math.cos(Math.PI*t),-.037*Math.sin(Math.PI*t),.0013)),.0016)
    if(front)box(black,x+.058,y,s*(width(x+.058,y)+.037),.019,.008,.004,.002)
  }
  begin(word+' full-length sill',[0,-.342,s*.948])
  skin(black,span(-axis+rxF,axis-rxR,58).map(x=>{
    const y=rocker(x),z=width(x,step(x))
    return [[x,lower(x),s*(z+.004)],[x,y+.008,s*(z+.009)],
      [x,y,s*(z-.011)],[x,y,s*.715],[x,.382,s*.69]]
  }))
  if(s>0){
    begin('Capless fuel filler door and hinge',[.661,.351,1.267])
    const loop=(k,d)=>seq(60,t=>side(s,1.494+.117*k*soft(Math.cos(arc(t))),
      1.031+.072*k*soft(Math.sin(arc(t))),d))
    skin(paint,seq(10,t=>loop(t,.0025)))
    bead(seal,loop(1,.0017),.0022)
    box(trim,1.394,1.034,.838,.023,.072,.071,.006)
  }
}


function hood(c){
  const {begin,skin,bead,seal,paint,short,screen,cowl,fx,side,belt,nose,brow}=c
  const stations=short?36:56
  // Unite the hood with the curved cowl on the same fore-aft section as
  // the fender returns. The two stamped ribs narrow toward the grille.
  function hoodPoint(t,v){
    const a=Math.abs(v),p=nose(v,brow(v)),q=screen(0,v),roll=Math.sin(Math.PI*t)
    const x=mix(fx,cowl,t),edge=side(1,x,belt(x))
    const crown=.028+.024*gauss(a-.695-.072*t,.046)-.008*gauss(a-.61-.065*t,.067)
    const y=mix(p[1],q[1],t)+roll*crown*(1-a**8)
    const dz=edge[2]-mix(nose(1,brow(1))[2],screen(0,1)[2],t)
    return [mix(p[0],q[0],t),y+a**5*(edge[1]-mix(brow(1),belt(cowl),t)),mix(p[2],q[2],t)+v**5*dz]
  }
  const cut=t=>.793+.095*curve(.015,.93,t)
  const centre=t=>span(-cut(t),cut(t),short?64:94).map(v=>hoodPoint(t,v))
  begin('Sculpted hood',[-.421,1.043,0])
  skin(paint,seq(stations,centre))
  const edge=centre(1)
  bead(seal,edge,.005)
  skin(seal,[edge,edge.map(([x,y,z])=>[x,y-.022,z])])
  for(const s of [-1,1]){
    const fold=seq(stations,t=>hoodPoint(t,s*cut(t)))
    skin(paint,[fold,fold.map(([x,y,z])=>[x,y-.018,z-.005*s])])
    bead(seal,fold,.0024)
  }
  for(const s of [-1,1]){
    begin(label(s)+' fender top',[-.468,.571,.756*s])
    skin(paint,seq(stations,t=>{
      const row=span(s*cut(t),s,17).map(v=>hoodPoint(t,v))
      return s<0?row.reverse():row
    }))
  }
}

// The roof glass is a separate inset. The steel stamping and opening
// share continuous boundaries, with the weather seal above a folded lip.
function roofPoint(t,v){
  const p=between(surfaces.screen(1,v),surfaces.backlight(1,v),t)
  const b=Math.sin(Math.PI*t),groove=.008*gauss(Math.abs(v)-.853,.025)
  return [p[0],p[1]+b*(.059-.014*t-.012*v**6-groove),p[2]+.018*v*b]
}
function canopy(c){
  const {begin,skin,bead,black,paint,seal,silver,glass,tint,screen,backlight,short}=c
  const n=short?34:56
  begin('Steel roof and drain channels',[.127,1.4,0])
  const front=.101,end=.423,spanZ=.691
  const half=t=>spanZ-.041*(1-curve(0,1,(Math.min(t-front,end-t))/.013))
  for(const [a,b] of [[0,front],[end,1]]){
    skin(paint,span(a,b,Math.ceil(n*(b-a))).map(t=>span(-1,1,short?68:98).map(v=>roofPoint(t,v))))
  }
  const stations=[...span(front,front+.013,5),...span(front+.013,end-.013,n).slice(1),...span(end-.013,end,5).slice(1)]
  for(const s of [-1,1]){
    skin(paint,stations.map(t=>span(s<0?-1:half(t),s<0?-half(t):1,21).map(v=>roofPoint(t,v))))
    bead(seal,seq(n,t=>roofPoint(t,.853*s)),.0046)
  }
  begin('Power moonroof and seal',[.016,1.643,0])
  const solar=material('Solar glass',0x1d303c,.201,.086,0,.694)
  const pane=stations.map(t=>span(-half(t),half(t),short?28:46).map(v=>roofPoint(t,v)))
  const boundary=[...pane[0],...pane.slice(1).map(r=>r.at(-1)),
    ...pane.at(-1).slice(0,-1).reverse(),...pane.slice(0,-1).reverse().map(r=>r[0])]
  skin(solar,pane)
  bead(black,boundary,.009,8)
  skin(seal,[boundary,boundary.map(([x,y,z])=>[x,y-.023,z])])
  for(const s of [-1,1]){
    begin(label(s)+' gloss black roof rail',[.208,1.545,s*.734])
    // The front and rear rail feet ramp into the channel. Keep the
    // nominal overall height at the top of the longitudinal rail.
    skin(black,seq(68,k=>{
      const t=.021+.94*k,[x,y,z]=roofPoint(t,.859*s)
      const rise=curve(0,.086,k)*curve(1,.911,k)
      const cap=mix(y+.008,c.config.height-.053*(2*k-1)**2,rise)
      return [[x,y-.002,z-.033],[x,cap-.006,z-.029],[x,cap,z-.017],[x,cap,z+.017],
        [x,cap-.006,z+.029],[x,y-.002,z+.033],[x,y-.002,z-.033]]
    }))
    for(const k of [.024,.117,.773,.948]){
      bead(c.trim,span(.818,.901,8).map(v=>roofPoint(k,s*v)),.005)
    }
  }
  begin('Shark fin antenna',[.57,1.515,0])
  skin(paint,[[.84,.004,.001],[.868,.03,.008],[.911,.035,.023],[.931,.029,.038],
    [.937,.024,.043],[.94,.018,.039],[.946,.017,.018],[.959,.003,0]].map(([t,w,h])=>{
    const [x,y]=roofPoint(t,0),u=Math.min(c.config.height-.004,y+h)
    return [[x,y-.006,-w],[x,u-.011,-w*.67],[x,u,0],[x,u-.011,w*.67],[x,y-.006,w],[x,y-.006,-w]]
  }))
  for(const fore of [true,false]){
    const fn=fore?screen:backlight,edge=fore?.933:.825
    const len=span(fore?0:1,fore?1:0,n),across=span(-edge,edge,short?50:74)
    begin(fore?'Windscreen and wipers':'Heated rear window',[fore?-.579:.861,.966,0])
    skin(fore?glass:tint,len.map(t=>across.map(v=>fn(t,v))))
    for(const t of [0,1])bead(black,across.map(v=>fn(t,v)),!t&&fore?.012:.007)
    if(fore){
      for(const s of [-1,1]){
        const blade=seq(24,t=>screen(.038+.041*t,s*.447+.804*(t-.5)))
        bead(black,blade,.008)
        bead(seal,[screen(.009,s*.447-.273),blade[6],blade[12]],.012)
      }
    }else{
      const copper=material('Defogger rows',0x77574c,.34,.293)
      for(const t of span(.105,.895,12))bead(copper,across.map(v=>fn(t,v)),.00068,4)
    }
    for(const s of [-1,1]){
      begin(label(s)+(fore?' A pillar':' D pillar'),[fore?-.395:.61,.659,s*.762])
      const strip=span(s<0?-1:edge,s<0?-edge:1,18)
      skin(paint,len.map(t=>strip.map(v=>fn(t,v))))
      bead(seal,len.map(t=>fn(t,s*edge)),.0076)
    }
  }
  begin('Forward camera and automatic dimming mirror',[.069,.941,0],'cab')
  const mount=(t,v,d)=>{
    const [x,y,z]=screen(t,v)
    return [x+.477*d,y-d,z]
  }
  const pad=[[.648,.002],[.676,.023],[.739,.034],[.923,.027],[.967,.002]]
  skin(seal,pad.map(([t,d])=>span(-.103,.103,17).map(v=>mount(t,v,d))))
  for(const s of [-1,1])skin(seal,pad.map(([t,d])=>[mount(t,s*.103,d),mount(t,s*.103,0)]))
  bead(black,[mount(.784,0,.026),[-.466,1.423,0],[-.414,1.409,0]],.013)
  c.box(black,-.4,1.405,0,.037,.087,.279,.017)
  c.box(silver,-.38,1.405,0,.006,.074,.26,.003)
  begin('Scuttle and firewall',[-.431,.537,0])
  skin(seal,seq(9,t=>span(-.921,.921,48).map(v=>{
    const [x,y,z]=screen(.129*t,v)
    return [x+.01,y-.015-.037*Math.sin(Math.PI*t),z]
  })))
  // Seal the firewall around the intermediate steering shaft.
  const wall=(t,v)=>{
    const [x,y,z]=screen(.133,v)
    return [mix(x,-.965,t),mix(y-.027,.493,t),z*(1-.243*t)]
  }
  for(const [l,r,start,end] of [[-.909,.431,0,1],[.583,.909,0,1],[.431,.583,0,.668],[.431,.583,.875,1]]){
    skin(c.trim,span(start,end,19).map(t=>span(l,r,28).map(v=>wall(t,v))))
  }
  bead(seal,[[.668,.431],[.668,.583],[.875,.583],[.875,.431],[.668,.431]].map(p=>wall(...p)),.006)
}


// Interpolate a window patch from all four boundaries. The A- and D-
// pillar edges are shared with the windshield and liftgate glass.
function greenhouse(c,s){
  const {begin,skin,bead,glass,paint,black,tint,seal,screen,backlight,side,belt,short,rx,cowl}=c
  const p=label(s)
  const a=t=>screen(t,s)[0],d=t=>backlight(t,s)[0]
  const sample=(x,t)=>{
    const u=(x-a(t))/(d(t)-a(t))
    const q=between(screen(t,s),backlight(t,s),u)
    const g=between(screen(0,s),backlight(0,s),u),h=between(screen(1,s),backlight(1,s),u)
    const x0=mix(cowl,rx,u),base=side(s,x0,belt(x0)),rail=roofPoint(u,s)
    const swell=.015*Math.sin(Math.PI*t)*Math.sin(Math.PI*u)
    return [x,q[1]+mix(base[1]-g[1],rail[1]-h[1],t),q[2]+mix(base[2]-g[2],rail[2]-h[2],t)+s*swell]
  }
  const lead=t=>a(t)+.131-.061*t+.115*curve(.729,1,t)
  const mid=t=>.248+.063*t
  const rear=t=>1.293-.082*t-.142*t*t
  const div=t=>1.151-.106*t
  const tip=t=>1.746-.077*t-.206*t**3
  const lower=.041,upper=.932
  const cover=(mat,l,r,lo=0,hi=1,n=14)=>{
    const rows=span(lo,hi,short?29:42)
    if(s<0)rows.reverse()
    skin(mat,rows.map(t=>span(l(t),r(t),n).map(x=>sample(x,t))))
  }
  const seam=(fn,r,mat=seal,lo=lower,hi=upper)=>bead(mat,span(lo,hi,35).map(t=>sample(fn(t),t)),r)
  const at=(fn,offset)=>t=>fn(t)+offset
  const front=at(mid,-.068),second=at(mid,.068)
  const division=at(div,.024)
  const molding=points=>{
    bead(black,points,.013)
    bead(seal,points.map(([x,y,z])=>[x,y,z+s*.009]),.005)
  }
  // Split the lower sill and seals at the door cuts. The upper rail and
  // the curved quarter-window trim stay on the body when the doors open.
  const sill=(a,b,n)=>{
    cover(paint,a,b,0,lower,n)
    molding(span(a(lower),b(lower),n).map(x=>sample(x,lower)))
  }
  begin(p+' roof side and pillar surrounds',[.215,.781,.961*s])
  cover(paint,a,lead)
  cover(paint,division,tip,0,lower,16)
  cover(paint,lead,tip,upper,1,57)
  cover(paint,tip,d)
  begin(p+' front door glass',[-.258,.512,1.213*s])
  sill(lead,mid,29)
  cover(glass,lead,front,lower,upper,39)
  cover(black,front,mid,lower,upper)
  seam(lead,.012)
  seam(front,.007)
  begin(p+' rear door glass',[.249,.532,1.221*s])
  sill(mid,division,24)
  cover(black,mid,second,lower,upper)
  cover(tint,second,at(div,-.025),lower,upper,39)
  seam(second,.006)
  begin(p+' C pillar and division bar',[.415,.613,1.101*s])
  cover(black,at(div,-.025),division,lower,upper)
  seam(at(div,-.025),.008)
  seam(division,.008)
  // The quarter glass turns up gently along its bottom edge, meeting
  // the curved rear post with a radiused lower corner.
  const foot=t=>mix(division(t),tip(t),.984)
  const top=t=>mix(division(t),tip(t),.936)
  const base=u=>lower+.171*curve(.081,1,u)+.046*u**12
  const header=u=>upper-.114*u**7
  const patch=(u,t)=>sample(mix(division(t),mix(foot(t),top(t),t),u),t)
  begin(p+' fixed quarter window',[.557,.694,1.188*s])
  const steps=span(0,1,short?30:44)
  if(s>0)steps.reverse()
  for(const [mat,l,r] of [[tint,base,header],[paint,()=>lower,base],[paint,header,()=>upper]]){
    skin(mat,steps.map(u=>seq(24,t=>patch(u,mix(l(u),r(u),t)))))
  }
  const end=t=>mix(foot(t),top(t),t)
  cover(paint,end,tip,lower,upper)
  seam(end,.014,black,base(1),header(1))
  seam(rear,.0027,seal,0,.049)
  seam(rear,.0027,seal,upper,1)
  begin(p+' black belt molding',[.165,.516,s*1.422])
  molding(seq(32,u=>patch(u,base(u))))
  molding([...span(lead(upper),division(upper),57).map(x=>sample(x,upper)),
    ...seq(32,u=>patch(u,header(u))).slice(1)])
  begin(p+' B pillar trim and belt anchor',[.124,.418,s*1.028],'cab')
  skin(seal,seq(46,t=>{
    const y=.397+t*1.14,x=.225+.077*curve(.927,1.534,y)
    const w=.07-.017*t,z=s*(.824-.103*curve(1.146,1.559,y))
    return [[x-w,y,z+s*.014],[x-w,y,z-.042*s],[x+w,y,z-.042*s],[x+w,y,z+s*.014]]
  }))
  c.box(c.trim,.281,1.356,.714*s,.082,.129,.043,.014)
}

function mirror(c,s){
  const {begin,skin,bead,black,seal,trim}=c
  begin(label(s)+' power mirror',[-.358,.497,s*1.681])
  const optic=material('Mirror glass',0xa5b6bf,.77,.122)
  const signal=material('Side turn indicator',0xdbe1d8,.19,.18,0x544732)
  const neck=[[-.674,1.089,.802,.106,.031],[-.614,1.122,.866,.084,.041],
    [-.596,1.143,.935,.061,.026],[-.571,1.168,.954,.048,.027]]
  skin(black,neck.map(([x,y,z,w,h])=>seq(26,t=>[x+w*Math.cos(arc(t)),y+h*Math.sin(arc(t)),s*z])))
  const ring=(t,r,d)=>{
    const u=soft(Math.cos(arc(t)))*r,v=soft(Math.sin(arc(t)))*r
    return [-.524+.036*u+d,1.218+.077*v+.014*u-.018*u**2,s*(.956+.119*u)]
  }
  const rows=[[0,-.176],[.492,-.157],[.883,-.11],[.977,-.081],[1,-.053],[.982,-.011],[.963,0]]
  for(const [mat,l,r] of [[black,-.017,.527],[seal,.527,.983]]){
    skin(mat,rows.map(([k,d])=>span(l,r,24).map(t=>ring(t,k,d))))
  }
  const loop=(k,d)=>seq(44,t=>ring(t,k,d))
  skin(trim,[loop(.963,0),loop(.918,.008),loop(.871,.006),loop(.87,-.004)])
  skin(optic,[loop(.872,-.002),loop(0,.002)])
  const band=[[.152,-.172],[.489,-.158],[.883,-.114],[.993,-.081],[1,-.052]]
  skin(signal,band.map(([k,d])=>[ring(-.012,k,d-.002),ring(.001,k,d-.003)]))
  bead(black,loop(.962,0),.0032)
}


function seats(c){
  const {begin,skin,bead,box,rod,black,silver,trim,seal}=c
  const leather=material('Charcoal leather',0x22252a,.11,.578)
  const fabric=material('Perforated leather',0x35383f,.077,.709)
  const orange=material('Orange stitching',0xc45e2d,.12,.46,0x210300)
  const floor=.389
  for(const fore of [true,false]){
    const set=fore?[-1,1]:[-1,0,1]
    for(const s of set){
      const z=fore?.39*s:.454*s,x=fore?-.233:.761
      const y=fore?.602:.625,w=fore?.524:s?.481:.422
      const name=fore?label(s)+' sport seat':(s?('Rear '+(s>0?'left':'right')):'Centre')+' second-row seat'
      begin(name,[fore?-.283:.385,fore?.841:1.135,z*1.72],'cab')
      for(const k of [-1,1]){
        if(fore){
          box(black,x,.424,z+k*.171,.482,.061,.038,.011)
          box(trim,x+.017,.48,z+k*.171,.365,.071,.036,.008)
        }
        const side=z+k*(w*.5-.052)
        box(leather,x-.016,y+.019,side,.407,.093,.089,.038)
        bead(orange,span(x-.199,x+.145,19).map(x=>[x,y+.06,side-.029*k]),.0025)
      }
      box(leather,x,y-.021,z,fore?.487:.466,fore?.151:.146,w-.014,.058)
      box(fabric,x-.028,y+.044,z,.364,.051,w*.654,.023)
      const head=fore?1.341:s?1.289:1.179
      const back=(t,v,d=0)=>{
        const curve=.035*Math.sin(Math.PI*t)
        return [x+.11+t*.118-curve-.063*v*v+d,y+.018+(head-y-.109)*t,
          z+v*(w*.454-.036*t*t)]
      }
      skin(fabric,seq(26,t=>span(-.654,.654,29).map(v=>back(t,v))))
      skin(leather,seq(26,t=>span(1,-1,24).map(v=>{
        const [x,y,z]=back(t,v)
        return [x+.112+.059*v*v,y,z]
      })))
      for(const k of [-1,1]){
        skin(leather,seq(26,t=>{
          const [x,h,p]=back(t,k)
          return [back(t,k*.654),back(t,k*.733,-.009),back(t,k*.941),
            [x+.027,h,p+.009*k],[x+.126,h,p+.009*k],[x+.171,h,p]]
        }))
        bead(orange,seq(23,t=>back(t,k*.746,-.01)),.0025)
        rod(silver,[x+.238,head-.169,z+.069*k],[x+.238,head-.053,z+.069*k],.008)
      }
      for(const t of [0,1])skin(leather,span(-1,1,24).map(v=>[back(t,v),back(t,v,.112+.059*v*v)]))
      box(leather,x+.228,head,z,.162,.188,w*.558,.059)
      box(fabric,x+.154,head,z,.026,.135,w*.421,.012)
      if(fore){
        box(trim,x+.033,y-.074,z+s*.238,.342,.077,.033,.013)
        box(black,x-.036,y-.071,z+s*.254,.088,.021,.015,.007)
      }
      const buckle=[x+.122,y+.077,z+(s>0?-1:1)*w*.483]
      box(black,...buckle,.053,.076,.034,.009)
      box(orange,buckle[0],buckle[1]+.035,buckle[2],.036,.012,.021,.004)
    }
  }
  crvControls({...c,floor,dash:-.879,h:1.14,W:.93345,leather,fabric,
    lcd:material('Display',0x122235,.2,.15,0x071327),ink:material('White gauge marks',0xd6e8fc,.11,.159,0x4b637e)})
}

function interior(c){
  const {begin,box,skin,bead,rod,black,seal,trim,silver,belt,side}=c
  const carpet=material('Floor carpet',0x202127,.035,.837)
  const rail=material('Satin nickel',0x9fabb6,.61,.292)
  begin('Passenger floor and battery compartment cover',[0,-.59,0],'cab')
  for(const s of [-1,1]){
    box(carpet,-.253,.384,s*.431,1.293,.012,.537,.005)
    box(carpet,-.498,.397,s*.406,.585,.011,.437,.005)
    skin(carpet,span(-.896,.384,15).map(x=>[
      [x,.389,s*.18],[x,.445,s*.152],[x,.46,s*.107],[x,.46,0]]))
    skin(carpet,[[.381,.391,.688],[.413,.487,.697],[.847,.497,.678],
      [.957,.499,.667],[1.076,.588,.653],[1.197,.819,.617],
      [1.221,.833,.603],[2.027,.833,.61],[2.131,.85,.722]].map(([x,y,w])=>[
      [x,y,0],[x,y,w*s]]))
    skin(trim,span(1.184,2.116,27).map(x=>{
      const w=.619+.081*curve(1.648,2.113,x)
      return [[x,.822,s*w],[x,.914,s*(w-.028)],[x,1.046,s*(w+.054)],
        [x,1.147,s*(w+.07)],[x,1.151,s*.799]]
    }))
    box(black,1.699,1.072,.696*s,.476,.026,.073,.009)
    for(const x of [1.284,1.996]){
      box(seal,x,.845,s*.547,.063,.014,.075,.006)
      rod(rail,[x-.024,.854,s*.547],[x+.024,.854,s*.547],.005)
    }
  }
  for(const s of [-1,1]){
    for(const f of [true,false]){
      const a=f?-.81:.277,b=f?.171:.925
      begin(label(s)+(f?' front':' rear')+' interior door panel',[f?-.236:.214,.188,1.011*s],'cab')
      skin(trim,span(a,b,33).map(x=>[
        side(s,x,belt(x)-.014,-.014),[x,belt(x)-.047,s*.798],[x,.937,s*.777],
        [x,.822,s*.763],[x,.624,s*.785],[x,.438,s*.718],[x,.421,s*.674]]))
      const x=mix(a,b,.518)
      box(black,x,.797,s*.728,.47,.069,.121,.024)
      bead(silver,[[x-.209,.983,.776*s],[x-.151,.951,.739*s],[x-.071,.972,.743*s]],.01)
      const pos=a+.137
      rod(seal,[pos,.615,.752*s],[pos,.615,.717*s],.077,24)
      for(const r of [.039,.063,.079])bead(black,seq(26,t=>[
        pos+r*Math.cos(arc(t)),.615+r*Math.sin(arc(t)),s*.715]),.0028)
    }
  }
  begin('Rear parcel shade and liftgate sill',[.617,.661,0],'cab')
  skin(carpet,span(1.151,2.071,27).map(x=>span(-1,1,28).map(t=>[x,1.118-.013*t*t,.659*t])))
  box(black,1.17,1.111,0,.077,.068,1.463,.019)
  box(trim,2.131,.855,0,.104,.046,1.286,.017)
  box(rail,2.136,.874,0,.072,.009,1.066,.003)
}

function shield(c){
  const {begin,panel,skin,bead,rod,trim,seal,silver}=c
  begin('Engine under cover and service plate',[-.321,-.381,0])
  const press=spline([[-2.213,.271],[-2.01,.242],[-1.747,.226],
    [-1.523,.218],[-1.277,.224],[-.974,.234]])
  const outline=[[-2.216,0],[-2.176,.478],[-2.04,.609],[-1.879,.625],[-1.729,.51],
    [-1.637,.381],[-1.441,.361],[-1.192,.367],[-1.126,.497],[-1.003,.524],[-.976,.255],
    [-1.197,.245],[-1.228,0]]
  const access=[[-1.618,.074],[-1.58,.049],[-1.358,.049],[-1.317,.081],
    [-1.317,.271],[-1.615,.271]]
  for(const s of [-1,1]){
    const project=(x,z,d=0)=>[x,press(x)+d,s*z]
    panel(trim,outline,project,.006,[access])
    panel(seal,access,(x,z,d)=>project(x,z,d-.003),.006)
    for(const p of [[-1.577,.072],[-1.344,.091],[-1.344,.251],[-1.578,.251]]){
      rod(silver,project(...p,-.006),project(...p,.002),.007,6)
    }
    // Fold the outer splash shield up into the underside of the bumper.
    // Follow the same front edge as the tray, including the centre seam.
    skin(trim,outline.slice(0,4).map(([x,z])=>[
      project(x,z),project(x-.004,z*.999,.012),
      [c.nose(s*z,.281)[0]+.087,.281,s*z]
    ]))
    skin(trim,outline.slice(3,6).map(([x,z],i)=>[project(x,z),
      i?project(x,z-.005,.012):project(x-.004,z*.999,.012),
      i?project(x,z-.01,.024):[c.nose(s*z,.281)[0]+.087,.281,s*z]]))
    // Splash guard flanges meet the lower bumper and the wheel liner.
    skin(trim,[
      [-2.176,.478,.288],[-2.04,.609,.294],[-1.879,.625,.304],[-1.791,.558,.331]
    ].map(([x,z,y])=>[project(x,z),[x,y,s*z],[x,y,s*.721]]))
    for(const z of [.106,.189,.272,.355,.438]){
      bead(seal,span(-2.146,-1.799,9).map(x=>project(x,z)),.0045)
    }
  }
}

export function body({part,profile,cabinOnly=false}){
  const shell=[]
  const kit=builder((name,system,offset)=>{
    const group=part(name,system,offset)
    if(system==='body'&&!name.endsWith(' mirror'))shell.push(group)
    return group
  })
  const short=profile?.tier==='Low'||profile?.tier==='Medium'
  if(short)kit.bead=continuousTrim(kit)
  const c={...kit,...surfaces,short,
    paint:material('Platinum White Pearl',0xf2f2ef,.357,.199),
    seal:material('Glass weatherstrip',0x0a0e14,.08,.697),
    black:material('Gloss black',0x0c1118,.315,.204),
    trim:material('Satin black',0x22272d,.084,.558),
    silver:material('Bright molding',0xd5dce2,.739,.181),
    liner:material('Wheel liner',0x12151b,.073,.842),
    glass:material('Laminated glass',0x415864,.179,.126,0,.384),
    tint:material('Rear privacy glass',0x1c303e,.237,.116,0,.669)}
  if(cabinOnly){
    // Fit the existing Sport Touring interior to the imported windshield.
    interior(c)
    seats(c)
    c.begin('Forward camera and automatic dimming mirror',[.069,.941,0],'cab')
    c.box(c.black,-.357,1.468,0,.07,.041,.131,.009)
    c.rod(c.black,[-.357,1.47,0],[-.301,1.394,0],.013)
    c.box(c.black,-.29,1.39,0,.037,.087,.279,.017)
    c.box(c.silver,-.27,1.39,0,.006,.074,.26,.003)
    for(const s of [-1,1]){
      c.begin(label(s)+' B pillar trim and belt anchor',[.124,.418,s*1.028],'cab')
      c.skin(c.seal,seq(18,t=>{
        const y=.391+t*1.155,x=.249+.053*curve(.927,1.534,y)
        const w=.053-.014*t,z=s*(.791-.158*curve(1.041,1.554,y))
        return [[x-w,y,z+s*.014],[x-w,y,z-.042*s],[x+w,y,z-.042*s],[x+w,y,z+s*.014]]
      }))
      c.box(c.trim,.282,1.354,.663*s,.082,.129,.043,.014)
    }
    kit.finish()
    return
  }
  for(const s of [-1,1]){
    flanks(c,s)
    greenhouse(c,s)
    mirror(c,s)
  }
  hood(c)
  canopy(c)
  interior(c)
  seats(c)
  shield(c)
  crvFront(c)
  crvRear(c)
  kit.finish()
  registerTrim(shell,{...c,w:c.config.width/2})
}
