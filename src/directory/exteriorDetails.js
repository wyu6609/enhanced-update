import {clamp,curve,mix,seq} from '../cars/bodyKit.js'

// Distances are visual estimates from side elevations, in metres. Preserve
// the engineering stations, wheel openings and outer dimensional envelope.
// Each entry specifies rocker height, rear quarter glass kick and C-pillar rake.
const profiles={
  is500:[.064,.25,.13], is350:[.064,.25,.13],
  hrv:[.092,.265,.175], passport:[.067,.095,.118],
  grandhighlander:[.092,.106,.081], cx30:[.153,.298,.193], kicks:[.128,.24,.157],
  murano:[.056,.319,.196], pathfinder:[.094,.073,.102], crosstrek:[.122,.223,.15],
  ascent:[.092,.113,.153], kona:[.134,.306,.155], seltos:[.099,.185,.135],
  forte:[0,.248,.106], cx9:[.073,.213,.165], soul:[0,.194,.113],
  venue:[.098,.203,.113],
  sorento:[.092,.112,.113], versa:[0,.269,.092], impreza:[.056,.215,.127],
  legacy:[0,.193,.085], wrx:[.062,.225,.093], brz:[.062,.372,0], gr86:[.062,.372,0],
  corollahatch:[0,.358,.059], santafe:[.124,.038,.023], sonata:[0,.308,.095],
  k4:[0,.066,.043], mazda3hatch:[0,.46,.046],
}

export function exteriorDetails(id,{skin,rod,bead,paint,seal,trim,black,liner}){
  if(!Object.hasOwn(profiles,id))return {}
  const [sillHeight,kick,rake]=profiles[id]
  const twins=id==='brz'||id==='gr86'
  const squared=id==='santafe'

  // The upper hood shell and intake walls share points along the lip.
  // Keep the whole assembly with the hood when exploding the body.
  function scoop(lid,front,base){
    const mouth=mix(front,base,.414)
    const point=(x,u,h)=>{
      const [X,y,z]=lid(x,u)
      return [X,y+h,z]
    }
    const arch=u=>.071*Math.pow(1-u**6,.68)
    const brow=(t,u)=>point(mix(mouth,base-.031,t),u*mix(.437,.56,t),
      (.004+arch(u))*(1-curve(.035,1,t)))
    skin(paint,seq(15,t=>seq(32,v=>brow(t,v*2-1))))
    const lip=u=>point(mouth-.005,.398*u,.002+.058*Math.pow(1-u**6,.62))
    const back=(u,t)=>point(mouth+.039,.398*u,.003+.049*t*Math.pow(1-u**6,.62))
    const across=fn=>seq(32,v=>fn(v*2-1))
    skin(paint,[across(u=>brow(0,u)),across(lip)])
    skin(black,[across(lip),across(u=>back(u,1)),across(u=>back(u,0))])
    for(let i=-2;i<=2;i++){
      const u=i*.35
      rod(liner,point(mouth+.01,.398*u,.001),lip(u),.004)
    }
  }

  function outlet(side,s,arch,door,low,belt){
    if(twins){
      // Rolled, swept outlet behind the front tire. Three horizontal fins.
      const p=(t,u,d)=>{
        const x=mix(arch+.148-.176*t-.044*Math.sin(Math.PI*t),door-.018-.091*t,u)
        return side(s,x,mix(low+.052, belt(arch)-.117,t)+u*.024,d)
      }
      const strip=(u,d)=>seq(18,t=>p(t,u,d))
      skin(black,[strip(0,.008),strip(.24,.013),strip(.84,.01),strip(1,.008)])
      for(const u of [0,1])bead(seal,strip(u,.012),.006)
      bead(paint,strip(0,.02),.008)
      for(const t of [.284,.475,.666])bead(liner,seq(7,u=>p(t,u,.022)),.007)
    }else if(id==='crosstrek'||id==='wrx'){
      const mid=.42
      const slot=(t,d)=>seq(8,u=>{
        const x=arch+.02+.044*u-.015*t
        return side(s,x,mix(low,belt(x),mid+.21*t),d)
      })
      skin(black,[slot(0,.015),slot(.96,.015),slot(1,.01)])
      for(const u of [0,8])bead(liner,seq(9,t=>slot(t,.02)[u]),.005)
    }
  }

  function rocker(side,s,a,b,low){
    if(!sillHeight)return
    const line=(h,d)=>seq(36,t=>{
      const x=mix(a,b,t)
      const taper=curve(0,.13,t)*curve(1,.89,t)
      const crest=id==='crosstrek'?.036*(1-curve(.04,.161,Math.min(t,1-t))):
        id==='kona'?.037*t*t:twins?.057*curve(.8,1,t):0
      const rise=sillHeight*(.74+.26*taper)+crest
      return side(s,x,low+rise*h,d)
    })
    skin(twins||id==='impreza'||id==='is350'||id==='is500'?paint:seal,[line(.041,.023),line(.45,.025),line(.93,.017),line(1,.008)])
    if(['cx9','murano','passport','grandhighlander'].includes(id))bead(trim,line(.728,.024),.012)
    if(twins||id==='impreza'||id==='wrx')bead(black,line(0,.025),.012)
  }

  function windows({C,D,A,deck,strip,at,shift}){
    if(['kicks','murano','pathfinder','versa','soul','kona','seltos'].includes(id)){
      const bottom=id==='pathfinder'?.08:kick
      strip(black,D,()=>deck,bottom,id==='pathfinder'?.87:bottom+.19,.006)
    }
    if(squared){
      strip(black,D,()=>deck,.022,.966,.007)
      strip(black,A,D,.905,.976,.006)
    }
    if(id==='k4'){
      // The rear handle sits inside a triangular pocket in the glazing.
      const edge=u=>C(u)+.14*(1-u)
      strip(black,shift(C,-.048),edge,.023,.764,.01)
      strip(liner,C,edge,.066,.565,.017)
      bead(black,seq(12,t=>at(C,edge,.14,mix(.081,.543,t),.028)),.014)
    }
    if(id==='sorento'){
      const tip=u=>C(u)+.177*(1-u/.276)
      strip(trim,C,tip,.009,.275,.012)
    }
    if(['murano','cx9','grandhighlander','legacy','sonata','sorento'].includes(id)){
      bead(trim,seq(32,t=>at(A,D,t,.94,.012)),.008)
      bead(trim,seq(16,t=>at(D,D,0,mix(kick,.94,t),.012)),.011)
    }
  }

  // Gentle transverse changes pick up moving light across the door skins.
  function sculpt(x,t,base,axis){
    const u=(x-base)/(axis-base)
    const strength=curve(0,.264,u)*curve(1,.694,u)*curve(.052,.226,t)*curve(1,.883,t)
    const ridge=(y,w)=>Math.max(0,1-Math.abs(t-y)/w)
    if(id==='is500'||id==='is350'){
      // The lower door crease sweeps up into the rear wheel arch.
      // Let the shoulder continue past the rear handle over the haunch.
      const flare=curve(axis-.81,axis-.08,x)*curve(axis+.74,axis+.18,x)
      const sweep=clamp((x-base-.065)/(axis-.218-base))
      const fold=.099+.071*sweep+.611*sweep**4.86
      const roll=(center,width)=>curve(width,0,Math.abs(center-t))
      const depth=curve(base,base+.25,x)*curve(axis-.126,axis-.435,x)
      const shoulder=curve(-axis-.68,-axis-.32,x)*curve(axis+.95,axis+.7,x)
      return depth*(.018*roll(fold,.153)-.032*roll(fold+.161,.265))
        +shoulder*.009*roll(.948,.057)
        +flare*(.02*roll(.865,.13)-.014*roll(.59,.19))
    }
    if(id==='kona'||id==='k4'||id==='versa'||id==='soul'){
      const fold=id==='k4'?.68-.36*u:.156+.74*u
      return strength*(.023*ridge(fold,.092)-.022*ridge(fold+.118,.218))
    }
    if(['cx30','cx9','mazda3hatch','hrv','murano'].includes(id))
      return -.038*strength*Math.sin(Math.PI*t)*Math.sin(Math.PI*(u*1.25+.11))
    if(squared)return strength*(.012*ridge(.798,.05)-.015*ridge(.69,.068))
    if(twins||['impreza','wrx','legacy','forte','corollahatch','sonata'].includes(id))
      return strength*(-.031*ridge(.29+.251*u,.276)+.014*ridge(.164+.07*u,.084))
    return strength*(.014*ridge(.248+.05*u,.081)-.018*ridge(.38+.05*u,.15))
  }
  const fenderClearance=twins?.193:id==='crosstrek'||id==='wrx'?.106:.008
  const wiper=id==='santafe'?'upper':'lower'
  return {kick,rake,squared,sculpt,rocker,windows,outlet,fenderClearance,wiper,
    scoop:id==='wrx'?scoop:null}
}
