import {ExtrudeGeometry,Shape} from 'three'
import {Z} from './castings.js'

// 2019 X290 GT 63 S compound brakes. Both calipers trail the axle.
// Disc face and pad clearance use the same datum as operatingFlow.
// Local profiles are in mm, measured radially, tangentially and outboard.
const graphite=0x23272c,iron=0x464950,steel=0xa0a6ad,black=0x101318
const pair=[-1,1]
const mm=1/1000

export function gt63Caliper({cal,pads,front,point,s,half,r,low}){
  const paint=r.caliper,h=half/mm
  const at=(x,y,z)=>point(x*mm,y*mm,z*mm)
  const bolt=(target,c,x,y,d,radius,depth,n=12)=>
    target.disk(c,at(x,y,d),Z,radius*mm,depth*mm,n)
  function profile(target,c,path,a,b,edge=0){
    const outline=new Shape()
    for(const [i,[x,y]] of path.entries())outline[i?'lineTo':'moveTo'](x*mm,y*mm)
    outline.closePath()
    const g=new ExtrudeGeometry(outline,{depth:(Math.abs(b-a)-2*edge)*mm,
      bevelEnabled:!!edge,bevelSize:edge*mm,bevelThickness:edge*mm,
      bevelSegments:low?1:2,steps:1})
    target.put(g,c,at(0,0,s>0?Math.min(a,b)+edge:Math.max(a,b)-edge))
  }
  // Trace the upper half of each casting, then return along its lower edge.
  const mirror=path=>[...path,...path.slice(1,-1).reverse().map(([x,y])=>[x,-y])]
  const padThickness=front?17:18
  const back=h+.5+padThickness
  for(const f of pair){
    // Brembo P 50 164 and P 50 132 service envelopes, including the ears
    // and backing plates. The two faces remain independently animatable.
    const pad=(color,path,a,b)=>profile(pads,color,path,f*a,f*b)
    const plate=front
      ? [[198,0],[197,21],[193,44],[185,63],[184,68],[180,78],[177,84],[173,94.5],[164,94.5],[158,88],
        [156,94.5],[135,94.5],[132,87],[116,87],[105,78],[105,64],[113,45],[119,23],[121,0]]
      : [[180,0],[177,30],[169,57],[163,63],[154,63],[154,73],[140,73],
        [137,62],[125,62],[121,58],[121,47],[126,24],[128,0]]
    const block=front
      ? [[192,0],[190,24],[185,48],[177,73],[170,83],[124,83],[109,73],
        [109,65],[117,46],[123,22],[125,0]]
      : [[177,0],[175,24],[169,49],[163,58],[130,58],[125,51],[130,26],[132,0]]
    pad(iron,mirror(plate),back-5,back-1)
    pad(graphite,mirror(block),back-1,back)
    pad(0x564d46,mirror(block),h+.5,back-5)
    if(front)for(const t of pair){
      bolt(pads,graphite,167,t*87,f*(back-3),6.3,6)
      bolt(pads,steel,167,t*87,f*(back-.7),3,1.4,6)
      // Exposed end shims step down from the chamfer of the friction block.
      pad(0x858382,[[174,83*t],[175,89*t],[134,91*t],[121,85*t],[119,83*t]],h+5,back-5)
    }
    if(f<0){
      const outer=front?192:175
      pads.box(black,at(outer,22,-back+4),[.009,.012,.006],.001)
      pads.box(steel,at(outer+3,22,-back+2),[.004,.006,.003],.0005)
    }
  }

  if(front){
    // Opposed banks, with three staggered piston bores per bank. The
    // outboard face is a continuous curved casting over the piston cups.
    const wall=mirror([[212,0],[210,14],[200,22],[195,41],[195,59],
      [187,81],[175,98],[158,111],[137,113],[116,105],[104,90],
      [102,78],[109,62],[118,46],[124,21],[126,0]])
    for(const f of pair){
      profile(cal,paint,wall,40*f,61*f,3)
      for(const [t,size] of [[-56,19],[0,18],[56,17]]){
        const x=Math.sqrt(158**2-t**2)
        bolt(cal,steel,x,t,f*(back+3),size-3,6,16)
        bolt(cal,graphite,x,t,f*(back+5),size,3,16)
        bolt(cal,paint,x,t,f*51,size+5,21,18)
      }
      for(const t of pair){
        // Rounded shoulders over the end pistons.
        profile(cal,paint,[[187,75*t],[182,91*t],[170,110*t],[151,106*t],
          [138,87*t],[145,67*t],[163,65*t]],f*40,f*62,2)
      }
    }
    profile(cal,paint,mirror([[183,0],[178,38],[164,75],[151,92],
      [132,95],[117,83],[122,68],[133,49],[141,22],[143,0]]),59,65,2)
    for(const t of pair){
      const bridge=[[198,57],[198,67],[194,79],[185,98],[176,109],
        [171,111],[168,108],[171,102],[179,89],[185,76],[191,59]]
      // Keep the underside concentric with the 390 mm disc.
      profile(cal,paint,bridge.map(([x,y])=>[x,y*t]),-52,52,2)
      bolt(cal,steel,189,t*68,0,3.5,118)
      bolt(cal,black,189,t*68,60,4,4)
      bolt(cal,iron,189,t*68,62,2,1.5,6)
      // A folded anti-rattle leaf bears against the two retaining pins.
      for(const f of pair){
        const a=at(204,0,f*25),b=at(200,t*32,f*25),c=at(192,t*68,f*25)
        cal.bar(steel,a,b,.002,.011)
        cal.bar(steel,b,c,.002,.011)
      }
    }
    bolt(cal,steel,205,0,0,6.4,122,18)
    bolt(cal,black,205,0,61,9,5,16)
    bolt(cal,iron,205,0,64,5,2,6)
    cal.box(steel,at(199,0,0),[.003,.013,.062])
    lettering(cal,at,s,164,65.5,1)
  }else{
    // Floating rear caliper. The carrier straddles the disc. Both slider
    // bellows sit inboard, beside the electric parking brake motor.
    const palm=mirror([[188,0],[184,34],[175,51],[145,48],[129,36],[126,17],[126,0]])
    profile(cal,paint,palm,back+.5,56,3)
    profile(cal,paint,palm,-back-6,-58,3)
    for(const t of pair){
      const finger=path=>path.map(([x,y])=>[x,y*t])
      profile(cal,paint,finger([[175,54],[161,80],[147,89],[123,82],[119,72],
        [127,58],[149,60],[163,52]]),34,49,2.5)
      profile(cal,paint,finger([[189,35],[192,39],[188,56],[179,77],[170,88],
        [165,89],[164,86],[168,78],[174,65],[179,47],[182,36]]),-53,42,2)
      profile(cal,paint,finger([[190,14],[193,20],[190,37],[185,50],[181,54],
        [178,51],[182,34],[184,14]]),-44,43,2)
      cal.box(steel,at(148,t*63,33),[.02,.004,.004],.001)
      bolt(cal,paint,144,t*71,-47,14,29)
      bolt(cal,steel,144,t*71,-64,6,34)
      for(let j=0;j<4;j++)bolt(cal,graphite,144,t*71,-58-j*4,10,3)
      bolt(cal,iron,144,t*71,-79,8,6,6)
    }
    bolt(cal,steel,151,0,-34,21,5,18)
    bolt(cal,paint,151,0,-56,28,41,20)
    bolt(cal,black,151,0,-79,27,9,18)
    cal.box(graphite,at(150,-17,-91),[.049,.084,.025],.008)
    bolt(cal,black,147,-41,-102,17,31,16)
    cal.box(black,at(145,-64,-106),[.022,.027,.016],.003)
    lettering(cal,at,s,156,56.5,.58)
  }
  // The hose end remains discoverable by the hydraulic circuit builder.
  const feed=front?155:152
  bolt(cal,steel,feed,33,-64,8,22,8)
  bolt(cal,iron,feed,33,-73,5.5,7,6)
  bolt(cal,0xb09154,feed+6,front?82:42,-60,5,22,6)
  bolt(cal,black,feed+6,front?82:42,-73,6,9)
  cal.path(black,[at(feed,33,-73),at(feed,81,-114),at(72,124,-181),at(7,119,-238)],.005,low?7:12,6)
}

// Raised black lettering on the curved outboard face reads upright from
// either side. Short strokes merge into the same mesh as the caliper.
function lettering(cal,at,side,radius,depth,scale){
  function point(u,v){
    const a=-side*(u-50)*scale/radius
    const r=radius+(v-6)*scale
    return at(r*Math.cos(a),r*Math.sin(a),depth)
  }
  function stroke(a,b,c,d,w=2.9){
    cal.bar(black,point(a,b),point(c,d),mm*w*scale,.0015)
  }
  for(let j=0;j<5;j++)stroke(2+j*5.25,0,10+j*5.25,12,4.5-.59*j)
  for(const line of [
    [30,0,38,12],[37,12,52,12],[51,12,51,0],[34,4,51,4],
    [56,0,56,12],[55,12,66,5],[66,5,77,12],[76,12,76,0],
    [100,12,81,12],[82,12,82,0],[81,0,99,0],[99,0,99,6],[99,6,90,6]
  ])stroke(...line)
}
