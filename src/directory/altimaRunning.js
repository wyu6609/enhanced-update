import {Shape,Path,ExtrudeGeometry} from 'three'
import {circle,mountingFace,rot,radial,X,Y,Z} from '../cars/castings.js'

// US 2024 S, 2.5 FWD. Factory struts and rear independent links are
// supplied by performanceChassis. Coordinates are metres in the hub frame.
// https://usa.nissannews.com/en-US/releases/2024-nissan-altima-press-kit
// https://parts.nissanusa.com/v-2024-nissan-altima--s--2-5l-l4-gas/brakes--parking-brake
const steel=0x969da4,iron=0x585e63,alloy=0xb8bfc4,black=0x121518
const rubber=0x27292d,bright=0xe3e6eb,both=[-1,1],origin=[0,0,0]
const {cos,sin,PI}=Math

export function altimaRunning(config){
  const {running,design}=config
  Object.assign(running,{
    rim:16,rimWidth:7,width:.215,lugs:5,lugRadius:.05715,wheelOffset:.037,
    finish:0x262a31,edge:0x33373d,cap:0xbec2c7,
    rotor:11.65*.0127,rotorThickness:1.02*.0254,
    rotorRear:11.50*.0127,rotorRearThickness:.35*.0254,
    tips:2,tip:[2.407,.286,.489],tipRadius:.043,
    ventedRear:false,pistons:1,pistonsRear:1,frontSuspension:'strut',rearSuspension:'multi',
  })
  Object.assign(design,{wheel:wheelCover,brakes:discBrakes,stabilizer,cradle,silencer})
  return config
}

// Nissan 40315-9HF0A. Open swept windows, five dark inset blades and
// recessed nut pockets over the pierced stamped steel wheel.
function wheelCover({wheel,B,lip,hub,low}){
  const rim=B-.006,grey=0xc2c6ca
  const extrude=(shape,z,depth,color,bevel=0)=>{
    const geo=new ExtrudeGeometry(shape,{depth,bevelEnabled:!!bevel,bevelSegments:1,
      bevelThickness:bevel,bevelSize:bevel,curveSegments:low?4:7})
    wheel.put(geo,color,[0,0,z])
  }
  const blank=(outer,bore)=>{
    const shape=new Shape()
    circle(low?40:64,(a,i)=>shape[i?'lineTo':'moveTo'](outer*cos(a),outer*sin(a)))
    shape.closePath()
    const hole=new Path()
    hole.absarc(0,0,bore,0,2*PI,true)
    shape.holes.push(hole)
    return shape
  }
  const polygon=(path,angle,points)=>{
    for(const [i,[r,t]] of points.entries())path[i?'lineTo':'moveTo'](r*cos(angle+t),r*sin(angle+t))
    path.closePath()
    return path
  }
  const blanking=blank(rim,.075)
  circle(15,a=>{
    blanking.holes.push(polygon(new Path(),a,[[.102,-.068],[.103,.071],[.124,.109],
      [.161,.105],[.174,.066],[.174,-.066],[.16,-.106],[.121,-.109]]))
  })
  extrude(blanking,.065,.005,black)
  wheel.lathe(black,origin,Z,[[.18,.065],[.186,.048],[B-.011,.038],[B-.011,.059],[.19,.07]],48)
  const face=blank(rim,.034)
  circle(5,a=>{
    const hole=new Path()
    hole.absarc(.05715*cos(a),.05715*sin(a),.0175,0,2*PI,true)
    face.holes.push(hole)
    const blade=a+.627
    const inset=polygon(new Shape(),blade,[[.067,-.161],[.145,-.135],[rim,-.051],
      [rim,.254],[.185,.313],[.135,.297],[.079,.101]])
    inset.holes.push(polygon(new Path(),blade,[[.084,-.072],[.135,.121],[.122,-.055]]))
    face.holes.push(polygon(new Path(),blade,[[.081,-.098],[.141,.15],[.127,-.081]]))
    extrude(inset,lip+.004,.003,0x1b1d21,.0007)
    wheel.bar(iron,radial(.13,blade-.103,lip+.008),radial(.188,blade-.031,lip+.008),.0015,.0015)
    // Negative spaces between the bright turbine faces expose the steel dish.
    face.holes.push(polygon(new Path(),a,[[.081,-.117],[.092,.104],[.149,.221],
      [.175,.215],[.181,.166],[.181,-.107],[.168,-.135],[.105,-.157]]))
    const lug=radial(.05715,a,lip+.001)
    wheel.lathe(steel,lug,Z,[[.013,-.014],[.018,.003],[.0195,.003],[.015,-.013]],12)
    wheel.disk(bright,radial(.05715,a,hub+.031),Z,.0105,.013,6)
  })
  extrude(face,lip-.003,.005,grey,.001)
  wheel.lathe(grey,origin,Z,[[.187,.069],[rim,.073],[B+.001,lip],[B,lip+.002],[rim-.003,lip+.002]],60)
  wheel.disk(steel,[0,0,lip],Z,.034,.008,32)
  wheel.disk(iron,[0,0,lip+.004],Z,.025,.002,32)
  wheel.lathe(bright,origin,Z,[[.019,lip+.006],[.022,lip+.006]],32)
  wheel.box(bright,[0,0,lip+.006],[.05,.011,.003],.001)
  const glyph={N:'00064046',I:'2026',S:'46160504133342413000',A:'002640'}
  for(const [i,c] of [...'NISSAN'].entries()){
    const pen=(x,y)=>[(x+i*6-17)*.00112,(y-3)*.00112,lip+.008]
    const stroke=glyph[c]
    for(let k=2;k<stroke.length;k+=2)wheel.bar(black,pen(+stroke[k-2],+stroke[k-1]),pen(+stroke[k],+stroke[k+1]),.001,.0005)
    if(c==='A')wheel.bar(black,pen(1,2),pen(3,2),.001,.0005)
  }
}

function discBrakes({item,running:r,low},{front,x,z,radius:y,brake:R,sign:d},s,label){
  const hub=[x,y,s*z],axis=[0,0,s],pivot={pivot:hub,dir:Z}
  const p=(u,v,w)=>[x+u,y+v,s*(z+w)]
  const half=(front?r.rotorThickness:r.rotorRearThickness)/2
  const hat=front?.082:.091,n=low?36:56
  const disc=item(label+(front?'ventilated rotor':'solid rotor'),'brakes',[d*.176,.013,s*.794],pivot)
  disc.put(mountingFace(hat,.0331,5,.05715,.009,low),iron,p(0,0,.028),rot(Y,s<0?PI:0))
  disc.lathe(iron,hub,axis,[[hat-.006,.031],[hat-.006,-.012],[hat,-.012],[hat,.03],[hat-.004,.037]],n)
  const plate=(lo,hi)=>disc.lathe(alloy,hub,axis,[[hat-.001,lo],[R-.001,lo],[R,lo+.001],
    [R,hi-.001],[R-.001,hi],[hat-.001,hi],[hat-.001,lo]],n)
  if(front){
    plate(-half,-.005)
    plate(.005,half)
    circle(low?20:32,a=>{
      const m=(hat+R)/2
      disc.box(iron,p(m*cos(a),m*sin(a),0),[R-hat-.003,.004,.01],0,rot(Z,a+.09))
    })
  }else{
    plate(-half,half)
    const shoe=item(label+'parking brake shoes, return springs and cable','brakes',[.264,-.15,s*.346])
    for(const k of both){
      const arc=q=>p(k*.079*cos(q),.079*sin(q),.008)
      for(let i=-5;i<=5;i++){
        const a=i*.205
        shoe.box(iron,arc(a),[.01,.016,.019],0,rot(Z,k*a))
        shoe.box(0x5e5147,p(k*.083*cos(a),.083*sin(a),.008),[.003,.016,.022],0,rot(Z,k*a))
      }
      shoe.rod(steel,p(-.038,k*.069,.008),p(.038,k*.069,.008),.002)
      for(let i=-5;i<=5;i++)shoe.disk(black,p(i*.005,k*.069,.008),X,.004,.003,7)
    }
    shoe.path(black,[p(-.04,-.068,.008),p(-.045,-.078,-.071),p(-.205,-.084,-.204),
      p(-.482,-.081,-.408),p(-.754,-.087,-.726)],.004,12,6)
  }
  disc.lathe(steel,hub,axis,[[R-.001,half+.0002],[R-.004,half+.0002]],n)
  disc.lathe(steel,hub,axis,[[hat+.006,half+.0002],[hat+.002,half+.0002]],n)
  const flange=item(label+'hub flange and wheel studs','suspension',[d*.085,-.061,.526*s],pivot)
  flange.disk(iron,p(0,0,-.027),Z,.059,.087,22)
  flange.disk(steel,p(0,0,.022),Z,.068,.012,26)
  flange.disk(iron,p(0,0,.036),Z,.0328,.025,24)
  flange.disk(steel,p(0,0,.051),Z,.017,.014,6)
  circle(5,a=>flange.disk(steel,p(s*.05715*cos(a),.05715*sin(a),.048),Z,.006,.078,8))

  // Floating carrier with two slide pins, inboard piston and outboard fingers.
  const cal=item(label+'1-piston brake caliper','brakes',[-d*.282,.171,s*.598])
  const pads=item(label+'brake pads and backing plates','brakes',[-d*.211,-.114,s*.663])
  pads.userData.padCentre=hub[2]
  const dir=front?1:-1,centre=R-(front?.028:.023)
  const at=(v,w,t=centre)=>p(dir*t,v,w)
  const bite=front?.454:.392,pr=front?.029:.019
  for(const k of both){
    for(let i=-4;i<=4;i++){
      const a=i*bite/4.5,q=rot(Z,dir*a)
      const pad=h=>p(dir*centre*cos(a),centre*sin(a),k*(half+h))
      pads.box(0x61554c,pad(.0045),[front?.039:.032,centre*bite/4.52,.008],0,q)
      pads.box(iron,pad(.0105),[front?.043:.036,centre*bite/4.45,.004],0,q)
    }
    const pin=k*(front?.065:.056)
    cal.box(iron,at(pin,-.045,centre-.014),[.031,.027,.055],.006)
    cal.disk(steel,at(pin,-.052,centre-.014),Z,.006,.064,10)
    for(let i=0;i<4;i++)cal.disk(black,at(pin,-.061-i*.005,centre-.014),Z,.011,.0035,10)
    cal.disk(steel,at(pin,-.085,centre-.014),Z,.009,.009,6)
    cal.bar(iron,at(pin,-.036,centre-.014),at(0,-.035),.024,.022)
    const finger=k*(front?.027:.024)
    cal.box(steel,at(finger,-.001,R+.009),[.014,.027,2*half+.054],.006)
    cal.box(steel,at(finger,half+.022,centre+.006),[.057,.027,.019],.008)
    cal.box(alloy,at(finger,half+.031,centre+.013),[.039,.011,.005],.002)
    cal.disk(iron,at(finger,half+.031,centre-.011),Z,.006,.003,12)
    cal.disk(steel,at(finger,half+.033,centre-.011),Z,.0035,.003,6)
    cal.box(iron,at(finger,-.031,centre+.013),[.057,.03,.019],.004)
  }
  cal.disk(iron,at(0,-half-.033),Z,pr+.007,.037,18)
  cal.disk(black,at(0,-half-.017),Z,pr+.002,.006,18)
  cal.disk(bright,at(0,-half-.014),Z,pr,.004,16)
  cal.box(steel,at(0,half+.022),[.027,.067,.016],.007)
  cal.box(iron,at(0,half+.03,centre-.006),[.004,.031,.003],.001)
  cal.box(steel,at(0,-.013,R+.007),[.011,.068,.02],.005)
  cal.box(iron,at(0,-.017,R+.013),[.003,.022,.009],.001)
  cal.disk(steel,at(.014,-half-.054),Z,.006,.017,6)
  cal.path(black,[at(.014,-half-.06),at(.061,-.109),p(dir*.058,.12,-.191),p(.007,.119,-.238)],.0045,10,6)
}

function stabilizer(bar,{front,x,radius:y,width,z,sign:d},r){
  const p=(u,v,w)=>[x+u,y+v,w],outer=z-width/2-.037
  const radius=front?.0125:.013
  bar.disk(iron,p(.243*d,.037,0),Z,radius,.712)
  for(const s of both){
    const joint=p(.072*d,.012,s*outer),end=p(.036*d,-.083,s*outer)
    bar.path(iron,[p(.243*d,.037,s*.35),p(.243*d,.037,s*(outer-.089)),
      p(.218*d,.028,s*(outer-.027)),p(.166*d,.018,s*outer),joint],radius,10,10)
    bar.rod(steel,joint,end,.007)
    for(const q of [joint,end]){
      bar.disk(rubber,q,Z,.015,.031)
      bar.disk(steel,q,Z,.009,.042,6)
    }
    bar.disk(black,p(.243*d,.037,s*r.rail),Z,.022,.04)
    bar.box(iron,p(.243*d,.014,s*r.rail),[.072,.008,.052],.003)
    for(const k of both)bar.disk(steel,p(.243*d+k*.026,.01,s*r.rail),Y,.006,.019,6)
  }
}

function cradle(sub,{x,radius:y,front,sign:d},r){
  const p=(u,v,w)=>[x+u,y+v,w]
  const width=front?.155:.077
  for(const s of both){
    sub.box(iron,p(0,-.065,s*.308),[.406,.055,.071],.009)
    for(const k of both){
      const top=p(.163*k,.118,s*r.rail)
      sub.bar(iron,p(.155*k,-.064,s*.308),top,.062,.056)
      sub.disk(black,top,Y,.034,.06,14)
      sub.disk(steel,top,Y,.012,.082,6)
      sub.disk(rubber,p(k*width,-.052,s*.308),Y,.025,.057,14)
      sub.disk(steel,p(k*width,-.054,s*.308),Y,.012,.079,6)
    }
    sub.bar(iron,p(.243*d,.007,s*r.rail),p(.162*d,.07,s*(r.rail-.032)),.043,.045)
    sub.bar(iron,p(.243*d,.007,s*r.rail),p(.174*d,-.071,s*.308),.046,.042)
  }
  for(const k of both){
    const beam=front?.174:.152
    sub.path(rubber,[p(k*beam,-.064,-.308),p(k*beam,-.077,-.211),
      p(k*beam,-.118,0),p(k*beam,-.077,.211),p(k*beam,-.064,.308)],.029,14,8)
    sub.bar(iron,p(k*beam,-.102,-.112),p(k*beam,-.102,.112),.063,.031)
  }
}

// Follow the two scallops in the L34 rear valance. The elbows extend
// into the rolled sleeves so opening the body never exposes a pipe gap.
function silencer({item,join,axis,running}){
  const [x,y,z]=running.tip,r=running.tipRadius
  const branch=item('Exhaust Y-pipe and rear heat shields','exhaust',[.32,-.159,.024])
  const fork=[axis+.179,.287,0]
  branch.path(iron,[join,[axis-.18,.247,-.041],[axis,.296,-.027],fork],.027,18,10)
  for(const s of both){
    const side=s>0?'Left ':'Right '
    const rear=item(side+'Rear silencer and tailpipe','exhaust',[.368,-.125,s*.426])
    const tx=x-.398,ty=.287,tz=s*(z-.054)
    const inlet=[tx-.193,ty,tz]
    branch.path(steel,[fork,[axis+.256,.281,s*.127],[tx-.268,.247,s*.373],inlet],.024,16,10)
    branch.box(steel,[tx,ty+.089,tz],[.387,.009,.224],.004)
    rear.disk(iron,inlet,X,.039,.018,12)
    rear.rod(steel,inlet,[tx-.143,ty,tz],.025)
    rear.box(iron,[tx,ty,tz],[.333,.125,.202],.051)
    for(const k of both){
      const mount=tx+k*.14
      rear.box(steel,[mount,ty,tz],[.012,.122,.188],.006)
      rear.path(iron,[[mount,ty,tz+.078*s],[mount,ty+.048,tz+.115*s],
        [mount,ty+.096,tz+.13*s]],.007,8,6)
      rear.disk(rubber,[mount,ty+.103,tz+.13*s],X,.022,.024)
    }
    const tip=item(side+'Exhaust outlet trim','exhaust',[.543,-.054,s*.519])
    rear.path(iron,[[tx+.155,ty,tz],[tx+.194,ty,tz],[x-.151,y,s*z],[x-.08,y,s*z]],.026,12,12)
    tip.lathe(steel,[x,y,s*z],X,[[.025,-.108],[r,-.069],[r,-.004],[r-.003,0],
      [r-.006,-.002],[r-.006,-.064],[.025,-.108]],32)
    tip.disk(black,[x-.045,y,s*z],X,r-.005,.006,26)
  }
}
