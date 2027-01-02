import {seq,mix,material} from './bodyKit.js'

const sides=[-1,1]
const arc=(a,b,n=26)=>seq(n,t=>mix(a,b,t))
function seats(c){
  const {part,skin,box,strip,rod,black,trim,rubber,satin,leather,insert,accent,
    frontX:x,track,config:{floor}}=c
  const h=floor+.147
  const stitching=material('Club light gray seat stitching',0x999b9e,0,.83)
  for(const s of sides){
    const z=track*s
    part((s>0?'Driver':'Passenger')+' cloth bucket seat',[-.071,.362,s*.793])
    for(const q of sides)box(black,x-.007,floor+.036,z+q*.17,.48,.048,.028,.009)
    box(leather,x-.039,h-.056,z,.483,.101,.435,.041)
    const cushion=(u,v)=>[x+.158-u*.438,h+.027*u+.049*v**4,z+.217*v]
    const amp=t=>.22-.032*Math.sin(t*Math.PI)-.092*t**5-.038*t**18
    const seat=(t,v,d=0)=>[x+.121+.156*t-.038*Math.sin(Math.PI*t)-.052*v**4*(1-.764*t)+d,
      h+t*.701-.022*t**7*v**4,z+amp(t)*v]
    const lateral=[-1,-.94,-.8,-.67,-.56,-.4,0,.4,.56,.67,.8,.94,1]
    skin(leather,seq(9,t=>lateral.map(v=>cushion(t,v))))
    for(const q of sides){
      skin(leather,seq(10,t=>[cushion(t,q),[x+.158-t*.438,h-.047,z+q*.214]]))
      skin(leather,[0,1].map(k=>lateral.map(v=>{
        const [a,b,r]=cushion(q>0?1:0,v)
        return [a,k?h-.036:b,r]
      })))
    }
    skin(insert,seq(8,t=>lateral.map(v=>{
      const [x,y,z]=cushion(t,.635*v)
      return [x,y+.004,z]
    })))
    skin(leather,seq(18,t=>[...lateral.map(v=>seat(t,v)),
      ...lateral.slice().reverse().map(v=>seat(t,v,.114-.017*v**4)),seat(t,-1)]))
    skin(leather,[0,.114].map(d=>lateral.map(v=>seat(1,v,d?d-.017*v**4:d))))
    skin(insert,seq(14,t=>lateral.map(v=>seat(.042+.694*t,v*.633,-.004))))
    for(const q of sides){
      strip(stitching,seq(19,t=>seat(t*.871,q*.654,-.005)),.0022)
      strip(stitching,seq(8,t=>{
        const [x,y,z]=cushion(t,.651*q)
        return [x,y+.004,z]
      }),.0022)
      const [a,b,r]=seat(.886,q*.621,-.003)
      rod(rubber,[a,b,r],[a-.007,b,r],.035,16)
      for(let i=-2;i<=2;i++)strip(trim,[[a-.009,b+i*.009,r-.021],[a-.009,b+i*.009,r+.021]],.0023)
    }
    for(let i=1;i<=5;i++)strip(trim,seq(10,t=>seat(i*.11,(t*2-1)*.623,-.005)),.0022)
    const buckle=z-s*.219
    box(black,x+.095,h+.022,buckle,.048,.103,.035,.009)
    box(accent,x+.095,h+.073,buckle,.037,.009,.029,.003)
    rod(satin,[x+.123,h-.041,z],[x+.141,h+.025,z],.014)
  }
}

function dashboard(c){
  const {dash,y,track,part,box,rod,oval,strip,skin,black,leather,trim,gun,satin,screen,accent,paint}=c
  const x=dash+.156,white=material('Instrument markings',0xe9e6db,.1,.23,0x555555)
  const face=(z,h,d=0)=>[x+d,y+h,z]
  part('Dashboard, three round vents and centre register',[-.388,.589,0])
  if(c.design.fittedCabin){
    // Seal the sightline between the curved windshield foot and dash pad.
    skin(black,seq(8,t=>seq(25,q=>{
      const u=q*2-1
      return [mix(-.48+.155*u*u,-.246,t),mix(.858-.029*u*u,y-.003,t),.682*u]
    })))
  }
  box(leather,dash,y-.135,0,.332,.267,1.404,.06)
  box(trim,x-.038,y-.051,0,.128,.117,1.351,.033)
  box(leather,x-.022,y-.171,0,.123,.109,1.354,.037)
  box(satin,x+.038,y-.111,0,.01,.007,1.295,.003)
  for(const z of [-.601,.134,.6]){
    const h=-.054
    rod(black,face(z,h),face(z,h,.057),.056,24)
    oval(satin,(u,v)=>face(u,v,.057),z,h,.051,.051,.004)
    oval(gun,(u,v)=>face(u,v,.057),z,h,.036,.036,.0035)
    for(let k=-2;k<=2;k++){
      const h0=h+k*.012,l=Math.sqrt(.034**2-(k*.012)**2)
      strip(trim,[face(z-l,h0,.058),face(z+l,h0,.058)],.004)
    }
    box(satin,...face(z,h,.064),.01,.009,.027,.004)
  }
  box(black,...face(-.097,-.069,.029),.019,.048,.246,.008)
  for(let k=-1;k<=1;k++)box(gun,...face(-.097,-.069+k*.013,.041),.007,.006,.238)
  box(accent,...face(.045,-.069,.038),.014,.035,.034,.006)
  part('Windscreen header, visors and rear-view mirror',[-.091,.858,.022])
  const [hx,hy]=c.design.fittedCabin?[.123,1.19]:c.roofAt(c.roofStart,0)
  for(const s of sides){
    const p=c.design.fittedCabin?[hx,hy-.019,.329*s]:c.roofAt(hx,.55*s)
    if(c.design.fittedCabin){
      for(const d of [-.14,.14])rod(black,[hx+.019,p[1]-.017,p[2]+d],[hx+.009,hy-.003-.107*(p[2]+d)**2,p[2]+d],.006)
    }
    box(trim,hx+.019,p[1]-.029,p[2],.043,.051,.346,.015)
  }
  rod(black,[hx,hy-.008,0],[hx+.046,hy-.084,0],.012)
  box(black,hx+.048,hy-.086,0,.037,.066,.216,.017)
  box(satin,hx+.067,hy-.086,0,.004,.052,.197,.002)
  part('Three instruments and centre tachometer',[-.218,.701,.423])
  for(const i of [-1,1,0]){
    const z=track+i*.137,r=i===0?.073:.05,h=-.009
    const at=(a,t,d=.056)=>face(z+t*Math.cos(a),h+t*Math.sin(a),d)
    skin(leather,[-.136,.063].map(d=>arc(-.32,Math.PI+.32).map(a=>
      at(a,r+.024,d-.028*Math.sin(a)))))
    rod(black,face(z,h,-.053),face(z,h,.042),r+.01,32)
    rod(screen,face(z,h,.041),face(z,h,.053),r,32)
    oval(satin,(u,v)=>face(u,v,.053),z,h,r,r,.0038)
    if(i===1){
      for(let k=0;k<4;k++)box(k===2?accent:white,...face(z,h+.021-.013*k,.056),.003,.004,.048-.006*k)
      continue
    }
    const n=i?30:40
    for(let k=0;k<=n;k++){
      const a=4.03-4.89*k/n
      strip(i===0&&k>33?accent:white,[at(a,r*.937),at(a,r*(k%5?.855:.724))],k%5?.0009:.00165)
    }
    strip(accent,[at(2.35,0,.06),at(i?3.24:2.35,r*.761,.06)],.0025)
    rod(gun,face(z,h,.054),face(z,h,.064),.012)
  }
  part('8.8 inch display and climate controls',[-.254,.744,-.239])
  box(black,x-.018,y+.054,-.015,.057,.11,.244,.016)
  box(screen,x+.012,y+.059,-.015,.01,.088,.2054,.004)
  for(let i=0;i<4;i++){
    box(i===1?accent:white,x+.019,y+.086-.016*i,.024,.002,.004,.08-.008*i)
  }
  oval(gun,(u,v)=>face(u,v,.02),-.074,.058,.03,.03,.002)
  strip(white,[face(-.074,.077,.022),face(-.074,.058,.022),face(-.094,.058,.022)],.002)
  box(black,...face(-.007,-.181,.048),.074,.102,.265,.032)
  for(const z of [-.085,0,.085]){
    rod(satin,face(z,-.181,.077),face(z,-.181,.106),.036,24)
    rod(black,face(z,-.181,.105),face(z,-.181,.109),.031,24)
    strip(white,[face(z,-.153,.111),face(z,-.169,.111)],.002)
  }
  for(const s of sides){
    if(c.design.fittedCabin){
      part((s>0?'Driver':'Passenger')+' door trim',[-.132,.171,1.395*s])
      box(leather,.169,.563,s*.716,.836,.325,.059,.027)
      box(trim,.213,.53,s*.674,.433,.051,.082,.018)
      box(satin,-.021,.662,s*.682,.121,.014,.021,.006)
      continue
    }
    // Body-colour door caps wrap into the cockpit, rising with the belt line.
    part((s>0?'Driver':'Passenger')+' door trim',[-.132,.171,1.395*s])
    const cap=(t,inset,depth)=>{
      const x=mix(dash+.023,c.division-.038,t),v=c.belt(x)
      return c.flank(s,x,v-depth,-inset)
    }
    skin(paint,[[0,.005],[.02,.001],[.06,.005],[.074,.016],[.081,.076]].map(
      ([d,h])=>seq(30,t=>cap(t,d,h))))
    strip(black,seq(29,t=>cap(t,.08,.078)),.006)
    strip(satin,seq(7,t=>cap(.36+t*.116,.093,.123)),.008)
  }
}

function controls(c){
  const {base,dash,y,track,part,box,rod,oval,strip,skin,black,leather,trim,gun,alloy,satin,rubber,accent,config:{floor}}=c
  const x=dash+.395,h=y-.048
  part('Three-spoke steering wheel and column',[-.194,.409,.52])
  const at=(u,v,d=0)=>[x-.278*v+d,h+v,track+u]
  const joint=[base-.106,floor+.173,.271],upper=[dash+.049,h-.116,track]
  rod(gun,joint,upper,.017)
  rod(black,upper,at(0,0),.046,18)
  oval(leather,at,0,0,.166,.163,.0185)
  oval(accent,at,0,0,.15,.147,.002)
  for(const s of sides){
    rod(gun,at(0,0,-.109),at(.203*s,.049,-.116),.009)
    rod(black,at(.14*s,.034,-.116),at(.213*s,.053,-.116),.017)
    strip(alloy,[at(.047*s,.023),at(.141*s,.008),at(.151*s,-.011),at(.058*s,-.026)],.014)
    box(trim,...at(.101*s,-.008,.009),.023,.041,.079,.008)
    for(let i=-1;i<=1;i++)box(satin,...at((.102+.021*i)*s,-.005,.022),.005,.007,.014)
    strip(satin,[at(.053*s,-.031),at(.025*s,-.138),at(0,-.151)],.009)
  }
  rod(leather,at(0,0,-.02),at(0,0,.038),.068,30)
  oval(alloy,(u,v)=>at(u,v,.042),0,0,.028,.022,.0028)
  strip(alloy,[at(-.026,.008,.042),at(0,-.006,.042),at(.026,.008,.042)],.0027)
  part('Manual gear selector, rotary controller and handbrake console',[.123,.341,-.152])
  const v=floor+.266
  box(trim,.104,v-.13,0,1.044,.258,.254,.032)
  box(black,.082,v,0,.759,.043,.218,.017)
  box(leather,.392,v+.044,0,.298,.099,.224,.035)
  const shifter=(u,w)=>[-.023+u,v+.025,w+.023]
  oval(satin,shifter,0,0,.086,.076,.006)
  skin(leather,[1,.628,.212].map(k=>arc(0,Math.PI*2).map(t=>
    [-.023+.081*k*Math.cos(t),v+.025+.084*(1-k),.023+.073*k*Math.sin(t)])))
  rod(alloy,[-.023,v+.079,.023],[-.023,v+.134,.023],.013)
  box(leather,-.023,v+.143,.023,.069,.075,.069,.032)
  for(let i=-1;i<=1;i++)strip(satin,[[-.04,v+.182,.023+.013*i],[-.006,v+.182,.023+.013*i]],.0016)
  strip(satin,[[-.023,v+.182,.01],[-.023,v+.182,.036]],.0016)
  rod(alloy,[.155,v,.011],[.155,v+.042,.011],.04,24)
  rod(black,[.155,v+.042,.011],[.155,v+.047,.011],.035,24)
  rod(leather,[.213,v+.018,-.083],[-.013,v+.092,-.083],.022)
  rod(satin,[-.013,v+.092,-.083],[-.028,v+.097,-.083],.012)
  for(const [name,z,w] of [['Clutch',track+.107,.066],['Brake',track,.068],['Accelerator',track-.113,.049]]){
    const gas=name==='Accelerator',u=base+.187,p=floor+(gas?.092:.126)
    part(name+' pedal',[-.118,-.178,z+.251])
    strip(gun,gas?[[u+.01,floor+.024,z],[u,p,z]]:[[base+.056,floor+.389,z],[u-.031,p+.077,z],[u,p,z]],.012)
    box(rubber,u,p,z,.028,gas?.135:.071,w,.009)
    for(let k=-2;k<=2;k++)box(trim,u+.015,p+k*(gas?.024:.012),z,.006,.005,w-.01)
  }
}

export function interior(c){
  if(c.design.fittedCabin){
    const {part,box,black,trim,strip,skin,rubber}=c
    const {begin,alloy}=c
    for(const rear of [false,true]){
      const group=begin(rear?'Rear badge and lettering':'Front wing emblem',rear?[1.3,.8,0]:[-1.3,.3,0])
      if(rear)group.userData.door='hatch'
      const point=(u,v)=>rear?[1.911,.804+.034*v,.043*u]:[-1.853+.04*v,.566+.031*v,.061*u]
      strip(alloy,seq(36,t=>point(Math.cos(t*2*Math.PI),Math.sin(t*2*Math.PI))),.004)
      strip(alloy,[point(-.96,.26),point(-.55,.11),point(0,-.43),point(.55,.11),point(.96,.26)],.004)
    }
    begin('Wheelhouse liners and radiator closeout',[0,-.48,0])
    for(const s of sides){
      for(const x of [-1.155,1.155]){
        skin(black,seq(30,t=>{
          const a=-.31+t*(Math.PI+.62)
          return [.489,.824].map(z=>[x+.354*Math.cos(a),.308+.354*Math.sin(a),s*z])
        }))
      }
      box(trim,-.418,.469,s*.601,.054,.487,.213,.021)
      box(black,-.971,.362,s*.485,1.09,.385,.024,.01)
      box(black,.116,.244,s*.676,1.12,.091,.114,.014)
    }
    box(black,-1.568,.442,0,.048,.235,1.064,.017)
    begin('Carpeted trunk well',[.824,.42,0])
    box(trim,1.534,.644,0,.577,.035,1.072,.016)
    for(const s of sides)box(trim,1.519,.718,s*.518,.571,.162,.034,.015)
    box(trim,1.792,.718,0,.035,.153,1.035,.012)
    part('Roll hoops, storage well and wind blocker',[.657,1.031,0])
    box(trim,.756,.554,0,.083,.58,1.39,.026)
    for(let n=0;n<3;n++)skin(rubber,seq(9,t=>seq(25,q=>{
      const x=.774+.19*(n+t),v=q*2-1
      return [x,.831+.106*(x-.774)-.016*v*v,v*.684]
    })))
    for(const s of sides){
      const arch=seq(20,t=>[.798,.849+.194*Math.sin(t*Math.PI),s*.365+.172*Math.cos(t*Math.PI)])
      strip(black,arch,.048)
    }
    for(let j=-7;j<=7;j++)strip(trim,[[.792,.84,j*.02],[.827,.985,j*.02]],.006)
    strip(black,[[.827,.985,-.17],[.827,.985,.17]],.011)
  }
  seats(c)
  dashboard(c)
  controls(c)
}
