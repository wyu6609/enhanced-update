import {seq,material} from './bodyKit.js'

// 2020 GT3 Evo cockpit, fitted to the imported shell in metres.
// https://www.motortrend.com/features/2020-mercedes-amg-gt3-race-car-review
// https://51gt3.com/en/car/view/3883
const sides=[-1,1],z=.406
const between=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)

function cage({part,rod,box,strip,satin,gun,rubber,alloy}){
  part('Welded safety cage',[.16,.641,0])
  const tube=material('Steel safety cell',0x9da5ac,.42,.38)
  const cross=[]
  for(const s of sides){
    const foot=(x,y,w)=>{
      box(gun,x,y,s*w,.105,.014,.088,.004)
      for(const dx of [-.036,.036])for(const dz of [-.028,.028])
        rod(alloy,[x+dx,y+.006,s*w+dz],[x+dx,y+.013,s*w+dz],.006,6)
      return [x,y+.006,s*w]
    }
    const front=foot(-.275,.299,.748),rear=foot(.842,.167,.68),stay=foot(1.49,.801,.536)
    const knee=[-.212,.75,s*.68],header=[.234,1.092,s*.526],hoop=[.807,1.117,s*.505]
    const forward=between(front,knee,.74),aft=between(rear,hoop,.5)
    const sill=[.5,.322,s*.739]
    const joint=between(forward,rear,.5)
    // Split both door diagonals at the same welded node. Every branch ends
    // on a tube centreline, including the shoulder belt rail behind the seat.
    for(const [a,b] of [[front,knee],[knee,header],[header,hoop],[hoop,rear],[hoop,stay],
      [front,joint],[joint,aft],[rear,joint],[joint,forward],[between(front,knee,.041),sill],[sill,between(rear,hoop,.022)]])rod(tube,a,b,.021,12)
    for(const [a,b] of [[header,hoop],[knee,header]]){
      rod(rubber,between(a,b,.13),between(a,b,.88),.029,12)
      for(const t of [.17,.84])rod(gun,between(a,b,t),between(a,b,t+.018),.03,12)
    }
    const belt=between(rear,hoop,(.748-rear[1])/(hoop[1]-rear[1]))
    cross.push({header,hoop,belt,aft})
    strip(satin,[between(front,knee,.08),between(front,sill,.04)],.009)
  }
  const [a,b]=cross
  for(const key of ['header','hoop','belt'])rod(tube,a[key],b[key],.021,12)
  const junction=between(a.aft,b.hoop,(a.belt[1]-a.aft[1])/(b.hoop[1]-a.aft[1]))
  rod(tube,a.aft,junction,.021,12)
  rod(tube,junction,b.hoop,.021,12)
}

function seat({part,box,skin,strip,rod,black,leather,rubber,gun,satin,accent}){
  part('Race seat and six-point harness',[.14,.517,.687])
  for(const s of sides){
    const w=z+s*.138
    box(gun,.388,.214,w,.484,.047,.038,.005)
    for(const x of [.184,.575]){
      box(gun,x,.179,w,.081,.04,.057,.004)
      rod(satin,[x,.235,w],[x,.245,w],.009,6)
    }
  }
  box(black,.389,.264,z,.516,.072,.424,.029)
  box(leather,.369,.319,z,.447,.06,.358,.029)
  // Wrap the shell forward at the hips, shoulders and helmet.
  const rows=[[.244,.632,.19,.415],[.352,.644,.213,.47],[.423,.66,.216,.411],
    [.523,.676,.204,.163],[.695,.701,.226,.164],[.766,.711,.221,.137],
    [.815,.718,.175,.089],[.858,.721,.18,.204],[.985,.733,.175,.213],[1.027,.736,.148,.14]]
  const shell=rows.map(([y,x,w,lip])=>seq(24,t=>{
    const u=t*2-1
    return [x-lip*Math.abs(u)**5,y,z+w*u]
  }))
  skin(black,shell)
  strip(gun,[...shell.map(row=>row[0]),...shell.at(-1).slice(1),...shell.slice(0,-1).reverse().map(row=>row.at(-1))],.009)
  box(leather,.622,.576,z,.109,.47,.336,.041)
  box(rubber,.653,.927,z,.117,.18,.242,.041)
  for(const s of sides){
    box(rubber,.603,.924,z+s*.15,.165,.127,.047,.021)
    box(leather,.396,.367,z+s*.186,.404,.119,.054,.022)
    box(rubber,.572,.644,z+s*.179,.112,.238,.058,.027)
    const web=[[.821,.748],[.721,.826],[.59,.823],[.562,.795],[.557,.61],[.53,.399],[.385,.352]]
    skin(accent,web.map(([x,y])=>[[x,y,z+s*.048],[x,y,z+s*.105]]))
    skin(rubber,[[.42,.394,.205],[.402,.386,.142],[.38,.355,.035]].map(([x,y,w])=>
      [[x-.026,y,z+s*w],[x+.026,y,z+s*w]]))
    skin(accent,[[.208,.353],[.298,.356],[.37,.36]].map(([x,y])=>
      [[x,y,z+s*.008],[x,y,z+s*.035]]))
  }
  box(satin,.379,.353,z,.064,.022,.083,.01)
}

function dashboard({part,panel,box,strip,rod,skin,trim,gun,satin,black,rubber,red,amber,accent,screen,glow}){
  part('Carbon dashboard and control console',[-.408,.478,0])
  const dash=seq(32,t=>{
    const u=t*2-1,w=u*.665,x=-.069-.082*u*u,y=.737-.045*u*u
    return [[-.37,y-.062,w],[-.317,y-.005,w],[x-.042,y,w],[x,y-.026,w],
      [x+.009,y-.106,w],[x-.016,y-.144,w],[-.307,y-.159,w],[-.37,y-.062,w]]
  })
  skin(trim,dash)
  for(const row of [dash[0],dash.at(-1)])panel(trim,row.slice(0,-1).map(([x,y])=>[x,y]),(x,y)=>[x,y,row[0][2]])
  box(black,-.067,.513,0,.205,.242,.34,.022)
  box(trim,-.187,.556,z,.117,.172,.113,.013)
  box(trim,.382,.361,0,.694,.132,.244,.023)
  for(const s of sides){
    rod(gun,[-.205,.643,s*.586],[-.106,.643,s*.586],.055,22)
    rod(black,[-.105,.643,s*.586],[-.102,.643,s*.586],.046,22)
    for(let i=-2;i<=2;i++)box(trim,-.1,.643+i*.014,s*.586,.006,.004,.061)
  }
  box(gun,.045,.575,0,.017,.084,.302,.009)
  for(let i=-3;i<=3;i++){
    box(i===0?red:black,.058,.575,i*.04,.018,.058,.03,.005)
    box(satin,.068,.586,i*.04,.003,.004,.014)
  }
  const at=(x,w,d=0)=>[x,.538-.33*(x-.035)-.083*w+d,w]
  const deck=[[.033,.415],[.353,.415]]
  skin(gun,deck.map(([x])=>[at(x,-.125),at(x,.125)]))
  for(const s of sides)skin(trim,deck.map(([x,y])=>[[x,y,s*.125],at(x,s*.125)]))
  skin(trim,[-.125,.125].map(w=>[[.353,.415,w],at(.353,w)]))
  for(let i=0;i<4;i++)for(let j=-1;j<=1;j++){
    const x=.086+i*.069,w=j*.077
    rod(black,at(x,w,-.008),at(x,w,.009),.023,14)
    rod(i===1&&j===0?red:i===0?j===1?amber:accent:gun,at(x,w,.008),at(x,w,.026),.016,12)
    rod(satin,at(x,w,.026),at(x+.009,w,.029),.002)
  }
  strip(red,[at(.13,-.024),at(.13,-.024,.038),at(.13,.024,.038),at(.13,.024)],.004)
  box(gun,.449,.436,0,.133,.02,.176,.007)
  rod(black,[.447,.446,0],[.447,.497,0],.029,18)
  part('Digital instruments and shift lights',[-.314,.68,.242])
  box(black,-.057,.723,z,.127,.151,.273,.018)
  box(screen,.009,.716,z,.012,.106,.233,.004)
  for(let i=-6;i<=6;i++)box(i< -3?red:i<0?amber:glow,.012,.78,z+i*.016,.008,.007,.01)
  for(const s of sides)for(let i=0;i<4;i++){
    box(gun,.016,.68+i*.024,z+s*.075,.003,.002,.071)
    for(let k=0;k<4;k++)box(k===0?glow:satin,.017,.69+i*.024,z+s*(.049+.014*k),.003,.01,.007)
  }
  for(const y of [.686,.716,.746])box(glow,.017,y,z,.003,.005,.031)
  for(const s of sides)box(glow,.017,.716+s*.015,z-s*.014,.003,.027,.004)
}

function controls({part,rod,box,strip,panel,black,gun,alloy,rubber,red,amber,accent}){
  part('Steering wheel and shift paddles',[-.12,.43,.803])
  rod(gun,[-.22,.476,z],[.127,.642,z],.027,18)
  rod(amber,[.095,.627,z],[.128,.643,z],.041,24)
  rod(black,[.123,.642,z],[.157,.651,z],.047,24)
  const at=(u,v,d=0)=>[.151-.14*v+d,.656+v,z+u]
  const half=[[0,.04],[.072,.048],[.097,.091],[.121,.088],[.132,.063],[.098,.036],
    [.098,-.037],[.121,-.063],[.113,-.093],[.085,-.084],[.065,-.044],[0,-.036]]
  panel(black,half.concat(half.slice(1,-1).reverse().map(([u,v])=>[-u,v])),at,.013)
  for(const s of sides){
    strip(rubber,[[.11,.077],[.13,.078],[.145,.058],[.148,.025],[.144,-.046],[.128,-.074],[.107,-.076]]
      .map(([u,v])=>at(u*s,v,.009)),.016,12)
    box(gun,.105,.65,z+s*.077,.018,.018,.094,.004)
    box(alloy,.106,.65,z+s*.116,.008,.107,.024,.003)
    for(const [u,v,m] of [[.103,.069,s>0?amber:accent],[.078,.032,gun],[.079,0,red],[.077,-.03,accent],[.099,-.066,amber]]){
      rod(m,at(s*u,v,.012),at(s*u,v,.019),.011,14)
      rod(rubber,at(s*u,v,.018),at(s*u,v,.024),.007,12)
    }
  }
  strip(alloy,seq(28,t=>at(.029*Math.cos(t*2*Math.PI),.029*Math.sin(t*2*Math.PI),.015)),.0018)
  for(const a of [0,2.094,-2.094])rod(alloy,at(0,0,.015),at(.028*Math.sin(a),.028*Math.cos(a),.015),.002)
  part('Brake and throttle pedals',[-.361,.154,.412])
  box(gun,-.224,.187,z,.214,.024,.304,.006)
  for(const s of sides)box(black,-.316,.321,z+s*.128,.046,.267,.022,.006)
  box(gun,-.316,.45,z,.046,.021,.276,.005)
  for(const [i,w] of [-.095,0,.098].entries()){
    const width=i===0?.053:.066
    rod(black,[-.272,.198,z+w],[-.182,.301,z+w],.013)
    box(alloy,-.178,.294,z+w,.019,.112,width,.006)
    for(let j=-2;j<=2;j++)box(rubber,-.167,.294+j*.019,z+w,.004,.006,width-.009)
  }
}

export function raceCockpit(c){
  const kit={...c,glow:material('Shift light',0x65d9af,.07,.27,0x176841)}
  seat(kit)
  cage(kit)
  dashboard(kit)
  controls(kit)
  c.part('Fire suppression cylinder',[.121,.302,-.631])
  c.rod(c.satin,[.04,.28,-.399],[.427,.28,-.399],.074,22)
  for(const x of [.112,.376])c.box(c.black,x,.257,-.399,.024,.144,.152,.013)
}
