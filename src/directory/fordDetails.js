import {Group} from 'three'
import {builder,material,seq} from '../cars/bodyKit.js'
import {fordOval} from './fordOval.js'
import {glyph} from './edgeRear.js'

// Batch by finish within the moving parent, including the liftgate badges.
export function fordDetails(id,output,materials){
 const kit=builder(()=>new Group())
 const {begin,box,rod,panel}=kit
 const batches=[]
 function start(key){batches.push([key,begin(key,[0,0,0])])}
 const silver=material('Satin metal',0xc7cdd1,.48,.27)
 const black=material('Textured graphite',0x1b2026,.07,.53)
 const rubber=material('Soft touch',0x0b0e13,.01,.68)
 if(id==='edge'){
  // The grille lattice sits ahead of the imported badge socket. Span that
  // recess with a mounting boss, then seat the bezel on the curved outer face.
  function oval(width,at,back){
   const ring=(r,face)=>seq(48,t=>{
    const angle=2*Math.PI*t
    return face(width*r*.5*Math.cos(angle),width*r*.195*Math.sin(angle),0)
   })
   kit.skin(black,[ring(0,back),ring(1.012,back),ring(1.012,at),ring(0,at)])
   fordOval(kit,at,width)
  }
  start('nose')
  const grille=(u,v,d)=>[-2.391+.215*v+.38*u*u-d,.858+v,u]
  rod(black,[-2.316,.858,0],[-2.383,.858,0],.028,24)
  oval(.226,grille,(u,v)=>grille(u,v,-.013))
  // The complete gasket, oval and lettering share the liftgate transform.
  start('gate')
  oval(.158,(u,v,d)=>[2.333+d,1.165+v,-u],(u,v)=>[2.320+.08*v-.2*u*u,1.165+v,-u])
  function badge(word,z,width,height){
   const pitch=width/word.length
   for(const [i,ch] of [...word].entries()){
    const [path,...holes]=glyph[ch]
    panel(silver,path,(u,v,d)=>{
     const side=z+width/2-(i+(u*.087+(v-5)*.018))*pitch
     // Cubic fit to the liftgate's lower stamping, in metres. Embed the
     // bottom half millimetre of each letter so the outer edges stay seated.
     const q=Math.abs(side)-.5,h=height*(v/10-.5)
     const face=2.3048-q*(.244+q*(.78+1.6*q))+h*(.08-.235*q-.8*q*q)
     return [face-.0005+d,.808+h,side]
    },.004,holes)
   }
  }
  badge('EDGE',.50,.168,.023)
  badge('AWD',-.548,.093,.017)
 }else{
  const four=id==='broncosport',x=four?-.435:-.252
  const accent=material('Bronco blue accent',0x477b94,.26,.31)
  const screen=material('Display glass',0x102135,.19,.2)
  const white=material('Control legends',0xd7ebef,.16,.33)
  start('dash')
  // Center stack, audio and HVAC switch banks, knurled rotary controls.
  box(black,x-.029,1.101,0,.064,.133,.318,.014)
  for(const side of [-1,1]){
   for(const y of [1.13,1.068]){
    const z=side*.122
    rod(silver,[x,y,z],[x+.018,y,z],.023,24)
    rod(rubber,[x+.018,y,z],[x+.022,y,z],.019,24)
    box(white,x+.022,y+.013,z,.002,.008,.002)
   }
   for(let n=0;n<3;n++){
    const z=side*(.016+n*.031)
    for(const y of [1.132,1.071]){
     box(rubber,x+.004,y,z,.009,.023,.028,.003)
     box(n===1?accent:white,x+.009,y,z,.001,.002,.009)
    }
   }
  }
  const sx=four?-.505:-.301
  box(black,sx-.022,1.26,0,.045,.147,.216,.012)
  box(screen,sx+.001,1.26,0,.003,.103,.18,.002)
  for(let n=-2;n<=2;n++)box(n===0?accent:silver,sx+.003,1.218,n*.033,.001,.003,.013)
  start('console')
  const cx=four?-.18:-.099,cy=four?.972:.981
  box(black,cx,cy-.038,0,.315,.079,.274,.018)
  for(const [r,y,mat] of [[.044,0,silver],[.041,.008,rubber],[.038,.025,accent],[.035,.028,black]]){
   rod(mat,[cx,cy+y,.067],[cx,cy+y+.013,.067],r,32)
  }
  for(let n=0;n<4;n++){
   const t=n*Math.PI/2
   box(white,cx+.025*Math.cos(t),cy+.042,.067+.025*Math.sin(t),.006,.001,.006)
  }
  for(const side of [-1,1])for(let n=0;n<(four?2:1);n++){
   const u=cx+.086+.032*n,v=side*.034
   box(rubber,u,cy+.006,v,.028,.018,.045,.004)
   box(silver,u+.009,cy+.015,v,.004,.002,.032)
  }
  for(const u of [cx-.098,cx+.088]){
   rod(black,[u,cy,-.12],[u,cy+.072,-.12],.017)
   rod(accent,[u-.009,cy+.072,-.12],[u+.009,cy+.072,-.12],.019)
  }
  rod(rubber,[cx-.09,cy+.072,-.12],[cx+.08,cy+.072,-.12],.016,16)
 }
 kit.finish()
 for(const [key,group] of batches)for(const mesh of [...group.children]){
  materials.add(mesh.material)
  output.push([key,mesh])
 }
}
