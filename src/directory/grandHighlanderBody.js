import {continuousTrim} from './continuousTrim.js'
import {builder,curve,material,mix,seq,spline} from '../cars/bodyKit.js'
import {registerTrim} from '../cars/panelTools.js'
import {styleFor} from './styles.js'
import {grandHighlanderFront,grandHighlanderRear} from './grandHighlanderFascia.js'
import {interior} from './interior.js'

// 2024 US Grand Highlander XLE gas. Dimensions and trim from Toyota's
// grand_highlander_ebrochure.pdf pp. 11, 17, 20. Intermediate stations
// estimated from photographs. Metres, front = -X, driver's side = +Z.
const fx=-2.082,rx=2.287,cowl=-1.094,header=-.252,roofEnd=2.145
const span=(a,b,n)=>seq(n,t=>mix(a,b,t))
const bump=(n,w)=>Math.exp(-((n/w)**2))
const sideName=s=>s>0?'Left':'Right'
const belt=spline([[fx,1.095],[-1.95,1.131],[-1.588,1.167],[cowl,1.192],
  [-.665,1.19],[.23,1.198],[1.127,1.214],[1.91,1.243],[rx,1.271]])
const sill=spline([[fx,.282],[-1.91,.264],[-.937,.261],[.984,.262],[1.995,.28],[rx,.326]])
const shoulder=spline([[fx,.934],[-1.926,.947],[-1.512,.961],[-1.146,.943],
  [-.784,.931],[.18,.932],[.872,.94],[1.192,.958],[1.552,.97],[1.911,.966],[rx,.942]])
const eave=spline([[header,1.66],[-.062,1.701],[.33,1.724],[.91,1.729],
  [1.527,1.723],[1.941,1.71],[roofEnd,1.699]])
const roofSpan=spline([[header,.753],[.288,.779],[1.549,.783],[roofEnd,.748]])
const apron=spline([[.282,.126],[.334,.05],[.406,.027],[.504,.011],[.578,.013],
  [.724,.03],[.821,.052],[.876,.072],[.916,.077],[1,.101],[1.095,.154]])
const liftgate=spline([[.326,.122],[.395,.073],[.537,.024],[.592,.008],[.636,.013],
  [.706,.048],[.737,.099],[.775,.103],[.847,.101],[1.087,.078],
  [1.153,.076],[1.217,.097],[1.271,.134]])
function width(x,y){
  const doors=curve(-1.191,-.779,x)*curve(1.285,.751,x)
  const pull=1.092+.031*x,flank=.52+.028*x-.05*x*x
  const hollow=.019*bump(y-flank,.035)-.028*bump(y-flank-.054,.083)
  const ridge=.013*bump(y-pull,.022)-.014*bump(y-pull+.069,.06)
  // Tension the upper arch over each hub. The rear shoulder carries
  // out through the tail lamp rather than carrying the door crease.
  const hip=curve(.791,1.365,x),over=.984+.154*hip-.211*(Math.abs(x)-1.516)**2
  return shoulder(x)-.044*curve(.483,.245,y)-.046*curve(belt(x)-.084,belt(x),y)
    +(.011+.008*hip)*bump(y-over,.067)*(1-doors)+.009*bump(y-.72,.217)
    +doors*(ridge+hollow)-.011*hip*bump(y-over+.098,.058)
}
const side=(s,x,y,d=0)=>[x,y,s*(width(x,y)+d)]
function roof(x,v){
  const z=v*roofSpan(x),a=Math.abs(z)
  const ribs=.007*bump(a-.194*Math.round(a/.194),.037)*curve(.42,.53,x)*
    curve(.583,.49,a)*curve(1.99,1.86,x)
  return [x,eave(x)+.044*(1-.78*v*v-.22*v**6)+ribs,z]
}
function surfaces(config){
  // Coordinates follow the face to the side joint, then continue along
  // the fender. Offsets rotate with the normal across the corner.
  function cap(z,y,d,front){
    const a=Math.abs(z),joint=front?fx:rx,limit=front?.745:.724
    if(a>.98)return side(Math.sign(z),joint+(front?1:-1)*(a-.98),y,d)
    const ease=curve(.637,.962,a)
    const plane=front?config.front+apron(y)+.047*a*a+.044*a**6
      :config.rear-mix(liftgate(y),.076,ease*.839)-.031*a*a-.028*a**6
    const u=Math.max(0,(a-limit)/(.98-limit))
    const angle=(u*.695+.61*u*u-.305*u**3)*Math.PI/2
    const lateral=a<limit?a:limit+(.98-limit)*Math.sin(angle)
    return [joint+(plane-joint+(front?-d:d))*Math.cos(angle),y,
      Math.sign(z)*(lateral*width(joint,y)/.98+d*Math.sin(angle))]
  }
  const nose=(z,y,d=0)=>cap(z,y,d,true)
  const tail=(z,y,d=0)=>cap(z,y,d,false)
  function bonnet(t,v){
    const a=Math.abs(v),p=nose(.98*v,1.095),x=mix(fx,cowl,t)
    const f=.573+.192*t
    const creases=.022*bump(a-f,.042)-.017*bump(a-f+.079,.089)
      +.023*bump(a-.891,.071)-.011*bump(a-.779,.06)
    const h=belt(x)+(1-a*a)*(.063*t+.026*Math.sin(Math.PI*t))
      +creases*Math.sin(Math.PI*t)*(1-a**16)
    return [mix(p[0],cowl-.103*(1-v*v),t),h,
      v*width(x,belt(x))+(1-t)*(p[2]-v*width(fx,belt(fx)))]
  }
  function screen(t,v){
    const low=bonnet(1,v),high=roof(header,v),arc=Math.sin(Math.PI*t)
    return [mix(low[0],high[0],t)-.032*arc*(1-v*v),mix(low[1],high[1],t)+.031*arc,
      mix(low[2],high[2],t)+v*.037*arc]
  }
  function backlight(t,v,d=0){
    const p=tail(.98*v,1.271),q=roof(roofEnd,v),arc=Math.sin(Math.PI*t)
    return [mix(p[0],q[0],t)+.026*arc*(1-v*v)+d,mix(p[1],q[1],t)+.009*arc,
      mix(p[2],q[2],t)+.016*v*arc]
  }
  return {config,nose,tail,fx,rx,screen,backlight,bonnet,side}
}

function panels(c,s){
  const {begin,skin,bead,paint,seal,black,trim,liner,config:{axis,tire}}=c
  const name=sideName(s)
  const aperture=tire+.071
  function arch(hub,t,b=0){
    const u=Math.cos(t),v=Math.sin(t)
    // The flatter crown breaks onto two radiused shoulders.
    const r=(Math.abs(u)**2.47+Math.abs(v)**2.47)**(-1/2.47)
    return [hub+(aperture+b)*u*r,tire+((hub>0?.473:.469)+b)*v*r]
  }
  const ground=(x0,x1)=>span(x0,x1,Math.ceil((x1-x0)*60)).map(x=>[x,sill(x)])
  const crown=(hub,a,b,n)=>span(a,b,n).map(t=>arch(hub,t))
  const stop=2.063,[cutX,cutY]=arch(axis,stop)
  const left=-axis+aperture,right=axis-aperture
  // Taper the angled door edges into the opening and keep the B cut
  // continuous across the falling shoulder and the lower concave fold.
  const leading=-.906,mid=.21
  function path(x0,y0){
    return seq(c.low?26:48,t=>{
      const lead=(-.029*curve(0,.895,t)+.016*curve(.842,1,t))*bump(x0-leading,.105)*curve(left,leading,x0)
      const post=(-.008*Math.sin(t*Math.PI)+.026*curve(.727,1,t))*bump(x0-mid,.197)
      const door=(.041*curve(0,.715,t)-.01*curve(.81,1,t))*bump(x0-cutX,.16)*curve(right,cutX,x0)
      const x=x0+lead+post+door
      return side(s,x,mix(y0,belt(x),t))
    })
  }
  function gradient([x,y]){
    const h=.00033,dx=width(x+h,y)-width(x-h,y),dy=width(x,y+h)-width(x,y-h)
    const n=Math.hypot(dx,dy,h*2)
    return [s*dx/n,s*dy/n,-2*h/n]
  }
  function stamp(label,offset,edge){
    begin(name+' '+label,offset)
    skin(paint,edge.map(([x,y])=>path(x,y)),gradient)
  }
  function folded(seam){
    bead(seal,seam,.0032,7)
    skin(paint,[seam,seam.map(([x,y,z])=>[x,y,z-s*.048])])
  }
  stamp('front fender',[-.521,.158,1.144*s],[
    ...ground(fx,-axis-aperture),...crown(-axis,Math.PI,0,c.low?44:74),...ground(left,leading)])
  stamp('rear quarter panel',[.534,.252,1.169*s],[
    ...crown(axis,stop,0,c.low?33:52),...ground(axis+aperture,rx)])
  folded(path(cutX,cutY))
  if(s>0){
    const round=q=>Math.sign(q)*Math.abs(q)**.433
    const lid=(k,d)=>seq(52,t=>side(s,1.91+.1*k*round(Math.cos(t*2*Math.PI)),
      1.043+.071*k*round(Math.sin(t*2*Math.PI)),d))
    begin('Fuel filler flap',[.602,.405,1.324])
    skin(paint,[lid(1,.002),lid(.944,.004),lid(.65,.004),lid(0,.004)])
    bead(seal,lid(1,.002),.0027)
  }
  for(const front of [true,false]){
    const edge=front?ground(leading,mid):[...ground(mid,right),...crown(axis,Math.PI,stop,45)]
    stamp(front?'front door':'rear door',[front?-.254:.276,.134,1.392*s],edge)
    folded(path(...edge[0]))
    const x=front?.014:1.075,h=1.092+.031*x
    const pull=(u,y,d)=>side(s,x+u,h+y+.031*u,d)
    const pocket=(k,z)=>seq(44,t=>pull(.095*k*Math.cos(t*Math.PI*2),.042*k*Math.sin(t*Math.PI*2),z))
    skin(trim,[pocket(.793,.002),pocket(.697,.003),pocket(0,.002)])
    skin(paint,[[-.126,.005,.008],[-.108,.018,.023],[-.076,.021,.041],
      [.059,.019,.043],[.088,.018,.03],[.124,.017,.013],[.13,.003,.001]]
      .map(([u,r,d])=>seq(24,t=>pull(u,r*Math.sin(t*Math.PI*2),d+.012*Math.cos(t*Math.PI*2)))))
    bead(seal,[pull(.086,-.018,.031),pull(.086,.015,.031)],.0023)
  }
  for(const hub of [-axis,axis]){
    const front=hub<0
    begin(name+(front?' front':' rear')+' wheel arch',[front?-.474:.491,-.097,s*1.247])
    const band=(w,d)=>seq(104,t=>side(s,...arch(hub,t*Math.PI,w),d))
    const interior=band(.015,-.341)
    skin(liner,[band(0,.004),band(.007,-.113),interior])
    skin(liner,[interior,interior.map(([x,y,z])=>[mix(x,hub,.84),mix(y,tire,.84),z])])
    // Close the returns between the wheel well and the side extensions below hub height.
    for(const sign of [-1,1]){
      const x=hub+sign*aperture
      skin(liner,[-.318,-.212].map(d=>[
        side(s,x,tire,d),side(s,x,sill(x),d),side(s,x-.074*sign,sill(x),d),side(s,x-.074*sign,tire,d)]))
    }
    const rim=[[0,-.003],[.003,.009],[.012,.017],[.041,.019],[.062,.014],[.071,.007],[.075,.001]]
    skin(trim,rim.map(([b,d])=>band(b,d)))
    bead(seal,band(.073,.005),.0035)
    for(const a of [0,Math.PI]){
      const [at]=arch(hub,a)
      skin(trim,rim.map(([b,d])=>{
        const [x]=arch(hub,a,b)
        return [side(s,x,tire,d),side(s,x,sill(x),d)]
      }))
      skin(liner,[-.341,-.005].map(d=>[side(s,at,tire,d),side(s,at,sill(at),d)]))
    }
    const edge=hub+(front?-aperture:aperture)
    skin(trim,span(front?fx:rx,edge,19).map(x=>seq(13,t=>side(s,x,mix(sill(x),front?.416:.542,t),.003))))
  }
  begin(name+' rocker and scuff plate',[.058,-.32,s*1.084])
  const rise=x=>.417+.012*curve(-.913,.527,x)-.027*curve(.734,.981,x)
  skin(trim,span(left,right,106).map(x=>{
    const h=rise(x),y=sill(x)
    return [[h,.001],[h-.012,.009],[h-.057,.024],[y+.057,.018],[y+.004,.005],[y,-.181]]
      .map(([k,d])=>side(s,x,k,d))
  }))
  const line=span(-.78,.744,74)
  skin(black,line.map(x=>{
    const h=.356+.006*x,r=.019*curve(-.78,-.723,x)*curve(.744,.683,x)
    return [[h-r,.021],[h-r*.69,.027],[h+r*.63,.028],[h+r,.021]].map(([k,d])=>side(s,x,k,d))
  }))
}

function glazing(c,s){
  const {begin,skin,bead,rod,seal,black,paint,glass,tint,silver,screen,backlight,onDoor}=c
  const name=sideName(s)
  // Black B and C pillars tie the quarter light into the rear door.
  // The painted D pillar frames a clipped rear corner in the glass.
  const columns=[[cowl,header,0],[-.945,-.113,-.045],[.151,.247,.013],[.313,.386,.007],
    [1.19,1.132,.004],[1.31,1.252,.004],[2.129,1.908,.022],[rx,roofEnd,0]]
  const finishes=[paint,glass,black,tint,black,tint,paint]
  const rail=[.871,.887,.909,.903,.902,.902,.881,.854]
  function column(i,t){
    const [lo,hi,bow]=columns[i]
    if(i===0)return screen(t,s)
    if(i===columns.length-1)return backlight(t,s)
    const x=mix(lo,hi,t)+bow*Math.sin(t*Math.PI)
    const z=mix(width(lo,belt(lo)),roofSpan(hi),t)+.028*Math.sin(t*Math.PI)
    return [x,mix(belt(lo),eave(hi),t),s*z]
  }
  function between(i,u,t){
    const p=column(i,t),q=column(i+1,t)
    const a=mix(columns[i][0],columns[i+1][0],u),b=mix(columns[i][1],columns[i+1][1],u)
    const foot=side(s,a,belt(a)),top=roof(b,s)
    const deviations=(k,r)=>r.map((v,j)=>v-mix(column(i,k)[j],column(i+1,k)[j],u))
    const low=deviations(0,foot),high=deviations(1,top)
    return p.map((v,j)=>mix(v,q[j],u)+mix(low[j],high[j],t))
  }
  begin(name+' side glass and pillars',[.058,.727,1.089*s])
  for(const [i,mat] of finishes.entries()){
    const grid=span(0,1,Math.ceil((columns[i+1][0]-columns[i][0])*54)+4)
    const lip=u=>.025+(i===5?.136*curve(.813,1,u):i===6?.136*(1-u):0)
    const cap=u=>mix(rail[i],rail[i+1],u)-.073*bump(i+u-1,.27)-.077*bump(i+u-6,.108)
    const inset=(u,t)=>between(i,u,mix(lip(u),cap(u),t))
    onDoor(i===1?'front':i===3?'rear':null,()=>{
      skin(mat,grid.map(u=>seq(26,t=>inset(u,t))))
      skin(i===6||i===5?paint:black,grid.map(u=>[between(i,u,0),inset(u,0)]))
      if(i%2){
        for(const u of [0,1])bead(black,seq(28,t=>inset(u,t)),.009)
        for(const t of [0,1])bead(seal,grid.map(u=>inset(u,t)),.009)
      }
      if(i>0&&i<6)bead(silver,grid.map(u=>inset(u,0)),.006)
    })
    skin(paint,grid.map(u=>seq(8,t=>between(i,u,mix(cap(u),1,t)))))
    if(i>0&&i<6)bead(silver,grid.map(u=>inset(u,1)),.006)
    if(i===6){
      const lower=between(i,.495,0),top=between(i,.495,1)
      const guide=seq(26,t=>{
        const p=between(i,.495,t)
        return [mix(lower[0],top[0],t),p[1],p[2]+.006*s]
      })
      bead(seal,guide,.0035)
    }
    bead(paint,grid.map(u=>between(i,u,1)),.0095)
  }
  bead(black,seq(40,t=>backlight(t,s)),.012)
  bead(silver,seq(24,t=>between(5,1,mix(.161,.804,t))),.006)
  bead(black,seq(56,t=>screen(t,s)),.016)
  begin(name+' power mirror',[-.338,.583,s*1.382])
  const z=1.011,x=-.715
  const oval=(dx,r)=>seq(52,t=>{
    const f=n=>Math.sign(n)*Math.abs(n)**.63
    const a=f(Math.cos(Math.PI*2*t)),b=f(Math.sin(Math.PI*2*t))
    return [x+dx+.026*a,1.248+r*(.086*b+.013*a-.006*a*a),s*(z+.122*r*a)]
  })
  const mount=between(1,.118,.061)
  rod(black,mount,[x-.041,1.2,.996*s],.032,16)
  rod(seal,side(s,-.822,1.163),[x-.049,1.198,.984*s],.016,12)
  skin(paint,[oval(-.115,0),oval(-.108,.459),oval(-.07,.88),oval(-.023,.988),oval(.027,1),oval(.048,.948)])
  skin(black,[oval(.048,.948),oval(.06,.889),oval(.05,.84)])
  skin(silver,[oval(.05,.84),oval(.056,.44),oval(.057,0)])
  bead(seal,oval(.059,.88),.004)
}

function upperBody(c){
  const {begin,skin,bead,paint,seal,trim,black,glass,tint,screen,backlight,bonnet}=c
  const cross=span(-1,1,c.low?48:80)
  begin('Hood and pressed reinforcement',[-.782,.887,0])
  skin(paint,seq(c.low?24:42,t=>cross.map(v=>bonnet(t,v))))
  for(const s of [-1,1]){
    const edge=seq(64,t=>bonnet(t,s*(.542+.315*t)))
    bead(seal,edge,.0038)
    skin(paint,[edge,edge.map(([x,y,z])=>[x,y-.018,z])])
    bead(trim,seq(32,t=>bonnet(.118+.753*t,s*(.323+.19*t))).map(([x,y,z])=>[x,y-.024,z]),.019,10)
  }
  for(const t of [.23,.812]){
    bead(trim,seq(37,k=>bonnet(t,(k-.5)*1.38)).map(([x,y,z])=>[x,y-.026,z]),.021,10)
  }
  function glassPanel(at,mat){
    skin(mat,seq(c.low?20:32,t=>cross.map(v=>at(t,v))))
    for(const s of [-1,1]){
      skin(black,seq(5,k=>seq(44,t=>at(t,s*(.942+.058*k)))))
      bead(seal,seq(44,t=>at(t,s*.942)),.006)
    }
    for(const t of [0,1]){
      skin(black,seq(5,k=>cross.map(v=>at(t+(t?-.053:.062)*k,v))))
      bead(seal,cross.map(v=>at(t,v)),.005)
    }
  }
  begin('Laminated windshield',[-.581,1.281,0])
  glassPanel(screen,glass)
  skin(black,[cross.map(v=>bonnet(.967,v)),cross.map(v=>screen(.012,v))])
  skin(trim,cross.map(v=>[bonnet(.979,v),[-.933,1.123-.047*v*v,v*.793],[-.81,1.082,v*.773]]))
  for(const s of [-1,1]){
    const blade=seq(32,t=>{
      const [x,y,z]=screen(.027+.012*t,s*.426+t*.748-.374)
      return [x-.003,y+.003,z]
    })
    bead(seal,blade,.005)
    bead(black,seq(16,t=>screen(.009+.02*t,s*.426+.264*(1-t))),.0055)
  }
  begin('Rear glass',[.761,1.326,0])
  glassPanel(backlight,tint)
  for(let k=1;k<=9;k++)bead(trim,seq(32,t=>backlight(.06+.084*k,1.812*t-.906,-.004)),.0011,4)
  begin('Roof outer pressing',[.046,1.809,0])
  const stations=span(header,roofEnd,c.low?34:64)
  skin(paint,stations.map(x=>span(-1,1,c.low?52:96).map(v=>roof(x,v))))
  for(const s of [-1,1]){
    bead(seal,stations.map(x=>roof(x,.619*s/roofSpan(x))),.004)
    skin(paint,stations.map(x=>{
      const [a,b,z]=roof(x,s)
      return [[a,b,z],[a,b-.017,z-.029*s],[a,b-.02,z-.047*s]]
    }))
  }
  for(const sign of [-1,1]){
    begin(sideName(sign)+' silver roof rail',[.063,1.839,.546*sign])
    const run=span(-.119,2.056,48)
    const section=(x,w,h)=>{
      const [a,b,z]=roof(x,.858*sign)
      const t=curve(-.119,.113,x)*curve(2.056,1.913,x)
      return [a,b+.003+t*h,z+w*sign]
    }
    skin(seal,run.map(x=>[[-.033,-.006],[-.029,.019],[.029,.019],[.033,-.006]]
      .map(([w,h])=>section(x,w,h))))
    skin(c.silver,run.map(x=>[[-.029,.016],[-.027,.039],[-.02,.045],[.018,.046],
      [.027,.041],[.032,.015]].map(([w,h])=>section(x,w,h))))
  }
  begin('Roof antenna',[.473,2.006,0])
  const height=c.config.height
  skin(paint,[[1.708,.004,1.752],[1.736,.026,1.761],[1.832,.036,1.818],
    [1.856,.032,height],[1.874,.023,height-.002],[1.889,.024,1.769],[1.901,0,1.751]]
    .map(([x,w,y])=>{
      const b=roof(x,0)[1]-.006
      return [[x,b,-w],[x,y-.006,-w*.37],[x,y,0],[x,y-.006,w*.37],[x,b,w],[x,b,-w]]
    }))
}

export function grandHighlanderBody({part,config,vehicle,profile}){
  const shell=[]
  const kit=builder((name,system,offset)=>{
    const group=part(name,system,offset)
    if(system==='body')shell.push(group)
    return group
  })
  if(profile?.tier==='Low'||profile?.tier==='Medium')kit.bead=continuousTrim(kit)
  const c={...kit,...surfaces(config),vehicle,low:profile?.tier!=='High',
    paint:material('Metallic pearl',styleFor('grandhighlander',vehicle).color,.405,.218),
    seal:material('Glass weatherstrip',0x0b0d11,.07,.761),
    black:material('Piano black',0x101317,.37,.213),
    trim:material('Molded black',0x22252a,.076,.587),
    liner:material('Wheel liner',0x13161a,.078,.817),
    silver:material('Satin aluminum',0xb4bfce,.78,.247),
    glass:material('Laminated glass',0x24374a,.136,.118,0,.49),
    tint:material('Privacy glass',0x121c2b,.215,.108,0,.81)}
  for(const s of [-1,1]){
    panels(c,s)
    glazing(c,s)
  }
  upperBody(c)
  grandHighlanderFront(c)
  grandHighlanderRear(c)
  interior({...c,v:vehicle,captainChairs:vehicle.seats===7,axis:config.axis,base:-.916,deck:rx,belt,rail:eave,
    ground:config.clearance,W:config.width/2,H:config.height,suv:true,coupe:false,
    trim:c.silver})
  kit.finish()
  registerTrim(shell,{...c,w:config.width/2})
}
