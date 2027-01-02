import {builder,material,seq,mix,perimeter} from './bodyKit.js'

// V-spec cabin layout, right-hand drive. The readouts illustrate analogue
// instruments and the period boost display. They are not live telemetry.
// https://supercarnostalgia.com/blog/nissan-r34-skyline-gt-r
// https://www.gtrusablog.com/2023/05/r34-mfd-multi-function-display-self.html
const {cos,sin,PI}=Math
const sides=[-1,1],station=-.345
const arc=(n,f)=>seq(n,t=>f(2*PI*t))

export function r34Cabin({part,profile}){
  const kit=builder(part)
  const c={...kit,section:(name,offset)=>kit.begin(name,offset,'cab'),low:profile?.tier==='Low',
    cloth:material('Graphite woven seat cloth',0x3f454d,.025,.86),
    insert:material('Grey microsuede centre panels',0x6b717a,.024,.83),
    black:material('Anthracite trim',0x191d23,.03,.55),
    soft:material('Moulded charcoal dash pad',0x32363e,.044,.6),
    metal:material('Satin aluminium',0xabb2b6,.56,.365),
    red:material('Scarlet stitching',0xad232a,.035,.62,0x300100),
    dial:material('Ivory legends',0xe6e7db,.022,.46,0x65675b),
    glow:material('Period cyan backlight',0x379cc1,.05,.29,0x14689b)}
  trim(c)
  frontBuckets(c)
  bench(c)
  dashboard(c)
  driver(c)
  consoleAndPedals(c)
  kit.finish()
}

function trim({section,box,rod,panel,skin,black,soft,cloth,metal,insert}){
  section('Carpet, footwells and transmission tunnel',[.034,-.101,.46])
  box(black,.08,.266,0,1.946,.028,1.467,.009)
  box(black,-.854,.51,0,.034,.496,1.431)
  box(black,-.081,.371,0,1.47,.217,.275,.04)
  // The offset ATTESA take-off and front prop shaft sit to the passenger
  // side of the gearbox. Follow the transfer housing into the footwell.
  panel(black,[[-.84,.274],[-.84,.506],[-.476,.506],[-.37,.457],[-.255,.454],[-.223,.314],[-.223,.274]],
    (x,y,d)=>[x,y,.108+d],.121)
  for(const s of sides){
    box(black,.012,.295,.393*s,.589,.049,.533,.009)
    box(black,-.559,.296,.433*s,.575,.042,.438,.012)
    box(cloth,-.545,.32,.436*s,.535,.008,.389)
    if(s<0)for(let k=0;k<7;k++)box(soft,-.584+.017*k,.325,.391*s,.009,.004,.156)
    // Tuck the carpet edge under the scuff plate and wrap it up the rear riser.
    panel(soft,[[-.82,.269],[.788,.269],[.788,.387],[.557,.354],[.337,.303],[-.703,.297],[-.82,.386]],
      (x,y,d)=>[x,y,s*(.619+d)],.057)
    panel(soft,[[.263,.277],[.838,.277],[.838,.411],[.59,.411],[.455,.398],[.32,.382],[.263,.318]],
      (x,y,d)=>[x,y,s*(.147+d)],.478)
    box(cloth,.61,.412,.379*s,.103,.006,.398)
  }
  section('Rear parcel shelf, speaker grilles and seat-belt retractors',[.559,.294,.01])
  box(black,1.319,.86,0,.433,.043,1.235,.017)
  box(black,1.147,.594,0,.045,.518,1.244)
  for(const s of sides){
    const z=.429*s
    rod(soft,[1.356,.88,z],[1.356,.896,z],.083,22)
    for(let i=-5;i<=5;i++)box(black,1.356+i*.013,.897,z,.005,.002,2*Math.sqrt(.077**2-(i*.013)**2))
    section((s<0?'Right':'Left')+' rear quarter trim and armrest',[.386,.096,s*.803])
    panel(soft,[[.526,.307],[.572,.833],[1.185,.855],[1.21,.639],[.943,.559],[.846,.307]],
      (x,y,d)=>[x,y,s*(.698-d-.075*Math.max(0,(x-.772)/.46))],.049)
    // Moulded lower B-pillar return follows the sill weatherstrip.
    panel(black,[[.262,.282],[.388,.333],[.549,.546],[.558,.852],[.633,.85],[.69,.283]],
      (x,y,d)=>[x,y,s*(.643+d)],.063)
    box(cloth,.738,.579,s*.621,.358,.072,.113,.026)
    box(black,.747,.521,s*.661,.368,.11,.07,.025)
    rod(black,[.555,.301,.656*s],[.512,1.117,.58*s],.013,8)
    box(metal,.527,1.094,.586*s,.049,.04,.026,.006)
  }
  const roof=section('Cabin headliner, sun visors and dome lamp',[.053,.976,.037])
  roof.userData.cabinCover='roof'
  skin(insert,seq(14,u=>seq(16,v=>[mix(-.064,.897,u),1.301-.042*(2*u-1)**2-.046*(2*v-1)**2,.99*(v-.5)])))
  for(const s of sides)box(cloth,.039,1.219,.292*s,.143,.021,.29,.009)
  box(soft,.383,1.291,0,.097,.023,.16,.006)
  box(insert,.383,1.274,0,.062,.012,.11,.005)
  rod(black,[-.088,1.267,0],[-.136,1.16,0],.013)
  box(black,-.139,1.156,0,.032,.077,.236,.014)
  box(metal,-.121,1.156,0,.005,.062,.215,.002)
}

// Upholstery uses closed sweeps. The welt seam follows the same contour
// as the bolster rather than a floating line above a rectangular cushion.
function frontBuckets({section,box,skin,panel,rod,cloth,soft,insert,black,red,low}){
  const n=low?8:14
  for(const s of sides){
    const z=s*.361
    section((s<0?'Driver':'Passenger')+' GT-R bucket seat, runners and belt catch',[.055,.331,s*.864])
    for(const k of sides){
      box(black,.015,.314,z+.173*k,.487,.056,.037,.007)
      box(black,.047,.347,z+.173*k,.411,.025,.032,.006)
    }
    box(black,.084,.394,z-.201*s,.046,.115,.047,.011)
    box(red,.084,.452,z-.201*s,.035,.009,.032)
    // Keep the twin sliding rails exposed beneath the tapered cushion pan.
    panel(black,[[-.224,.399],[-.199,.369],[-.143,.348],[.202,.348],[.235,.369],[.244,.401]],
      (x,y,d)=>[x,y,z-.212+d],.424)
    panel(soft,[[-.226,.392],[-.194,.373],[-.125,.359],[.173,.359],[.207,.382],[.221,.46],
      [.202,.478],[.173,.455],[.143,.405],[-.149,.405],[-.209,.411]],
      (x,y,d)=>[x,y,z+s*(.207+d)],.019)
    rod(soft,[.217,.425,z+s*.208],[.217,.425,z+s*.236],.045,18)
    rod(cloth,[.224,.423,z+s*.242],[.224,.423,z+s*.248],.023,14)
    panel(black,[[-.142,.391],[-.131,.378],[-.054,.373],[-.04,.387],[-.062,.394]],
      (x,y,d)=>[x,y,z+s*(.224+d)],.012)
    const cushion=(u,v,d=0)=>[.243-.473*u,.427+.025*u+.056*v**4+d,z+.218*v]
    const seatRows=seq(n,u=>seq(n,v=>cushion(u,2*v-1)))
    skin(insert,seatRows)
    skin(cloth,[perimeter(seatRows),perimeter(seatRows).map(([x,y,w])=>[x,.389,w])])
    const width=t=>.18+.064*sin(PI*t)-.068*t**7
    const back=(u,v,d=0)=>[.215+.219*u-.034*sin(PI*u)-.094*(v**4)*(1-u*.55)+d,.433+.621*u,z+v*width(u)]
    const front=seq(n,u=>seq(n,v=>back(u,2*v-1)))
    const shell=seq(n,u=>seq(n,v=>back(u,2*v-1,.093-.022*u)))
    skin(insert,front)
    skin(black,shell)
    skin(cloth,[perimeter(front),perimeter(shell)])
    for(const k of sides){
      skin(cloth,seq(n,u=>seq(7,v=>back(u,k*(.624+.376*v),-.003-.042*sin(v*PI)))))
      skin(cloth,seq(n,u=>seq(7,v=>cushion(u,k*(.63+.37*v),.003+.047*sin(v*PI)))))
      skin(red,[.615,.629].map(f=>seq(n,u=>back(u,k*f,-.004))))
      skin(red,[.621,.634].map(f=>seq(n,u=>cushion(u,k*f,.004))))
      box(cloth,.448,1.055,z+.087*k,.091,.117,.063,.022)
      box(black,.448,1.052,z+.058*k,.082,.064,.013,.005)
      for(const t of [.15,.34,.53,.72])skin(cloth,[t,t+.007].map(u=>seq(5,v=>back(u,k*.613*v,-.003))))
    }
    box(cloth,.468,1.14,z,.128,.116,.238,.041)
    box(insert,.406,1.14,z,.014,.073,.172,.006)
    rod(black,[.224,.423,z+s*.204],[.224,.423,z+s*.245],.034,14)
  }
}

function bench({section,box,skin,cloth,insert,black,red}){
  section('Two-place rear seat and centre bolster',[.476,.507,.067])
  box(cloth,.881,.457,0,.424,.154,1.134,.046)
  box(cloth,1.081,.726,0,.12,.476,1.077,.037)
  box(black,.922,.537,0,.311,.085,.171,.031)
  for(const s of sides){
    const z=.311*s
    skin(insert,seq(8,u=>seq(12,v=>[.679+.38*u,.538+.04*(2*v-1)**4,z+.424*(v-.5)])))
    skin(insert,seq(10,u=>seq(12,v=>[.973+.057*u-.05*(2*v-1)**4,.535+.427*u,z+.422*(v-.5)])))
    for(const k of sides){
      box(cloth,.882,.561,z+.207*k,.379,.076,.058,.025)
      box(cloth,.986,.749,z+.201*k,.095,.444,.081,.032)
    }
    box(cloth,1.076,.998,z,.151,.148,.245,.049)
    box(black,.927,.576,.123*s,.059,.067,.035,.008)
    box(red,.927,.608,.123*s,.037,.012,.022)
  }
}

// Small vector legends stay legible in the seated camera without separate
// textures, canvas dependencies, fonts or per-letter scene nodes.
const glyph={
  '0':'75557','1':'26227','2':'71747','3':'71717','4':'55711','5':'74717','6':'74757','7':'71111','8':'75757','9':'75717',
  B:'65656',O:'75557',S:'74717',T:'72222',G:'74357',R:'65655',X:'55255',K:'55655',M:'57555',H:'55755','-':'00700'
}
function legend(box,mat,text,x,y,z,p){
  for(let i=0;i<text.length;i++){
    const code=glyph[text[i]]
    if(!code)continue
    for(let r=0;r<5;r++)for(let k=0;k<3;k++)if(Number(code[r])&(4>>k))
      box(mat,x,y+(2-r)*p,z-((i-(text.length-1)/2)*4+k-1)*p,.0007,p*1.07,p*1.07)
  }
}

function dashboard({section,skin,box,rod,black,soft,metal,glow,dial,red,low}){
  section('Dashboard, defroster vents and glove box',[-.451,.38,.108])
  const sweep=[[-.884,.795],[-.817,.83],[-.67,.851],[-.568,.836],[-.523,.786],[-.544,.721],[-.587,.558],[-.831,.546],[-.884,.795]]
  skin(soft,sweep.map(([x,y])=>seq(22,t=>[x+.09*(2*t-1)**4,y-.031*(2*t-1)**2,.718*(2*t-1)])))
  for(const s of sides){
    box(black,-.782,.838,.267*s,.04,.011,.403,.004)
    const z=.612*s
    box(black,-.442,.745,z,.074,.077,.108,.016)
    for(let i=-2;i<=2;i++)box(soft,-.401,.745+i*.011,z,.009,.005,.092)
  }
  box(black,-.499,.659,.356,.075,.183,.374,.021)
  box(soft,-.456,.656,.357,.023,.154,.356,.01)
  box(black,-.442,.715,.355,.01,.022,.095,.004)

  section('Analogue instruments, tachometer and speedometer',[-.217,.526,-.363])
  const z=station
  box(black,-.489,.802,z,.067,.14,.36,.024)
  skin(soft,seq(4,u=>seq(25,v=>[-.671+.25*u,.797+(.067+.058*u)*sin(v*PI),z+.197*cos(v*PI)])))
  for(const [offset,r,marks,max] of [[-.139,.028,5,0],[-.054,.055,10,10],[.059,.052,9,180],[.139,.026,5,0]]){
    const y=.81,u=z+offset
    rod(metal,[-.464,y,u],[-.451,y,u],r,low?20:32)
    rod(black,[-.451,y,u],[-.449,y,u],r-.002,low?20:32)
    const polar=(f,d,x)=>[x,y+d*r*sin(f),u+d*r*cos(f)]
    const angle=t=>-.69+t*(PI+1.38)
    for(let j=0;j<=marks*4;j++){
      const t=j/(marks*4),a=angle(t),color=max===10&&t>=.8?red:dial
      rod(color,polar(a,j%4?.88:.8,-.447),polar(a,.952,-.447),j%4?.00041:.00089,4)
      if(max&&j%4===0){
        const [,Y,Z]=polar(a,.681,-.446)
        legend(box,color,String(Math.round(t*max)),-.446,Y,Z,max===10?.00153:.0012)
      }
    }
    const a=angle(max===10?.094:max===180?0:.502)
    rod(red,polar(a,-.17,-.444),polar(a,.807,-.444),.00139,6)
    rod(soft,[-.448,y,u],[-.442,y,u],.005,10)
  }

  section('GT-R multifunction display and centre controls',[-.18,.498,.254])
  box(soft,-.634,.868,0,.207,.139,.213,.027)
  box(black,-.523,.877,0,.038,.106,.189,.014)
  box(black,-.501,.877,.01,.011,.084,.148,.004)
  for(const k of sides)box(glow,-.494,.877+.037*k,.01,.002,.0015,.137)
  legend(box,dial,'BOOST',-.494,.901,.048,.0021)
  for(let i=0;i<22;i++)box(i>17?red:i<9?glow:soft,-.494,.875,.068-i*.0056,.002,.019,.0039)
  for(let i=0;i<6;i++){
    box(dial,-.494,.859,.068-i*.0235,.001,.005,.001)
    box(i===1?red:metal,-.501,.914-i*.0145,-.074,.006,.007,.012)
  }
  box(soft,-.526,.651,0,.129,.36,.283,.028)
  for(const k of sides){
    box(black,-.458,.764,k*.062,.022,.061,.107,.008)
    for(let i=-2;i<=2;i++)box(soft,-.446,.764+i*.009,k*.062,.007,.004,.096)
  }
  box(black,-.455,.684,0,.031,.076,.243,.005)
  legend(box,glow,'22',-.436,.697,0,.0037)
  for(const s of sides){
    rod(soft,[-.446,.684,.089*s],[-.428,.684,.089*s],.024,16)
    box(dial,-.426,.699,.089*s,.002,.01,.002)
  }
  box(black,-.454,.595,0,.035,.091,.23,.006)
  box(metal,-.435,.615,0,.003,.004,.194)
  for(let i=-3;i<=3;i++)box(soft,-.432,.57,.027*i,.012,.014,.022,.003)
  box(red,-.436,.717,0,.012,.013,.021)
}

function driver({section,box,rod,skin,panel,black,soft,metal,red,low}){
  section('Three-spoke GT-R steering wheel and column',[-.192,.313,-.633])
  const at=(u,v,d=0)=>[-.329-.276*v+d,.714+v,station+u]
  rod(metal,[-.918,.463,station],[-.554,.651,station],.019)
  rod(black,[-.554,.651,station],at(0,0),.044,18)
  const ring=(R,r,d)=>arc(low?34:56,a=>arc(low?6:10,t=>{
    const radius=R+r*cos(t)
    return at(radius*cos(a),radius*sin(a),d+r*sin(t))
  }))
  skin(black,ring(.166,.018,0))
  skin(red,ring(.152,.002,.012))
  for(const k of sides){
    rod(soft,at(.033*k,.015,-.1),at(.192*k,.054,-.101),.008)
    rod(black,at(.156*k,.049,-.101),at(.214*k,.062,-.101),.015)
    panel(black,[[.04,.036],[.152,.034],[.16,-.004],[.084,-.041],[.052,-.043]],(u,v,d)=>at(k*u,v,d-.019),.043)
    rod(soft,at(.086*k,-.013,.025),at(.132*k,.006,.025),.006)
  }
  panel(black,[[-.042,-.036],[-.029,-.159],[.029,-.159],[.042,-.036]],(u,v,d)=>at(u,v,d-.019),.042)
  rod(black,at(0,0,-.022),at(0,0,.039),.073,30)
  rod(soft,at(0,0,.038),at(0,0,.044),.058,28)
  legend(box,metal,'GT',-.281,.723,station,.0041)
  legend(box,red,'R',-.279,.702,station,.0048)
}

function consoleAndPedals({section,box,rod,skin,black,soft,metal,red}){
  section('Six-speed manual selector, handbrake and centre console',[.034,.398,.183])
  box(soft,.053,.459,0,1.005,.144,.251,.027)
  box(black,.036,.526,0,.761,.029,.209,.012)
  box(soft,.318,.571,0,.312,.107,.217,.03)
  const x=-.172,z=.017
  skin(black,[1,.86,.61,.39,.25].map((r,i)=>arc(20,a=>[x+r*.096*cos(a),.542+i*.021+.004*sin(6*a),z+r*.081*sin(a)])))
  rod(metal,[x,.612,z],[x,.668,z],.013)
  rod(red,[x,.646,z],[x,.652,z],.022,14)
  box(black,x,.679,z,.069,.071,.062,.024)
  for(let i=-1;i<=1;i++)rod(metal,[x-.013,.715,z+i*.013],[x+.013,.715,z+i*.013],.0013,5)
  rod(metal,[x,.715,z-.013],[x,.715,z+.013],.0013,5)
  rod(soft,[.174,.548,-.082],[.078,.582,-.082],.015)
  rod(black,[.078,.582,-.082],[-.078,.626,-.082],.019)
  rod(metal,[-.078,.626,-.082],[-.092,.63,-.082],.01)
  for(const [name,dz] of [['Clutch',.116],['Brake',0],['Accelerator',-.114]]){
    const gas=dz<0,z=station+dz,y=gas?.387:.412
    section(name+' pedal',[-.213,-.126,z*1.45])
    rod(metal,[-.804,.582,z],[-.706,y,z],.011,9)
    box(black,-.694,y,z,.028,gas?.121:.069,gas?.041:.062,.007)
    for(let i=-2;i<=2;i++)box(soft,-.678,y+i*(gas?.021:.011),z,.005,.005,gas?.034:.052)
  }
}
