import {transverseAutomatic} from './transverseAutomatic.js'
import {BufferGeometry,Float32BufferAttribute,Shape,ExtrudeGeometry} from 'three'
import {X,Y,Z,add,axis,circle,lerp,radial,rot,tau} from '../cars/castings.js'
import {joint} from '../cars/motorCore.js'

export {accessoryDrive}

// The Sonata and Tucson both register the transfer plane at the left
// half-shaft datum, clear of the converter and mount.
export function transmission(rig){
  transverseAutomatic(rig,rig.output[2])
}

// US DN8 facelift SEL 2WD, 29442F4S. See docs/references/22-sonata.md.
// Chassis in metres, internal powertrain rig in mm. Mounts and route
// clearances are estimated around the identified production assemblies.
const black=0x111418,matte=0x292d31,grey=0x41464a,cast=0x686f74
const steel=0x939ca0,silver=0xe2e5e7,brass=0xba925a,sides=[-1,1]
const {cos,sin,acos,atan2,hypot}=Math

export function sonataHardware(motor,running,design,a,tire,clearance){
  Object.assign(motor,{firing:[1,3,4,2],origin:[-a-.179,.379,-.117],output:[-a,tire,.208],
    rod:145,compression:13,coolant:[[-1.712,.491,-.27],[-1.729,.359,-.258]],
    exhaust:[[-1.303,.336,-.104]],ratios:[4.717,2.906,1.864,1.423,1.224,1,.79,.635],
    reverse:3.239,finalDrive:3.195,wheelRate:1/3.195})
  Object.assign(running,{rimWidth:7,lugs:5,lugRadius:.05715,wheelOffset:.048,
    pattern:'split',spokes:5,finish:0x141518,edge:0x25282c,cap:0x121315,
    sillCenter:.715,sillLength:1.914,rail:.459,tower:.729,seat:.609,frontCoilRadius:.053,frontPivot:.445,
    rotor:.1525,rotorRear:.142,rotorThickness:.025,rotorRearThickness:.01,
    pistons:1,pistonsRear:1,ventedRear:false,groundClearance:clearance,tankFront:.414,
    radiatorX:-2.079,radiatorY:.48,radiatorWidth:.77,
    tips:1,tip:[2.29,.216,-.567],tipRadius:.024})
  Object.assign(design,{wheel,brakes,cradle,rearSuspension,stabilizer,steering,
    fuelTank,transmission,plumbing,cooling,exhaust,auxiliaries})
}

// 52910-L1610: paired diamond-cut lines start between the lug pockets.
// One blade kinks at the shoulder and its neighbour ends in a bright wedge.
function wheel({wheel:w,lip,hub}){
  const dark=0x15181b,top=lip+.007
  function facet(a,c,path,z,thickness,bevel=.0008){
    const shape=new Shape()
    shape.moveTo(...path[0])
    for(const p of path.slice(1))shape.lineTo(...p)
    shape.closePath()
    const g=new ExtrudeGeometry(shape,{depth:thickness,bevelSegments:1,bevelThickness:bevel,bevelSize:bevel})
    w.put(g,c,[0,0,z],rot(Z,a))
  }
  circle(5,i=>{
    const a=i+tau/10
    facet(a,dark,[[.035,-.014],[.102,-.043],[.157,-.105],[.183,-.111],
      [.188,-.093],[.141,-.032],[.09,-.006],[.173,.026],[.211,.011],
      [.207,.065],[.147,.057],[.067,.019],[.036,.014]],lip-.031,.035,.0015)
    facet(a,0x363b40,[[.056,-.026],[.103,-.045],[.166,-.096],[.124,-.036],
      [.088,-.011]],lip-.006,.011)
    facet(a,silver,[[.041,-.005],[.132,-.033],[.186,-.107],[.18,-.115],
      [.126,-.04],[.04,-.012]],top-.002,.005)
    facet(a,silver,[[.041,.004],[.117,.021],[.124,.031],[.039,.011]],top-.002,.005)
    facet(a,dark,[[.042,-.003],[.118,-.027],[.082,-.007],[.119,.017],
      [.098,.014],[.038,.004]],top-.003,.003)
    facet(a,silver,[[.128,.028],[.157,.016],[.214,.016],[.206,.062],
      [.164,.055]],lip+.003,.005)
    const arc=Array.from({length:10},(_,j)=>radial(.217,-.53+.065*j).slice(0,2))
    facet(a,silver,[[.176,-.106],...arc,[.21,.01],
      ...arc.reverse().map(([x,y])=>[x*.969,y*.969])],lip+.001,.004)
    w.disk(grey,radial(.05715,i,hub+.03),Z,.011,.008,6)
  })
  const z=hub+.032
  w.path(silver,Array.from({length:29},(_,j)=>[.025*cos(j*tau/28),.013*sin(j*tau/28),z]),.0016,28)
  for(const s of sides)w.rod(silver,[s*.011-.006,-.01,z],[s*.011+.006,.01,z],.002)
  w.rod(silver,[-.011,0,z],[.011,0,z],.002)
}

function ring(b,c,p,inner,outer,width,n){
  const t=width/2
  b.lathe(c,p,Z,[[inner,-t],[outer,-t],[outer,t],[inner,t],[inner,-t]],n)
}

// ET48 locates the hub face, distinct from the centre of the friction ring.
function brakes({item,running:r,low},{front,x,z,radius:y,brake:R,pistons,sign:d},s,label){
  const pos=(u=0,v=0,w=0)=>[x+u,y+v,s*(z+w)]
  const h=front?r.rotorThickness:r.rotorRearThickness
  const n=low?32:56,face=r.wheelOffset,m=face-(front?.0487:.032)+h/2
  const inner=front?.084:.079
  const rotor=item(label+(front?'ventilated rotor':'solid rotor'),'brakes',[d*.177,.015,s*.789],{pivot:pos(),dir:Z})
  ring(rotor,cast,pos(0,0,face-.004),front?.0345:.038,inner-.004,.008,n)
  ring(rotor,cast,pos(0,0,(m+face)/2-.003),inner-.012,inner+.002,face-m-.006,n)
  if(front){
    for(const k of sides)ring(rotor,steel,pos(0,0,m+k*.009),inner,R,.007,n)
    circle(low?24:42,a=>{
      const p=radial((inner+R)/2,a)
      rotor.box(cast,pos(p[0],p[1],m),[R-inner-.003,.004,.011],0,rot(Z,a+.125))
    })
  }else ring(rotor,steel,pos(0,0,m),inner,R,h,n)
  const hub=item(label+'hub flange and wheel studs','suspension',[d*.088,-.063,.519*s],{pivot:pos(),dir:Z})
  hub.disk(steel,pos(0,0,-.031),Z,.04,.128,24)
  hub.disk(cast,pos(0,0,.0295),Z,.073,.021,24)
  hub.disk(steel,pos(0,0,.048),Z,.03355,.032,24)
  circle(r.lugs,a=>hub.disk(steel,pos(r.lugRadius*cos(a),r.lugRadius*sin(a),.056),Z,.0068,.062,8))
  const slider=item(label+pistons+'-piston brake caliper and pads','brakes',[-d*.28,.176,s*.604])
  // The actuator is on the inboard face of each rear caliper.
  const at=(u,v,w)=>pos(-d*u,v,m+w)
  for(const k of sides){
    slider.box(black,at(R-.026,0,k*(h/2+.005)),[.044,.123,.009],.004)
    slider.box(cast,at(R-.024,0,k*(h/2+.016)),[.052,.134,.014],.005)
    slider.box(steel,at(R+.007,k*.044,0),[.015,.035,h+.045],.005)
    slider.disk(grey,at(R-.028,.064*k,-.024),Z,.012,.072)
    slider.disk(steel,at(R-.028,.064*k,-.064),Z,.008,.013,6)
  }
  slider.disk(cast,at(R-.026,0,-h/2-.04),Z,.028,.04,18)
  slider.disk(steel,at(R-.026,0,-h/2-.062),Z,.016,.006,16)
  slider.path(black,[at(R-.021,.045,-.07),at(R-.015,.101,-.108),pos(-d*.069,.118,-.17)],.005)
  if(!front){
    const epb=item(label+'electric parking brake actuator','brakes',[.194,-.043,s*.541])
    epb.disk(matte,at(R-.026,0,-.085),Z,.028,.034,16)
    epb.box(black,at(R-.026,-.022,-.105),[.052,.093,.022],.009)
    epb.disk(grey,at(R-.026,-.047,-.077),Z,.021,.052,16)
    epb.box(black,at(R-.048,-.039,-.1),[.031,.017,.037],.004)
  }
}

function bush(b,p,v,size=.025){
  b.disk(cast,p,v,size,.039,16)
  b.disk(black,p,v,size*.734,.046)
  b.disk(steel,p,v,.01,.058,6)
}

// FWD rear cradle. The shaped spring arm and the separate damper bolt
// are visible in the 2WD control arm and spring/strut diagrams.
function rearSuspension({item,running:r,low},{x,z,radius:y},s,label){
  const p=(u,h,w)=>[x+u,h,s*w]
  const hub=item(label+'rear hub carrier','suspension',[.082,.135,s*.366])
  hub.disk(cast,p(0,y,z-.102),Z,.066,.061,24)
  hub.disk(grey,p(0,y,z-.138),Z,.042,.022,24)
  const upper=p(.024,.437,.669),foot=p(.054,.251,.658),toe=p(-.094,.303,.673)
  hub.bar(grey,upper,foot,.059,.045)
  hub.bar(cast,toe,foot,.053,.044)
  hub.bar(cast,toe,p(-.017,.366,.697),.044,.043)
  const pivot=p(-.456,y-.01,.574),knuckle=p(-.219,.256,.635)
  const arm=item(label+'trailing arm and hub link','suspension',[-.221,-.136,s*.269])
  arm.bar(grey,pivot,knuckle,.049,.027)
  arm.bar(grey,knuckle,toe,.066,.033)
  arm.path(cast,[pivot,p(-.343,.284,.63),p(-.211,.282,.645),toe],.009)
  bush(arm,pivot,Z,.039)
  const links=item(label+'multi-link upper arm and toe link','suspension',[.084,.216,s*.187])
  const high=p(-.107,.363,.319),lowPoint=p(-.151,.247,.31)
  for(const d of sides){
    const k=.021*d
    links.path(cast,[high,p(-.082+k,.393,.391),p(-.031+k,.421,.477),p(.015+k,.444,.599),upper],.013,18,8)
  }
  links.bar(grey,p(-.063,.409,.439),p(.013,.443,.606),.048,.012)
  links.rod(grey,lowPoint,toe,.017)
  links.rod(cast,p(-.143,.254,.36),p(-.104,.294,.616),.021)
  for(const q of [lowPoint,toe,high,upper])bush(links,q,X)
  const lower=item(label+'multi-link lower spring seat','suspension',[.144,-.164,s*.277])
  const inner=p(.141,.234,.309),pad=p(.085,.203,.579)
  lower.bar(grey,inner,pad,.128,.019)
  lower.bar(grey,pad,foot,.117,.021)
  for(const d of sides){
    const off=q=>add(q,X,d*.054)
    lower.bar(cast,off(inner),off(pad),.012,.041)
    lower.bar(cast,off(pad),off(foot),.012,.043)
  }
  lower.disk(grey,pad,Y,.079,.022,24)
  bush(lower,inner,X)
  bush(lower,foot,X)
  const shock=item(label+'damper and coil spring','suspension',[.315,.162,s*.335])
  const top=p(-.108,r.seat,.606),eye=p(-.012,.243,.634),v=axis(eye,top)
  lower.bar(grey,eye,foot,.048,.039)
  bush(shock,eye,Z)
  shock.rod(matte,eye,lerp(eye,top,.61),.025)
  shock.rod(silver,lerp(eye,top,.591),top,.009)
  for(let i=0;i<8;i++)shock.disk(black,lerp(eye,top,.68+.031*i),v,.023,.009)
  shock.disk(cast,top,Y,.042,.016,18)
  const seat=p(.085,.497,.579)
  for(const q of [seat,add(pad,Y,.018)])shock.disk(black,q,Y,.073,.016,24)
  shock.path(grey,Array.from({length:76},(_,j)=>{
    const t=j/75,a=t*6.25*tau,R=.061-.019*(2*t-1)**4
    return p(.085+R*cos(a),.235+t*.249,.579+R*sin(a))
  }),.007,low?56:99,low?6:9)
  const mount=item(label+'suspension tower and top mount','frame',[.122,.18,s*.111])
  for(const [q,w] of [[top,.042],[seat,.073]]){
    const a=[q[0],.406,s*.462],elbow=[q[0],.395,s*.545]
    mount.bar(grey,a,elbow,.041,.045)
    mount.bar(cast,elbow,add(q,Y,.019),.049,.027)
    mount.disk(grey,add(q,Y,.017),Y,w,.018,18)
    for(const k of sides)mount.disk(steel,add(add(q,Y,.031),X,k*.03),Y,.009,.012,6)
  }
}

function cradle(sub,{front,x,radius:y},r){
  for(const s of sides){
    const p=(u,h,w)=>[x+u,h,s*w]
    for(const k of sides){
      const pin=front?p(k*.155,y-.053,r.frontPivot):p(k*.146,.238,.31)
      const shoe=p(front&&k>0?.114:k*.168,(k>0)===front?.374:.416,r.rail)
      sub.bar(grey,pin,shoe,.047,.045)
      bush(sub,shoe,Y,.032)
      sub.disk(steel,add(pin,Y,-.023),Y,.012,.015,6)
      if(front){
        const elbow=p(k*.157,.201,.427)
        sub.bar(grey,pin,elbow,.049,.038)
        sub.bar(matte,elbow,p(0,.201,.427),.048,.042)
        sub.bar(grey,elbow,p(k*.155,.178,k<0?.05:.246),.044,.022)
      }else{
        const pivot=p(.11*k,.358,.322)
        sub.bar(grey,pin,pivot,.056,.043)
        sub.bar(grey,pivot,p(.11*k,.345,0),.05,.04)
        sub.bar(cast,add(pivot,Y,.018),p(.11*k,.363,0),.061,.008)
        sub.bar(grey,pin,p(0,.218,.29),.048,.054)
      }
    }
    if(!front){
      sub.bar(grey,p(-.146,.238,.31),p(-.456,y-.01,.574),.046,.045)
      sub.bar(cast,p(-.456,y-.01,.574),p(-.439,.252,r.rail),.044,.049)
    }
  }
}

function stabilizer(b,{front,x}){
  const center=front?x-.414:x+.216,y=front?.227:.307,R=front?.012:.01
  b.disk(grey,[center,y,0],Z,R,.692,18)
  for(const s of sides){
    const p=[center,y,.346*s],q=[x+(front?-.072:.198),front?.344:.355,.639*s]
    const ball=[x+(front?.012:.085),front?.429:.245,.642*s]
    b.path(grey,[p,[center+(front?.046:.01),y+.019,s*.523],q],R,18,9)
    b.disk(black,p,Z,R+.009,.033)
    b.rod(cast,p,[x+(front?-.155:.141),front?.204:.24,(front?.427:.31)*s],.011)
    b.rod(steel,q,ball,.008)
    for(const a of [ball,q])bush(b,a,Z,.015)
  }
}

function steering({item},{x}){
  const rack=item('Steering rack, assist motor and tie rods','suspension',[.079,.045,.257])
  const column=item('Steering intermediate shaft and two universal joints','suspension',[-.067,.225,.387])
  const pinion=[-1.184,.309,.377],head=[-.644,.725,.371],dir=axis(pinion,head)
  const joint=add(head,dir,-.026),sleeve=lerp(pinion,head,.463)
  rack.disk(cast,[-1.184,.309,0],Z,.025,.763,22)
  for(const s of sides){
    const a=[-1.184,.309,.374*s],b=[x+.106,.365,.648*s]
    rack.rod(steel,a,b,.011)
    for(let i=0;i<9;i++)rack.disk(matte,lerp(a,b,i*.041),axis(a,b),.024-i*.001,.009)
    rack.bar(cast,b,[x+.062,.367,s*.668],.021,.029)
    bush(rack,b,Y,.018)
  }
  column.rod(cast,pinion,joint,.012)
  column.rod(matte,lerp(pinion,sleeve,.68),sleeve,.018)
  for(const q of [joint,pinion]){
    column.disk(grey,q,Z,.017,.034)
    column.disk(steel,q,Z,.009,.042,8)
  }
  const c=add(head,dir,-.078)
  column.disk(grey,c,dir,.034,.051,20)
  column.disk(matte,add(c,Z,-.057),Z,.032,.068,20)
  column.disk(steel,add(c,Z,-.095),Z,.029,.008,20)
  const servo=item('Brake booster, master cylinder and reservoir','brakes',[-.061,.247,.375])
  const p=[-1.067,.641,.233]
  servo.disk(matte,p,X,.102,.091,36)
  servo.disk(grey,p,X,.104,.009,36)
  servo.disk(grey,add(p,X,.068),X,.064,.046,24)
  servo.disk(cast,add(p,X,-.104),X,.027,.13,18)
  servo.box(0xd6d1ab,[-1.194,.69,.233],[.094,.059,.063],.014)
  servo.disk(black,[-1.179,.725,.233],Y,.022,.016,20)
}

// 25212A turns the water pump separately from the A/C and generator.
// Both belts bear on the existing damper in motorCore.
function accessoryDrive({make,surface,moving,crankEnd}){
  function route(name,centers,z,w,offset){
    const n=centers.length
    const angles=centers.map(([x,y,r],i)=>{
      const [u,v,s]=centers[(i+1)%n]
      return atan2(v-y,u-x)+acos((r-s)/hypot(u-x,v-y))
    })
    surface(make('engine',name,offset),({beam})=>{
      for(const [i,[x,y,r]] of centers.entries()){
        const start=angles[(i+n-1)%n],end=angles[i],arc=-((start-end+2*tau)%tau)
        const [u,v,s]=centers[(i+1)%n]
        const at=t=>[x+r*cos(t),y+r*sin(t)]
        const count=Math.ceil(Math.abs(arc)*11)
        for(let j=0;j<count;j++)beam(black,z,at(start+arc*j/count),at(start+arc*(j+1)/count),4,w)
        beam(black,z,at(end),[u+s*cos(end),v+s*sin(end)],4,w)
      }
    },true)
    for(const [i,[x,y,r,title]] of centers.entries()){
      if(!i)continue
      const owner=make('engine',title,[x*.0015,y*.0016,-.277-i*.052])
      const pulley=joint(owner,x,y,z)
      surface(pulley,({disk,circle})=>{
        disk(matte,0,0,0,r-2,w+3)
        disk(cast,0,0,-w*.5,r-6,4)
        disk(steel,0,0,-w*.5-4,7,6,'z',6)
        circle(black,0,0,-w*.5-2,r*.61,r*.34,6,3,i===1?7:5)
      })
      moving.push(({theta})=>{pulley.rotation.z=theta*64/r})
      surface(owner,({disk,circle,box})=>{
        const pump=x>0,alt=x<0&&y>0
        disk(cast,x,y,z+46,pump?36:44,56)
        disk(grey,x,y,z+28,pump?39:45,8)
        disk(steel,x,y,z+14,12,13)
        if(alt)circle(black,x,y,z+75,34,14,4,5,16)
        else box(grey,x+(pump?-16:16),y-22,z+53,39,22,29)
      })
    }
  }
  route('Alternator and compressor belt',[[0,0,64],[-149,-67,43,'Air conditioning compressor and clutch'],
    [-145,74,27,'Alternator and cooling fan']],-crankEnd-66,10,[-.162,-.043,-.417])
  route('Water pump belt',[[0,0,64],[132,136,49,'Water pump pulley']],-crankEnd-57,5,[.13,.204,-.408])
}

function plumbing(rig){
  const {surface,make,local,mounts,journals,deck}=rig
  accessoryDrive(rig)
  const plenum=make('intake','Intake plenum and individual runners',[-.153,.429,-.107],true)
  surface(plenum,({tube,disk,box})=>{
    disk(black,-166,181,0,38,364)
    for(const {z} of journals){
      disk(cast,-77,deck+32,z,22,10,'x')
      tube(black,21,[[-77,deck+32,z],[-127,deck+35,z],[-195,248,z],
        [-212,207,z],[-196,174,z],[-155,171,z]])
      for(const d of sides)tube(matte,4,[[-114,deck+53,z+9*d],[-166,276,z+9*d],
        [-212,251,z+9*d],[-232,218,z+9*d],[-218,179,z+9*d]])
      box(grey,-201,181,z,17,8,47)
    }
  },true)
  const cover=make('engine','Smartstream 2.5 GDI acoustic cover',[.025,.511,-.079],true)
  surface(cover,({box,disk,tube})=>{
    const h=deck+164
    // Offset circular filler opening on passenger side, with a folded
    // crown and two swept ribs to either side of the raised GDI badge.
    box(black,-8,h,58,319,19,320)
    box(black,62,h,-162,171,19,127)
    box(black,-139,h,-146,57,19,87)
    box(black,-27,h,-217,184,19,28)
    box(black,-131,h,-199,52,18,28)
    box(matte,4,h+10,36,252,6,226)
    box(matte,-145,h,37,55,17,202,.21)
    box(black,-9,h+15,33,158,7,32)
    for(const s of sides){
      const path=[[119,h+11,33+s*41],[61,h+17,33+s*88],[-21,h+19,33+s*85],[-121,h+13,33+s*55]]
      tube(grey,3,path)
      for(let j=0;j<6;j++)box(grey,-115+26*j,h+14,33+s*112,7,4,21)
    }
    for(const x of [-41,-9,23])box(grey,x,h+20,33,22,5,14)
    const hole=Array.from({length:33},(_,k)=>[-75+32*cos(k*tau/32),h+7,-146+35*sin(k*tau/32)])
    tube(grey,3,hole)
    disk(matte,-70,h+1,-146,24,9,0)
    box(black,-74,h+5,-146,33,6,8)
    disk(0xdc9c24,-146,deck+66,-229,13,9,'x')
  },true)
  const feed=make('intake','Air cleaner and electronic throttle',[-.278,.196,.336],true)
  surface(feed,({disk,tube,sleeve,box})=>{
    sleeve(cast,-166,181,207,36,28,53)
    disk(brass,-166,181,210,27,3,'x')
    box(matte,-127,179,208,26,35,42)
    tube(matte,33,[[-166,181,227],[-163,232,267],[-177,272,316],[-182,276,392]])
    for(let i=0;i<6;i++)disk(grey,-176-i,268+i*1.7,307+i*12,37,5)
    box(black,-182,252,469,166,126,178)
    box(matte,-182,319,469,179,16,186)
    for(let i=-3;i<=3;i++)box(grey,-182,329,469+i*22,89,6,6)
    tube(black,29,[[-223,264,481],[-291,289,475],[-324,321,448],[-381,337,384]])
    box(matte,-376,339,292,88,43,337)
    box(matte,-415,337,45,83,42,279)
    box(black,-458,336,32,7,31,239)
    for(let j=-2;j<=2;j++)box(grey,-456,337,33+j*49,13,37,4)
  },true)
  const header=make('engine','Exhaust collector',[.315,.12,-.193])
  surface(header,({disk,tube,box})=>{
    for(const {z} of journals){
      disk(cast,77,deck+32,z,20,10,'x')
      tube(cast,18,[[77,deck+32,z],[112,deck+31,z],[154,251,z*.68],[186,198,z*.43],[247,157,14]])
    }
    box(steel,153,289,0,113,8,305)
    for(let i=-3;i<=3;i++)box(cast,153,295,i*41,107,7,8)
  })
  const cat=make('exhaust','Close-coupled catalyst and heat shield',[.348,-.059,-.153])
  surface(cat,({disk,tube})=>{
    const q=local(mounts.exhaust[0]),[x,,z]=q
    tube(cast,29,[[231,167,14],[x,144,z],[x,91,z]])
    disk(matte,x,51,z,53,141,0)
    disk(cast,x,51,z,55,91,0)
    for(const y of [-8,115])disk(steel,x,y,z,56,8,0)
    disk(grey,x,-32,z,28,29,0)
    disk(steel,...q,36,10,0)
  })
}

function fuelTank({item}){
  const tank=item('Fuel tank, pump and straps','frame',[.219,-.186,-.283])
  for(const s of sides){
    const p=(x,y,z)=>[x,y,z*s]
    tank.box(matte,p(.735,.242,.264),[.513,.163,.27],.032)
    tank.box(grey,p(.735,.241,.264),[.52,.015,.28],.007)
    for(const z of [.186,.343]){
      tank.path(cast,[p(.485,.269,z),p(.501,.188,z),p(.554,.157,z),
        p(.921,.157,z),p(.967,.183,z),p(.988,.277,z)],.008,24,8)
    }
    for(let j=0;j<3;j++)tank.box(grey,p(.734,.16,.223+j*.03),[.343,.013,.012],.004)
  }
  tank.box(matte,[.747,.288,0],[.483,.073,.362],.028)
  tank.disk(cast,[.768,.32,.247],Y,.053,.015,20)
  tank.disk(black,[.768,.331,.247],Y,.043,.011,18)
  // Tuck the filler beneath the imported panel's inward taper.
  const neck=item('Fuel filler neck, vent and cap','frame',[.162,.078,.315])
  const path=[[.941,.219,.361],[.991,.165,.439],[1.024,.183,.537],[1.04,.219,.63],
    [1.092,.326,.661],[1.211,.369,.66],[1.298,.47,.668],[1.378,.526,.662],
    [1.406,.589,.658],[1.411,.737,.649],[1.412,.785,.672],
    [1.422,.809,.699],[1.446,.891,.73],[1.489,.954,.761]]
  neck.path(grey,path,.017,37,10)
  neck.path(black,path.map(v=>add(v,X,-.022)),.004,34,8)
  neck.disk(grey,[1.489,.954,.76],Z,.024,.042,20)
  neck.disk(matte,[1.489,.954,.782],Z,.034,.017,24)
  neck.box(black,[1.489,.954,.791],[.051,.011,.006],.002)
}

// GDI 8AT 2WD. A flex at the engine, then the two-step can, a long
// straight run and a single side sweep to black silencer 28710-L1200.
function exhaust({item,motor,running:r,low}){
  const [out]=motor.exhaust
  const down=item('Downpipe and catalytic converter','exhaust',[-.191,-.147,-.326])
  const flange=[-.904,.202,0]
  down.path(grey,[out,[-1.3,.244,-.101],[-1.218,.191,-.063],[-1.091,.202,0],flange],.025,25,10)
  down.disk(steel,add(out,Y,-.009),Y,.036,.009,18)
  for(let j=0;j<9;j++)down.disk(cast,[-1.049+.014*j,.202,0],X,.036,.009,20)
  down.disk(cast,flange,X,.039,.011,8)
  const shields=item('Exhaust heat shields and hangers','exhaust',[.061,.107,-.22])
  shields.box(cast,[-.304,.244,0],[1.01,.008,.222],.004)
  shields.box(grey,[.711,.243,0],[.457,.007,.176],.003)
  for(let j=0;j<7;j++)shields.box(steel,[-.731+.114*j,.243,0],[.013,.006,.203])
  const mid=item('Centre pipe and resonator','exhaust',[.087,-.149,-.353])
  const join=[-.129,.188,0]
  mid.rod(grey,flange,join,.025)
  mid.lathe(grey,[-.526,.187,0],X,[[.025,-.281],[.037,-.233],[.037,-.134],
    [.045,-.113],[.045,.147],[.025,.215]],low?18:32)
  for(const [u,R] of [[-.221,.039],[-.119,.046],[.138,.047]])mid.disk(grey,[-.526+u,.187,0],X,R,.01,22)
  mid.disk(matte,join,X,.039,.011,8)
  const rear=item('Right rear silencer and tailpipe','exhaust',[.312,-.119,-.438])
  rear.path(matte,[join,[.419,.192,0],[1.069,.196,0],[1.378,.225,-.008],[1.512,.232,-.031],
    [1.565,.246,-.191],[1.686,.252,-.353],[1.835,.271,-.486],[1.94,.28,-.493]],.025,58,10)
  const x=2.068,y=.283,z=-.522
  rear.box(matte,[x,y,z],[.368,.154,.22],.059)
  rear.box(grey,[x,y,z],[.374,.013,.226],.006)
  for(let j=-2;j<=2;j++)for(const k of sides)
    rear.box(grey,[x+.056*j,y+.074*k,z],[.011,.009,.147],.004)
  for(const side of sides){
    const X=x+side*.148
    rear.box(grey,[X,y,z],[.017,.144,.205],.007)
    shields.rod(grey,[X,.354,z],[X,.407,-.471],.009)
    shields.disk(black,[X,.411,-.469],Z,.021,.023)
  }
  shields.box(grey,[x,.378,z],[.39,.009,.235],.004)
  const tip=item('Black downturned exhaust outlet','exhaust',[.448,-.052,-.628])
  const p=r.tip,q=[2.27,.254,-.567],v=axis(q,p)
  tip.path(matte,[[2.227,.279,-.551],[2.256,.273,-.566],q,p],r.tipRadius,16,16)
  tip.lathe(grey,p,v,[[.0244,-.009],[.0244,.002],[.021,.002],[.021,-.011]],26)
  tip.disk(0x090a0c,add(p,v,-.006),v,.0215,.002,24)
}

function spareCarrier({item,low}){
  const spare=item('Compact spare wheel and tire','wheels',[.285,-.25,.29])
  const x=2.045,y=.324,center=[x,y,0],B=.2032,R=.3032
  spare.lathe(matte,center,Y,[[B,-.0508],[.238,-.0625],[.272,-.0625],
    [.295,-.055],[R,-.042],[R,.042],[.295,.055],[.272,.0625],[.238,.0625],[B,.0508]],low?36:60)
  spare.lathe(black,center,Y,[[B+.005,-.052],[B+.005,.052],[B-.011,.052],
    [B-.014,-.014],[.15,-.024],[.112,.019],[.035,.014],[.035,.005],
    [.114,.008],[.146,-.037],[B-.022,-.031],[B-.011,-.052],[B+.005,-.052]],44)
  circle(5,a=>spare.disk(grey,[x+.05715*cos(a),y+.008,.05715*sin(a)],Y,.009,.008))
  circle(11,a=>spare.disk(matte,[x+.121*cos(a),y+.012,.121*sin(a)],Y,.013,.005))
  const well=item('Pressed spare wheel well','frame',[.253,-.305,-.134])
  well.lathe(grey,center,Y,[[0,-.083],[.284,-.083],[.307,-.072],[.315,-.037],
    [.319,.087],[.349,.087],[.349,.093],[.312,.093],[.307,-.036],
    [.299,-.067],[.281,-.075],[0,-.075]],low?32:60)
  for(const s of sides){
    well.disk(black,[x,y-.069,s*.266],Y,.026,.014,20)
    well.bar(cast,[x,.401,s*.314],[x,.43,s*.449],.057,.025)
  }
  const jack=item('Scissor jack, wheel wrench and hold-down bolt','frame',[.345,.226,-.198])
  jack.disk(steel,center,Y,.006,.153,12)
  jack.disk(matte,[x,.357,0],Y,.055,.028,18)
  jack.box(grey,[x,.385,0],[.074,.035,.013],.006)
  jack.box(matte,[x,.381,-.121],[.284,.013,.066],.004)
  for(const s of sides){
    const a=[x+s*.125,.397,-.121]
    for(const k of sides)jack.bar(cast,a,[x,.398+k*.017,-.121],.011,.044)
    jack.disk(steel,a,Z,.011,.067)
  }
  jack.disk(grey,[x,.398,-.121],X,.006,.286)
  jack.path(cast,[[x-.138,.393,.11],[x+.099,.393,.11],[x+.13,.393,.117],[x+.138,.393,.161]],.007)
  jack.disk(steel,[x+.138,.393,.161],Z,.013,.044,6)
}

// Single puller fan in an offset shroud.
function cooling({item,running:r,low,motor}){
  const x=r.radiatorX,y=r.radiatorY,w=r.radiatorWidth,n=low?18:34
  const core=item('Radiator and pressure cap','cooling',[-.47,.143,0])
  const ac=item('Air conditioning condenser','cooling',[-.589,-.072,0])
  const shroud=item('Fan shroud and motor mounts','cooling',[-.184,.236,.062])
  const hoses=item('Coolant supply and return hoses','cooling',[-.139,.156,-.368])
  core.box(grey,[x,y,0],[.033,.411,w])
  ac.box(matte,[x-.046,y,0],[.014,.406,w-.02])
  for(let i=0;i<n;i++){
    const t=(i+.5)/n-.5
    core.box(cast,[x-.019,y+.405*t,0],[.007,.004,w])
    ac.box(grey,[x-.055,y+.394*t,0],[.004,.005,w-.02])
  }
  core.disk(black,[x,.694,-.317],Y,.021,.034,18)
  core.disk(brass,[x,.714,-.317],Y,.024,.009,18)
  for(const s of sides){
    core.box(black,[x,y,s*.393],[.049,.41,.025],.005)
    core.box(matte,[x,y+s*.206,0],[.043,.014,w],.004)
    const a=[x+.024,y+(s>0?.148:-.136),-.382],b=motor.coolant[s>0?0:1]
    const path=s>0?[a,[-1.993,.632,-.424],[-1.915,.604,-.412],
      [-1.806,.569,-.353],[-1.769,.535,-.337],[-1.736,.529,-.315],[-1.709,.497,-.294],b]
      :[a,[-1.947,.344,-.359],[-1.861,.346,-.297],[-1.796,.359,-.248],b]
    hoses.path(black,path,.017,30,10)
    for(const q of [a,b])hoses.disk(steel,q,X,.021,.015)
  }
  const p=[x+.057,y,.11]
  const at=(r,a,d=0)=>[p[0]+d,y+r*cos(a),p[2]+r*sin(a)]
  shroud.lathe(matte,p,X,[[.183,-.03],[.194,-.03],[.194,.028],[.183,.028],[.183,-.03]],44)
  shroud.box(black,[x+.034,y,-.243],[.018,.391,.313],.007)
  shroud.box(black,[x+.034,y,.354],[.018,.391,.097],.007)
  for(const k of sides){
    shroud.bar(matte,[x+.047,y,-.366],[x+.047,y+k*.104,-.089],.012,.016)
    shroud.box(matte,[x+.038,y+k*.189,0],[.031,.013,.816],.004)
  }
  shroud.disk(grey,add(p,X,.038),X,.056,.032,22)
  circle(9,a=>shroud.bar(matte,at(.053,a,.037),at(.19,a+.188,.033),.009,.012))
  const fan=item('Seven-blade electric cooling fan','cooling',[-.297,-.138,.168],{pivot:p,dir:X,speed:10})
  fan.disk(black,p,X,.07,.034,24)
  circle(7,a=>{
    const v=[],ix=[]
    for(let i=0;i<7;i++){
      const t=i/6,r=.061+.115*t,m=a+.57*t-.16*t*t,w=.308-.116*t
      v.push(...at(r,m-w,-.012),...at(r,m+w,.012))
      const j=i*2
      if(i)ix.push(j-2,j,j+1,j-2,j+1,j-1)
    }
    const g=new BufferGeometry()
    g.setAttribute('position',new Float32BufferAttribute(v,3))
    g.setIndex(ix)
    g.computeVertexNormals()
    fan.put(g,grey)
    const back=g.clone()
    back.setIndex(ix.slice().reverse())
    back.computeVertexNormals()
    fan.put(back,matte)
  })
}
function auxiliaries(c){
  const {item,running:r}=c
  spareCarrier(c)
  const x=r.radiatorX
  const bulk=item('Upper radiator support and hood latch','frame',[-.68,.156,0])
  bulk.box(matte,[x-.04,.698,0],[.018,.021,.879],.006)
  bulk.box(grey,[x-.04,.71,0],[.039,.013,.106],.006)
  for(const s of sides){
    bulk.box(cast,[x,.556,s*.433],[.044,.305,.021],.004)
    bulk.disk(steel,[x-.041,.711,s*.388],Y,.009,.008,6)
  }
  const batt=item('12-volt battery and hold-down bracket','engine',[-.12,.275,.395])
  batt.box(matte,[-1.447,.613,.296],[.236,.163,.167],.009)
  batt.box(black,[-1.447,.697,.296],[.248,.014,.175],.004)
  batt.bar(grey,[-1.464,.712,.205],[-1.464,.712,.388],.02,.01)
  for(const s of sides){
    batt.disk(steel,[-1.546,.713,.296+s*.058],Y,.011,.021)
    batt.rod(steel,[-1.464,.523,.296+s*.094],[-1.464,.718,.296+s*.094],.005)
  }
  batt.box(0xa13732,[-1.546,.72,.238],[.041,.015,.039],.004)
  const fuse=item('Engine bay fuse and relay box','engine',[-.139,.203,.47])
  fuse.box(matte,[-1.621,.596,.516],[.164,.171,.127],.014)
  fuse.box(black,[-1.621,.689,.516],[.174,.018,.135],.006)
  fuse.box(grey,[-1.69,.692,.497],[.019,.021,.041],.004)
  const bottles=item('Coolant expansion tank and washer reservoir','cooling',[-.201,.258,-.482])
  bottles.box(0xc24663,[-1.661,.57,-.491],[.195,.101,.144],.042)
  bottles.box(0xd6c4b8,[-1.661,.628,-.491],[.192,.076,.14],.032)
  bottles.disk(grey,[-1.604,.675,-.479],Y,.026,.022,20)
  bottles.disk(brass,[-1.604,.69,-.479],Y,.026,.008,18)
  bottles.path(black,[[-1.669,.619,-.504],[-1.731,.664,-.481],[-1.88,.639,-.437],[-1.991,.631,-.424]],.008)
  bottles.box(0xdddaca,[-1.906,.341,-.548],[.147,.158,.092],.023)
  bottles.path(0xe0ded6,[[-1.899,.389,-.544],[-1.92,.532,-.539],[-1.943,.586,-.521]],.021)
  bottles.disk(0x3277bd,[-1.943,.591,-.521],Y,.034,.014,20)
  const tray=item('Engine splash shield and service doors','frame',[-.215,-.275,.039])
  const y=r.groundClearance
  tray.box(matte,[-1.513,y+.014,0],[1.064,.015,.887],.007)
  tray.bar(black,[-2.061,.175,0],[-2.044,y+.014,0],.011,.889)
  tray.box(black,[-1.582,y+.009,-.126],[.21,.01,.184],.004)
  for(const s of sides){
    for(let i=0;i<3;i++)tray.box(grey,[-1.492,y+.005,s*(.198+i*.074)],[.814,.01,.018],.004)
    for(const u of [-1.933,-1.011]){
      tray.bar(black,[u,y+.019,.426*s],[u,u<-1.5?.414:.246,.459*s],.041,.017)
      tray.disk(cast,[u,y+.006,.427*s],Y,.009,.009,8)
    }
    const flange=new Shape()
    flange.moveTo(-2.061,.175)
    for(const p of [[-2.042,y+.009],[-.984,y+.009],[-.978,.207],[-1.161,.235],
      [-1.235,.166],[-1.64,.166],[-1.832,.191],[-2.061,.226]])flange.lineTo(...p)
    flange.closePath()
    tray.put(new ExtrudeGeometry(flange,{depth:.013,bevelEnabled:false}),matte,[0,0,s*.438-.0065])
    const sill=item((s>0?'Left':'Right')+' underbody air deflector','frame',[.012,-.226,s*.407])
    sill.box(matte,[0,.158,.581*s],[1.764,.014,.223],.005)
    for(let j=0;j<3;j++)sill.box(black,[0,.149,s*(.51+j*.064)],[1.581,.012,.026],.005)
    for(const u of [-.784,.041,.805])sill.bar(grey,[u,.158,.498*s],[u,.192,.46*s],.034,.021)
  }
}
