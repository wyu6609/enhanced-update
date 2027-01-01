import {builder,curve,material,mix,seq,spline} from '../cars/bodyKit.js'
import {registerTrim} from '../cars/panelTools.js'
import {continuousTrim} from './continuousTrim.js'
import {styleFor} from './styles.js'
import {blend,surfaces} from './sonataSections.js'
import {sonataFront} from './sonataFront.js'
import {sonataRear} from './sonataRear.js'
import {sonataControls} from './sonataControls.js'
import {sonataCabin} from './sonataCabin.js'

const sides=[-1,1],label=s=>s>0?'Left':'Right'
const run=(a,b,n)=>seq(n,t=>mix(a,b,t))
const soft=(v,e=.65)=>Math.sign(v)*Math.abs(v)**e
const bell=(d,w)=>Math.exp(-((d/w)**2))
const doorOffset=(s,rear)=>[rear?.345:-.353,.021,s*1.568]
const hinge=spline([[.184,-.884],[.288,-.896],[.552,-.932],[.716,-.933],[.861,-.917],[.982,-.853]])
const post=spline([[.194,.239],[.541,.217],[.739,.221],[.909,.244],[1.035,.271]])
const dogleg=spline([[.206,.761],[.271,.826],[.378,.91],[.478,.987],[.59,1.061],
  [.688,1.149],[.811,1.267],[.885,1.307],[.962,1.29],[1.083,1.218]])
// Find the intersection of a transverse stamping row with the door hem.
function intersect(cut,row){
  let x=cut(.737)
  for(let i=0;i<8;i++)x=cut(row(x))
  return x
}
function flanks(c,s){
  const {begin,side,sill,belt,fx,rx,short,config,paint,skin,bead,seal,trim,liner,
    black,silver,width,pulls,lower,crease}=c
  const {axis,tire}=config
  const tag=label(s),at=(x,y,d=0)=>side(s,x,y,d),steps=n=>short?Math.ceil(.702*n):n
  const smooth=([x,y])=>{
    const h=.00012,a=width(x-h,y)-width(x+h,y),b=width(x,y-h)-width(x,y+h)
    const n=Math.hypot(a,b,2*h)
    return [a/n,b/n,2*h*s/n]
  }
  const steel=grid=>skin(paint,s===1?grid:grid.slice().reverse(),smooth)
  const fold=(path,depth=.028)=>{
    skin(paint,[path,path.map(([x,y,z])=>[x,y,z-s*depth])])
    bead(seal,path,.00235)
  }
  // Each half arch has a different return into the lower flange.
  // The aperture is rounder at the front, with a wider brow on the rear.
  for(const end of sides){
    const front=end<0,hub=axis*end,id=tag+(front?' front':' rear')
    const arch=(a,q=0)=>{
      const u=Math.cos(a),v=Math.sin(a)
      const dx=(q+(front?.392:.398))*u*(1+(front?.041:.057)*v*v)
      const dy=(q+(front?.389:.394))*v*(1+(front?.025:.052)*u*u)
      return [hub+dx+v**3*(front?-.008:.004),tire+dy]
    }
    begin(id+(front?' fender':' quarter panel'),[end*.516,.184,s*1.053])
    const [apex,high]=arch(Math.PI/2)
    for(const dir of sides){
      const cut=front?dir<0?()=>fx:hinge:dir<0?dogleg:()=>rx
      const a=dir<0?Math.PI:0,foot=arch(a)[0]
      const grid=[]
      function strip(from,row){
        const to=intersect(cut,row)
        grid.push(seq(steps(dir===end?33:40),t=>{
          const x=mix(from,to,dir>0?t:1-t)
          return at(x,row(x))
        }))
      }
      for(const t of seq(13,t=>t))strip(foot,x=>mix(sill(x),tire,t))
      for(const r of run(a,Math.PI/2,steps(72)).slice(1)){
        const [x,y]=arch(r)
        strip(x,()=>y)
      }
      for(const t of seq(steps(51),t=>t).slice(1))strip(apex,x=>mix(high,belt(x),t))
      steel(grid)
    }
    const ring=(gap,d)=>{
      const l=arch(Math.PI,gap)[0],r=arch(0,gap)[0]
      return [...run(sill(l),tire,13).slice(0,-1).map(y=>at(l,y,d)),
        ...run(Math.PI,0,steps(144)).map(t=>at(...arch(t,gap),d)),
        ...run(tire,sill(r),13).slice(1).map(y=>at(r,y,d))]
    }
    begin(id+' arch pressing',[end*.413,.136,1.146*s])
    const roll=front?.059:.074
    skin(paint,[[roll,.0004],[roll-.004,.0025],[roll-.01,.003], [.021,.0055],
      [.005,.006],[0,.003],[0,-.018]].map(row=>ring(...row)))
    begin(id+' wheelhouse liner',[end*.379,-.183,s*.992])
    const inside=(x,y)=>{
      const tower=.019*curve(.577,.643,y)*curve(.167,.106,Math.abs(x-hub))
      const z=front?.677+.017*curve(.419,.532,y)+tower:.692-.004*curve(.389,.612,y)
      return [x,y,s*z]
    }
    const lip=ring(0,-.017),rim=lip.map(([x,y])=>inside(x,y))
    skin(liner,[lip,rim])
    // Leave the inside face open for the strut, links, steering and half-shafts.
    for(const dir of sides){
      const edge=rim.filter(([x])=>dir*(x-hub)>.236)
      skin(liner,[edge,edge.map(([x,y])=>inside(x,Math.min(y,.215+.283*curve(.363,.23,Math.abs(x-hub)))))])
    }
    const top=rim.filter(([x])=>Math.abs(x-hub)<.26)
    skin(liner,[top,top.map(([x])=>{
      const d=Math.abs(x-hub)
      return inside(x,front?.676-.166*curve(.094,.217,d):.593-.087*curve(.108,.239,d))
    })])
    begin(id+' leading spat',[end*.445,-.26,s*.91])
    const lipX=arch(Math.PI)[0]-.009
    skin(trim,seq(15,t=>{
      const x=lipX-.045*(1-t)**2,y=sill(x),z=width(x,y)
      return [[x,y+.011,s*(z-.026)],[x,y-.019,s*(z-.016)],[x,y-.032,s*(z-.105)],[x,y,s*.688]]
    }))
  }
  // Keep the two short rocker ridges sharp without breaking the highlight at
  // a door joint. Every crease, valley and door pocket is sampled explicitly.
  for(const rear of [false,true]){
    const a=rear?post:hinge,b=rear?dogleg:post,id=tag+(rear?' rear':' front')
    const [px,py]=pulls[+rear],offset=doorOffset(s,rear)
    begin(id+' door',offset)
    const grid=[],n=steps(90)
    const marks=[sill,x=>lower(x)-.056,lower,x=>lower(x)+.023,
      x=>crease(x)-.083,crease,belt]
    for(let i=1;i<marks.length;i++)for(const t of seq(steps([0,15,10,6,37,14,14][i]),t=>t)){
      if(i!==1&&!t)continue
      const row=x=>mix(marks[i-1](x),marks[i](x),t)
      const l=intersect(a,row),r=intersect(b,row)
      grid.push(run(l,r,n).map(x=>at(x,row(x))))
    }
    steel(grid)
    fold(grid[0],.059)
    if(!rear)fold(grid.map(row=>row[0]))
    fold(grid.map(row=>row.at(-1)))
    const top=grid.at(-1)
    skin(seal,[top,top.map(([x,y,z])=>[x,y-.012,z-s*.034])])
    doorCard(c,s,rear,id,offset)
    begin(id+' handle',[offset[0],.099,s*1.805])
    const p=(u,v,d)=>[px+u,py+v+.052*u,s*(width(px+u,py+v+.052*u)+d)]
    const swept=(k,d)=>seq(56,t=>{
      const u=soft(Math.cos(t*2*Math.PI),.79),v=soft(Math.sin(t*2*Math.PI),.725)
      const x=.123*u*k
      return [px+x,py+.006*u+v*.021*k,s*(width(px+x,py+.006*u)+d+.034*(1-u*u))]
    })
    skin(paint,[[.89,-.011],[1,.004],[.945,.018],[.736,.025],[0,.027]].map(a=>swept(...a)))
    skin(seal,[[.91,-.011],[.95,.002]].map(a=>swept(...a)))
    for(const u of [-.096,.098])skin(paint,[[-.018,-.013],[.018,-.013],[.018,.013],[-.018,.013],[-.018,-.013]]
      .map(([x,y])=>[p(u+x,y,-.002),p(u+x,y,.032)]))
    if(!rear)for(let i=0;i<3;i++)bead(trim,[p(.071+i*.004,-.004,.051-i*.001),p(.071+i*.004,.005,.051-i*.001)],.00094,5)
  }
  begin(tag+' fender blade',[-.603,.272,s*1.178])
  const blade=(x,y,d)=>at(x,y,d+.005)
  c.panel(black,[[-1.223,.861],[-.916,.852],[-.929,.808],[-1.101,.81]],blade,.007)
  c.panel(silver,[[-1.175,.842],[-.92,.844],[-.922,.834],[-1.149,.832]],(x,y,d)=>blade(x,y,d+.009),.002)
  begin(tag+' rocker molding',[0,-.402,s*1.16])
  const sillRow=(dy,d)=>run(-1.026,1.019,steps(70)).map(x=>at(x,sill(x)+dy,d))
  skin(black,[[.003,-.009],[0,.005],[-.022,.01],[-.035,-.012],[-.034,-.046],[.024,-.049]].map(row=>sillRow(...row)))
  skin(silver,[sillRow(-.005,.007),sillRow(-.011,.009)])
  if(s===1){
    begin('Fuel filler flap',[.648,.226,1.33])
    const loop=(k,d)=>seq(72,t=>{
      const a=t*2*Math.PI,u=soft(Math.cos(a),.514),v=soft(Math.sin(a),.557)
      return at(1.489+.108*k*u-.008*v,.954+.072*k*v,d)
    })
    skin(paint,[[1,-.011],[1,.002],[.959,.004],[.8,.003],[.6,.003],[.4,.003],[.2,.003],[0,.003]].map(row=>loop(...row)))
    bead(seal,loop(1,.002),.00278)
  }
}

function doorCard(c,s,rear,id,[delta]){
  const {begin,skin,bead,box,rod,black,trim,silver,seal,leather,belt}=c
  const fit=c.cabinOnly
  // The imported skin starts just above the SEL sill and has a slightly
  // lower beltline. Return the liner to its folded edges at each height.
  const bottom=fit?.308:.272
  const left=rear?post:fit?y=>hinge(y)+.028:hinge,right=rear?dogleg:post
  const hem=spline([[.30,.853],[.38,.89],[.514,.911],[.68,.918],
    [.803,.891],[.921,.844],[1.028,.774]])
  const at=(t,y,d=0)=>{
    const x=mix(left(y)+.016,right(y)-.016,t)
    return [x,y,s*((rear?.788:.794)+.023*curve(.358,.269,y)-d)]
  }
  begin(id+' door card',[delta,.137,s*1.129],'cab')
  const edge=seq(42,t=>{
    if(fit){
      const y=rear?mix(.975,1.017,t):mix(.942,.975,t)
      return [mix(left(y)+.016,right(y)-.016,t),y,s*hem(y)]
    }
    const x=mix(intersect(left,belt)+.016,intersect(right,belt)-.016,t)
    return [x,belt(x)-.012,s*(c.width(x,belt(x))-.012)]
  })
  const card=(u,d=0)=>edge.map((p,j)=>at(j/42,mix(bottom,p[1],u),d))
  skin(trim,[card(.001,-.025),card(.027),card(.37),card(.87),card(.97),card(1,-.008),edge])
  for(const t of [0,1])skin(trim,seq(31,q=>{
    const p=at(t,mix(bottom,edge[t*42][1],q))
    return [p,[p[0],p[1],fit?s*hem(p[1]):p[2]+.037*s]]
  }))
  if(fit)skin(trim,[card(.001,-.025),card(.001,-.059)])
  const line=(t,y,d=0)=>at(t,y+(rear?.045:.025)*t,d)
  const inset=(f,d)=>run(.037,.914,32).map(t=>line(t,
    mix(.555+.019*curve(.24,.13,t),.849-.119*curve(.21,.82,t),f),d))
  skin(leather,[inset(0,0),inset(.095,.014),inset(.818,.017),inset(1,0)])
  bead(silver,run(.076,.974,32).map(t=>line(t,.862,.019)),.0043)
  const catchPath=[[.076,.862],[.098,.817],[.119,.81],[.243,.807],[.256,.856],[.076,.862]]
  bead(silver,catchPath.map(([x,y])=>line(x,y,.025)),.0086)
  rod(black,line(.11,.826,.022),line(.231,.839,.022),.014)
  const pad=(w,d)=>run(.107,.88,25).map(t=>line(t,.574+.103*curve(.422,.11,t)+w,d))
  skin(leather,[pad(-.052,.002),pad(-.04,.086),pad(0,.096),pad(.022,.083),pad(.029,.004)])
  for(const z of !rear&&s>0?[.038,.071]:[.049])for(const u of !rear&&s>0?[.252,.307]:[.286]){
    box(black,...line(u,.617+.103*curve(.422,.11,u),z),.037,.014,.025,.006)
    box(silver,...line(u,.625+.103*curve(.422,.11,u),z),.008,.002,.021)
  }
  const pocket=(a,d)=>run(.188,.858,26).map(t=>at(t,(fit?.334:.31)+a+.059*curve(.582,.858,t),d))
  skin(trim,[pocket(.137,.001),pocket(0,.004),pocket(.017,.053),pocket(.116,.055),
    pocket(.127,.041),pocket(.038,.035)])
  for(let i=0;i<11;i++)bead(seal,[at(.036,.393+.013*i,.011),at(.157+.001*i,.388+.013*i,.011)],.004)
  if(!rear)rod(black,at(.055,.899),at(.055,.899,.017),.031,22)
}

function glasshouse(c,cabinOnly){
  const {begin,bead,box,rod,skin,belt,cowl,rx,screen,backlight,side,short,paint,black,trim,
    silver,seal,glass,tint}=c
  const n=short?40:68,ts=seq(n,t=>t)
  const liner=material('Warm gray headlining',0xccc7bf,.025,.791)
  const copper=material('Heater elements',0x644237,.12,.569)
  const roofLine=spline([[0,1.365],[.116,1.405],[.286,1.434],[.476,1.445],
    [.648,1.439],[.792,1.418],[.917,1.387],[1,1.366]])
  function roof(t,v){
    const [x,,z]=blend(screen(1,v),backlight(1,v),t)
    const arc=Math.sin(t*Math.PI),a=v*v
    const reveal=.0081*bell(Math.abs(v)-.937,.019)
    return [x,roofLine(t)-mix(.053,.058,t)*a+arc*(.019*(a-a**7)-reveal),z+v*.018*arc]
  }
  if(!cabinOnly){
    begin('Steel roof',[.191,1.261,0])
    const roofTs=[...ts,.476].sort((a,b)=>a-b)
    skin(paint,roofTs.map(t=>run(-1,1,short?120:172).map(v=>roof(t,v))))
    for(const s of sides)bead(trim,ts.map(t=>roof(t,s*.937)),.006)
    begin('Roof bows and windshield headers',[.181,1.113,0])
    for(const x of [.031,.288,.634,.946])skin(trim,[[-.029,.007],[-.022,.028],[.021,.029],[.029,.007]]
      .map(([dx,h])=>run(-1,1,56).map(v=>{
        const [a,y,z]=roof(x+dx,v)
        return [a,y-h,z]
      })))
  }
  begin('Headlining and visors',[.214,.959,0],'cab')
  skin(liner,ts.map(t=>run(-1,1,38).map(v=>{
    const [x,y,z]=roof(t,v)
    return [x,y-.039-.007*v*v,z]
  })))
  for(const s of sides){
    box(liner,-.095,1.306,s*.358,.205,.024,.357,.012)
    box(trim,-.099,1.292,s*.366,.093,.005,.142,.002)
    for(const x of [.069,.829])bead(liner,[[x-.09,1.302,s*.623],[x-.069,1.286,s*.593],
      [x+.059,1.286,s*.593],[x+.084,1.302,s*.623]],.011)
  }
  box(liner,-.028,1.353,0,.216,.051,.18,.021)
  for(const s of sides)box(c.ink,-.057,1.325,s*.049,.064,.009,.062,.004)
  begin('Rearview mirror and camera pod',[-.362,.884,0],'cab')
  box(black,-.329,1.293,0,.116,.038,.112,.018)
  rod(trim,[-.341,1.293,0],[-.228,1.218,0],.017)
  box(trim,-.207,1.231,0,.041,.078,.264,.019)
  box(silver,-.186,1.231,0,.006,.061,.247,.003)
  if(cabinOnly)return
  begin('Black roof antenna',[.564,1.346,0])
  const fin=(x,h,w)=>seq(22,t=>[x,h+.012*Math.cos(t*Math.PI*2),w*Math.sin(t*Math.PI*2)])
  skin(black,[fin(.871,1.385,.005),fin(.933,1.402,.035),fin(1.037,1.396,.041),
    fin(1.082,1.433,.006),fin(1.071,1.422,.002),fin(1.048,1.377,.032),fin(1.018,1.365,.012)])
  for(const rear of [false,true]){
    const pane=rear?backlight:screen,v=rear?.863:.928
    begin(rear?'Heated rear glass':'Windshield',[rear?.594:-.614,.896,0])
    const span=t=>run(-1,1,2*n).map(u=>pane(t,u))
    skin(rear?tint:glass,ts.map(t=>run(-v,v,2*n).map(u=>pane(t,u))))
    for(const s of sides){
      skin(black,ts.map(t=>run(v*s,s,10).map(u=>pane(t,u))))
      bead(seal,ts.map(t=>pane(t,s)),.005)
    }
    for(const [a,b] of [[0,rear?.068:.091],[1,.96]]){
      bead(seal,span(a),.0062)
      skin(black,run(a,b,7).map(t=>span(t).map(([x,y,z])=>[x,y-.001,z])))
    }
    if(rear)for(const t of run(.152,.781,11))bead(copper,run(-.817,.817,28).map(u=>pane(t,u)),.00067,4)
  }
  // The boundary of each side is also an exact edge of the windshield,
  // pressed roof or backlight. Cache its inverse at repeated longitudinal stations.
  const stations=new Map()
  const rail=x=>{
    if(stations.has(x))return stations.get(x)
    const face=x<-.16?t=>screen(t,1):x>1.029?t=>backlight(1-t,1):t=>roof(t,1)
    let a=0,b=1
    for(let i=0;i<19;i++){
      const m=(a+b)/2
      if(face(m)[0]<x)a=m
      else b=m
    }
    const [,y,z]=face((a+b)/2)
    const result=[x,y,z]
    stations.set(x,result)
    return result
  }
  for(const s of sides){
    const tag=label(s)
    const strip=(x,v,d=0)=>{
      const base=side(1,x,belt(x)),upper=rail(x)
      const [,y,z]=blend(base,upper,v)
      return [x,y,s*(z+d+.039*Math.sin(Math.PI*v)*curve(.01,.239,upper[1]-base[1]))]
    }
    const glass0=-.812,tip=1.499
    const low=x=>.018+.009*curve(.649,1.114,x)+.315*curve(1.271,tip,x)
    const high=x=>low(x)+(.878-.062*curve(.714,1.253,x)-.149*curve(1.321,tip,x)-low(x))
      *Math.sqrt(curve(glass0,-.618,x)*curve(tip,1.417,x))
    const A=x=>strip(x,high(x)),B=x=>strip(x,low(x))
    const upper=run(glass0,tip,short?114:184)
    const paintBand=(a,b,from,to,steps,fold=0)=>{
      skin(paint,run(a,b,steps).map(x=>seq(12,t=>strip(x,mix(from(x),to(x),t),fold*Math.sin(Math.PI*t)))))
    }
    begin(tag+' A pillar',[-.415,.851,s*.895])
    paintBand(cowl,glass0,()=>0,()=>1,13)
    paintBand(glass0,-.16,high,()=>1,n,.007)
    begin(tag+' drip rail',[.186,.945,s*.888])
    paintBand(-.16,1.029,high,()=>1,n,.007)
    begin(tag+' C pillar and quarter surround',[.759,.622,s*.91])
    paintBand(1.029,tip,high,()=>1,n,.007)
    paintBand(tip,rx,()=>0,()=>1,n)
    paintBand(glass0,tip,()=>0,low,2*n)
    const pillarA=t=>mix(.166,.278,t),pillarB=t=>mix(.368,.406,t)
    const dividerA=t=>mix(1.134,.916,t),dividerB=t=>mix(1.217,.983,t)
    const patch=(mat,L,R,num)=>{
      const point=(x,k)=>strip(x,mix(low(x),high(x),k))
      skin(mat,seq(short?21:34,k=>run(L(k),R(k),num).map(x=>point(x,k))))
    }
    begin(tag+' front door glass',[-.297,.602,s*1.368])
    patch(glass,()=>glass0,pillarA,n)
    begin(tag+' B pillar',[.185,.606,s*1.153])
    patch(black,pillarA,pillarB,16)
    const join=ts.map(t=>{
      const x=mix(.273,.351,t)
      return strip(x,mix(low(x),high(x),t),.002)
    })
    bead(seal,join,.0031)
    begin(tag+' rear door glass',[.481,.494,s*1.337])
    patch(tint,pillarB,dividerA,n)
    begin(tag+' rear divider',[.565,.675,s*1.177])
    patch(black,dividerA,dividerB,13)
    begin(tag+' fixed quarter glass',[.768,.522,s*1.126])
    patch(tint,dividerB,()=>tip,short?36:55)
    begin(tag+' bright window surround',[.125,.799,s*1.227])
    for(const [f,h] of [[A,.0086],[B,.0068]]){
      const path=upper.map(f)
      bead(black,path,h+.0037)
      bead(silver,path.map(([x,y,z])=>[x,y,z+.009*s]),h)
    }
    bead(seal,ts.map(t=>strip(dividerB(t),mix(low(dividerB(t)),high(dividerB(t)),t))),.0054)
    begin(tag+' mirror',[-.52,.513,1.451*s])
    const base=side(s,-.623,.934,-.013)
    const stem=[base,[-.611,.935,.894*s],[-.566,.975,.911*s],[-.554,1.018,.918*s]]
    skin(black,stem.map(([x,y,z],i)=>seq(32,t=>{
      const u=soft(Math.cos(t*Math.PI*2)),v=soft(Math.sin(t*Math.PI*2))
      return [x+u*(i<2?.056:.041),y+v*.024,z+s*v*(i<2?0:-.023)]
    })))
    const mirror=material('Mirror glass',0xafbdc6,.93,.111)
    const ring=(k,d,a=0,b=1)=>run(a,b,56).map(t=>{
      const u=soft(Math.cos(2*Math.PI*t)),v=soft(Math.sin(2*Math.PI*t))
      return [-.469+.047*u*k+d,1.054+.067*v*k+.01*k*u-.007*k*k*u*u,s*(.9225+.105*k*u)]
    })
    for(const [mat,a,b] of [[paint,0,.5],[black,.5,1]])skin(mat,[[0,-.162],[.37,-.157],
      [.728,-.134],[.912,-.098],[1,-.052],[.986,-.011]].map(([k,d])=>ring(k,d,a,b)))
    skin(black,[ring(.986,-.011),ring(.972,.001),ring(.874,.004),ring(.86,-.005)])
    skin(mirror,[ring(.86,-.005),ring(.562,-.009),ring(0,-.011)])
  }
}

export function sonataBody({part,config,vehicle,profile,cabinOnly=false}){
  const shell=[]
  const kit=builder((name,system,offset)=>{
    const group=part(name,system,offset)
    if(system==='body'&&!name.endsWith(' mirror'))shell.push(group)
    return group
  })
  const short=profile?.tier==='Low'||profile?.tier==='Medium'
  if(short)kit.bead=continuousTrim(kit)
  const c={...kit,...surfaces(config),short,vehicle,cabinOnly,
    paint:material('Metallic pearl',styleFor('sonata',vehicle).color,.421,.218),
    black:material('Gloss black',0x0b0f15,.347,.206),
    trim:material('Grained black',0x25282f,.074,.641),
    silver:material('Satin silver',0xc6cbd0,.708,.228),
    seal:material('Glass weatherstrip',0x101318,.079,.67),
    liner:material('Wheelhouse liner',0x16181c,.06,.762),
    glass:material('Laminated glass',0x414f5b,.17,.131,0,.411),
    tint:material('Tinted safety glass',0x22303f,.186,.14,0,.512),
    cloth:material('Charcoal cloth',0x303138,.022,.819),
    leather:material('Soft urethane',0x282b33,.05,.591),
    lcd:material('Display',0x0f1927,.143,.122,0x0c1522),
    ink:material('Instrument markings',0xeff5fe,.162,.171,0x434f56)}
  // Keep the SEL cabin on its original datums without tessellating a second
  // shell when the shared DN8 panels have loaded.
  if(cabinOnly){
    for(const s of sides)for(const rear of [false,true]){
      doorCard(c,s,rear,label(s)+(rear?' rear':' front'),doorOffset(s,rear))
    }
  }else for(const s of sides)flanks(c,s)
  glasshouse(c,cabinOnly)
  if(!cabinOnly){
    sonataFront(c)
    sonataRear(c)
  }
  sonataCabin(c)
  sonataControls(c)
  kit.finish()
  if(!cabinOnly)registerTrim(shell,{...c,w:config.width/2})
}
