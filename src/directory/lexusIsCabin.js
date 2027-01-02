import {isCockpit} from './isCockpit.js'
import {material,mix,seq} from '../cars/bodyKit.js'

// The two trims reverse the red/black panel layout and use different belt colours.
export function isSeat({box,rod,bead,skin,leather,trim,black,fabric,x,y,z,w,head,j,i},v8){
  const bolster=leather,insert=v8?fabric:leather
  const height=head-y
  box(black,x,y-.065,z,.456,.153,w-.012,.055)
  box(insert,x-.02,y+.006,z,.381,.046,w*.617,.021)
  for(let k=0;k<4;k++)box(insert,x-.164+k*.092,y+.024,z,.094,.031,w*.565,.015)
  for(const s of [-1,1]){
    const at=(t,d,h)=>[x+.107+t*.073+d,y+t*height,z+s*w*h]
    // Sweep the two raised wings independently around the shoulder.
    skin(bolster,seq(12,t=>{
      const u=t*.858,flare=.04*Math.sin(t*Math.PI)+.036*Math.sin(t*t*Math.PI)
      return [at(u,.032,.237),at(u,-.042,.255),at(u,-.056-flare,.323),
        at(u,-.061-flare,.389),at(u,-.023,.462),at(u,.064,.45),at(u,.085,.28),at(u,.032,.237)]
    }))
    bead(black,seq(14,t=>at(.85*t,-.05-.039*Math.sin(t*Math.PI)-.036*Math.sin(t*t*Math.PI),.309)),.0025)
    box(bolster,x-.015,y+.009,z+s*.369*w,.408,.103,.091,.04)
    rod(trim,[x+.181,head-.158,z+s*.065],[x+.181,head,z+s*.065],.007)
  }
  skin(insert,seq(42,t=>{
    const h=t*.853,u=x+.082+h*.074-.018*Math.cos(t*Math.PI*2)-.009*Math.sin(6*t*Math.PI)**2
    return [[u,y+h*height,z-w*.271],[u-.013,y+h*height,z],[u,y+h*height,z+w*.271]]
  }))
  box(black,x+.193,y+.427*height,z,.09,height*.851,w*.64,.045)
  for(let k=1;k<=5;k++){
    const t=k/6,u=x+.082+t*.853*.074-.018*Math.cos(t*Math.PI*2)
    bead(v8?black:leather,[-1,0,1].map(s=>[u-.015+.013*Math.abs(s),y+t*.853*height,z+w*.255*s]),.002)
  }
  box(v8?black:leather,x+.193,head,z,.139,.151,w*.555,.051)
  box(insert,x+.133,head,z,.038,.119,w*.476,.018)
  if(!j||i!==1){
    const s=Math.sign(z)
    skin(v8?leather:black,seq(12,t=>{
      const X=x+.097+.132*t,Y=y+.064+t*(height-.087)
      return [[X,Y,z+s*(w*.477-.021)],[X,Y,z+s*(w*.477+.021)]]
    }))
    box(black,x+.063,y+.082,z-s*.49*w,.037,.049,.031,.008)
    box(leather,x+.063,y+.109,z-s*.49*w,.025,.007,.021,.002)
  }
}

export function ultimateControls(options){isCockpit(options,true)}

export function isBacklight({cabinTop,end,deck,skin,bead,black}){
  const p=(t,u,d=0)=>{const [x,y,z]=cabinTop(mix(end,deck,t),u);return [x,y+d,z]}
  const wire=material('Rear demister traces',0x493e38,.35,.44)
  for(let k=0;k<12;k++)bead(wire,seq(18,t=>p(.17+k*.061,mix(-.794,.794,t),-.002)),.00075,4)
  for(const s of [-1,1])bead(wire,seq(18,t=>p(mix(.156,.854,t),s*.794,-.002)),.0016)
  skin(black,seq(18,t=>[p(.823,.242*(2*t-1),-.019),p(.974,.264*(2*t-1),-.05)]))
  skin(material('Rear shelf stop light',0xc1161f,.2,.2,0x5b0101),seq(15,t=>[p(.842,.193*(2*t-1),-.013),p(.868,.193*(2*t-1),-.013)]))
}
