import {cooling} from './amggt3Cooling.js'
import {material,seq,curve} from './bodyKit.js'
import {registerTrim} from './panelTools.js'
import {raceCockpit} from './amggt3Interior.js'

// Keep the stay mounts on the high shelf. Drop the service bay below
// the tail lamps and taper the sill between the fixed wing supports.
function cargoLiner({box,trim,rubber,skin},last){
  box(trim,(last+1.67)/2,.7775,0,1.67-last,.033,1.28,.012)
  const stations=[
    [1.66,.794,.62,.794],[1.69,.781,.61,.79],[1.75,.61,.58,.78],
    [1.78,.586,.56,.775],[2.07,.586,.464,.733],[2.19,.598,.39,.677],
    [2.27,.65,.34,.66],[2.29,.657,.32,.657]
  ]
  skin(trim,stations.map(([x,y,w,h])=>[
    [x,h,-w],[x,h,-w+.022],[x,y+.018,-w+.066],[x,y,-w+.09],
    [x,y,w-.09],[x,y+.018,w-.066],[x,h,w-.022],[x,h,w]
  ]))
  for(const s of [-1,1])box(rubber,1.928,.588,s*.231,.294,.009,.018,.004)
}

// The GT3's wheel centres, roof and sill are independent of the street GT.
// Unlettered silver works finish with a narrow turquoise lower pinstripe.
export const design={
  cooling,cargoLiner,coupe:true,raceDoors:true,details,interior:raceCockpit,register:registerTrim,
  smoke:true,flushHandles:true,noRearWiper:true,quarterDivider:false,
  firstDoor:-.48,division:.869,roofStart:.15,roofFinish:.819,deck:1.794,
  sideEnd:1.214,quarterSweep:.236,quarterTip:.152,pillarRake:-.067,
  mirrorHalfSpan:1.109,mirrorStation:-.321,mirrorRise:.013,
  sill:.087,gap:.022,lip:.034,flare:.102,crease:.021,rake:.479,
  roofProfile:{frontDrop:.063,peak:.575,rearDrop:.037,glassDrop:.386},
  haunch:{front:.488,rear:.539,power:3.2,flute:[.184,.269]},
  bonnet:{dome:-.029,wing:.039},fuelSide:1,accent:0x00aeab,
  noseRake:.049,noseHeight:.521,hoodHeight:.661,cowlHeight:.681,
  waistHeight:.676,quarterHeight:.736,tailHeight:.676,
  endStamp:(a,u,v)=>a<0?.054*curve(.41,.65,u)*curve(1,.838,v):.047*curve(.45,.28,v),
}

const both=p=>[...p.slice().reverse().map(([x,y])=>[-x,y]),...p]
const loop=p=>[...p,p[0]]
function star({oval,strip,alloy,black},face,x,y,r){
  const at=(u,v)=>face(x+u*r,y+v*r*1.71,.058)
  oval(black,(u,v)=>at(u,v),0,0,1,1,.014)
  oval(alloy,(u,v)=>at(u,v),0,0,1,1,.006)
  for(const a of [0,2.094,-2.094]){
    const b=Math.sin(a),c=Math.cos(a)
    strip(alloy,[at(.096*c,-.096*b),at(b,c),at(-.096*c,.096*b),at(0,0)],.007)
  }
}

function details(c){
  const {begin,nose,tail,flank,skin,strip,patch,line,oval,box,mesh,trim,black,
    rubber,daylight,gun,red,led,satin,accent,fx,rx,detail}=c
  const carbon=material('Carbon fibre',0x181d22,.36,.31)
  const inner=material('Dark lens',0x121721,.28,.13)
  // Louver blades follow the bonnet surface and stay with it as it opens.
  begin('Bonnet vent',[-.422,1.092,0])
  const vent=(u,t,d)=>{
    const [x,y,z]=c.hoodAt(t,u)
    return [x,y+d,z]
  }
  const duct=both([[.363,.249],[.315,.549],[.211,.63]])
  patch(black,vent,duct,.005,.003)
  line(gun,vent,loop(duct),.008,.006)
  for(const s of [1,-1]){
    for(let i=0;i<7;i++){
      const t=.278+i*.045,w=.341-.007*i
      patch(carbon,vent,[[s*.021,t],[s*w,t],[s*(w-.009),t+.026],[s*.021,t+.026]],.014,.008)
    }
    for(let i=0;i<6;i++){
      const t=.278+i*.038
      line(black,vent,[[s*.731,t],[s*.857,t-.008]],.006,.012)
    }
  }
  begin('Panamericana grille and vertical vanes',[-1,.05,0])
  const grille=both([[.422,.885],[.519,.851],[.641,.676],[.602,.309],[.532,.207],[.435,.176]])
  patch(rubber,nose,grille,.015)
  line(carbon,nose,loop(grille),.027,.015)
  for(let i=-7;i<=7;i++){
    const u=i*.075
    const lower=.201+.064*(i/7)**4,upper=.868-.082*(i/7)**6
    line(gun,nose,[[u,lower],[u*1.055,.581],[u*.948,upper]],.035,.011)
    line(satin,nose,[[u,lower],[u*1.055,.581],[u*.948,upper]],.044,.003)
  }
  star(c,nose,0,.544,.155)
  begin('GT3 carbon splitter',[-.819,-.153,0])
  skin(carbon,seq(60,t=>{
    const u=t*2-1,[x,,z]=nose(u,.01,.06)
    return [[fx+.03,.078,z],[x,.078,z],[x,.056,z],[fx+.03,.056,z]]
  }))
  strip(accent,seq(48,t=>{const [x,,z]=nose(t*2-1,.01,.061);return [x,.074,z]}),.004)
  begin('Trunk lip and plate',[.666,.627,0])
  patch(carbon,tail,both([[.802,.974],[.737,1.031]]),.022,.02)
  star(c,tail,0,.726,.048)
  begin('Rear carbon diffuser and strakes',[.87,-.209,0])
  const grilleBack=both([[.617,.586],[.84,.473],[.763,.08],[.547,.012]])
  patch(black,tail,grilleBack,.021)
  mesh(gun,tail,grilleBack,detail===1?.067:.046,.03)
  for(let i=-4;i<=4;i++){
    const z=i*.142
    box(carbon,2.175,.143,z,.376,.038,.142)
    box(trim,2.205,.176,z,.357,.202,.014)
  }
  box(led,2.402,.345,0,.048,.072,.092,.009)
  begin('Fixed race wing and uprights',[.849,.906,0])
  skin(carbon,seq(34,t=>{
    const z=(t*2-1)*.94,x=2.004+.062*(z/.95)**2
    return [[x,1.137,z],[x+.076,1.119,z],[x+.341,1.17,z],[x+.348,1.184,z],[x+.073,1.159,z],[x,1.137,z]]
  }))
  for(const s of [1,-1]){
    box(carbon,2.242,1.123,s*.946,.387,.196,.012,.004)
    box(accent,2.228,1.194,s*.953,.356,.008,.003)
    for(const x of [2.086,2.232])c.rod(gun,[x+.025,.81,s*.444],[x,1.137,s*.444],.022)
  }

  for(const s of [-1,1]){
    const side=s===1?'Driver ':'Passenger '
    const front=(u,v,d)=>nose(u*s,v,d),rear=(u,v,d)=>tail(u*s,v,d)
    const at=(x,y,d)=>flank(s,x,y,d)
    begin(side+'race air inlet and dive planes',[-.572,.121,s*.734])
    const opening=[[.643,.274],[.725,.6],[.92,.648],[.871,.204],[.743,.149]]
    patch(black,front,opening,.022)
    line(carbon,front,loop(opening),.032,.014)
    for(const h of [.18,.388])patch(carbon,front,[[.713,h],[.867,h+.019],[.989,h+.19],[.995,h+.135],[.884,h-.036],[.779,h-.045]],.063,.059)
    begin(side+'LED racing headlight',[-.691,.523,s*.643])
    const lamp=[[.558,.851],[.659,.975],[.914,.994],[.957,.773],[.886,.657],[.692,.687]]
    patch(inner,front,lamp,.02)
    line(gun,front,loop(lamp),.024,.007)
    for(const u of [.72,.822]){
      oval(satin,(a,b)=>front(a,b,.028),u,.813,.041,.069,.008)
      oval(daylight,(a,b)=>front(a,b,.029),u,.813,.03,.052,.006)
    }
    line(daylight,front,[[.609,.872],[.676,.946],[.851,.948],[.921,.819]],.031,.008)
    begin(side+'fender extractor vanes',[-.59,.31,s*.635])
    patch(carbon,at,[[-.934,.704],[-.516,.669],[-.582,.397],[-.803,.426]],.012)
    for(let i=0;i<3;i++)line(gun,at,[[-.875+i*.102,.685],[-.751+i*.078,.437]],.02,.011)
    begin(side+'flat floor and sill',[0,-.232,s*.69])
    patch(carbon,at,[[-.94,.241],[.929,.238],[.926,.064],[-.929,.064]],.06,.061)
    line(accent,at,[[-.917,.087],[.39,.089],[.906,.104]],.065,.007)
    begin(side+'LED rear lamp',[.687,.397,s*.55])
    const lens=[[.345,.827],[.768,.902],[.938,.863],[.898,.714],[.743,.703],[.417,.732]]
    patch(inner,rear,lens,.014)
    line(red,rear,loop(lens),.018,.008)
    for(const y of [.779,.819])line(led,rear,[[.42,y],[.758,y+.029],[.89,y+.005]],.024,.006)
    line(red,at,[[rx-.178,.755],[rx,.736]],.008,.005)
  }
}
