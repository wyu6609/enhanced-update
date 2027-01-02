import {builder,material,seq,perimeter} from '../cars/bodyKit.js'

// US L34 2.5 S, left-hand drive. Equipment and gauge layout from Nissan.
// https://www.nissanusa.com/content/dam/Nissan/us/vehicle-brochures/2024/2024-nissan-altima-brochure-en.pdf
// https://www.nissanusa.com/content/dam/Nissan/us/manuals-and-guides/altima/2024/2024-nissan-altima-owner-manual.pdf
// Display graphics illustrate the parked car. They are not live telemetry.
const sides=[-1,1],driver=.386
const {sin,cos,PI}=Math
const circle=(n,fn)=>seq(n,t=>fn(2*PI*t))

export function altimaCabin({part,profile}){
  const kit=builder(part)
  const c={...kit,cab:(name,offset)=>kit.begin(name,offset,'cab'),low:profile?.tier==='Low',
    black:material('Anthracite polymer',0x171a20,.03,.57),
    pad:material('Grained dash pad',0x303339,.04,.62),
    fabric:material('Charcoal woven upholstery',0x383d46,.02,.84),
    insert:material('Grey cloth inserts',0x555d68,.02,.81),
    alloy:material('Brushed silver finish',0xa9adb4,.53,.35),
    red:material('Latch release and pointers',0xc32c27,.06,.47,0x420400),
    lcd:material('Display glass',0x0a1b28,.11,.21,0x050f15),
    ink:material('Backlit markings',0xf0f5fa,.04,.31,0x556271),
    blue:material('Display accents',0x2087bf,.05,.26,0x063559)}
  trim(c)
  belts(c)
  seats(c)
  dash(c)
  cluster(c)
  wheel(c)
  consoleAndPedals(c)
  kit.finish()
}

function trim({cab,box,rod,panel,skin,black,fabric,pad,insert,alloy,low}){
  cab('Moulded carpet, footwells and centre tunnel',[.012,-.207,.22])
  box(black,.181,.265,0,2.106,.043,1.386,.014)
  panel(black,[[-.887,.268],[-.887,.775],[-.824,.768],[-.797,.434],[-.689,.271]],
    (x,y,d)=>[x,y,d-.685],1.37)
  box(black,-.051,.317,0,1.539,.113,.229,.046)
  box(black,.937,.335,0,.594,.151,1.23,.041)
  // Follow the fuel tank crown and rear suspension saddle beneath the bench.
  panel(black,[[.414,.276],[.499,.37],[.586,.391],[.81,.395],[1.05,.411],
    [1.156,.507],[1.293,.518],[1.293,.274]],(x,y,d)=>[x,y,d-.496],.992)
  for(const s of sides){
    panel(black,[[.609,.28],[.704,.38],[.874,.42],[1.04,.499],[1.154,.653],[1.294,.7],[1.294,.271]],
      (x,y,d)=>[x,y,s*(.496+d)],.121)
    // Return from the sill to the toe board. The outboard face stops
    // inboard of the front door bin and leaves the hinge free to rotate.
    panel(black,[[-.926,.319],[-.893,.956],[-.688,.907],[-.669,.63],[-.707,.322]],
      (x,y,d)=>[x,y,s*(.658+d)],.066)
    panel(black,[[-.865,.282],[-.77,.38],[-.593,.353],[.129,.353],[.265,.419],[.33,.361],[.367,.276]],
      (x,y,d)=>[x,y,s*(.659+d)],.083)
    panel(black,[[.238,.281],[.303,.395],[.366,.365],[.776,.37],[.903,.432],[.973,.28]],
      (x,y,d)=>[x,y,s*(.645+d)],.077)
    box(fabric,-.59,.289,.39*s,.426,.009,.434)
    box(fabric,.295,.289,.366*s,.283,.009,.429)
    box(pad,-.276,.306,.663*s,1.103,.052,.058,.012)
    box(pad,.567,.312,.658*s,.584,.057,.073,.012)
    box(alloy,-.234,.334,.658*s,.674,.004,.029)
  }
  cab('Parcel shelf and trunk partition',[.625,.317,.009])
  panel(black,[[1.154,.307],[1.207,.303],[1.333,.97],[1.284,.978]],(x,y,d)=>[x,y,d-.604],1.208)
  box(fabric,1.54,.966,0,.472,.044,1.207,.016)
  panel(black,[[1.501,.982],[1.579,1.073],[1.681,1.09],[1.746,1.089],[1.765,.958]],(x,y,d)=>[x,y,d-.578],1.156)
  for(const s of sides){
    const z=.402*s
    rod(black,[1.49,.987,z],[1.49,.992,z],.093,24)
    for(let i=-6;i<=6;i++)box(pad,1.49+.013*i,.993,z,.006,.002,2*Math.sqrt(.085**2-(.013*i)**2))
    // Form a continuous padded return between the backrest, the inner
    // wheelhouse and the rear door card. No exposed tyre from the cabin.
    panel(pad,[[.752,.334],[.8,.467],[.904,.642],[1.041,.828],[1.133,1.014],
      [1.436,1.023],[1.465,.774],[1.241,.691],[1.069,.448],[.937,.315]],
      (x,y,d)=>[x,y,s*(.609+d)],.072)
    panel(black,[[.795,.378],[.889,.481],[.977,.638],[1.17,.834],[1.293,1.011],
      [1.484,1.016],[1.512,.739],[1.245,.681],[1.068,.499],[.963,.347]],
      (x,y,d)=>[x,y,s*(.679+d)],.052)
    panel(black,[[1.196,.441],[1.356,.529],[1.506,.64],[1.704,.668],[1.76,.946],[1.293,.969]],
      (x,y,d)=>[x,y,s*(.58+d)],.044)
    box(black,1.346,.99,z,.06,.009,.074)
    box(pad,1.346,.997,z,.051,.007,.062)
  }
  const top=cab('Headliner, map lamps, visors and interior mirror',[.097,1.074,.035])
  top.userData.cabinCover='roof'
  const cross=f=>seq(low?8:14,v=>f(2*v-1))
  const lining=seq(low?9:20,u=>cross(v=>
    [-.105+1.22*u,1.399-.045*(2*u-1)**2-.035*v*v,.563*v]))
  // Wrap the rear header down to the glass seal. Keep the outer rail
  // clear of the moving window frames along the declining roofline.
  skin(insert,[...lining,cross(v=>[1.147,1.331-.067*v*v,.558*v]),
    cross(v=>[1.203,1.313-.068*v*v,.545*v])])
  for(const s of sides){
    box(insert,.038,1.341,.302*s,.137,.026,.335,.011)
    skin(insert,[[[-.202,1.28,s*.591],[-.131,1.346,s*.525]],
      [[.08,1.307,s*.601],[.075,1.354,s*.536]]])
    skin(black,[[-.245,1.271,.604],[-.142,1.29,.603],[.17,1.306,.602],[.643,1.3,.596],
      [1.069,1.251,.593],[1.193,1.21,.595]].map(([x,y,z])=>[[x,y+.043,s*(z-.03)],[x,y-.008,s*z]]))
    skin(insert,[[-.221,1.326,.512,1.277,.62],[.183,1.354,.503,1.306,.614],
      [.622,1.344,.503,1.303,.611],[1.068,1.286,.505,1.245,.612],[1.204,1.25,.51,1.211,.613]]
      .map(([x,y,z,v,w])=>[[x,y,s*z],[x,v,s*w]]))
    skin(pad,[[1.062,1.314,.488,1.202,1.246,.604],
      [1.199,1.294,.484,1.324,1.157,.619],
      [1.402,1.21,.531,1.371,1.036,.639],
      [1.598,1.155,.553,1.49,1.012,.627],
      [1.761,1.084,.561,1.741,.984,.605]]
      .map(([x,y,z,a,b,c])=>[[x,y,s*z],[a,b,s*c]]))
    skin(pad,[[1.19,1.027,.581],[1.34,1.031,.588],[1.521,1.03,.612]]
      .map(([x,y,z])=>[[x,y,s*z],[x,.939,s*.678]]))
    skin(pad,[[-.842,.965,.676],[-.739,1.047,.643],[-.48,1.195,.572],[-.28,1.301,.527],[-.186,1.321,.506]]
      .map(([x,y,z])=>[[x,y,s*z],[x+.106,y-.046,s*(z+.05)]]))
    skin(black,[[-.982,.942,.43],[-.949,.963,.521],[-.873,.995,.635],[-.786,1.02,.662]]
      .map(([x,y,z])=>[[x,y,s*z],[x+.11,.909,s*z]]))
    skin(pad,[[-.923,.955,.613],[-.712,1.059,.613],[-.47,1.191,.571],[-.18,1.309,.52]]
      .map(([x,y,z])=>[[x,y,s*z],[x+.065,y-.046,s*(z+.067)]]))
  }
  box(fabric,.055,1.358,0,.197,.047,.135,.021)
  for(const s of sides)box(alloy,.026,1.334,.032*s,.054,.006,.05)
  rod(black,[-.092,1.353,0],[-.15,1.177,0],.013)
  box(black,-.15,1.177,0,.039,.081,.241,.017)
  box(alloy,-.129,1.178,0,.006,.063,.216,.002)
}

function belts({cab,box,rod,skin,panel,pad,alloy,black}){
  for(const s of sides){
    cab((s>0?'Left':'Right')+' B-pillar trim, belt guide and retractors',[.13,.366,.957*s])
    panel(pad,[[.232,.322],[.247,.456],[.256,.91],[.245,1.033],
      [.347,1.035],[.346,.929],[.324,.472],[.341,.315]],
      (x,y,d)=>[x,y,s*(.658+d-.061*Math.max(0,y-.65))],.055)
    panel(black,[[.147,.342],[.165,.723],[.18,.957],[.223,1.031],
      [.348,1.032],[.299,.646],[.366,.317]],(x,y,d)=>[x,y,s*(.692+d)],.05)
    box(black,.291,1.078,s*.624,.064,.181,.035,.016)
    box(pad,.291,1.119,s*.601,.053,.052,.019,.009)
    rod(alloy,[.264,1.09,.601*s],[.319,1.09,.601*s],.007,8)
    skin(black,[[.29,1.09,.597],[.244,.832,.632],[.19,.593,.644],[.134,.347,.649]]
      .map(([x,y,z])=>sides.map(k=>[x+k*.023,y,z*s])))
    box(alloy,.234,.761,.635*s,.063,.031,.009)
    box(black,.231,.762,.629*s,.042,.019,.007)
    rod(black,[.129,.347,.649*s],[.129,.314,.664*s],.015,10)
    skin(black,[[1.369,.993,.543],[1.189,1.029,.546],[1.174,1.025,.546],
      [.995,.531,.559],[.936,.515,.578]].map(([x,y,z])=>sides.map(k=>[x,y,(z+k*.023)*s])))
  }
}

// Join each sculpted seat face to its backing around the same sampled
// perimeter. The piping and transverse seams follow the curved front face.
function seats({cab,box,rod,panel,skin,black,fabric,insert,alloy,red,low}){
  const n=low?8:16
  function pad(surface,back){
    const front=seq(n,u=>seq(n,v=>surface(u,2*v-1)))
    const shell=seq(n,u=>seq(n,v=>back(u,2*v-1)))
    skin(insert,front)
    skin(fabric,shell)
    skin(fabric,[perimeter(front),perimeter(shell)])
    for(const s of sides){
      skin(fabric,seq(n,t=>seq(5,v=>surface(t,s*(.611+.389*v),.002))))
      skin(black,[.594,.609].map(v=>seq(n,t=>surface(t,s*v,.003))))
    }
    if(!low)for(const u of [.22,.47,.71])
      skin(fabric,[u,u+.006].map(t=>seq(n,v=>surface(t,.593*(2*v-1),.002))))
  }
  function head(x,y,z,w,h){
    for(const k of sides)rod(alloy,[x,y-h*.98,z+k*.063],[x,y,z+k*.063],.007,8)
    box(fabric,x,y,z,.128,h,w,.043)
    box(insert,x-.053,y,z,.043,h*.81,w*.86,.021)
  }
  function buckle(x,y,z){
    box(black,x,y,z,.054,.081,.038,.01)
    box(red,x,y+.041,z,.042,.009,.031)
  }
  for(const s of sides){
    const z=driver*s
    cab((s>0?'Six-way driver':'Four-way passenger')+' seat, slide rails and recliner',[-.217,.682,s*.831])
    for(const k of sides){
      const b=z+.171*k
      box(black,-.127,.321,b,.494,.072,.039,.009)
      box(alloy,-.124,.354,b,.415,.012,.025)
    }
    panel(black,[[-.357,.425],[-.31,.369],[-.25,.347],[.064,.347],[.113,.384],[.091,.432]],
      (x,y,d)=>[x,y,z-.226+d],.452)
    rod(black,[.04,.425,z+.219*s],[.04,.425,z+.249*s],.044,16)
    rod(insert,[.04,.425,z+.248*s],[.04,.425,z+.251*s],.026,14)
    if(s>0)box(fabric,-.174,.398,z+.235*s,.136,.026,.018,.007)
    buckle(.018,.441,z-.239*s)
    const x=(u,v)=>.082-.472*u+.041*v**4+.023*v**4*u**6
    pad((u,v,d=0)=>[x(u,v),.458+.036*u+.025*v**4+.036*sin(PI*v**4)+.019*sin(u*PI)+d,z+v*.238],
      (u,v)=>[x(u,v),.399+.011*v*v,z+v*.219])
    const span=u=>.214+.021*sin(PI*u)-.036*u**5
    const rake=u=>.057+.163*u-.027*sin(PI*u)
    pad((u,v,d=0)=>[rake(u)-.026*v**4-.037*sin(PI*v**4)-.014*sin(2*PI*u)-d,.46+.596*u,z+v*span(u)],
      (u,v)=>[rake(u)+.106-.023*u,.46+.596*u,z+v*span(u)*.94])
    head(.242,1.148,z,.258,.169)
  }
  cab('Rear bench, three buckles and split folding seatbacks',[.411,.782,.016])
  box(fabric,.899,.435,0,.488,.118,1.24,.045)
  for(const s of sides){
    const z=s*.406
    pad((u,v,d=0)=>[1.115-.466*u,.484+.044*u+.015*v**4+.017*sin(PI*v**4)+.014*sin(PI*u)+d,z+.211*v],
      (u,v)=>[1.115-.454*u,.456,z+.207*v])
    buckle(1.014,.502,.211*s)
  }
  buckle(1.014,.502,-.165)
  box(fabric,.88,.488,0,.462,.088,.388,.039)
  // Two independent back panels with a real 60/40 dividing seam.
  for(const [a,b] of [[-.62,.122],[.126,.62]]){
    const w=(b-a)*.5,z=a+w
    pad((u,v,d=0)=>[1.042+.164*u-.015*v**4-.014*sin(PI*v**4)-d,.497+.524*u,z+w*v],
      (u,v)=>[1.144+.147*u,.497+.524*u,z+w*v])
  }
  for(const s of [-1,0,1])head(1.229,1.073,.412*s,s?.223:.199,.123)
}

function dash({cab,panel,box,rod,pad,black,alloy,lcd,blue,ink,red}){
  cab('Dashboard, glove compartment and ventilation ducts',[-.528,.646,-.141])
  panel(pad,[[-.884,.798],[-.894,.913],[-.836,.938],[-.627,.958],[-.552,.953],
    [-.518,.929],[-.511,.862],[-.547,.779],[-.622,.627],[-.774,.625]],
    (x,y,d)=>[x-.043*(d/.67-1)**2,y,d-.67],1.34)
  box(pad,-.947,.927,0,.15,.06,1.35,.024)
  for(const s of sides)box(black,-.938,.958,.303*s,.039,.006,.435)
  box(black,-.55,.743,-.407,.073,.162,.466,.031)
  box(pad,-.52,.737,-.407,.036,.132,.429,.017)
  box(black,-.501,.774,-.388,.018,.019,.095,.008)
  box(alloy,-.49,.776,-.388,.004,.008,.076)
  box(black,-.53,.85,0,.08,.062,1.301,.022)
  box(alloy,-.488,.845,0,.009,.017,1.302,.004)
  for(const z of [-.598,-.084,.084,.598]){
    const w=Math.abs(z)>.4?.101:.127
    box(alloy,-.506,.894,z,.038,.076,w+.009,.013)
    box(black,-.486,.894,z,.021,.068,w,.009)
    for(let i=-2;i<=2;i++)box(pad,-.474,.894+i*.012,z,.011,.006,w-.009)
    box(alloy,-.465,.894,z,.009,.008,.031)
  }
  box(black,-.479,.894,0,.039,.056,.039,.009)
  panel(red,[[-.013,-.008],[.013,-.008],[0,.014]],(u,v)=>[-.458,.895+v,u])
  cab('Seven-inch audio display, manual air conditioning and USB input',[-.063,.923,-.132])
  box(black,-.519,.997,0,.063,.135,.245,.014)
  box(lcd,-.486,.998,0,.005,.087,.155)
  box(blue,-.482,1.032,0,.003,.008,.151)
  for(let i=0;i<5;i++)box(i===2?blue:alloy,-.482,.967,.058-.029*i,.003,.011,.022)
  for(let i=0;i<12;i++)box(blue,-.482,.989+.009*sin(i)**2,.065-.004*i,.003,.009+.018*sin(i)**2,.003)
  for(let i=0;i<3;i++)box(ink,-.482,1.015-.012*i,-.034,.003,.003,.066-i*.01)
  for(const s of sides){
    rod(alloy,[-.492,.959,s*.099],[-.477,.959,s*.099],.014,16)
    rod(black,[-.477,.959,s*.099],[-.474,.959,s*.099],.012,16)
    for(let i=0;i<3;i++)box(alloy,-.486,1.036-i*.021,s*.099,.006,.008,.023)
  }
  box(black,-.525,.751,0,.101,.163,.291,.023)
  for(const z of [-.092,0,.092]){
    rod(alloy,[-.477,.775,z],[-.457,.775,z],.031,24)
    rod(black,[-.458,.775,z],[-.451,.775,z],.027,24)
    box(ink,-.45,.795,z,.004,.009,.003)
    for(let i=-3;i<=3;i++)box(z===0&&i?(i>0?blue:red):alloy,-.473,
      .775+.038*cos(.63*i),z+.038*sin(.63*i),.004,.004,.004)
  }
  for(let i=-2;i<=2;i++)box(pad,-.472,.718,.047*i,.013,.023,.045,.004)
  box(alloy,-.473,.689,.073,.009,.011,.021)
  box(black,-.468,.689,.073,.004,.007,.016)
}

function cluster({cab,box,rod,skin,black,pad,alloy,ink,lcd,red,blue,low}){
  cab('Type A instrument binnacle and five-inch information display',[-.298,1.019,.467])
  box(pad,-.596,.944,driver,.219,.175,.368,.054)
  box(black,-.488,.936,driver,.051,.155,.337,.023)
  box(lcd,-.461,.938,driver,.008,.077,.101)
  box(blue,-.455,.968,driver,.004,.006,.096)
  box(ink,-.455,.917,driver,.004,.003,.071)
  box(alloy,-.455,.944,driver,.003,.031,.016)
  for(const s of sides){
    const z=driver+s*.106
    rod(alloy,[-.465,.943,z],[-.456,.943,z],.053,32)
    rod(black,[-.456,.943,z],[-.452,.943,z],.05,32)
    const at=(t,r,x=-.45)=>[x,.943+r*sin(t),z+r*cos(t)]
    const count=low?16:32
    for(let i=0;i<=count;i++){
      const a=PI*(1.25-i*1.5/count),r=i%(count/8)?.043:.037
      skin(s>0&&i>count*.8?red:ink,[-.022,.022].map(d=>[at(a+d,r),at(a+d,.047)]))
    }
    rod(red,at(0,0),at(PI*(s>0?1.12:1.25),.039),.0015,5)
    rod(pad,at(0,0),at(0,0,-.446),.005,10)
    skin(ink,[.016,.018].map(r=>seq(14,t=>[-.45,.902+r*sin(PI*t),z+r*cos(PI*t)])))
    rod(red,[-.449,.902,z],[-.449,.914,z+s*.006],.0012,4)
    rod(ink,[-.455,.924,driver+s*.038],[-.455,.959,driver+s*.021],.001,4)
  }
}

function wheel({cab,skin,box,rod,panel,black,pad,alloy,low}){
  cab('Flat-bottom steering wheel, cruise controls and tilt column',[-.098,.739,.777])
  const at=(u,v,d=0)=>[-.316-.334*v+d,.865+v,driver+u]
  rod(black,[-.659,.727,driver],at(0,0),.048,16)
  rod(pad,at(0,0,-.131),at(0,0,-.046),.059,20)
  // Sweep one continuous grip around a flattened lower rim.
  skin(black,circle(low?40:64,a=>circle(low?7:12,b=>{
    const r=.168+.018*cos(b)
    return at(r*cos(a),r*Math.max(-.844,sin(a)),.019*sin(b))
  })))
  for(const s of sides){
    rod(black,at(0,.012,-.105),at(s*.163,.043,-.097),.011)
    rod(pad,at(s*.133,.037,-.098),at(s*.18,.047,-.096),.017)
    panel(pad,[[.04,.032],[.166,.019],[.161,-.016],[.073,-.043],[.028,-.142],[.006,-.146],[.019,-.034]],
      (u,v,d)=>at(s*u,v,d-.016),.037)
    rod(alloy,at(s*.061,-.034,.025),at(s*.021,-.133,.025),.006,7)
    box(black,...at(s*.108,.001,.022),.022,.051,.068,.009)
    for(const y of [-.011,.007])for(const u of [.093,.119])
      box(alloy,...at(s*u,y,.036+.334*y),.005,.008,.017)
  }
  box(pad,...at(0,0,.014),.071,.119,.146,.032)
  skin(alloy,[.022,.025].map(r=>circle(24,t=>[-.264,.865+r*sin(t),driver+r*cos(t)])))
  box(black,-.262,.865,driver,.006,.014,.063)
  box(alloy,-.258,.865,driver,.003,.005,.044)
}

function consoleAndPedals({cab,box,rod,panel,skin,black,pad,alloy,ink,blue}){
  cab('Xtronic selector, ignition switch and console bin',[.08,.547,-.202])
  panel(pad,[[-.611,.308],[-.608,.741],[-.488,.706],[-.412,.591],[.237,.591],[.286,.538],[.297,.323]],
    (x,y,d)=>[x,y,d-.118],.236)
  box(black,-.188,.587,0,.509,.035,.209,.013)
  box(alloy,-.286,.607,0,.18,.009,.141,.004)
  box(black,-.286,.612,0,.17,.007,.129,.003)
  skin(black,[[.077,.047,.615],[.064,.041,.639],[.05,.031,.658],[.018,.018,.697]]
    .map(([w,h,y])=>circle(22,t=>[-.293+w*cos(t),y,h*sin(t)-.009])))
  rod(alloy,[-.293,.689,-.009],[-.296,.733,-.009],.017)
  box(black,-.303,.745,-.009,.082,.066,.061,.024)
  box(alloy,-.343,.739,-.009,.015,.025,.047,.007)
  for(let i=0;i<5;i++)box(i===0?blue:ink,-.339+.026*i,.617,.047,.011,.003,.008)
  for(const x of [-.138,-.025]){
    rod(alloy,[x,.602,0],[x,.607,0],.05,24)
    rod(black,[x,.607,0],[x,.609,0],.046,24)
  }
  box(black,.163,.62,0,.246,.099,.222,.031)
  rod(alloy,[-.399,.604,.079],[-.399,.616,.079],.019,18)
  rod(black,[-.399,.616,.079],[-.399,.619,.079],.016,18)
  for(const [name,z,y,h,w] of [['Accelerator',.252,.398,.118,.049],['Brake',.376,.421,.072,.109],
    ['Parking brake',.557,.464,.065,.066]]){
    cab(name+' pedal',[-.186,-.124,z*1.32])
    rod(black,[-.802,.636,z],[-.693,y,z],.011,8)
    box(black,-.686,y,z,.035,h,w,.009)
    for(let i=-2;i<=2;i++)box(pad,-.667,y+i*h*.16,z,.006,.006,w-.009)
  }
}
