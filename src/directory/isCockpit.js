import {fascia,apps,instruments,climate,switches} from './isFascia.js'
import {material,seq} from '../cars/bodyKit.js'

// 2025 US IS. Metres, +X toward the occupants, +Z to the driver's left.
// Screen diagonals follow Lexus specifications. Housings and offsets are
// estimated from the navigation-equipped cockpit on brochure pages 12-13.
export function isCockpit({begin,box,rod,bead,skin,panel,black,seal,trim,floor,dash,h,leather,ink},ultimate){
  const face=material('Piano black fascia',0x0c1016,.23,.21)
  const rim=material('Perforated wheel leather',0x222327,.03,.62)
  const alloy=material('Satin spoke finish',0x888b90,.65,.32)
  const red=material('Gauge red',0xcf1924,.1,.24,0x990714)
  const p=(x,y,z)=>[dash+x,h+y,z]
  const plate=(m,x,y,z,w,height,d=.004,r=0)=>box(m,...p(x,y,z),d,height,w,r)
  const dial=(m,x,y,z,r,d=.004,n=32)=>rod(m,p(x,y,z),p(x+d,y,z),r,n)
  const tau=Math.PI*2,driver=.3935
  const polar=(x,y,z,a,r)=>p(x,y+r*Math.sin(a),z+r*Math.cos(a))
  const line=(m,x,path,r)=>bead(m,path.map(([z,y])=>p(x,y,z)),r,5)
  const dashboard=begin(ultimate?'Circuit Red dashboard and etched analogue clock':'IS 350 F SPORT dashboard and analogue clock',[-.44,1.03,0],'cab')
  // Swept cowl with dropped corners at the A-pillars.
  const section=(k)=>[[-.22+.086*k,-.058],[.034,-.023],[.095,-.037],[.11,-.064],
    [.11,-.149],[.086,-.246],[-.13,-.249]]
  for(const s of [-1,1])panel(black,section(1),(x,y)=>p(x,y-.024,s*.735))
  skin(black,seq(36,t=>{
    const u=2*t-1,k=u*u,z=u*.735
    return [...section(k),section(k)[0]].map(([x,y])=>p(x,y-.024*k,z))
  }))
  // Padded cowl follows the lower edge of the IS windshield.
  skin(black,seq(32,t=>{
    const u=2*t-1,k=u*u,z=u*.69
    return [p(-.26+.118*k,-.029,z),p(-.239+.115*k,.003,z),
      p(-.131+.075*k,-.006,z),p(.05,-.026-.016*k,z),p(.073,-.048-.012*k,z)]
  }))
  for(const s of [-1,1]){
    skin(seal,[[.295,.688],[.48,.688],[.67,.7],[.8,.71]].map(([y,z])=>
      [[dash-.11,y,z*s],[dash+.088,y,z*s],[dash+.215,y,(z+.059)*s]]))

    plate(leather,.083,-.226,s*.45,.52,.12,.072,.024)
    dial(alloy,.111,-.116,.643*s,.059,.012)
    dial(face,.123,-.116,.643*s,.052)
    for(let k=0;k<5;k++){
      const a=k*tau/5
      rod(rim,polar(.13,-.116,.643*s,a,.009),polar(.13,-.116,.643*s,a+.23,.051),.003)
    }
    dial(trim,.128,-.116,.643*s,.011)
    dial(rim,.132,-.116,.643*s,.008)
    plate(alloy,.118,-.112,s*.097,.129,.068,.025,.01)
    plate(face,.131,-.112,s*.097,.115,.055,.008,.003)
    for(let j=-1;j<=1;j++)plate(rim,.137,-.112+j*.014,s*.097,.111,.005)
    plate(alloy,.14,-.112,s*.097,.039,.005)
    plate(rim,.14,-.112,s*.149,.012,.043,.006,.002)
    for(let j=-1;j<=1;j++)plate(trim,.144,-.112+j*.007,s*.149,.008,.001)

  }
  for(const y of [-.131,-.137])line(alloy,.113,[[-.579,y-.01],[-.362,y],[-.164,y]],.0016)
  dial(trim,.112,-.112,0,.04,.026,48)
  dial(face,.138,-.112,0,.035)
  const marker=ultimate?red:ink
  for(let k=0;k<60;k++){
    const tick=r=>polar(.143,-.112,0,k*tau/60,r)
    rod(marker,tick(k%5?.03:.026),tick(.033),k%5?.00046:.0012,5)
  }
  for(const [a,r] of [[.64,.016],[2.55,.024]])rod(ink,p(.145,-.112,0),polar(.145,-.112,0,a,r),.0014)
  dial(trim,.146,-.112,0,.0025)
  // The navigation option sits above the vents on its own pedestal.
  plate(face,.075,.022,0,.269,.124,.05,.011)
  fascia(dashboard,'IS navigation LCD',p(.101,.022,0),Math.sqrt((10.3*.0254)**2-.102**2),.102,apps)
  plate(seal,.07,-.043,driver,.326,.182,.133,.049)
  plate(face,.136,-.045,driver,.276,.133,.012,.005)
  fascia(dashboard,'IS instrument TFT',p(.145,-.04,driver),Math.sqrt((8*.0254)**2-.096**2),.096,instruments(ultimate))
  // Shadow lip and stitched return above the instrument glass.
  const brow=seq(32,t=>{
    const u=t*2-1
    return p(.15-.02*u*u,.04-.084*u**4,driver+.16*u)
  })
  skin(rim,brow.map(([x,y,z])=>[[x-.119,y-.011,z],[x-.037,y+.006,z],[x,y,z],[x,y-.009,z]]))
  bead(alloy,brow,.0016)
  dial(trim,.111,-.042,.19,.026,.024)
  dial(face,.135,-.042,.19,.022)
  fascia(dashboard,'Engine start button',p(.14,-.042,.19),.029,.029,({label})=>{
    const words=['START','STOP','ENGINE']
    words.forEach((v,i)=>label(v,14.5,9+i*5,4.2))
  })
  const top=floor+.316
  const depth=h-.15-top
  plate(face,.127,-.15-depth/2,0,.288,depth+.009,.064,.013)
  fascia(dashboard,'Dual-zone HVAC and audio',p(.16,-.23,0),.26,.142,climate)
  for(const s of [-1,1]){
    plate(leather,.146,-.15-depth/2,s*.156,.035,depth+.015,.082,.015)
    dial(alloy,.16,-.269,s*.106,.015,.016)
    dial(trim,.176,-.269,s*.106,.013)
    plate(alloy,.162,-.199,.118*s,.003,.034)
  }
  for(const y of [-.185,-.202,-.219])plate(rim,.161,y,0,.20,.0015,.001)
  const steering=begin(ultimate?'Ultimate Edition steering wheel and paddles':'F SPORT steering wheel, paddle switches and lower spoke',[-.28,1.14,.62],'cab')
  // All wheel furniture shares one tilted plane. Local depth faces the driver.
  const wheel=(z,y,d=0)=>p(.265-.292*y+.956*d,-.097+.956*y+.292*d,driver+z)
  const path=(m,points,d,r)=>bead(m,points.map(([z,y])=>wheel(z,y,d)),r,7)
  const patch=(m,points,d,l)=>panel(m,points,(z,y,t)=>wheel(z,y,d+t),l)
  const oval=(m,w,b,d,r,y=0)=>path(m,seq(40,t=>[w*Math.cos(t*tau),y+b*Math.sin(t*tau)]),d,r)
  rod(seal,p(.076,-.163,driver),wheel(0,0,-.018),.039)
  // Continuous swept section avoids visible joints at every rim segment.
  skin(rim,seq(72,t=>seq(14,u=>{
    const a=t*tau,b=u*tau,r=.169+.0185*Math.cos(b)
    return wheel(r*Math.cos(a),r*Math.sin(a),.0185*Math.sin(b))
  })))
  for(let i=0;i<108;i++){
    const stitch=a=>wheel(.155*Math.cos(a),.155*Math.sin(a),.0125)
    rod(ultimate?leather:alloy,stitch(i*tau/108),stitch((i+.56)*tau/108),.00068,4)
  }
  for(const s of [-1,1]){
    const mirror=pts=>pts.map(([z,y])=>[s*z,y])
    rod(black,wheel(.034*s,0,-.108),wheel(.183*s,.023,-.105),.009)
    rod(rim,wheel(.147*s,.017,-.105),wheel(.193*s,.025,-.105),.014)
    patch(alloy,mirror([[.102,-.044],[.102,.061],[.122,.072],[.13,.061],[.123,-.048]]),-.058,.009)
    rod(black,wheel(.04*s,0,-.06),wheel(.114*s,0,-.055),.009)
    patch(rim,mirror([[.052,.038],[.123,.03],[.159,.052],[.17,-.028],[.13,-.034],[.051,-.068]]),-.017,.036)
    path(rim,mirror([[.15,.024],[.143,.056],[.146,.078]]),0,.017)
    patch(face,mirror([[.077,.035],[.128,.03],[.128,-.044],[.077,-.048]]),.019,.005)
    fascia(steering,s>0?'Mode and phone switches':'Navigation and cruise switches',
      wheel(s*.102,-.006,.025),.045,.064,switches(s>0),Math.atan2(.292,.956))
    path(alloy,mirror([[.15,-.028],[.129,-.043],[.077,-.048],[.036,-.111]]),.012,.004)
    path(ink,mirror([[.108,.06],[.12,.06]]),-.048,.001)
    if(s<0)path(ink,mirror([[.114,.054],[.114,.066]]),-.048,.001)
  }
  patch(rim,[[.067,-.044],[-.067,-.044],[-.028,-.163],[.028,-.163]],-.016,.031)
  patch(ultimate?black:alloy,[[.039,-.111],[-.039,-.111],[-.027,-.148],[.027,-.148]],.015,.004)
  patch(face,[[.034,-.114],[-.034,-.114],[-.025,-.143],[.025,-.143]],.019,.002)
  patch(alloy,[[.017,-.157],[-.017,-.157],[-.015,-.179],[.015,-.179]],.018,.002)
  fascia(steering,'F SPORT rim badge',wheel(0,-.168,.021),.027,.018,({label})=>{
    label('F',13.5,6,11)
    label('SPORT',13.5,14,4)
  },Math.atan2(.292,.956))
  // Rounded shield pad with a narrower lower edge and polished Lexus oval.
  const pad=(a,r,d)=>wheel(.076*r*Math.cos(a)*(1+.12*Math.sin(a)),.079*r*Math.sin(a)-.023,d)
  skin(rim,seq(56,t=>[[.93,-.03],[1,.012],[.97,.026],[.9,.034],[.65,.038],[.01,.04]]
    .map(([r,d])=>pad(t*tau,r,d))))
  patch(face,seq(39,t=>[.033*Math.cos(t*tau),.022*Math.sin(t*tau)-.002]).slice(0,-1),.038,.003)
  oval(trim,.033,.022,.043,.0026,-.002)
  path(trim,[[-.005,.019],[.012,-.006],[.012,-.01],[.008,-.012],[-.025,-.012]],.044,.003)
  begin(ultimate?'Eight-speed selector and numbered plaque':'F SPORT console and drive selector',[0,.69,.066],'cab')
  box(black,dash+.504,top-.181,0,.733,.228,.274,.035)
  const cups=[.472,.577]
  const cup=(x,r)=>seq(36,t=>[x+r*Math.cos(t*tau),-.049+r*Math.sin(t*tau)]).slice(0,-1)
  const deck=(x,z,t)=>[dash+x,top+t,z]
  panel(rim,[[.148,-.125],[.86,-.125],[.86,.125],[.148,.125]],deck,-.07,cups.map(x=>cup(x,.045)))
  for(const x of cups){
    const ring=cup(x,.045)
    bead(alloy,[...ring,ring[0]].map(([u,z])=>deck(u,z,.001)),.002)
    rod(face,deck(x,-.049,-.069),deck(x,-.049,-.063),.045,36)
  }
  for(const s of [-1,1])box(leather,dash+.501,top-.059,s*.131,.674,.117,.034,.014)
  // The armrest extends forward on the driver's side of the rear cup.
  const lid=(u,v,dy)=>[dash+.644-.069/(1+Math.exp(-12*v))+u*(.215+.069/(1+Math.exp(-12*v))),top+dy,v*.12]
  skin(leather,seq(32,t=>{
    const v=t*2-1,edge=.012*v**8
    return [[0,.001],[0,.056],[.045,.068],[.15,.073],[.9,.073],[1,.059],[1,.001],[0,.001]]
      .map(([u,y])=>lid(u,v,y-edge))
  }))
  for(const side of [-1,1]){
    skin(leather,seq(12,u=>[lid(u,side,0),lid(u,side,.048),lid(u,side*.92,.065)]))
    bead(leather,seq(20,t=>lid(.06+.86*t,side*.88,.071)),.0015)
  }
  box(trim,dash+.344,top,.058,.19,.009,.102,.004)
  box(seal,dash+.344,top+.004,.058,.168,.009,.088,.004)
  skin(rim,seq(32,t=>[0,.3,.75,1].map(u=>[
    dash+.336+.025*u+(.069-.049*u)*Math.cos(t*tau),top+.009+.096*u,
    .058+(.04-.023*u)*Math.sin(t*tau)])))
  box(alloy,dash+.359,top+.097,.058,.06,.022,.054,.01)
  box(rim,dash+.361,top+.115,.058,.076,.062,.062,.024)
  box(alloy,dash+.355,top+.144,.058,.043,.006,.037,.003)
  rod(rim,[dash+.346,top,-.054],[dash+.346,top+.026,-.054],.036,32)
  rod(alloy,[dash+.346,top+.026,-.054],[dash+.346,top+.03,-.054],.033,32)
  box(face,dash+.507,top+.003,.061,.119,.006,.107,.004)
  for(const s of [-1,1])for(const x of [.508,.541]){
    box(rim,dash+x,top+.007,.061+s*.032,.028,.004,.03,.002)
    for(let i=-1;i<2;i++)box(ink,dash+x+i*.004,top+.0095,.061+s*.032,.001,.001,.009)
  }
  rod(alloy,[dash+.47,top+.007,.044],[dash+.47,top+.007,.078],.007)
  for(let i=0;i<4;i++)box(i===0?red:ink,dash+.296+.023*i,top+.005,.117,.008,.001,.004)
  if(ultimate)box(alloy,dash+.272,top+.003,-.054,.038,.006,.079,.002)
}
