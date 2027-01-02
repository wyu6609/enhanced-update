import {ExtrudeGeometry,Shape,Path} from 'three'
import {circle,rot,mountingFace,X,Y,Z,tau} from './castings.js'

// Dimensions in metres. DBA4928/4929, BNR34: 324 x 30 and 300 x 22.
// 2017 GT-R BR manual, service data: 390 x 32.6 and 380 x 30.
// https://usa.nissannews.com/en-US/releases/us-2017-nissan-gt-r-press-kit
// The caliper contours, drill spacing and casting details are schematic.
const both=[-1,1],iron=0x585e64,steel=0xa8afb5,silver=0xd2d5d7
const graphite=0x25282b,seal=0x111416,red=0xba1610
const {cos,sin,PI}=Math

// Drill the two cheeks through, leaving a vent gap between them. Reuse
// the triangulation for both halves and put the holes between adjacent ribs.
function drilled(inner,outer,depth,n,low){
  const face=new Shape()
  face.absarc(0,0,outer,0,tau,false)
  function bore(x,y,r,steps){
    const cut=new Path()
    for(let i=0;i<steps;i++){
      const a=-tau*i/steps
      cut[i?'lineTo':'moveTo'](x+r*cos(a),y+r*sin(a))
    }
    face.holes.push(cut)
  }
  bore(0,0,inner,n)
  circle(n/4,a=>{
    for(const j of [-1,0,1]){
      const b=a+(j*1.09+.5)*2*tau/n
      const r=(inner+outer)/2+j*.022
      bore(r*cos(b),r*sin(b),.00275,low?5:8)
    }
  })
  return new ExtrudeGeometry(face,{depth,bevelEnabled:false,curveSegments:n/2})
}

function rotor({disc,flange,hub,normal,at,modern,R,half,low,s}){
  const hat=modern?.099:.085,core=modern?.116:.094,n=low?40:64
  const gap=half*.48
  const ring=(color,profile)=>disc.lathe(color,hub,normal,profile,n)
  const lug=.05715
  const face=mountingFace(hat,.0331,5,lug,.011,low)
  disc.put(face,iron,at(0,0,.026),rot(Y,s===1?0:PI))
  ring(iron,[[hat-.006,.027],[hat-.006,-.01],[hat,-.01],[hat,.032],[hat-.004,.037],[hat-.009,.037]])
  const rim=modern?graphite:iron
  ring(rim,[[hat-.003,-gap],[core+.003,-gap],[core+.003,gap],[hat-.003,gap]])
  if(modern){
    // Floating bobbins and their retainers join the bell to the friction ring.
    circle(12,a=>{
      const p=d=>at(.107*cos(a),.107*sin(a),d)
      disc.disk(iron,p(.001),Z,.007,.022,10)
      disc.disk(steel,p(.013),Z,.006,.004,10)
      disc.disk(graphite,p(.015),Z,.0035,.002,6)
    })
    const cheek=drilled(core,R,half-gap,n,low)
    disc.put(cheek.clone(),steel,at(0,0,-half))
    disc.put(cheek,steel,at(0,0,gap))
  }else{
    for(const k of both){
      const path=[[core-.004,gap],[R-.001,gap],[R,gap+.001],[R,half-.001],
        [R-.001,half],[core,half],[core-.004,half-.003],[core-.004,gap]]
      if(k<0)path.reverse()
      ring(steel,path.map(([r,d])=>[r,k*d]))
    }
    ring(iron,[[hat,gap],[core,gap],[core,half-.002],[hat,half-.002]])
  }
  // Circular wear lip outside the swept pads.
  ring(silver,[[R-.001,half+.0002],[R-.003,half+.0002]])
  circle(n/2,a=>{
    const m=(core+R)/2
    disc.box(iron,at(m*cos(a),m*sin(a),0),[R-core-.003,.004,gap*2],0,rot(Z,a))
  })

  flange.disk(iron,at(0,0,-.034),Z,.069,.048,22)
  flange.disk(steel,at(0,0,.008),Z,.0328,.075,24)
  flange.disk(graphite,at(0,0,.045),Z,.024,.004,18)
  flange.disk(steel,at(0,0,.05),Z,.017,.01,6)
  circle(5,a=>{
    const b=d=>at(s*lug*cos(a),lug*sin(a),d)
    flange.disk(steel,b(.026),Z,.006,.079,10)
    flange.disk(iron,b(.066),Z,.0055,.002,8)
  })
}

// Simple raised lettering. A single unlit texture would not survive the
// inspection viewer's material changes. These strokes batch into the casting.
const letters={
  N:['00064046'],I:['2026'],S:['46160504133342413000'],
  A:['002640','1232'],b:['0600304143340401'],r:['0004','022444'],
  e:['024243341403011040'],m:['0004','03142320','23344340'],
  o:['011030414334140301']
}
function lettering(cal,point,word,color,r,d,scale){
  const width=(word.length*6-2)*.5
  for(const [i,ch] of [...word].entries()){
    for(const stroke of letters[ch]){
      let previous
      for(let j=0;j<stroke.length;j+=2){
        const p=point(r+(Number(stroke[j+1])-3)*scale,(width-6*i-Number(stroke[j]))*scale,d)
        if(previous)cal.rod(color,previous,p,scale*.47,scale*.47,5)
        previous=p
      }
    }
  }
}

export function gtrBrakes({id,item,running:r,low},{front,x,z,radius:y,pistons,sign},s,label){
  const modern=id==='r35',R=front?r.rotor:r.rotorRear
  const half=(front?r.rotorThickness:r.rotorRearThickness)/2
  const hub=[x,y,s*z],normal=[0,0,s]
  const at=(dx,dy,d)=>[x+dx,y+dy,s*(z+d)]
  const pivot={pivot:hub,dir:Z}
  const disc=item(label+'ventilated rotor','brakes',[sign*.176,.013,s*.794],pivot)
  const flange=item(label+'hub flange and wheel studs','suspension',[sign*.085,-.061,.526*s],pivot)
  rotor({disc,flange,hub,normal,at,modern,R,half,low,s})

  // Both axles have leading calipers. Mirror the outboard face, keeping the
  // local casting frame right handed so lettering reads on either side.
  const angle=PI-(modern?(front?.045:.12):(front?.176:.214))
  const u=cos(angle),v=sin(angle)
  const point=(r,t,d)=>at(u*r-s*v*t,v*r+s*u*t,d)
  const polar=(r,a,d)=>point(r*cos(a),r*sin(a),d)
  const orientation=rot(Z,angle).multiply(rot(X,s<0?PI:0))
  const cal=item(label+pistons+'-piston brake caliper','brakes',[-.282,.171,s*.598])
  const pads=item(label+'brake pads and backing plates','brakes',[-.211,-.114,s*.663])
  pads.userData.padCentre=hub[2]
  const sweep=modern?(front?.527:.416):(front?.489:.339)
  const gold=modern?0xdd842d:0xd99c3b,edge=modern?0xb8611b:0xa76a23
  const centre=R-(modern?.033:.028)
  const out=modern?.054:.05
  function band(target,color,ri,ro,a,b,lo,hi,bevel=0){
    const shape=new Shape(),steps=Math.max(2,Math.ceil((b-a)*(low?7:12)))
    for(let i=0;i<=steps;i++){
      const t=a+i*(b-a)/steps
      shape[i?'lineTo':'moveTo'](ro*cos(t),ro*sin(t))
    }
    for(let i=steps;i>=0;i--){
      const t=a+i*(b-a)/steps
      shape.lineTo(ri*cos(t),ri*sin(t))
    }
    const mesh=new ExtrudeGeometry(shape,{depth:hi-lo-2*bevel,
      bevelEnabled:bevel>0,bevelSegments:low?1:2,bevelSize:bevel,bevelThickness:bevel})
    target.put(mesh,color,point(0,0,lo+bevel),orientation)
  }
  for(const face of both){
    const arc=(target,color,r0,r1,a,lo,hi,b)=>band(target,color,r0,r1,-a,a,face>0?lo:-hi,face>0?hi:-lo,b)
    arc(pads,0x5e5045,centre-.021,R-.004,sweep*.85,half+.00045,half+.008)
    arc(pads,iron,centre-.023,R-.003,sweep*.89,half+.008,half+.011)
    arc(cal,gold,centre-.022,R+.006,sweep,half+.015,out-.004,.0035)
    const count=pistons/2
    for(let i=0;i<count;i++){
      const t=(i+.5-count/2)*(count===3?.31:.377)
      const size=count===1?.023:(i===0?.018:.02)
      const p=d=>polar(centre,t,face*d)
      cal.disk(steel,p(half+.013),normal,size-.003,.006,14)
      cal.disk(edge,p(half+.016),normal,size,.004,16)
      cal.disk(gold,p(out-.01),normal,size+.004,.02,16)
    }
    // Raised bridge between piston bosses and a smooth inscription pad.
    arc(cal,gold,centre-.013,centre+.014,sweep*.71,out-.007,out+.003,.0025)
    for(const k of both){
      const port=t=>polar(R+.005,k*sweep*.81,face*t)
      cal.disk(edge,port(out-.007),Z,.008,.011,10)
      cal.disk(silver,port(out-.001),Z,.005,.004,6)
    }
  }
  const inscribe=(r,t,d)=>polar(r,t/centre,d)
  if(modern){
    lettering(cal,inscribe,'NISSAN',seal,centre+.005,out+.0036,front?.00255:.00218)
    if(!low)lettering(cal,inscribe,'brembo',red,centre-.008,out+.0036,.00126)
  }else lettering(cal,inscribe,'brembo',red,centre,out+.0036,front?.00238:.00172)
  for(const k of both){
    const b=k*sweep*.81
    band(cal,gold,R+.006,R+.023,b-.066,b+.066,-out+.004,out-.004,.003)
    cal.disk(steel,polar(R+.012,b,0),Z,.003,out*2-.002,8)
    const p=polar(centre,b,-out+.004)
    cal.disk(iron,p,Z,.01,.02,10)
    cal.disk(steel,polar(centre,b,-out-.008),Z,.007,.008,6)
  }
  const top=-s*sweep*.82
  cal.disk(steel,polar(R-.007,top,-out),normal,.005,.016,6)
  cal.disk(seal,polar(R-.007,top,-out-.012),normal,.005,.009,8)
  cal.disk(steel,polar(centre,-s*.1,-out),normal,.008,.018,10)
  cal.path(seal,[polar(centre,-s*.1,-out-.006),polar(centre,-s*.25,-.087),
    at(-.068,.123,-.164),at(.007,.119,-.238)],.0045,low?7:12,6)
}
