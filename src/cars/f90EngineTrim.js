import {rot,Y,X} from './castings.js'

// Decorative acoustic shells lift clear of the valvetrain in the exploded
// view. The underlying crankcase, turbos and moving parts remain independent.
// All coordinates below are offsets from the crank axis in metres.
export function engineTrim({item,motor,low},variant){
  const [cx,cy,cz]=motor.origin
  const inline=variant==='m3',s63=motor.engine==='S63B44T4'
  const label=inline?'S58':s63?'S63':'S68'
  const panel=item(label+' acoustic shroud and oil filler','engine',[.079,.878,.017],{housing:true})
  const graphite=0x272c33,black=0x14181e,steel=0xa6b3bc
  const rib=variant==='g90'?0xc22b31:variant==='x6'?steel:0x4c535b
  const h=cy+(inline ? .388:.41)
  const p=(x,y,z)=>[cx+x,h+y,cz+z]
  if(inline){
    // Leave a transverse recess where the tower brace passes over the six.
    for(const [x,l] of [[-.143,.285],[.133,.184]]){
      panel.box(graphite,p(x,-.006,0),[l,.019,.23],.009)
      panel.box(black,p(x,.004,0),[l-.017,.006,.119],.003)
      for(const s of [-1,1])panel.box(black,p(x,-.013,s*.121),[l-.024,.026,.041],.009)
    }
    for(let i=0;i<6;i++){
      const x=(i-2.5)*motor.spacing*.001
      panel.box(black,p(x,-.003,.109),[.049,.017,.063],.006)
      panel.box(rib,p(x,.006,.114),[.034,.004,.045],.002)
    }
    for(const z of [-.033,-.023,-.013])panel.box(steel,p(-.113,.008,z),[.184,.002,.003])
  }else{
    panel.box(graphite,p(-.012,-.006,0),[.414,.019,.314],.009)
    panel.box(black,p(-.011,.003,0),[.366,.007,.162],.003)
    for(const s of [-1,1]){
      panel.box(black,p(.01,-.027,s*.212),[.351,.03,.142],.012,rot(X,s*.27))
      for(let i=0;i<4;i++){
        const x=.134-i*.073
        const left=p(x-.024,.007,s*.034),right=p(x+.001,.007,s*.1)
        panel.bar(black,p(x-.023,.004,s*.034),p(x+.002,.004,s*.1),.026,.012)
        panel.bar(rib,left,right,.008,.008)
        if(!s63)panel.bar(rib,right,p(x+.018,.007,s*.101),.007,.007)
      }
      if(variant==='g90')panel.bar(rib,p(-.161,.006,s*.076),p(-.117,.006,s*.126),.006,.006)
      for(let i=0;i<(s63?5:2);i++)
        panel.box(s63?steel:graphite,p(.013,.007,s*(.012+i*.006)),[.253,.003,.003])
    }
  }
  // Raised M tricolour and a knurled service cap with a molded finger grip.
  const badge=inline?-.237:-.159
  for(const [i,tint] of [0x55bdec,0x294287,0xd32635].entries())
    panel.box(tint,p(badge,.009,.023-i*.011),[.029,.004,.009],0,rot(Y,-.345))
  const x=inline ? .166:.128,z=inline?-.081:-.197
  panel.disk(black,p(x,-.001,z),Y,.038,inline ? .012:.033,24)
  panel.disk(graphite,p(x,inline ? .006:.017,z),Y,.031,.006,24)
  const lid=inline ? .01:.021
  panel.box(black,p(x,lid,z),[.011,.008,.055],.003)
  if(!low)for(let i=0;i<16;i++){
    const a=i*Math.PI/8
    panel.box(black,p(x+.034*Math.cos(a),lid-.009,z-.034*Math.sin(a)),[.007,.01,.005],0,rot(Y,a))
  }
}
