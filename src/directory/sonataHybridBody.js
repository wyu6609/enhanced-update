import {builder,curve,material,mix,seq,spline} from '../cars/bodyKit.js'
import {registerTrim} from '../cars/panelTools.js'
import {continuousTrim} from './continuousTrim.js'
import {styleFor} from './styles.js'
import {sonataEnds} from './sonataHybridEnds.js'
import {sonataCabin} from './sonataHybridCabin.js'

// US DN8 facelift, Blue Hybrid. X increases rearward, Y is up and +Z
// is the driver side. Local sections are photo estimates in metres.
const span=(a,b,n)=>seq(n,t=>mix(a,b,t))
const name=s=>s>0?'Left':'Right'
const bell=(x,w)=>Math.exp(-((x/w)**2))
const sill=.225,fx=-1.91,rx=1.963,base=-.975,deck=1.887
const belt=spline([[fx,.76],[-1.75,.803],[-1.457,.878],[base,.951],[-.58,.965],
  [.232,1.002],[.872,1.035],[1.3,1.051],[1.681,1.062],[rx,1.034]])
const sideSpan=spline([[fx,.844],[-1.726,.893],[-1.41,.914],[-1.06,.893],
  [-.714,.881],[.12,.884],[.671,.892],[1.15,.907],[1.436,.916],[1.802,.897],[rx,.874]])
const crease=x=>.861+.041*x+.04*curve(.812,1.895,x)
const waist=x=>.398+.033*x+.022*bell(x-.831,.289)
const pulls=[[.11,.819],[1.055,.866]]
function width(x,y){
  const flare=Math.hypot(Math.abs(x)-1.42,Math.max(y-.336,0))
  const [px,py]=pulls[x<.302?0:1]
  const shoulder=crease(x),k=curve(-1.454,-.933,x)*curve(1.739,.817,x)
  const dent=.022*bell(x-px,.085)*bell(y-py,.037)
  return sideSpan(x)+.008*bell(flare-.417,.032)+.004*bell(flare-.449,.051)
    -.047*curve(.475,.194,y)-.046*curve(shoulder+.013,belt(x),y)
    +.011*bell(y-shoulder,.023)-.011*bell(y-shoulder+.076,.054)
    +k*(.011*bell(y-waist(x),.013)-.024*bell(y-waist(x)-.042,.085))-dent
}
const side=(s,x,y,d=0)=>[x,y,s*(width(x,y)+d)]
function end(shape,x,front){
  const face=front?fx:rx,dir=front?1:-1
  return (u,y,d=0)=>{
    const a=Math.abs(u),k=curve(.716,1,a),w=width(face,y)
    const arc=front?.119:.086
    const z=mix(w*u,Math.sign(u)*w*(1-.14*(1-a)),k)
    const center=x+dir*shape(y)
    return [mix(center+dir*arc*a*a,face-dir*(1-a)*.94,k)-d*dir*(1-k),y,z+Math.sign(u)*k*d]
  }
}

function flank(c,s){
  const {config:{axis,tire},begin,skin,paint,seal,black,silver,bead,liner,short}=c
  const label=name(s),r=tire+.043
  const front=spline([[sill,-.949],[.393,-.907],[.751,-.922],[.944,-.926]])
  const center=spline([[sill,.288],[.534,.276],[.762,.281],[1.01,.312]])
  const rear=spline([[sill,.788],[.283,.926],[.495,1.024],[.649,1.109],
    [.777,1.232],[.883,1.28],[1.067,1.189]])
  const norm=([x,y])=>{
    const dx=width(x-.0003,y)-width(x+.0003,y),dy=width(x,y-.0003)-width(x,y+.0003)
    const h=Math.hypot(dx,dy,.0006)
    return [dx/h,dy/h,s*.0006/h]
  }
  const across=(lo,hi,y,n)=>span(lo,hi,n).map(x=>side(s,x,y))
  const cap=.74
  const finish=(a,b,n)=>seq(short?19:37,t=>{
    const solve=f=>{
      let x=f(cap)
      for(let i=0;i<5;i++)x=f(mix(cap,belt(x),t))
      return x
    }
    return span(solve(a),solve(b),n).map(x=>side(s,x,mix(cap,belt(x),t)))
  }).slice(1)
  const flat=x=>()=>x
  function course(a,b,n,ys=span(sill,cap,short?32:53)){
    skin(paint,[...ys.map(y=>across(a(y),b(y),y,n)),...finish(a,b,n)],norm)
  }
  const hem=f=>{
    const edge=[...span(sill,cap,42).map(y=>side(s,f(y),y)),...finish(f,f,1).map(row=>row[0])]
    bead(seal,edge,.0025)
    skin(paint,[edge,edge.map(([x,y,z])=>[x,y,z-s*.034])])
  }
  for(const [index,a,b] of [[0,front,center],[1,center,rear]]){
    const panel=label+(index?' rear':' front')
    begin(panel+' door',[index?.31:-.263,.131,1.28*s])
    course(a,b,short?35:58)
    hem(a)
    if(index)hem(b)
    bead(seal,across(a(sill),b(sill),sill,32),.0025)
    begin(panel+' handle',[index?.324:-.236,.239,1.512*s])
    const [px,py]=pulls[index]
    const handle=(x,y,d)=>side(s,px+x,py+y+.042*x,d+.017*bell(x,.088))
    const stations=[[-.134,.004,.003],[-.117,.015,.011],[-.074,.017,.014],[.063,.016,.016],
      [.108,.013,.011],[.127,.004,.003]]
    skin(paint,stations.map(([x,r,d])=>seq(16,t=>
      handle(x,r*Math.sin(t*2*Math.PI),d+.008*Math.cos(t*2*Math.PI)))))
    bead(silver,stations.map(([x,r,d])=>handle(x,.74*r,d+.006)),.0035)
    bead(seal,seq(24,t=>handle(.096*Math.cos(t*Math.PI),-.027*Math.sin(t*Math.PI),-.003)),.0019)
  }
  for(const sign of [-1,1]){
    const fore=sign===-1,x=axis*sign,desc=label+(fore?' front':' rear')
    const edge=(a,d=0)=>[x+(r+d)*Math.cos(a),tire+(r+.004+d)*Math.sin(a)]
    const angles=span(Math.PI,0,short?60:90)
    begin(desc+(fore?' fender':' quarter panel'),[sign*.622,.226,s*1.132])
    for(const dir of [-1,1]){
      const a=fore?flat(fx):rear,b=fore?front:flat(rx)
      const n=fore?9:24
      const row=([k,y])=>dir<0?across(a(y),k,y,n):across(k,b(y),y,n)
      const ring=span(dir<0?Math.PI:0,Math.PI/2,short?31:49).map(v=>row(edge(v)))
      const low=span(sill,tire,8).slice(0,-1).map(y=>row([x+dir*r,y]))
      const upper=span(tire+r+.004,cap,5).slice(1).map(y=>row([x,y]))
      skin(paint,[...low,...ring,...upper,...finish(dir<0?a:flat(x),dir<0?flat(x):b,n)],norm)
    }
    const lip=(k,d)=>[...span(sill,tire,8).slice(0,-1).map(y=>side(s,x-r-k,y,d)),
      ...angles.map(a=>side(s,...edge(a,k),d)),...span(tire,sill,8).slice(1).map(y=>side(s,x+r+k,y,d))]
    begin(desc+' arch lip',[sign*.538,.171,s*1.219])
    skin(paint,[lip(.036,.0002),lip(.023,.005),lip(.008,.007),lip(0,.003),lip(0,-.021)])
    begin(desc+' wheel tub',[sign*.361,-.145,s*.94])
    const boundary=lip(0,-.017)
    const inner=boundary.map(([x0,y])=>[x0,y,s*(.679+.081*curve(.219,.127,Math.abs(x0-x)))])
    skin(liner,[boundary,inner])
    skin(liner,[inner,inner.map(([x0,y,z])=>{
      const k=mix(.301,.047,curve(.268,.219,Math.abs(x0-x)))
      return [mix(x0,x,k),mix(y,tire,k),z]
    })])
    // Close the view into the engine bay or trunk behind each strut.
    // Leave the damper and top mount free on the outboard side.
    skin(liner,span(-.236,.236,22).map(dx=>{
      const yTop=.739-.057*(dx/.236)**2
      return [[x+dx,.57,.443*s],[x+dx,yTop,.443*s],[x+dx,yTop+.018,.466*s]]
    }))
    if(fore){
      const q=x+r
      skin(liner,span(.147,.274,10).map(y=>[
        [x+.252,y,.665*s],[x+.324,y,.702*s],
        [x+Math.sqrt((tire+.009)**2-(y-tire)**2),y,.748*s],
        [q-.031,y,.822*s],[q+.003,y,.838*s]]))
    }
  }
  begin(label+' wheel deflector and undertray',[-.381,-.186,s*.938])
  for(const [x0,x1,y0,y1] of [[fx,-axis-r,.192,.179],[-axis+r-.032,-axis+r+.056,.15,.178],
      [axis-r-.037,axis-r+.014,.179,.165],[axis+r,rx,.191,.218]]){
    skin(black,span(x0,x1,15).map(x=>{
      const y=mix(y0,y1,(x-x0)/(x1-x0))
      return [side(s,x,.225,.001),side(s,x,y,.004),[x,y,s*.787],[x,.217,s*.782]]
    }))
  }
  begin(label+' gloss rocker cover',[.017,-.245,s*1.189])
  skin(black,span(-axis+r,axis-r,53).map(x=>[side(s,x,sill+.003,.001),
    side(s,x,.211,.009),side(s,x,.18,.011),side(s,x,.164,.005),[x,.164,s*.796],[x,.219,s*.771]]))
  begin(label+' fender accent',[-.66,.389,s*1.285])
  const accent=[[ -1.246,.818],[-.924,.806],[-.924,.766],[-1.155,.777]]
  c.panel(black,accent,(x,y,d)=>side(s,x,y,d+.003),.009)
  bead(silver,seq(17,t=>side(s,mix(-1.206,-.933,t),mix(.802,.789,t),.016)),.003)
  if(s>0){
    begin('Fuel door and filler recess',[.619,.398,1.401])
    const soft=a=>Math.sign(a)*Math.abs(a)**.42
    const ring=(k,d)=>seq(48,t=>side(1,1.576+.108*k*soft(Math.cos(2*Math.PI*t)),
      .876+.076*k*soft(Math.sin(2*Math.PI*t)),d))
    skin(paint,seq(9,t=>ring(t,.0023)))
    bead(seal,ring(1,.003),.0026)
  }
}

// Sweep cross-sections up from the painted belt into the roof. Side
// glass, its chrome trim and the pillar cuts share the same edge curve.
function canopy(c){
  const {config,begin,skin,bead,box,seal,black,silver,glass,paint,short,nose,tail}=c
  const top=-.209,end=1.086
  const center=spline([[base,.985],[-.57,1.22],[top,1.371],[.012,1.419],[.35,config.height],
    [.784,1.42],[end,1.359],[1.526,1.212],[deck,1.08]])
  const curvature=x=>.067+.028*curve(.794,1.66,x)
  const fullness=x=>curve(base,top,x)*curve(deck,end,x)
  const rail=x=>mix(belt(x),center(x)-curvature(x),1-(1-fullness(x))*.51)
  const high=x=>mix(belt(x),rail(x),Math.min(1,curve(base,base+.169,x),curve(deck,deck-.156,x)))
  const frame=(s,x,t,d=0)=>[x,mix(belt(x),high(x),t),
    s*(width(x,belt(x))-(high(x)-belt(x))*(.361+.014*x)*t+.029*Math.sin(Math.PI*t)*fullness(x)+d)]
  const panel=(x,u)=>{
    const a=1-u*u
    const shift=-.112*curve(top,base,x)+.114*curve(end,deck,x)
    return [x+shift*a,mix(high(x),center(x),a),u*frame(1,x,1)[2]]
  }
  const across=span(-1,1,short?48:80)
  for(const fore of [true,false]){
    const rim=fore?fx:rx,join=fore?base:deck,f=fore?nose:tail
    const bonnet=(t,v)=>{
      const u=Math.abs(v),x=mix(rim,join,t)
      const from=f(v,belt(rim)),to=panel(join,v)
      const p=side(1,x,belt(x))
      const flute=fore?.009*bell(u-.465-t*.251,.032)-.009*bell(u-.629-t*.197,.06):0
      return [mix(from[0],to[0],t),belt(x)+mix(0,center(join)-belt(join),t)*(1-v*v)+
        Math.sin(Math.PI*t)*((fore?.023:.009)*(1-v*v)+flute*(1-u**10)),
        mix(from[2],to[2],t)+v*(p[2]-mix(width(rim,belt(rim)),width(join,belt(join)),t))]
    }
    begin(fore?'Hood and longitudinal press lines':'Trunk lid',[fore?-.617:.754,1.1,0])
    skin(paint,seq(32,t=>across.map(v=>bonnet(t,v))))
    for(const s of [-1,1])bead(seal,seq(28,t=>bonnet(t,s*(fore?.73+.224*t:.807+.085*t))),.0028)
    bead(seal,across.map(v=>bonnet(1,v)),.006)
    const start=fore?base:end,last=fore?top:deck
    const steps=span(start,last,short?26:42)
    const w=x=>fore?.928:.85-.116*curve(end,deck,x)
    begin(fore?'Windshield':'Rear window',[fore?-.48:.817,1.057,0])
    skin(glass,steps.map(x=>across.map(v=>panel(x,v*w(x)))))
    for(const x of [start,last])bead(black,across.map(v=>panel(x,v*w(x))),.007)
    if(!fore)for(const x of span(end+.117,deck-.105,12))bead(seal,span(-.971,.971,28).map(u=>panel(x,u*w(x))),.0008)
    for(const s of [-1,1]){
      begin(name(s)+(fore?' A pillar':' C pillar'),[fore?-.4:.54,.743,.875*s])
      skin(paint,steps.map(x=>span(w(x),1,10).map(v=>panel(x,s*v))))
      bead(black,steps.map(x=>panel(x,s*w(x))),.0075)
    }
  }
  // The DN8 camera frit follows the glass, as does the vented scuttle.
  // These pieces travel with the windshield instead of the dashboard.
  const pane=(x,u,d=0)=>{
    const [a,b,z]=panel(x,u)
    return [a-d*.48,b+d*.88,z]
  }
  begin('Windshield frit and forward camera shroud',[-.48,1.057,0])
  const veil=(x,w,d)=>span(-w,w,short?22:40).map(u=>pane(x,u,d))
  skin(seal,span(top-.044,top,5).map(x=>veil(x,.926,.001)))
  skin(black,[[top-.173,.094],[top-.164,.114],[top-.067,.146],[top-.032,.198]]
    .map(([x,w])=>veil(x,w,.0025)))
  skin(silver,[top-.126,top-.113].map(x=>veil(x,.014,.0035)))
  for(const edge of [-1,1])skin(seal,span(base,top,30).map(x=>
    [.899,.927].map(u=>pane(x,edge*u,.001))))
  begin('Ventilated cowl and windshield base',[-.638,.587,0])
  skin(seal,span(base,base+.061,8).map(x=>veil(x,.927,.002)))
  skin(black,span(-.925,.925,52).map(u=>{
    const [x,y,z]=panel(base,u)
    return [[x,y,z],[x+.028,y-.041,z*.99],[x+.17,y-.088,z*.954],[x+.273,y-.099,z*.91]]
  }))
  for(let i=-21;i<=21;i++){
    const u=i*.04
    if(Math.abs(i)!==2&&Math.abs(i)!==16)
      skin(black,[base+.011,base+.046].map(x=>[u-.009,u+.009].map(v=>pane(x,v,.004))))
  }
  begin('Solid steel roof panel',[.069,1.41,0])
  skin(paint,[...span(top,.35,22),...span(.35,end,25).slice(1)].map(x=>across.map(v=>panel(x,v))))
  for(const s of [-1,1])bead(seal,span(top,end,35).map(x=>panel(x,s*.934)),.0045)
  begin('Shark fin antenna',[.549,1.567,0])
  skin(black,[[.894,.003,.001],[.962,.032,.026],[1.047,.027,.058],[1.072,.023,.056],
    [1.083,.024,.03],[1.085,.017,.002]].map(([x,w,h])=>{
    const y=center(x)-.003
    return [[x,y,-w],[x,y+h,-w*.28],[x,y+h,w*.28],[x,y,w]]
  }))
  for(const s of [-1,1]){
    begin(name(s)+' windshield wiper',[-.625,.627,.326*s])
    // Wiper replacement lengths, driver 26 in and passenger 18 in.
    // Fit along the curved surface by arc length instead of a flat chord.
    const driver=s>0,mid=driver?.304:-.414
    const sample=(v,d)=>pane(base+(driver?.115:.076)+.038*v,mid+v,d)
    const length=half=>{
      const line=span(-half,half,32).map(v=>sample(v,.009))
      return line.slice(1).reduce((n,p,i)=>n+Math.hypot(...p.map((a,j)=>a-line[i][j])),0)
    }
    let lo=.15,hi=.48
    for(let k=0;k<12;k++){
      const m=(lo+hi)/2
      if(length(m)<(driver?26:18)*.0254)lo=m
      else hi=m
    }
    const blade=span(-lo,lo,32)
    skin(black,blade.map(v=>[.004,.012,.019,.012,.004].map((d,i)=>{
      const [x,y,z]=sample(v,d)
      return [x+(i-2)*.0038,y+(i-2)*.002,z]
    })))
    const pivot=driver?.68:-.085
    bead(seal,[pane(base+.023,pivot,.012),pane(base+.049,pivot-.04,.021),
      pane(base+.063,(pivot+mid)/2,.027),sample(0,.025)],.008)
    bead(black,[sample(-.035,.022),sample(.034,.022)],.012)
    const A=t=>base+.11+.094*t,B=t=>.311+.061*t,C=t=>1.185-.178*t
    const D=t=>1.584-.386*t**1.52
    const shift=(f,d)=>t=>f(t)+d
    const strip=(mat,a,b,lo=0,hi=1,n=26)=>skin(mat,span(lo,hi,short?12:22).map(t=>
      span(a(t),b(t),n).map(x=>frame(s,x,t))))
    const lower=.041,upper=.922,glassEnd=shift(C,.056)
    begin(name(s)+' roof rail and rear pillar',[.364,.742,.953*s])
    strip(paint,()=>base,A)
    strip(paint,D,()=>deck)
    strip(paint,A,D,0,lower,58)
    strip(paint,A,D,upper,1,58)
    for(const [fore,a,b] of [[true,A,shift(B,-.074)],[false,shift(B,.062),shift(C,-.019)]]){
      begin(name(s)+(fore?' front':' rear')+' door glass',[fore?-.28:.32,.54,s*1.253])
      strip(glass,a,b,lower,upper,38)
      for(const f of [a,b])bead(black,span(lower,upper,18).map(t=>frame(s,f(t),t)),.008)
      if(fore)strip(black,b,shift(B,.062),lower,upper)
      else strip(black,b,glassEnd,lower,upper)
    }
    begin(name(s)+' quarter glass',[.55,.71,1.16*s])
    const edge=(u,t)=>frame(s,mix(glassEnd(t),D(t),u),t)
    const rise=u=>lower+.36*u**1.85,drop=u=>upper-(upper-lower-.36)*u**3
    for(const [mat,lo,hi] of [[glass,rise,drop],[paint,()=>lower,rise],[paint,drop,()=>upper]])
      skin(mat,seq(36,u=>span(lo(u),hi(u),14).map(t=>edge(u,t))))
    begin(name(s)+' chrome window surround',[.116,.671,1.362*s])
    for(const [t,fn] of [[lower,rise],[upper,drop]]){
      const line=[...span(A(t),glassEnd(t),52).map(x=>frame(s,x,t)),...seq(24,u=>edge(u,fn(u))).slice(1)]
      bead(black,line,.01)
      bead(silver,line.map(([x,y,z])=>[x,y,z+s*.009]),.0055)
    }
    bead(silver,span(lower,upper,18).map(t=>frame(s,A(t),t,.007)),.0055)
    begin(name(s)+' mirror',[-.353,.479,s*1.653])
    bead(black,[side(s,-.69,.931,-.023),[-.631,.951,.905*s],[-.593,.981,.941*s]],.029)
    const ring=(a,k,d)=>{
      const u=k*Math.cos(a*2*Math.PI),v=k*Math.sin(a*2*Math.PI)
      return [-.541+.049*u+d,1.021+.061*v+.004*u-.012*u*u,s*(.921+.1065*u)]
    }
    const rows=[[0,-.136],[.671,-.117],[.925,-.071],[1,-.021],[.972,0]]
    for(const [mat,a,b] of [[paint,-.044,.544],[black,.544,.956]])skin(mat,rows.map(([k,d])=>span(a,b,22).map(u=>ring(u,k,d))))
    skin(black,[[.972,0],[.92,.007],[.863,.004]].map(([k,d])=>seq(35,t=>ring(t,k,d))))
    skin(silver,[.87,0].map(k=>seq(35,t=>ring(t,k,.004))))
  }
  begin('Inside mirror and forward camera',[-.28,.96,0],'cab')
  // Bond the shroud to the inner glass. Using a horizontal box here
  // lets the leading corner break through the swept outer surface.
  const bracket=span(top-.157,top-.029,15)
  const layer=(x,u)=>pane(x,u,-.012-.044*curve(top-.157,top-.052,x))
  skin(black,bracket.map(x=>span(-.091,.091,15).map(u=>layer(x,u))))
  for(const s of [-1,1])skin(black,bracket.map(x=>[layer(x,s*.091),pane(x,s*.091,-.002)]))
  for(const x of [bracket[0],bracket.at(-1)])skin(black,span(-.091,.091,10).map(u=>[layer(x,u),pane(x,u,-.002)]))
  c.rod(black,layer(top-.078,0),[-.266,1.246,0],.015)
  box(black,-.265,1.233,0,.045,.075,.247,.019)
  box(silver,-.241,1.233,0,.004,.067,.225)
}

export function sonataHybridBody({part,config,vehicle,profile,cabinOnly=false}){
  const shell=[]
  const kit=builder((name,system,offset)=>{
    const group=part(name,system,offset)
    if(system==='body')shell.push(group)
    return group
  })
  const short=profile?.tier!=='High'
  kit.bead=continuousTrim(kit)
  const nose=end(spline([[.195,.041],[.245,.023],[.307,.019],[.49,.03],[.617,0],[.76,.048]]),config.front,true)
  const tail=end(spline([[.221,.115],[.35,.047],[.528,0],[.599,.008],[.774,.079],[1.034,.122]]),config.rear,false)
  const c={...kit,config,short,fx,rx,belt,side,nose,tail,
    paint:material('Metallic pearl',styleFor('sonatahybrid',vehicle).color,.427,.212),
    seal:material('Weatherstrip',0x101216,.094,.72),
    black:material('Gloss black',0x0c1017,.365,.199),
    liner:material('Wheel liner',0x171a1e,.071,.783),
    silver:material('Satin chrome',0xc2cad6,.719,.195),
    glass:material('Laminated glass',0x263a53,.178,.14,0,.506)}
  if(cabinOnly){
    // The imported shell already supplies the exterior, windows and mirrors.
    sonataCabin(c,true)
    kit.finish()
    return
  }
  for(const s of [-1,1])flank(c,s)
  canopy(c)
  sonataEnds(c)
  sonataCabin(c)
  kit.finish()
  registerTrim(shell,{...c,w:config.width/2})
}
