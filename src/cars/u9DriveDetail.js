import {circle,Y,Z,axis,add} from './castings.js'

// 2024 U9, four independently controlled 240 kW permanent-magnet machines.
// https://www.yangwangauto.com/car-u9-detail?forcePlat=h5
// https://media.byd.com/section/e4-platform/?lang=eng
// Covers, winding pattern, fixings and loom runs illustrate the architecture.
// Dimensions are fitted to the viewer's bearing centres, not factory CAD.
const dark=0x202a33,iron=0x4e5e69,alloy=0x91a1ad,steel=0xd3dce0
const copper=0xe18437,orange=0xff680b,insulator=0x8c4920

export function u9DriveDetail({x,y,z,k,s,mx,my,bx,by,d,out,iy,radius,cover,rotor,stator,output:wheelOutput,casting,inv,control,cable},low){
  const n=low?12:28
  const wheelward=[0,0,s],centre=[mx,my,z]
  const face=(a,r,w)=>[mx+r*Math.cos(a),my+r*Math.sin(a),z+s*w]

  // Group the laminated steel into visible bands instead of modelling each
  // sheet. The edges are recessed within the bore of the cooling jacket.
  const count=low?5:12,pitch=2*(d-.017)/count
  for(let i=0;i<count;i++){
    const w=-d+.017+i*pitch
    stator.lathe(i%2?0x788591:0x81909d,centre,Z,[
      [radius-.002,w],[radius,w+.001],[radius,w+pitch-.001],[radius-.002,w+pitch]
    ],36)
  }
  circle(6,a=>stator.bar(iron,face(a,.134,-d+.017),face(a,.134,d-.017),.0025,.0025))

  // Stagger the end turns between neighbouring conductor slots. Leave the
  // air gap open. The end plates and bearing journals turn with the rotor.
  for(const sign of [-1,1]){
    const bend=Math.PI/32
    circle(low?16:32,(a,i)=>{
      const nose=face(a+bend,.095,sign*(d-.012))
      stator.bar(i%2?copper:0xb45c22,face(a,.103,sign*(d-.02)),nose,.007,.007)
      stator.bar(copper,nose,face(a+2*bend,.103,sign*(d-.02)),.007,.007)
    })
    const dir=[0,0,s*sign]
    rotor.lathe(alloy,centre,dir,[[.018,.095],[.065,.095],[.065,.098],[.043,.098],
      [.039,.102],[.026,.102],[.026,.108],[.018,.108],[.018,.095]],n)
    circle(low?6:10,a=>{
      rotor.disk(dark,face(a,.053,.098*sign),Z,.007,.002,8)
      if(!low)rotor.disk(steel,face(a,.033,.103*sign),Z,.003,.004,6)
    })
  }
  // Inboard resolver flange and radial casting webs. The outer ends seat at
  // the through-bolts already on the motor jacket.
  cover.lathe(steel,centre,[0,0,-s],[[.074,d+.005],[.086,d+.005],[.086,d+.014],
    [.079,d+.016],[.074,d+.016],[.074,d+.005]],n)
  circle(low?4:8,a=>{
    cover.bar(alloy,face(a,.083,-d-.01),face(a,.151,-d-.006),.009,.009)
    cover.disk(iron,face(a,.147,-d-.007),Z,.01,.012,10)
    cover.disk(steel,face(a,.147,-d-.015),Z,.006,.006,6)
  })

  // The two reduction stages share a ribbed outboard bearing carrier.
  // Its output lip is annular so the splined wheel stub passes through it.
  const cap=(x,y)=>[x,y,out+s*.052]
  const input=cap(mx,my),counter=cap(bx,by),output=cap(x,y)
  for(const [a,b] of [[input,counter],[counter,output],[input,output]]){
    const dir=axis(a,b)
    casting.bar(alloy,add(a,dir,.036),add(b,dir,-.036),.012,.013)
  }
  for(const p of [input,counter,output]){
    casting.lathe(steel,p,wheelward,[[.028,-.006],[.041,-.006],[.041,.005],
      [.038,.008],[.028,.008],[.028,-.006]],n)
    if(p!==output){
      casting.disk(dark,add(p,wheelward,.003),wheelward,.028,.008,n)
      casting.disk(iron,add(p,wheelward,.008),wheelward,.022,.004,n)
    }
  }
  casting.lathe(iron,output,wheelward,[[.026,.005],[.036,.005],[.032,.014],
    [.026,.014],[.026,.005]],n)

  // Stepped shoulder and bright retaining ring on the rotating output,
  // separate from the surrounding stationary carrier.
  wheelOutput.lathe(alloy,[x,y,out],wheelward,[[.024,.012],[.033,.012],[.033,.017],
    [.03,.019],[.026,.019],[.026,.027],[.024,.027]],n)
  wheelOutput.lathe(steel,[x,y,out],wheelward,[[.024,.032],[.025,.032],[.025,.035],[.024,.035]],n)

  // A perimeter gasket, bridge lugs and a service identification plate sit
  // on the controller. Its board stays with the power stage in cutaway.
  inv.box(iron,[mx,iy+.029,z],[.266,.004,.255],low?0:.002)
  for(const sign of [-1,1]){
    const a=mx+sign*.116
    inv.box(alloy,[a,iy+.045,z],[.019,.009,.239],low?0:.003)
    for(const w of [-.101,0,.101])inv.disk(steel,[a,iy+.051,z+w],Y,.006,.006,6)
    // Each half meets the matching inverter at the centre plane.
    inv.box(iron,[mx+sign*.083,iy-.017,s*.043],[.052,.029,.086],low?0:.005)
    inv.disk(steel,[mx+sign*.083,iy,s*.021],Y,.009,.009,6)
  }
  inv.box(dark,[mx,iy+.05,z],[.099,.004,.052],low?0:.002)
  inv.box(0xf3b336,[mx-.033,iy+.0525,z],[.022,.002,.032])
  if(!low){
    const point=(a,b)=>[mx-.033+a,iy+.054,z+b]
    const bolt=[point(.005,-.012),point(-.005,.001),point(.005,-.001),point(-.005,.012)]
    for(let i=1;i<bolt.length;i++)inv.bar(dark,bolt[i-1],bolt[i],.002,.002)
  }
  for(const w of [-.011,0,.011])inv.box(steel,[mx+.013,iy+.0525,z+w],[.049,.002,.004])
  for(const sign of [-1,1]){
    const u=mx-k*(.089+.016*sign)
    control.box(insulator,[u,iy+.009,z],[.014,.011,.211])
    control.box(copper,[u,iy+.015,z],[.011,.005,.202])
    for(const w of [-.07,0,.07]){
      control.box(copper,[u+k*.017,iy+.016,z+w+sign*.014],[.036,.004,.009])
      if(!low)control.disk(steel,[u,iy+.02,z+w+sign*.014],Y,.004,.006,6)
    }
  }
  for(const w of [-.07,0,.07]){
    const v=z+w
    control.disk(steel,[mx+k*.092,iy+.025,v],Y,.006,.008,6)
    control.box(orange,[mx+k*.116,iy-.032,v],[.019,.028,.027],low?0:.004)
    if(!low)for(let i=-2;i<=2;i++){
      control.box(iron,[mx+.023*i,iy+.026,v],[.017,.004,.026])
      control.box(steel,[mx+.023*i,iy+.029,v],[.012,.003,.018])
    }
  }

  // Both HV cores use the same path coordinates as the animated supply.
  // Cable strain reliefs belong to the unplugged loom in exploded view.
  const path=cable.userData.powerPath
  for(const w of [z-.022,z+.022]){
    for(const [p,next] of [[path[0],path[1]],[path.at(-1),path.at(-2)]]){
      const port=[p[0],p[1],w],dir=axis(p,next)
      cable.disk(dark,add(port,dir,.037),dir,.016,.036,10)
      cable.disk(orange,add(port,dir,.041),dir,.018,.008,10)
      if(!low)cable.disk(steel,add(port,dir,.054),dir,.015,.004,10)
    }
  }
  cable.box(dark,[mx-k*.141,iy+.021,z],[.023,.012,.081],low?0:.003)
  cable.box(orange,[mx-k*.141,iy+.028,z],[.019,.006,.036])
}
