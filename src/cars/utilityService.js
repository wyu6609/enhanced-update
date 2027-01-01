import {X,Y,Z,axis,circle,lerp} from './castings.js'

const soft=0x171b20,nylon=0x252c32,iron=0x495461,silver=0xb3bec5,cast=0x88969f
const brass=0xb88846,copper=0xad5e36,satin=0x343d48,steel=0x808990
const both=[-1,1]
const add=(a,b)=>a.map((v,i)=>v+b[i])

// Body coordinates in metres. The engine's local crank frame uses millimetres.
// Both builders reference these same cooler ports and air filter coordinates.
export const utilityLayout={
  explorer:{
    battery:[-1.824,.806,-.41],filter:[-1.531,.795,.333],
    core:[-2.23,.642,0],height:.133,hotSide:-1,
    inlet:[[-1.675,.83,.287],[-1.777,.878,.084],[-1.775,.858,-.149],[-1.62,.78,-.24],
      [-1.558,.691,-.244],[-1.55,.61,-.232],[-1.54,.605,-.208]],
    hot:[[-2.23,.642,-.545],[-2.179,.642,-.605],[-2.053,.642,-.606],[-1.955,.642,-.531],
      [-1.809,.64,-.309],[-1.661,.644,-.328],[-1.523,.604,-.301]],
    cold:[[-2.23,.642,.545],[-2.174,.642,.606],[-2.054,.642,.606],[-1.945,.642,.507],
      [-1.863,.592,.314],[-1.807,.592,.182],[-1.759,.615,.157]],
  },
  everest:{
    battery:[-1.533,.959,.353],filter:[-1.799,.976,.383],
    core:[-1.95,1.006,0],height:.115,hotSide:-1,
    inlet:[[-1.737,1.043,.241],[-1.704,1.059,.014],[-1.72,1.024,-.229],[-1.663,.933,-.32],
      [-1.611,.779,-.319],[-1.574,.742,-.319]],
    hot:[[-1.95,1.006,-.384],[-1.916,.964,-.354],[-1.881,.827,-.298],
      [-1.826,.714,-.337],[-1.703,.719,-.37],[-1.58,.739,-.416]],
    cold:[[-1.95,1.006,.383],[-1.927,1.035,.395],[-1.902,1.062,.302],
      [-1.866,.995,.148],[-1.817,.979,.027],[-1.731,.979,0]],
  },
  captiva:{
    battery:[-1.842,.756,.434],filter:[-1.558,.785,-.484],
    core:[-2.007,.837,0],height:.112,hotSide:1,
    inlet:[[-1.423,.765,-.438],[-1.364,.67,-.382],[-1.387,.543,-.281],[-1.387,.543,-.225]],
    hot:[[-2.007,.837,.365],[-1.973,.906,.396],[-1.876,.936,.358],[-1.729,.781,.247],
      [-1.591,.702,.212],[-1.395,.674,.187],[-1.322,.673,.064],[-1.319,.633,-.139],[-1.31,.569,-.176]],
    cold:[[-2.007,.837,-.373],[-1.945,.799,-.444],[-1.914,.706,-.456],
      [-1.808,.622,-.467],[-1.745,.575,-.434]],
  },
}

function clipped(g,points,r,material=soft){
  g.path(material,points,r,Math.max(15,4*points.length),10)
  for(const end of [false,true]){
    const p=points.at(end?-1:0),q=points.at(end?-2:1)
    const n=axis(p,q)
    g.disk(nylon,p,n,r*1.18,r*1.15,16)
    g.disk(silver,lerp(p,q,.15),n,r*1.1,r*.31,16)
  }
}

function port(layout,side){
  return add(layout.core,[0,0,.319*side])
}

// Keep the three ducts separate in Boost. Neither the inlet nor the return
// includes a second cooler inside the engine bay.
export function utilityIntake({id,surface,make,local,crankEnd},tx,ty,tz,plenumX,plenumY){
  const fit=utilityLayout[id]
  const {hotSide:s,filter,inlet,hot,cold}=fit
  const duct=(name,offset,color,r,path,end,collar)=>{
    surface(make('boost',name,offset),({tube,sleeve})=>{
      tube(color,r,[...path.map(local),end])
      if(collar)sleeve(steel,...collar)
    })
  }
  // Offset the elbow down at the scroll to clear the nearest exhaust runner.
  const neck=ty-(id==='everest'?0:id==='explorer'?8:4)
  duct('Air cleaner outlet and compressor inlet duct',[.16,.35,-.26],soft,24,
    [filter,...inlet],[tx,neck,tz-76],[tx,neck,tz-79,28.5,22,7])
  duct('Hot charge pipe to intercooler',[.42,-.18,-.37],iron,22,
    [port(fit,s),...hot],[tx+50,ty,tz-36])
  duct('Cold charge pipe to throttle body',[-.47,.19,-.34],nylon,23,
    [port(fit,-s),...cold],[plenumX,plenumY,-crankEnd-42],[plenumX,plenumY,-crankEnd-48,32,22,12])
}

export function utility({id,make,radiator}){
  const fit=utilityLayout[id]
  const {battery:[x,y,z],core,height}=fit
  const tray=make('12 V battery tray, battery and hold-down bridge','battery',[-.37,.36,Math.sign(z)*.74])
  tray.box(iron,[x,y-.101,z],[.25,.019,.168],.005)
  tray.box(nylon,[x,y,z],[.213,.184,.141],.009)
  tray.box(satin,[x,y+.086,z],[.225,.02,.148],.004)
  tray.box(steel,[x,y+.103,z],[.023,.009,.179],.003)
  for(const d of both){
    tray.disk(silver,[x,y,z+d*.08],Y,.005,.224,10)
    tray.disk(steel,[x,y+.116,z+d*.08],Y,.009,.01,6)
    tray.disk(cast,[x+d*.078,y+.105,z-.034],Y,.012,.027)
  }
  tray.box(0xae2824,[x-.08,y+.12,z-.032],[.049,.034,.058],.007)
  const fuse=make('fused distribution block and battery ground','battery',[.19,.32,.71*Math.sign(z)])
  const bx=x+.229
  fuse.box(soft,[bx,y+.04,z],[.168,.114,.132],.009)
  fuse.box(satin,[bx,y+.103,z],[.177,.018,.14],.006)
  clipped(fuse,[[x-.08,y+.122,z-.053],[x-.085,y+.105,z-.109],[x+.079,y+.067,z-.106],
    [bx,y+.054,z-.063]],.009)
  fuse.rod(copper,[x+.078,y+.11,z-.034],[x+.126,y+.103,z-.044],.006)
  fuse.path(soft,[[x+.126,y+.103,z-.044],[x+.13,y-.061,z-.044],[x+.118,y-.096,z-.044]],.007)
  const cross=make('radiator stay, weatherstrip and latch','frame',[-.72,.43,0])
  const a=radiator.mid[0]+.028,h=radiator.hi[1]+.019
  cross.box(nylon,[a,h,0],[.078,.025,.71],.007)
  cross.box(soft,[a+.036,h+.014,0],[.011,.013,.693],.004)
  cross.box(cast,[a,h+.018,0],[.044,.011,.088],.003)
  cross.box(soft,[a,h+.023,0],[.03,.009,.048])
  for(const s of both){
    for(let i=1;i<=4;i++)cross.disk(iron,[a-.018,h+.015,s*.079*i],Y,.009,.008,8)
    cross.box(iron,[a-.021,h-.02,s*.33],[.027,.031,.024],.003)
  }
  const cooler=make('front charge air intercooler, end tanks and clamps','boost',[-.58,-.21,-.26])
  cooler.box(iron,core,[.037,height,.616],.005)
  for(let j=-7;j<=7;j++)cooler.box(steel,add(core,[-.02,j*height/16,0]),[.005,.003,.61])
  for(const s of both){
    const p=port(fit,s)
    cooler.box(nylon,p,[.052,height+.01,.035],.006)
    cooler.disk(iron,add(p,[0,0,s*.023]),Z,.028,.03,20)
    cooler.disk(silver,add(p,[0,0,s*.039]),Z,.028,.008,20)
    for(const t of both)cooler.disk(silver,add(p,[-.029,t*height*.39,0]),X,.006,.009,6)
  }
}

export function diesel({make}){
  // MY23 RHD Everest. Ford's "Draining the Fuel Filter Water Trap" places
  // the separator under the driver-side frame rail, away from the hot bank.
  const filter=make('fuel filter, priming head and water separator','engine',[.11,-.29,-.64])
  const base=[-.51,.322,-.476]
  filter.disk(nylon,base,Y,.051,.11,24)
  filter.disk(cast,add(base,[0,.064,0]),Y,.055,.029,22)
  filter.disk(0x926440,add(base,[0,-.063,0]),Y,.047,.018,20)
  filter.disk(soft,add(base,[0,-.081,0]),Y,.018,.018,10)
  circle(12,a=>filter.disk(satin,add(base,[.051*Math.sin(a),0,.051*Math.cos(a)]),Y,.004,.093,7))
  const pickup=[.415,.441,.148]
  clipped(filter,[pickup,[.38,.414,.112],[.284,.374,-.057],[.129,.361,-.329],
    [-.22,.356,-.409],add(base,[0,.061,.043])],.006)
  const pump=make('high-pressure fuel pump, metering valve and spill line','engine',[-.46,.34,.39])
  const p=[-1.717,.896,-.131]
  pump.disk(cast,p,X,.049,.107,24)
  pump.disk(iron,add(p,[-.057,0,0]),X,.053,.021,22)
  pump.disk(nylon,add(p,[0,.05,0]),Y,.024,.044)
  clipped(pump,[add(base,[-.046,.064,0]),[-.824,.353,-.349],[-1.117,.365,-.363],
    [-1.145,.438,-.363],[-1.145,.543,-.363],[-1.246,.553,-.375],[-1.287,.583,-.414],
    [-1.301,.75,-.415],[-1.295,.834,-.39],
    [-1.481,.872,-.357],[-1.586,.866,-.267],
    [-1.70,.876,-.231],p],.007)
  pump.disk(soft,[-1.145,.438,-.363],Y,.016,.013,14)
  const rail=make('formed steel common-rail feeds and six leak-off unions','engine',[.08,.68,.07])
  for(const s of both){
    const start=[-1.612,.919,.086*s]
    clipped(rail,[p,[-1.713,.952,.076*s],[-1.65,.977,.099*s],start],.004,silver)
    const row=s>0?-1.545:-1.57
    for(let i=0;i<3;i++){
      const u=[row+.097*i,.919,.086*s]
      rail.disk(brass,add(u,[0,.005,0]),Y,.009,.017,6)
      rail.path(silver,[u,add(u,[0,.082,s*.044]),add(u,[0,.084,s*.096]),add(u,[0,.029,s*.1])],.004,12)
    }
  }
}
