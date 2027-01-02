import {isCockpit} from './isCockpit.js'
import {circle,Z} from '../cars/castings.js'

export function sportCockpit(options){isCockpit(options,false)}

export function sportBrakes({item,low,running},{x,z,radius:y,front,sign,brake:R,pistons},s,label){
  const center=(a,b,c)=>[x+a,y+b,s*(z+c)]
  const hub=center(0,0,0),grey=0x44464b,alloy=0x8c9195,black=0x18191c
  const depth=front?.03:.018,plate=front?.007:.0045,gap=depth-2*plate
  const disc=item(label+'ventilated rotor','brakes',[sign*.176,.013,s*.794],{pivot:hub,dir:Z})
  disc.disk(grey,hub,Z,.079,.05,24)
  disc.disk(black,center(0,0,.027),Z,.084,.008,28)
  for(const k of [-1,1]){
    const A=k*depth/2,B=k*gap/2
    disc.lathe(alloy,hub,Z,[[.078,A],[R,A],[R,B],[.078,B],[.078,A]],low?32:60)
  }
  circle(low?22:36,a=>{
    const polar=(r,u)=>center(r*Math.cos(a+u),r*Math.sin(a+u),0)
    disc.bar(grey,polar(.085,0),polar(R-.002,.065),.004,gap*.96)
  })
  const cal=item(label+pistons+'-piston brake caliper and pads','brakes',[-sign*.282,.171,s*.598])
  const p=(h,d,r=R-.024)=>center(front?r:-r,h,d)
  const color=running.caliper
  for(const face of [-1,1]){
    cal.box(black,p(0,face*(depth/2+.004)),[.039,front?.135:.109,.007],.002)
    cal.box(color,p(0,face*(depth/2+.019)),[.048,front?.149:.123,.023],.01)
    if(front||face===-1)for(const dy of front?[-.034,.034]:[0])
      cal.disk(color,p(dy,face*(depth/2+.027)),Z,front?.028:.032,.027,20)
    cal.box(color,p(face*.051,0,R+.007),[.017,.034,depth+.05],.006)
  }
  if(!front){
    cal.disk(black,p(0,-.078),Z,.033,.063,20)
    cal.box(black,p(.018,-.104),[.041,.034,.043],.004)
  }
  cal.path(black,[p(.042,-.052),p(.091,-.099,R-.061),center(.011,.11,-.211)],.005)
  const flange=item(label+'hub flange and wheel studs','suspension',[sign*.085,-.061,.526*s],{pivot:hub,dir:Z})
  flange.disk(alloy,center(0,0,-.047),Z,.068,.05,24)
  circle(5,a=>flange.disk(grey,center(.05715*Math.cos(a),.05715*Math.sin(a),.014),Z,.006,.122,8))
}
