import {material,seq} from '../cars/bodyKit.js'

// 2025 US IS. Metres, +X toward the occupants, +Z to the driver's left.
// Screen diagonals follow Lexus specifications. Housings and offsets are
// estimated from the navigation-equipped cockpit on brochure pages 12-13.
export function isCockpit({begin,box,rod,bead,skin,panel,black,seal,trim,floor,dash,h,leather,fabric,ink},ultimate){
  const face=material('Piano black fascia',0x0c1016,.23,.21)
  const rim=material('Perforated wheel leather',0x222327,.03,.62)
  const alloy=material('Satin spoke finish',0x888b90,.65,.32)
  const red=material('Gauge red',0xcf1924,.1,.24,0x990714)
  const blue=material('Navigation route',0x479dfa,.04,.26,0x1269d0)
  const p=(x,y,z)=>[dash+x,h+y,z]
  const plate=(m,x,y,z,w,height,d=.004,r=0)=>box(m,...p(x,y,z),d,height,w,r)
  const dial=(m,x,y,z,r,d=.004,n=32)=>rod(m,p(x,y,z),p(x+d,y,z),r,n)
  const tau=Math.PI*2,driver=.3935
  const polar=(x,y,z,a,r)=>p(x,y+r*Math.sin(a),z+r*Math.cos(a))
  const line=(m,x,path,r)=>bead(m,path.map(([z,y])=>p(x,y,z)),r,5)
  function digit(n,x,y,z,size){
    const w=size*.31,b=size*.5
    const points=[[w,b],[-w,b],[-w,0],[-w,-b],[w,-b],[w,0]]
    for(const i of ['012345','12','01643','01623','5612','05623','056234','012','0123456','012356'][n]){
      const a=+i===6?2:+i,c=+i===6?5:(+i+1)%6
      rod(ink,...[a,c].map(j=>p(x,y+points[j][1],z+points[j][0])),size*.063,5)
    }
  }
  begin(ultimate?'Circuit Red dashboard and etched analogue clock':'IS 350 F SPORT dashboard and analogue clock',[-.44,1.03,0],'cab')
  // Swept cowl with dropped corners at the A-pillars.
  const section=(k)=>[[-.22+.086*k,-.058],[.034,-.023],[.095,-.037],[.11,-.064],
    [.11,-.149],[.086,-.246],[-.13,-.249]]
  for(const s of [-1,1])panel(black,section(1),(x,y)=>p(x,y-.024,s*.735))
  skin(black,seq(36,t=>{
    const u=2*t-1,k=u*u,z=u*.735
    return [...section(k),section(k)[0]].map(([x,y])=>p(x,y-.024*k,z))
  }))
  for(const s of [-1,1]){
    plate(leather,.083,-.226,s*.45,.52,.12,.072,.024)
    dial(alloy,.111,-.116,.643*s,.059,.012)
    dial(face,.123,-.116,.643*s,.052)
    for(let j=-2;j<=2;j++)plate(rim,.129,-.116+j*.017,.643*s,.098-.01*Math.abs(j),.006)
    plate(trim,.132,-.116,.643*s,.036,.005)
    plate(alloy,.118,-.112,s*.097,.129,.068,.025,.01)
    plate(face,.131,-.112,s*.097,.115,.055,.008,.003)
    for(let j=-1;j<=1;j++)plate(rim,.137,-.112+j*.014,s*.097,.111,.005)
    plate(trim,.14,-.112,s*.097,.033,.006)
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
  // 10.3-inch widescreen with split map and application grid.
  const screen=material('IS navigation LCD',0x132137,.06,.29,0x081223)
  function display(){
    const plate=(m,x,y,z,w,height,d=.004,r=0)=>box(m,...p(x,y+.019,z),d,height,w,r)
    const dial=(m,x,y,z,r,d=.004,n=32)=>rod(m,p(x,y+.019,z),p(x+d,y+.019,z),r,n)
    const line=(m,x,path,r)=>bead(m,path.map(([z,y])=>p(x,y+.019,z)),r,5)
    plate(face,.075,.003,0,.269,.124,.05,.011)
    plate(screen,.101,.003,0,Math.sqrt((10.3*.0254)**2-.102**2),.102,.003)
    plate(fabric,.104,.003,-.077,.081,.095,.002)
    for(let k=0;k<4;k++){
      line(alloy,.106,[[-.037,.049-k*.02],[-.115,.022-k*.02]],.001)
      line(alloy,.106,[[-.041-.017*k,-.043],[-.065-.017*k,.045]],.001)
    }
    line(blue,.108,[[-.061,-.036],[-.075,.004],[-.093,.012],[-.101,.034]],.0026)
    dial(ink,.11,-.029,-.064,.004,.002,16)
    for(let i=0;i<8;i++){
      const z=.096-i%4*.036,y=i<4?.024:-.016
      dial([blue,marker,ink,alloy][i%4],.103,y,z,.01,.002,16)
      plate(ink,.104,y-.014,z,.016,.001,.001)
      dial(face,.105,y,z,.004,.001,8)
    }
  }
  display()
  // Instrument hood, separate start switch and F SPORT tachometer.
  plate(seal,.07,-.043,driver,.326,.182,.133,.049)
  plate(face,.136,-.045,driver,.276,.133,.012,.005)
  const tft=material('IS instrument TFT',0x090f17,.1,.21,0x040811)
  const cy=-.044
  plate(tft,.144,cy,driver,Math.sqrt((8*.0254)**2-.112**2),.112,.003)
  for(const [m,x,r] of [[alloy,.146,.06],[trim,.15,.057],[face,.154,.054]])dial(m,x,cy,driver,r,.004,56)
  for(let i=0;i<=40;i++){
    const a=-.79+i*.118,tick=r=>polar(.16,cy,driver,a,r)
    rod(i>=34?red:ink,tick(i%5?.048:.044),tick(.052),i%5?.0005:.0012,5)
    if(i%5===0)digit(i/5,.16,cy+.037*Math.sin(a),driver+.037*Math.cos(a),.008)
  }
  digit(0,.161,cy,driver,.021)
  rod(red,polar(.162,cy,driver,-.31,.017),polar(.162,cy,driver,-.31,.048),.0016)
  for(const s of [-1,1])for(let i=0;i<8;i++)
    plate(i<5?ink:alloy,.148,cy-.025+i*.007,driver+.073*s,.009,.002,.002)
  dial(trim,.111,-.042,.19,.026,.024)
  dial(face,.135,-.042,.19,.022)
  plate(ink,.14,-.042,.19,.023,.003)
  // Climate and audio face slopes down to meet the transmission tunnel.
  const top=floor+.316
  const depth=h-.15-top
  plate(face,.127,-.15-depth/2,0,.288,depth+.009,.064,.013)
  for(const s of [-1,1]){
    plate(leather,.146,-.15-depth/2,s*.156,.035,depth+.015,.082,.015)
    digit(7,.161,-.18,s*.076+.006,.014)
    digit(2,.161,-.18,s*.076-.006,.014)
    dial(alloy,.159,-.264,s*.108,.017,.016)
    plate(trim,.161,-.211,.124*s,.004,.046)
  }
  for(const y of [-.209,-.232,-.285])for(let k=-3;k<=3;k++){
    plate(rim,.162,y,k*.028,.026,.019,.006,.002)
    plate(ink,.166,y,k*.028,.011,.002,.001)
  }
  line(red,.163,[[.008,-.26],[0,-.247],[-.008,-.26],[.008,-.26]],.0015)
  begin(ultimate?'Ultimate Edition steering wheel and paddles':'F SPORT steering wheel, paddle switches and lower spoke',[-.28,1.14,.62],'cab')
  // All wheel furniture shares one tilted plane. Local depth faces the driver.
  const wheel=(z,y,d=0)=>p(.272-.292*y+.956*d,-.097+.956*y+.292*d,driver+z)
  const path=(m,points,d,r)=>bead(m,points.map(([z,y])=>wheel(z,y,d)),r,7)
  const disc=(m,z,y,d,r,length)=>rod(m,wheel(z,y,d),wheel(z,y,d+length),r,24)
  const patch=(m,points,d,l)=>panel(m,points,(z,y,t)=>wheel(z,y,d+t),l)
  const oval=(m,w,b,d,r,y=0)=>path(m,seq(40,t=>[w*Math.cos(t*tau),y+b*Math.sin(t*tau)]),d,r)
  rod(seal,p(.076,-.163,driver),wheel(0,0,-.018),.039)
  // Continuous swept section avoids visible joints at every rim segment.
  skin(rim,seq(72,t=>seq(14,u=>{
    const a=t*tau,b=u*tau,r=.169+.0185*Math.cos(b)
    return wheel(r*Math.cos(a),r*Math.sin(a),.0185*Math.sin(b))
  })))
  oval(ultimate?leather:black,.154,.154,.0115,.0012)
  for(const s of [-1,1]){
    const mirror=pts=>pts.map(([z,y])=>[s*z,y])
    rod(black,wheel(.034*s,0,-.108),wheel(.183*s,.023,-.105),.009)
    rod(rim,wheel(.147*s,.017,-.105),wheel(.193*s,.025,-.105),.014)
    patch(alloy,mirror([[.102,-.044],[.102,.061],[.128,.082],[.134,.061],[.123,-.048]]),-.058,.009)
    rod(black,wheel(.04*s,0,-.06),wheel(.114*s,0,-.055),.009)
    patch(rim,mirror([[.052,.038],[.123,.03],[.159,.052],[.17,-.028],[.13,-.034],[.051,-.068]]),-.017,.036)
    path(rim,mirror([[.15,.024],[.143,.056],[.146,.078]]),0,.017)
    patch(face,mirror([[.075,.028],[.129,.021],[.122,-.038],[.071,-.05]]),.019,.005)
    disc(alloy,s*.101,.002,.024,.018,.002)
    disc(black,s*.101,.002,.026,.015,.002)
    disc(rim,s*.101,.002,.028,.008,.002)
    for(const k of [-1,1]){
      disc(rim,s*.098+.011*k,-.027,.024,.009,.003)
      path(ink,[[s*.098+.011*k-.004,-.027],[s*.098+.011*k+.004,-.027]],.028,.0009)
    }
    path(alloy,mirror([[.156,-.026],[.125,-.039],[.076,-.055],[.036,-.116],[.023,-.157]]),.011,.006)
  }
  patch(rim,[[.058,-.055],[-.058,-.055],[-.028,-.163],[.028,-.163]],-.016,.03)
  patch(ultimate?black:alloy,[[.039,-.111],[-.039,-.111],[-.027,-.148],[.027,-.148]],.014,.004)
  path(trim,[[.009,-.139],[.004,-.121],[-.012,-.121]],.02,.002)
  path(trim,[[.005,-.13],[-.006,-.13]],.02,.0018)
  // Sculpted airbag pad and raised oval L emblem.
  disc(rim,0,-.018,-.03,.073,.059)
  disc(black,0,-.018,.029,.068,.005)
  oval(alloy,.07,.07,.031,.0015,-.018)
  oval(trim,.029,.02,.036,.0024)
  path(trim,[[-.005,.019],[.012,-.006],[.01,-.009],[-.025,-.009]],.036,.0025)
  begin(ultimate?'Eight-speed selector and numbered plaque':'F SPORT console and drive selector',[0,.69,.066],'cab')
  box(black,dash+.504,top-.15,0,.733,.298,.274,.035)
  for(const s of [-1,1])box(leather,dash+.501,top-.059,s*.131,.674,.117,.034,.014)
  box(fabric,dash+.733,top+.032,0,.247,.093,.246,.033)
  box(trim,dash+.344,top,.058,.19,.009,.102,.004)
  box(seal,dash+.344,top+.004,.058,.168,.009,.088,.004)
  rod(black,[dash+.336,top,.058],[dash+.36,top+.104,.058],.019)
  box(rim,dash+.361,top+.115,.058,.076,.062,.062,.024)
  for(const x of [.47,.566]){
    rod(trim,[dash+x,top-.009,-.049],[dash+x,top+.01,-.049],.047)
    rod(seal,[dash+x,top+.01,-.049],[dash+x,top+.012,-.049],.042)
  }
  rod(alloy,[dash+.346,top-.005,-.054],[dash+.346,top+.03,-.054],.035)
  box(trim,dash+.524,top+.006,.061,.096,.012,.081,.003)
  box(face,dash+.524,top+.013,.061,.09,.003,.075)
  if(ultimate)box(alloy,dash+.272,top+.003,-.054,.038,.006,.079,.002)
}
