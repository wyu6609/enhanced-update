import {venueBody} from './venueBody.js'
import {tucsonBody} from './tucsonBody.js'
import {cx5Body} from './cx5Body.js'
import {cx50Body} from './cx50Body.js'
import {cx9Body} from './cx9Body.js'
import {altimaBody} from './altimaBody.js'
import {cx30Body} from './cx30Body.js'
import {crosstrekBody} from './crosstrekBody.js'
import {brzBody} from './brzBody.js'
import {ascentBody} from './ascentBody.js'
import {sonataBody} from './sonataBody.js'
import {santafeBody} from './santafeBody.js'
import {palisadeBody} from './palisadeBody.js'
import {konaBody} from './konaBody.js'
import {elantraBody} from './elantraBody.js'
import {pilotBody} from './pilotBody.js'
import {passportBody} from './passportBody.js'
import {hrvBody} from './hrvBody.js'
import {sonataHybridBody} from './sonataHybridBody.js'
import {civicBody} from './civicBody.js'
import {accordBody} from './accordBody.js'
import {explorerBody} from './explorerBody.js'
import {grandHighlanderBody} from './grandHighlanderBody.js'
import {corollaBody} from './corollaBody.js'
import {edgeBody} from './edgeBody.js'
import {broncoBody} from './broncoBody.js'
import {continuousTrim} from './continuousTrim.js'
import {mustangBody} from './mustangBody.js'
import {formBody} from './envelope.js'
import {builder,material,seq,mix,clamp,curve} from '../cars/bodyKit.js'
import {bodySurfaces} from './surfacing.js'
import {styleFor} from './styles.js'
import {fascia} from './fascia.js'
import {ultimateControls,isSeat,isBacklight} from './lexusIsCabin.js'
import {sportCockpit} from './is350Sport.js'
import {lexusGlass,lexusMirror,lexusLiner,lexusHandle,lexusRoof,lexusWipers} from './lexusProfile.js'
import {lexusSpoiler} from './lexusRear.js'
import {interior} from './interior.js'
import {exteriorDetails} from './exteriorDetails.js'

// All geometry in metres. Front is -X, the left side is +Z. Body dimensions
// exclude mirrors. Tire apertures follow the measured axle stations.
export function exterior({part,id,vehicle:v,config,profile}){
  if(id==='venue')return venueBody({part,config,vehicle:v,profile})
  if(id==='tucson')return tucsonBody({part,config,vehicle:v,profile})
  if(id==='cx5')return cx5Body({part,config,vehicle:v,profile})
  if(id==='cx50')return cx50Body({part,config,vehicle:v,profile})
  if(id==='cx9')return cx9Body({part,config,vehicle:v,profile})
  if(id==='altima')return altimaBody({part,config,vehicle:v,profile})
  if(id==='cx30')return cx30Body({part,config,vehicle:v,profile})
  if(id==='crosstrek')return crosstrekBody({part,config,vehicle:v,profile})
  if(id==='brz')return brzBody({part,config,vehicle:v,profile})
  if(id==='ascent')return ascentBody({part,config,vehicle:v,profile})
  if(id==='sonata')return sonataBody({part,config,vehicle:v,profile})
  if(id==='santafe')return santafeBody({part,config,vehicle:v,profile})
  if(id==='palisade')return palisadeBody({part,config,vehicle:v,profile})
  if(id==='kona')return konaBody({part,config,vehicle:v,profile})
  if(id==='elantra')return elantraBody({part,config,vehicle:v,profile})
  if(id==='pilot')return pilotBody({part,config,vehicle:v,profile})
  if(id==='passport')return passportBody({part,config,vehicle:v,profile})
  if(id==='hrv')return hrvBody({part,config,vehicle:v,profile})
  if(id==='sonatahybrid')return sonataHybridBody({part,config,vehicle:v,profile})
  if(id==='civic')return civicBody({part,config,vehicle:v,profile})
  if(id==='accord')return accordBody({part,config,vehicle:v,profile})
  if(id==='grandhighlander')return grandHighlanderBody({part,config,vehicle:v,profile})
  if(id==='corolla'||id==='corollahatch')return corollaBody({id,part,config,vehicle:v,profile})
  if(id==='mustang')return mustangBody({part,config,vehicle:v,profile})
  if(id==='explorer')return explorerBody({part,config,vehicle:v,profile})
  if(id==='edge')return edgeBody({part,config,vehicle:v,profile})
  if(id==='broncosport')return broncoBody({part,config,vehicle:v,profile})
  const panels=[]
  const kit=builder((...args)=>{
    const group=part(...args)
    panels.push(group)
    return group
  })
  // The 20 original directory profiles use the built-in body landmarks.
  // Later custom style records and all High previews keep their usual mesh.
  if(!v.style&&(profile?.tier==='Low'||profile?.tier==='Medium'))kit.bead=continuousTrim(kit)
  const {begin,skin,box,bead,rod,finish,onDoor}=kit
  const {axis,tire}=config
  // Set the panel datums behind the protruding optical and grille assemblies.
  const front=config.front+.039,rear=config.rear-.043
  const H=v.height/1000,W=v.width/2000
  const st=styleFor(id,v),suv=v.kind==='suv'||v.kind==='wagon',coupe=v.kind==='coupe'
  const liftgate=suv||v.kind==='hatchback'
  const isLexus=id==='is500'||id==='is350'
  const ground=(v.clearance??145)/1000,low=ground+(isLexus?.015:suv?.073:.052)
  const {station,base,top,end,deck,pillar,rearCut,belt,rail:roofline,width,zSide:wall,opening,radiusX}=
    bodySurfaces({id,st,suv,coupe,axis,tire,front,rear,H,W,low})
  const paint=material('Metallic pearl',st.color,.43,.217)
  const seal=material('Rubber molding',0x101319,.12,.46)
  const black=material('Black chrome',0x090e16,.39,.195)
  const liner=material('Wheel liner',0x26282b,.09,.83)
  const trim=material('Satin aluminum',0xa6afb9,.77,.263)
  const glass=material('Laminated glass',0x213649,.235,.105,0,.52)
  const tint=material('Privacy glass',0x101f30,.26,.12,0,.78)
  if(isLexus){
    glass.opacity=.73
    glass.color.setHex(0x15212c)
    tint.opacity=.87
  }
  const colors={paint,seal,black,trim,glass,tint,liner}
  const details=exteriorDetails(id,{...kit,...colors})
  const rail=roofline
  const zSide=details.sculpt?(x,t)=>wall(x,t)+details.sculpt(x,t,base,axis):wall
  const archFinish=suv||id==='wrx'?seal:paint
  const short=profile?.tier==='Low', sideName=s=>s>0?'Left':'Right'
  const gap=st.lip
  const side=(s,x,y,d=0)=>[x,y,s*(zSide(x,clamp((y-low)/(belt(x)-low)))+d)]
  const sill=(s,x)=>side(s,x,belt(x))
  const crown=x=>.044+.025*curve((front+base)/2,base,x)*(1-curve(deck,rear,x))
  // Raised hood of the V8 IS 500 fades into the panel seams.
  const lexusRise=(x,u)=>{
    if(!isLexus)return 0
    const t=clamp((x-front)/(base-front)),shoulder=.46+.161*t
    const ridge=curve(.103,0,Math.abs(Math.abs(u)-shoulder))
    const bulge=id==='is500'?.045*curve(shoulder+.023,shoulder-.195,Math.abs(u)):0
    const recess=.013*curve(.124,0,Math.abs(Math.abs(u)-shoulder-.115))
    return (.02*ridge+bulge-recess)*Math.sin(Math.PI*t)**1.16
  }
  const lid=(x,u)=>[x,belt(x)+crown(x)*(1-u*u)+.016*Math.sin(Math.PI*u)**2+lexusRise(x,u),
    sill(1,x)[2]*u]
  const cabinSide=(s,x,u,d=0)=>{
    const y=mix(belt(x),rail(x),u)
    const z=sill(1,x)[2]-(y-belt(x))*st.taper-.024*u*curve(end,deck,x)*(1-curve((end+deck)/2,deck,x))
    return [x,y,s*(z+d)]
  }
  const cabinTop=(x,u)=>{
    const t=curve(base,top,x)*(1-curve(end,deck,x))
    return [x,rail(x)+mix(crown(x),.059,t)*(1-u*u)
      +(1-t)*.016*Math.sin(Math.PI*u)**2,cabinSide(1,x,1)[2]*u]
  }
  // Ring samples include vertical tangents at the ends. Liners follow the
  // outer arch and roll inwards toward the shock towers.
  const lip=(s,cx,a,r=0,d=0)=>side(s,...opening(cx,a,r),d)
  const leftArch=-axis+radiusX,rightArch=axis-radiusX
  const doorStart=Math.max(leftArch+(details.fenderClearance??.008),base-.035)
  // Split the rear arch exactly at the trailing door edge. The lower door
  // skin follows the wheel cutout and shares its vertices with the quarter.
  const cutAngle=coupe?Math.PI:Math.acos(-(clamp((axis-rearCut)/radiusX)**(1/st.power)))
  const arc=(cx,a,b,n)=>seq(n,t=>opening(cx,mix(a,b,t)))
  const run=(x,a,n)=>seq(n,t=>[mix(x,a,t),low])
  const doorPath=[...run(pillar,rightArch,isLexus?34:16),...(coupe?[[rightArch,tire]]:arc(axis,Math.PI,cutAngle,16))]
  const corner=doorPath.at(-1)
  for(const s of [-1,1]){
    const surface=(path,door=false)=>{
      const smooth=isLexus&&door
      const rows=smooth?(short?23:36):(short?12:22)
      const samples=seq(rows,t=>path.map(([x,h])=>side(s,x,mix(h,belt(x),t))))
      // Sample both tangents on the continuous stamping. A radial mesh
      // meeting a rectangular door grid otherwise ripples in reflection.
      const normal=([x,y])=>{
        const z=(x,y)=>side(s,x,y)[2],d=.003
        const a=z(x-d,y)-z(x+d,y),b=z(x,y-d)-z(x,y+d)
        const len=Math.hypot(a,b,2*d)
        return [a/len,b/len,2*d/len]
      }
      skin(paint,samples,smooth?normal:undefined)
    }
    for(const d of [-1,1]){
      const cx=d*axis
      begin(sideName(s)+(d<0?' front fender':' rear quarter panel'),[.51*d,.26,s*1.16])
      const boundary=arc(cx,d<0?Math.PI:cutAngle,0,40)
      const path=d<0?[...run(front,cx-radiusX,16),...boundary,[leftArch,low],...run(leftArch,doorStart,4).slice(1)]:
        [...boundary,...run(cx+radiusX,rear,16)]
      surface(path)
      if(isLexus&&s===1&&d===1){
        // Left quarter fuel door, following the shoulder over the arch.
        const rounded=t=>Math.sign(t)*Math.abs(t)**.51
        bead(seal,seq(40,t=>side(s,cx+.282+.084*rounded(Math.cos(t*2*Math.PI)),
          .841+.071*rounded(Math.sin(t*2*Math.PI)),.003)),.0021)
      }
      const ring=(r,h)=>seq(44,t=>lip(s,cx,Math.PI*t,r,h))
      skin(archFinish,[ring(-.003,-.026),ring(0,.003),ring(.012,.005),ring(gap,.001)])
      const inner=ring(-.018,isLexus?-.245:-.316)
      skin(liner,[ring(.006,-.02),ring(.015,-.145),ring(.012,-.257),inner])
      // Close the daylight behind the tread while leaving the axle and
      // suspension passage open. The return travels with its fender.
      if(isLexus)lexusLiner({s,cx,tire,radiusX,inner,skin,liner})
      else skin(liner,[inner,inner.map(([x,y,z])=>[mix(cx,x,.61),mix(tire,y,.61),z-s*.008])])
      for(const k of [0,44]){
        const [x,y,z]=inner[k],X=mix(cx,x,.61)
        skin(liner,[[inner[k],[X,y,z-s*.008]],[[x,low,z],[X,low,z-s*.008]]])
      }
      for(const a of [0,Math.PI]){
        const edge=ring(0,0)[a===0?0:44]
        const down=side(s,edge[0],low)
        skin(liner,[[edge,down],[edge,down].map(([x,y,z])=>[x,y,z-.29*s])])
        const x=edge[0]+Math.cos(a)*gap
        skin(archFinish,[[edge,down],[side(s,x,tire,.003),side(s,x,low,.003)]])
      }
      if(d<0)details.outlet?.(side,s,leftArch,doorStart,low,belt)
      if(isLexus&&d<0){
        const x=mix(leftArch,doorStart,.49),y=belt(x)-.238
        const at=(u,v,h)=>side(s,x+u,y+v,h)
        const plaque=(mat,r,t)=>skin(mat,[-r,r].map(v=>[-r,r].map(u=>at(u,v,t))))
        plaque(trim,.027,.007)
        plaque(black,.023,.01)
        bead(trim,[at(-.014,-.015,.013),at(-.004,.014,.013),at(.016,.014,.013)],.003)
        bead(trim,[at(-.009,0,.013),at(.009,0,.013)],.003)
      }
    }
    const doors=[[doorStart,pillar],[pillar,corner[0]]]
    for(const [index,[a,b]] of doors.entries()){
      const back=index===1,handleAt=b-.135
      begin(sideName(s)+(back?(coupe?' quarter extension':' rear door'):' front door'),[back?.24:-.24,.09,1.32*s])
      const flank=(x,t,h=0)=>side(s,x,mix(low,belt(x),t),h)
      surface(back?doorPath:run(a,b,20),true)
      bead(seal,seq(18,t=>flank(a,t,.0008)),.0028)
      if(back&&!coupe)bead(seal,seq(16,t=>side(s,b,mix(corner[1],belt(b),t),.001)),.0028)
      if(isLexus)lexusHandle({x:handleAt-.052,flank,skin,paint,black})
      else if(!back||(!coupe&&id!=='k4')){
        const [x,y,z]=flank(handleAt,.852,.009)
        box(black,x,y,z,.184,.031,.027,.012)
        box(paint,x,y+.007,z+s*.014,.169,.029,.034,.014)
      }
    }
    begin(sideName(s)+' rocker and scuff plate',[0,-.32,s*.7])
    details.rocker?.(side,s,leftArch,rightArch,low)
    if(isLexus){
      bead(seal,seq(36,k=>side(s,mix(doorStart,rightArch,k),low+.096+.024*k,.004)),.0028)
      bead(black,seq(40,k=>side(s,mix(leftArch,rightArch,k),low-.027,.019)),.009)
    }
    skin(archFinish,[[-.027,-.012],[-.044,.016],[.027,.016],[.049,.003]].map(([y,d])=>
      seq(21,t=>side(s,mix(leftArch,rightArch,t),low+y,d))))
    bead(suv?trim:black,seq(24,t=>side(s,mix(leftArch,rightArch,t),low+.009,.018)),.006)
  }
  for(const tail of [false,true]){
    const a=tail?deck:front,b=tail?rear:base
    begin(tail?(liftgate?'Liftgate lower panel':'Trunk lid'):'Hood and pressed reinforcement', [tail?.77:-.65,1.12,0])
    if(!tail)details.scoop?.(lid,front,base)
    skin(paint,seq(24,t=>seq(isLexus&&!tail?60:32,u=>lid(mix(a,b,t),2*u-1))))
    if(tail&&isLexus)lexusSpoiler({skin,black,lid,rear})
    for(const s of [-1,1]){
      const seam=t=>lid(mix(a,b,t),s*mix(.74,.95,tail?1-t:t))
      bead(seal,seq(30,seam),.0024)
      if(!tail&&!isLexus){
        const line=t=>lid(mix(front+.12,base-.055,t),s*(.56+.24*t))
        bead(paint,seq(20,line),.0053)
      }
    }
    bead(seal,seq(32,t=>lid(tail?a:b,2*t-1)),.004)
  }
  // Continuous side glass, black frit borders, formed rails and mirror stalks.
  for(const s of [-1,1]){
    const sideLabel=sideName(s)
    begin(sideLabel+' side glass and pillars',[0,.71,1.08*s])
    if(isLexus){
      lexusGlass({s,cabinSide,base,pillar,rearCut,station,st,deck,skin,bead,paint,black,glass,onDoor})
      begin(sideLabel+' power mirror',[-.08,.56,1.67*s])
      lexusMirror({s,base,belt,W,skin,bead,rod,black,trim,light:trim})
      continue
    }
    // Each opening has its own raked edges. Adjacent bands share identical
    // boundary samples so the removable glass surround remains watertight.
    const windowEnd=Math.min(deck-.04,Math.max(rearCut+.157,station(st.lightEnd)))
    const A=u=>base+.081+.031*u
    const B=u=>pillar+(coupe?-.068:.059)*u
    const C=u=>rearCut-(details.rake??(suv?.144:.05))*u
    const D=u=>windowEnd-Math.min(details.squared?.064:suv?.24:.248,(windowEnd-rearCut)*.78)*u**1.44
    const kick=details.kick??(suv?.171:.287)
    const cWidth=details.squared?.087:suv?.054:.019
    const shift=(edge,delta)=>u=>edge(u)+delta
    const at=(a,b,t,u,d=0)=>cabinSide(s,mix(a(u),b(u),t),u,d)
    const strip=(mat,a,b,lo=0,hi=1,d=0)=>skin(mat,seq(10,u=>
      seq(20,t=>at(a,b,t,mix(lo,hi,u),d))))
    const pane=(a,b,mat,row,last=false)=>{
      const riseAt=id==='mazda3hatch'?.568:.16
      const shape=(t,u,d)=>{
        const lift=last?kick*curve(riseAt,1,t):0
        return at(a,b,t,mix(lift,1,u),d)
      }
      onDoor(row,()=>{
        for(const [finish,lo,hi] of [[black,0,.042],[mat,.042,.905],[seal,.905,.934]]){
          skin(finish,seq(finish===mat?9:2,u=>seq(20,t=>shape(t,mix(lo,hi,u),0))))
        }
        if(last)bead(black,seq(16,t=>shape(t,.036,.005)),.008)
      })
      // The upper painted rail and the metal behind the kicked-up corner
      // belong to the body, even where the hatch has no quarter window.
      skin(paint,seq(2,u=>seq(20,t=>shape(t,mix(.934,1,u),0))))
      if(last)skin(paint,seq(6,u=>seq(20,t=>at(a,b,t,u*kick*curve(riseAt,1,t)))))
    }
    strip(paint,()=>base,A)
    pane(A,shift(B,-.052),glass,'front')
    strip(black,shift(B,-.052),shift(B,.052))
    if(coupe||id==='mazda3hatch')pane(shift(B,.052),D,coupe?tint:glass,coupe?null:'rear',true)
    else{
      pane(shift(B,.052),shift(C,-cWidth),suv?tint:glass,'rear')
      strip(black,shift(C,-cWidth),shift(C,cWidth))
      pane(shift(C,cWidth),D,suv?tint:glass,null,true)
    }
    strip(paint,D,()=>deck)
    if(['telluride','cx5','sportage','tucson'].includes(id)){
      const radius=id==='telluride'?.025:.011
      bead(trim,seq(24,u=>cabinSide(s,D(u),mix(suv?.18:.28,.94,u),.009)),radius)
      bead(trim,seq(48,t=>cabinSide(s,mix(A(.94),D(.94),t),.94,.012)),radius*.54)
    }
    if(['rogue','altima','sentra'].includes(id)){
      strip(black,D,()=>deck,.18,id==='rogue'?.39:.32,.006)
    }
    // The K4's rear handle sits in its glazing rather than the door skin.
    onDoor(id==='k4'?'rear':null,()=>details.windows?.({A,C,D,deck,strip,at,shift}))
    const spans=[[base,pillar,'front'],...(coupe?[[pillar,deck]]:[[pillar,rearCut,'rear'],[rearCut,deck]])]
    for(const [a,b,row] of spans)onDoor(row,()=>{
      const span=seq(Math.ceil(56*(b-a)/(deck-base)),t=>mix(a,b,t))
      bead(black,span.map(x=>sill(s,x)),.013)
      bead(trim,span.map(x=>cabinSide(s,x,.015,.013)),.005)
    })
    bead(paint,seq(56,t=>cabinSide(s,mix(base,deck,t),1)),.014)
    begin(sideLabel+' power mirror',[-.08,.56,1.67*s])
    const loc=base+.222,Y=belt(loc)
    rod(seal,[loc,Y,s*(W-.067)],[loc-.025,Y+.063,s*(W+.078)],.028)
    box(black,loc,Y+.09,s*(W+.064),.17,.108,.196,.045)
    box(paint,loc-.026,Y+.115,s*(W+.064),.135,.071,.195,.033)
    box(trim,loc+.083,Y+.094,s*(W+.065),.012,.082,.152,.006)
  }
  for(const [label,a,b,mat,offset] of [
    ['Laminated windshield',base,top,glass,[-.38,1.46,0]],['Roof outer pressing',top,end,paint,[0,1.85,0]],
    ['Rear glass',end,deck,tint,[.55,1.36,0]]]){
    begin(label,offset)
    skin(mat,seq(26,t=>seq(32,u=>cabinTop(mix(a,b,t),2*u-1))))
    if(isLexus&&a===end)isBacklight({cabinTop,end,deck,skin,bead,black})
    if(isLexus&&a===base)lexusWipers({cabinTop,base,bead,black,seal})
    if(isLexus&&mat===paint)lexusRoof({skin,cabinTop,top,end,black,seal})
    if(mat!==paint){
      for(const x of [a,b])bead(seal,seq(32,t=>cabinTop(x,(2*t-1)*(isLexus?.902:1))),isLexus?.003:.013)
      for(const s of [-1,1]){
        skin(paint,seq(16,t=>[cabinTop(mix(a,b,t),s),cabinTop(mix(a,b,t),s*(suv?.923:.901))].map(([x,y,z])=>[x,y+.002,z])))
        bead(black,seq(22,t=>cabinTop(mix(a,b,t),s*(suv?.923:.901))),.006)
      }
    }else{
      for(const s of [-1,1]){
        bead(seal,seq(28,t=>cabinTop(mix(top,end,t),s*.935)),.004)
        if(suv&&['outback','cx50','highlander','ascent','grandhighlander'].includes(id)){
          const path=seq(24,t=>cabinTop(mix(top+.088,end-.09,t),s*.87))
          const rise=id==='outback'?.068:id==='ascent'?.051:.028
          bead(black,path.map(([x,y,z],i)=>[x,y+rise*(.4+.6*curve(0,3,i)*curve(24,21,i)),z]),.023)
          for(const i of [1,12,23]){
            const [x,y,z]=path[i]
            box(black,x,y+.015,z,.158,rise+.033,.071,.014)
          }
        }
      }
    }
  }
  if(['rogue','cx5','cx50','sportage','tucson','telluride','is350','is500',
    'k4','wrx','impreza','brz','gr86','mazda3hatch','corollahatch','legacy','cx30','cx9',
    'sorento','crosstrek','murano','grandhighlander'].includes(id)){
    begin('Roof antenna',[.031,1.85,0])
    const x=end-(isLexus?.055:.148)
    const finPaint=isLexus?paint:black
    const fin=[[-.08,0],[-.014,.043],[.047,.058],[.058,0]]
    skin(finPaint,[-1,1].map(s=>fin.map(([dx,dy])=>[x+dx,cabinTop(x+dx,0)[1]+dy,s*(.022-.26*dy)])))
    for(const s of [-1,1]){
      skin(finPaint,[0,1].map(u=>fin.map(([dx,dy])=>
        [x+dx,cabinTop(x+dx,0)[1]+dy*u,s*(.022-.26*dy*u)])))
    }
  }
  if(liftgate){
    begin('Liftgate roof extension and stop light',[.79,1.02,0])
    // Follow the transverse roof crown over the rake of the backlight.
    const extension=Math.min(.203,(deck-end)*.37)
    const spoiler=(t,u,dy=0)=>{
      const [x,y,z]=cabinTop(end,u)
      return [x+mix(-.018,extension,t),y+.006-.016*t+dy,z*(1-.061*t)]
    }
    const row=(t,h)=>seq(24,u=>spoiler(t,2*u-1,h))
    skin(id==='mazda3hatch'?black:paint,[row(0,0),row(.7,.002),row(1,0),row(1,-.023),row(.08,-.046)])
    for(const s of [-1,1])skin(black,[[spoiler(0,s),spoiler(1,s)],[spoiler(.08,s,-.046),spoiler(1,s,-.023)]])
    const [x,y]=spoiler(1,0)
    box(material('Brake lens',0xa40917),x+.003,y-.013,0,.009,.018,.37,.004)
    if(details.wiper){
      const hidden=details.wiper==='upper'
      const onGlass=(t,u,h)=>{
        const [X,Y,Z]=cabinTop(mix(end,deck,t),u)
        return [X+h,Y+h*(hidden?.15:.65),Z]
      }
      const blade=seq(16,t=>onGlass((hidden?.13:.819)-.046*t,-.091+.708*t,.017))
      const pivot=hidden?.056:.911
      bead(black,blade,.009)
      rod(seal,blade[8],onGlass(pivot,0,.027),.014)
      rod(black,onGlass(pivot,0,.027),onGlass(pivot,0,0),.021)
    }else{
      const blade=seq(16,t=>{
        const [x,y,z]=cabinTop(mix(end,deck,.81-.058*t),-.08+.673*t)
        return [x+.019,y+.017,z]
      })
      bead(black,blade,.009)
      rod(seal,blade[8],[blade[0][0]+.062,blade[0][1]-.031,0],.014)
      rod(black,[blade[0][0]+.062,blade[0][1]-.031,0],cabinTop(mix(end,deck,.91),0),.021)
    }
  }
  const args={...kit,...colors,front,rear,axis,W,H,id,v,st,base,low,ground,deck,belt,width,zSide,suv,coupe,lid,short}
  fascia({...args,opening})
  if(isLexus){
    const v8=id==='is500'
    interior({...args,rail,controls:v8?ultimateControls:sportCockpit,seat:options=>isSeat(options,v8)})
  }else interior({...args,rail})
  finish()
  formBody(panels,{...args,config,radiusX})
}
