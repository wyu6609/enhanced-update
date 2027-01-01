import {rearConsole} from './f90RearConsole.js'
import {material,mix,seq} from './bodyKit.js'

const sides=[-1,1]

// Cockpit, doors and seats use one shared reference frame. +Z is the US driver.
export function interior(c){
  rearConsole(c,'x6')
  const light=material('Ambient ribbon',0xd1e4ff,.2,.21,0x40729e)
  const blue=material('BMW blue',0x157ecd,.2,.22,0x072454)
  const digits=material('Display white',0xeefbff,.11,.19,0xb2d1ff)
  const fire=material('Rev counter red',0xdc2339,.15,.26,0x911020)
  const ui={light,blue,digits,fire}
  c.part('Lower firewall and cargo privacy blind',[.525,.336,0])
  const floor=c.config.floor
  c.box(c.trim,c.base+.039,(c.y+floor)/2,0,.032,c.y-floor,1.642)
  c.box(c.trim,(c.last+c.rx)/2,c.boot+.215,0,c.rx-c.last,.027,1.62,.009)
  for(const s of sides)c.box(c.trim,c.base+.247,floor+.176,s*.799,.431,.341,.055,.024)
  dashboard(c,ui)
  driver(c,ui)
  consoleTrim(c,ui)
  for(const s of sides)seat(c,s,false)
  for(const s of [-1,0,1])seat(c,s,true)
}

function dashboard(c,{light,blue,digits,fire}){
  const {dash,y,w,track,box,skin,part,strip,oval,patch,line,black,rubber,trim,gun,satin,
    screen,rod,accent}=c
  part('Instrument panel, air outlets and climate controls',[-.344,.55,0])
  const surface=(v,h,depth=0)=>[dash+.122*v*v+depth,y+h-.018*v*v,v*(w-.157)]
  const across=(d,h)=>seq(32,t=>surface(2*t-1,h,d))
  skin(trim,[[-.205,-.29],[-.201,0],[-.133,.021],[.088,.017],[.152,-.031],
    [.161,-.076],[.161,-.148],[.11,-.277],[-.205,-.29]].map(([d,h])=>across(d,h)))
  skin(black,[across(.166,-.08),across(.165,-.143)])
  strip(satin,across(.166,-.148),.006)
  strip(light,across(.167,-.145),.0023)
  strip(accent,across(.115,-.003),.0015)
  const face=(v,h,d=0)=>surface(v,h,.17+d)
  const centre=[[-.227,-.144],[-.258,-.114],[-.207,-.073],[.207,-.073],
    [.258,-.114],[.227,-.144],[-.227,-.144]]
  line(satin,face,centre,.004,.006)
  for(const u of [-.895,-.123,.123,.895]){
    if(Math.abs(u)>.5)oval(satin,face,u,-.111,.086,.028,.003,.45)
    for(let i=-1;i<=1;i++)line(gun,face,[[u-.074,-.111+.011*i],[u+.074,-.111+.011*i]],0,.0024)
    line(satin,face,[[u-.016,-.111],[u+.016,-.111]],.005,.006)
  }
  box(black,dash+.174,y-.111,0,.017,.048,.064,.005)
  line(fire,face,[[-.009,-.106],[0,-.093],[.009,-.106],[-.009,-.106]],.015,.0015)
  for(const s of sides)line(digits,face,[[s*.009,-.122],[s*.022,-.122]],.015,.001)
  box(black,dash+.159,y-.159,0,.035,.022,.294,.006)
  for(let i=-4;i<=4;i++)box(satin,dash+.176,y-.159,i*.032,.022,.012,.029,.002)
  box(black,dash+.156,y-.196,0,.044,.034,.272,.009)
  for(let i=-3;i<=3;i++)box(gun,dash+.181,y-.196,i*.028,.009,.011,.024,.002)
  for(const s of sides)rod(satin,[dash+.178,y-.196,.117*s],[dash+.19,y-.196,.117*s],.012,16)

  // Pre-LCI Live Cockpit has a hooded cluster and a separate 12.3-inch
  // control display. The instrument hood returns into the dash at both ends.
  part('Digital instrument cluster and binnacle',[-.21,.799,.451])
  const cluster=(u,v,d=0)=>[dash+.226-.16*v+d,y-.073+v,track+u]
  const rectangle=(zMin,zMax,low,high)=>[[zMin,low],[zMax,low],[zMax,high],[zMin,high]]
  const brow=[[-.184,.012],[-.176,.097],[-.147,.154],[-.116,.177],
    [.116,.177],[.147,.154],[.176,.097],[.184,.012]]
  const hood=(v,d)=>brow.map(([a,b])=>cluster(a,b+v,d))
  skin(trim,[hood(0,-.185),hood(.011,-.062),hood(.008,.019),hood(0,.026)])
  skin(black,[hood(0,.026),hood(-.007,.022),hood(-.011,-.072)])
  skin(trim,[hood(0,-.185),hood(-.011,-.072)])
  patch(trim,cluster,[...brow,[.18,-.009],[-.18,-.009]],-.086,.015)
  patch(black,cluster,rectangle(-.159,.159,.004,.159),-.006,.089)
  patch(screen,cluster,rectangle(-.142,.142,.019,.148),-.002,0)
  for(const s of sides){
    const z=s*.109
    strip(s>0?blue:fire,[[z*.73,.025],[z,.038],[z*1.24,.081],[z,.133],[z*.73,.142]]
      .map(([u,v])=>cluster(u,v)),.0035)
    for(let i=0;i<8;i++){
      const v=.044+i*.011
      const z=s*(.121-.59*Math.abs(v-.081))
      strip(digits,[cluster(z,v),cluster(z-.007*s,v)],.0011)
    }
    strip(light,[cluster(s*.038,.036),cluster(s*.011,.106)],.0016)
  }
  oval(digits,(u,v)=>cluster(u,v),.069,.091,.009,.016,.0025,.63)
  part('iDrive 7 centre display and navigation',[-.172,1.082,-.066])
  const glass=(u,v,d=0)=>[dash+.196-.18*v-.072*u+d,y-.071+v,u]
  const bezel=[[-.173,.001],[-.148,.151],[.154,.151],[.168,.001]]
  patch(black,glass,bezel,.01,.052)
  patch(trim,glass,bezel,-.042,0)
  line(satin,glass,[...bezel,bezel[0]],.011,.0025)
  patch(screen,glass,rectangle(-.14,.144,.011,.14),.012,0)
  const card=material('Navigation map',0x548283,.11,.38,0x103130)
  patch(card,glass,rectangle(-.002,.132,.018,.132),.014,0)
  line(light,glass,[[.125,.027],[.092,.064],[.067,.06],[.032,.124],[.006,.126]],.016,.002)
  line(satin,glass,[[.126,.11],[.104,.081],[.014,.101],[.002,.078]],.016,.0015)
  line(blue,glass,[[.112,.025],[.079,.055],[.07,.088],[.031,.124]],.019,.003)
  for(let i=0;i<4;i++)line(i===0?digits:light,glass,[[-.124,.121-.021*i],[-.025,.121-.021*i]],.015,.002)
  for(let i=0;i<5;i++)line(i===3?blue:digits,glass,[[.136,.032+i*.021],[.142,.032+i*.021]],.016,.002)

  part('Head-up display projector and speed indication',[-.57,.724,.378])
  box(rubber,dash-.064,y+.025,track,.115,.03,.244,.013)
  box(black,dash-.064,y+.042,track,.078,.009,.197,.004)
  // Indicative virtual image tilted with the glass, just inside the screen.
  const hud=(u,v)=>[dash+.088+1.297*v,y+.191+v,track+u]
  oval(light,hud,.004,0,.009,.015,.0019,.61)
  strip(light,[hud(-.05,-.009),hud(-.041,.009),hud(-.032,-.009)],.002)
  for(let i=0;i<3;i++)strip(light,[hud(.03,.007*i-.013),hud(.047,.007*i-.013)],.001)
}

function driver(c,{blue,fire}){
  const {part,dash,y,track,base,config:{floor},box,strip,skin,rod,black,trim,rubber,satin,gun,paint}=c
  part('M leather steering wheel and column',[-.063,.296,.812])
  const point=(u,v,d=0)=>[dash+.401-.31*v+d,y-.065+v,track+u]
  const arc=(r,a,b,n)=>seq(n,t=>point(Math.cos(mix(a,b,t))*r,Math.sin(mix(a,b,t))*r))
  const joint=[base-.106,floor+.173,.271]
  const upper=[dash+.008,y-.184,track]
  rod(gun,joint,upper,.016)
  rod(satin,[base-.02,floor+.253,.312],upper,.021)
  rod(gun,upper,point(0,0),.033,14)
  rod(trim,point(0,0,-.316),point(0,0),.043,14)
  rod(satin,upper,[upper[0]+.024,upper[1]+.007,track],.04,14)
  strip(black,arc(.177,0,Math.PI*2,42),.019,10)
  strip(blue,arc(.159,.21,1.44,10),.0016)
  strip(fire,arc(.159,1.7,2.95,10),.0016)
  for(const s of sides){
    const f=(u,v,d=0)=>point(s*u,v,d)
    strip(satin,[f(.035,.017),f(.144,.038),f(.167,.016),f(.147,-.034),f(.02,-.048)],.009)
    box(black,...f(.103,-.002),.025,.061,.087,.016)
    for(let i=0;i<3;i++)strip(gun,[f(.089,-.018+i*.015,.015),f(.125,-.018+i*.015,.015)],.004)
    strip(satin,[f(.036,-.048),f(.024,-.17)],.008)
    strip(gun,[f(.112,-.046,-.043),f(.119,.079,-.043)],.013)
    box(fire,...f(.095,.039),.028,.024,.029,.006)
    strip(satin,[f(.087,.04,.015),f(.103,.04,.015)],.0018)
  }
  strip(trim,[point(0,-.041),point(0,-.166)],.02)
  rod(trim,point(0,0,-.024),point(0,0,.028),.071,28)
  rod(satin,point(0,0,.028),point(0,0,.031),.026,20)
  rod(black,point(0,0,.031),point(0,0,.033),.023,20)
  for(let i=0;i<4;i++){
    skin(i%2?blue:paint,[0,.016].map(r=>seq(6,t=>{
      const a=(i+t)*Math.PI/2
      return point(r*Math.cos(a),r*Math.sin(a),.034+.31*r*Math.sin(a))
    })))
  }
  for(const [label,z,width,height] of [['Accelerator',track-.126,.056,.143],['Brake',track-.015,.117,.08]]){
    part(label+' pedal',[-.138,-.158,z+.195])
    const x=base+.245,h=floor+.141
    strip(gun,[[base+.069,floor+.344,z],[x-.062,h+.084,z],[x,h,z]],.012)
    box(satin,x,h,z,.027,height,width,.01)
    for(let i=0;i<5;i++)box(rubber,x+.017,h+height*(i-2)*.17,z,.008,.009,width-.012)
  }
}

function consoleTrim(c,{fire,digits}){
  const {part,frontX,dash,config:{floor},rod,box,trim,black,satin,leather,strip,gun}=c
  part('Centre console, iDrive controller and start button',[.168,.309,0])
  const x=frontX-.235,y=floor+.294
  box(trim,(dash+.26)/2,y-.143,0,.26-dash,.285,.257,.039)
  box(black,x,y,0,.389,.035,.234,.013)
  for(const s of sides)strip(satin,[[dash+.146,y+.168,s*.117],[x-.183,y+.017,s*.114],
    [x+.195,y+.019,s*.113]],.007)
  rod(satin,[x+.079,y+.019,-.042],[x+.079,y+.055,-.042],.041,26)
  rod(black,[x+.079,y+.054,-.042],[x+.079,y+.063,-.042],.038,26)
  rod(satin,[x-.082,y+.014,.082],[x-.082,y+.025,.082],.018,20)
  rod(fire,[x-.082,y+.025,.082],[x-.082,y+.028,.082],.015,20)
  for(const z of [-.084,-.044,-.004])box(gun,x+.012,y+.022,z,.036,.013,.035,.003)
  for(let i=0;i<3;i++)box(gun,x-.028+.057*i,y+.02,.085,.049,.009,.023)
  box(leather,frontX+.199,y+.028,0,.426,.106,.272,.043)
  strip(trim,[[frontX,y+.08,0],[frontX+.398,y+.08,0]],.002)
  part('M Steptronic selector and Drivelogic switch',[.095,.527,.067])
  box(gun,x-.018,y+.024,.035,.112,.019,.066,.009)
  box(black,x-.018,y+.036,.035,.098,.012,.057,.005)
  box(trim,x-.022,y+.055,.035,.071,.033,.048,.011)
  rod(satin,[x-.026,y+.038,.035],[x+.001,y+.119,.035],.016,16)
  box(trim,x+.002,y+.127,.035,.065,.072,.054,.018)
  box(black,x+.033,y+.131,.035,.009,.046,.036,.004)
  for(const s of sides)strip(fire,[[x-.021,y+.067,.035+s*.016],
    [x+.024,y+.104,.035+s*.023],[x+.022,y+.152,.035+s*.021]],.0019)
  for(let i=-1;i<=1;i++)box(digits,x+.038,y+.13+i*.011,.035,.0016,.003,.01,.0004)
  box(gun,x+.007,y+.163,.035,.021,.006,.026,.002)
}

function seat(c,s,rear){
  const {part,frontX,rearX,track,config:{floor},top,detail,skin,box,strip,rod,
    trim,black,gun,satin,leather,insert,accent,red}=c
  const x=rear?rearX:frontX,z=s*(rear ? .493 : track)
  const h=floor+(rear ? .282 : .235)
  const headY=Math.min(top(x+.211),top(x+.38))-(s ? .096 : .12)
  const height=headY-.198-h
  const half=rear ? .242 : .265
  const label=rear?(s? s>0?'Left rear':'Right rear':'Rear middle'):(s>0?'Driver':'Passenger')
  part(label+' seat',[rear ? .464 : -.098,.427,s*(rear ? .755 : .823)])
  box(trim,x-.038,h-.093,z,.44,.144,half*1.84,.047)
  box(leather,x-.066,h-.036,z,.514,.109,half*2,.048)
  const uGrid=[-1,-.934,-.835,-.77,-.69,-.57,-.29,0,.29,.57,.69,.77,.835,.934,1]
  const face=(u,v,d=0)=>{
    const bolster=.067*Math.exp(-(((Math.abs(u)-.822)/.158)**2))*(.78+.22*Math.sin(v*Math.PI))
    return [x+.107+.156*v-.035*Math.sin(v*Math.PI)-bolster-d,
      h+height*v,z+u*half*(.984-.15*v**4)]
  }
  const cushion=(u,v)=>[x+.151-v*.485,h+.032*v+.035*u**4,z+u*half*.977]
  const back=seq(15,v=>uGrid.map(u=>face(u,v)))
  const shell=back.map(row=>row.map(([x,y,z])=>[x+.116,y,z]))
  skin(leather,back)
  skin(trim,shell)
  skin(leather,[back.at(-1),shell.at(-1)])
  for(const i of [0,uGrid.length-1])skin(leather,[back.map(r=>r[i]),shell.map(r=>r[i])])
  skin(insert,seq(7,v=>uGrid.map(u=>cushion(u,v))))
  skin(insert,seq(14,v=>[-.604,0,.604].map(u=>face(u,v*.925+.033,.004))))
  for(const edge of sides){
    strip(accent,seq(14,v=>face(edge*.65,v,.002)),.002)
    strip(leather,seq(8,v=>cushion(edge*.623,v)),.005)
    const p=face(.337*edge,1)
    rod(satin,[p[0]+.042,p[1],p[2]],[p[0]+.042,headY-.09,p[2]],.008)
    if(!rear)box(gun,x-.051,floor+.046,z+edge*.168,.51,.062,.034,.008)
  }
  // Clip each stitch to the leather centre panel. Skip micro-stitching on Low.
  if(detail>1){
    for(const slope of sides){
      for(let i=-4;i<=10;i++){
        const start=.12*i
        const lo=Math.max(.048,start-.3),hi=Math.min(.94,start+.3)
        if(lo<hi)strip(leather,seq(5,t=>{
          const v=mix(lo,hi,t)
          return face(slope*2*(v-start),v,.009)
        }),.0016,4)
      }
    }
  }
  box(leather,x+.291,headY-.08,z,.143,.169,half*1.19,.047)
  box(black,x+.09,h+.042,z-half*s,.052,.112,.042,.012)
  box(red,x+.09,h+.101,z-half*s,.043,.012,.033,.003)
}
