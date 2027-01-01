import {material,mix,seq} from './bodyKit.js'
import {optics} from './f90Optics.js'

// G06 LCI. Heights above ground and half-widths in metres. The BMW four-view
// fixes the principal edges. The M60i photos supply the slat pattern, lamp
// graphics and inset shapes. Local bevels and vent depths are estimates.
const sides=[-1,1]
const close=p=>[...p,p[0]]
const pair=p=>[...p.slice().reverse().map(([x,y])=>[-x,y]),...p]
const name=s=>s>0?'Driver':'Passenger'
const surround=[[0,.909],[.018,.91],[.032,.931],[.055,.945],[.092,.955],
  [.182,.964],[.292,.968],[.36,.967],[.397,.961],[.435,.944],[.461,.924],
  [.479,.891],[.503,.824],[.505,.808],[.499,.788],[.465,.748],[.404,.69],
  [.37,.67],[.326,.66],[.113,.655],[.078,.658],[.061,.667],[.041,.694],[.017,.734],[0,.734]]
const throat=[[.035,.884],[.038,.9],[.046,.912],[.061,.922],[.099,.93],
  [.184,.94],[.291,.944],[.357,.944],[.39,.939],[.42,.925],[.438,.908],
  [.454,.882],[.479,.82],[.48,.81],[.475,.798],[.446,.765],[.387,.711],
  [.359,.694],[.321,.685],[.113,.68],[.088,.681],[.078,.687],[.061,.708],[.038,.751],[.035,.767]]
const duct=close([[.422,.405],[.498,.536],[.543,.599],[.59,.635],[.624,.652],
  [.646,.644],[.657,.627],[.696,.501],[.694,.476],[.59,.351],[.562,.344],[.433,.345],[.416,.362]])
const scoop=close([[.443,.4],[.515,.525],[.559,.584],[.597,.613],[.623,.623],
  [.628,.62],[.634,.613],[.67,.498],[.668,.486],[.577,.375],[.556,.37],[.446,.37],[.44,.379]])
// Beyond .95 the chart continues rearward around the lamp return.
const lamp=[[.492,.904,.897],[.536,.914,.838],[.552,.918,.827],[.58,.925,.824],
  [.723,.958,.836],[.827,.983,.849],[.891,.99,.856],[.935,.99,.863],
  [.95,.99,.865],[1.027,.993,.873],[1.106,.99,.9],[1.148,.976,.915],[1.161,.952,.931]]

export function x6Front(c,flag){
  const {begin,nose,flank,fx,skin,patch,strip,line,oval,black,gun,trim,satin,
    rubber,lens,daylight,amber,detail}=c
  const project=optics(c)
  const ebony=material('X6 gloss surround',0x16191e,.46,.16)
  const grille=material('Cooler vanes',0x33393f,.33,.41)
  const clear=material('X6 lamp cover',0xaac3df,.09,.08,0,.115)
  daylight.toneMapped=false
  function point(x,y,d=0){
    const a=Math.abs(x),s=Math.sign(x)
    if(a>.95)return flank(s,fx+a-.95,y,d*(1-.52*Math.min(1,(a-.95)/.18)))
    const v=(y-.285)/.715
    const width=nose(.64,v)[2]/.64
    const u=s*(a<.72?a/width:mix(.72/width,1,(a-.72)/.23))
    const relief=1-.24*Math.max(0,1-a/.33)*Math.max(0,Math.min(1,(.76-y)/.067))
    return nose(u,Math.min(1,v+(y-nose(u,v)[1])/.715),d*relief)
  }
  function fold(at,m,...layers){
    const rows=layers.map(()=>[])
    for(let i=1;i<layers[0][1].length;i++){
      const n=Math.max(...layers.map(([,p])=>{
        const [x,y]=p[i-1],[u,v]=p[i]
        return Math.max(1,Math.ceil(Math.hypot(u-x,v-y)/(Math.max(x,u)>.71?.009:.024)))
      }))
      layers.forEach(([d,p],j)=>{
        const [x,y]=p[i-1],[u,v]=p[i]
        for(let k=i===1?0:1;k<=n;k++)rows[j].push(at(mix(x,u,k/n),mix(y,v,k/n),d))
      })
    }
    skin(m,rows)
  }
  begin('Twin kidney grille and forward camera',[-1.312,.275,0])
  for(const s of sides){
    const at=(x,y,d)=>point(s*x,y,d)
    patch(rubber,at,throat,.004,0)
    patch(ebony,at,[[0,.909],[.035,.89],[.035,.743],[0,.734]],.015,.015)
    fold(at,ebony,[0,surround],[.019,surround],[.024,throat],[.004,throat])
    fold(at,ebony,[.004,[throat.at(-1),throat[0]]],[.023,[throat.at(-1),throat[0]]])
    // Fine horizontal vanes sit behind the diagonal braces and five pairs
    // of bowed vertical blades in each opening.
    const count=detail>1?19:10
    for(let i=0;i<count;i++){
      const y=.692+.231*i/(count-1),x=Math.max(.043,.078-(y-.692)*.46)
      const end=Math.min(.462,.34+(y-.692)*1.13,.417+(.923-y)*.59)
      fold(at,grille,[.005,[[x,y],[end,y]]],[.008,[[x,y+.004],[end,y+.004]]])
    }
    line(trim,at,[[.045,.912],[.31,.688]],.012,.008)
    for(const [x,lo,hi] of [[.091,.68,.93],[.171,.682,.939],[.252,.683,.944],
      [.333,.686,.944],[.412,.732,.931]]){
      for(const offset of [-.013,.013]){
        const rib=(dx,d)=>seq(10,t=>at(x+offset+dx+.006*t,mix(lo,hi,t),d+.002*Math.sin(t*Math.PI)))
        skin(ebony,[rib(-.006,.008),rib(-.006,.019),rib(-.004,.022),rib(.004,.022),rib(.006,.019),rib(.006,.008)])
        skin(gun,[rib(-.005,.021),rib(-.003,.0224)])
      }
    }
  }
  patch(black,point,[[.338,.84],[.42,.84],[.42,.873],[.338,.873]],.025,.008)
  flag((u,v)=>point(.38+u,.856+v,.027))
  oval(black,(x,y)=>point(x,y,.018),0,.757,.014,.014,.006)
  oval(lens,(x,y)=>point(x,y,.018),0,.757,.006,.006,.005)

  begin('Central cooling intake and radar',[-1.215,-.212,0])
  const mouth=pair([[.366,.706],[.573,.667],[.632,.648],[.695,.493],[.581,.344],[.562,.299]])
  patch(ebony,point,mouth,.007,.008)
  const intake=pair([[.189,.491],[.497,.496],[.417,.36]])
  patch(rubber,point,intake,.01,0)
  for(let i=0;i<7;i++){
    const y=.37+.018*i,a=.416+(y-.37)*.58
    fold(point,grille,[.011,[[-a,y],[a,y]]],[.013,[[-a,y+.006],[a,y+.006]]])
  }
  for(const s of sides){
    const at=(x,y,d)=>point(s*x,y,d)
    for(const x of [.232,.342])line(trim,at,[[x+.064,.493],[x,.36]],.016,.007)
    fold(at,black,[.008,[[0,.634],[.389,.633],[.624,.641]]],
      [.014,[[0,.627],[.392,.628],[.595,.625]]],
      [.016,[[0,.494],[.393,.495],[.514,.51]]],
      [.009,[[0,.487],[.39,.487],[.508,.5]]])
    fold(at,ebony,[.008,[[0,.361],[.418,.362],[.584,.352]]],
      [.019,[[0,.351],[.422,.351],[.582,.346]]],
      [.018,[[0,.332],[.424,.333],[.574,.331]]],
      [.004,[[0,.307],[.426,.303],[.562,.299]]])
    oval(trim,(x,y)=>at(x,y,.017),.318,.537,.01,.01,.002)
  }
  const frame=pair([[.138,.49],[.151,.486],[.166,.459],[.164,.436],[.132,.382],[.115,.377]])
  const radar=pair([[.109,.48],[.12,.476],[.132,.453],[.13,.443],[.105,.403],[.096,.398]])
  patch(black,point,frame,.015,.006)
  fold(point,ebony,[.014,close(frame)],[.019,close(frame)],[.02,close(radar)],[.016,close(radar)])
  patch(trim,point,radar,.017,0)
  for(const s of sides){
    const at=(x,y,d)=>point(s*x,y,d)
    begin(name(s)+' vertical air curtain',[-.84,-.213,s*.651])
    patch(rubber,at,scoop.slice(0,-1),.009,0)
    fold(at,ebony,[0,duct],[.022,duct],[.025,scoop])
    fold(at,trim,[.025,scoop],[.009,scoop])
    fold(at,black,[.018,[[.507,.509],[.587,.547],[.629,.555]]],
      [.011,[[.453,.379],[.561,.378],[.627,.433]]])
    if(s>0)for(const x of [.497,.529,.561])line(trim,at,[[x,.382],[x,.481]],.016,.003)
    else patch(rubber,at,[[.497,.398],[.575,.398],[.587,.466],[.54,.457]],.019,0)
    const edge=close([[.835,.716],[.843,.742],[.865,.75],[.886,.746],[.895,.727],
      [.896,.452],[.886,.408],[.862,.392],[.734,.371],[.729,.378],[.831,.461]])
    const insert=close([[.844,.714],[.85,.731],[.863,.735],[.877,.733],[.882,.721],
      [.883,.455],[.876,.418],[.856,.403],[.757,.385],[.757,.388],[.842,.454]])
    fold(at,ebony,[0,edge],[.014,edge],[.016,insert],[.002,insert])
    patch(rubber,at,insert.slice(0,-1),.004,0)
    for(const y of [.46,.529,.598,.667]){
      fold(at,trim,[.004,[[.842,y],[.884,y+.001]]],[.014,[[.842,y+.006],[.884,y+.007]]],
        [.01,[[.842,y+.012],[.884,y+.013]]])
    }
    oval(gun,(x,y)=>at(x,y,.003),.761,.537,.011,.011,.0018)

    begin(name(s)+' twin arrow LED headlamp',[-.974,.41,.862*s])
    const levels=seq(8,t=>lamp.map(([x,top,bottom])=>[x,mix(top,bottom,t)]))
    const outline=close([...levels[0],...levels.at(-1).slice().reverse()])
    const inset=outline.map(([x,y])=>[mix(.817,x,.978),mix(.91,y,.87)])
    fold(at,black,...levels.map(p=>[.009,p]))
    fold(at,ebony,[0,outline],[.023,outline],[.027,inset],[.008,inset])
    project(at,.595,.875,.025,.011)
    project(at,.755,.903,.029,.011)
    // Two independent outward-pointing light guides under each clear lens.
    for(const [x,y,h,w] of [[.657,.891,.045,.024],[.832,.919,.052,.021]]){
      const leg=dx=>[[x+dx,y+h],[x+dx+w,y],[x+dx,y-h]]
      fold(at,satin,[.012,leg(-.018)],[.021,leg(-.018)],[.022,leg(.017)],[.012,leg(.017)])
      fold(at,daylight,[.02,leg(-.015)],[.026,leg(-.013)],[.026,leg(.013)],[.02,leg(.015)])
    }
    fold(at,lens,[.01,[[.892,.972],[.95,.973],[1.078,.973],[1.138,.96]]],
      [.016,[[.89,.885],[.95,.89],[1.078,.915],[1.138,.936]]])
    for(let i=0;i<6;i++){
      const x=.913+i*.029
      strip(gun,[at(x,.965,.018),at(x+.022,.922,.018)],.0017)
    }
    line(amber,at,[[1.007,.892],[1.078,.91],[1.126,.923]],.021,.004)
    fold(at,clear,...levels.map(p=>[.03,p]))
  }
}
