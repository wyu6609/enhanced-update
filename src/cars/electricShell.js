import {builder,seq,spline,mix,curve,material} from './bodyKit.js'
import {finishes} from './tesla2026Body.js'
import {interior} from '../directory/interior.js'
import {electricControls} from './electricControls.js'

const sides=[-1,1],label=s=>s>0?'Driver':'Passenger'

// Construct doors, wheel openings and greenhouse on shared absolute stations.
// At each end the model-specific fascia closes the section at fx and rx.
export function electricShell({part},d,ends){
  const b=builder(part),m=finishes(false)
  const {begin,box,rod,skin,bead,panel}=b
  const {paint,glass,privacy,black,cladding,gasket,chrome}=m
  const {suv,height:H,width:W,lexus,rhd,van}=d
  const a=d.wheelbase*.5,f=-a-d.front,r=a+d.rear,fx=f+.355,rx=r-(suv?.217:.378)
  const {base=suv?-1.161:-1.175,top=suv?-.269:-.189,end=suv?1.407:1.152,deck=suv?2.103:2.057}=d
  const {hinge=suv?-.885:-.93,pillar:B=suv?.235:.211}=d,cut=a-d.tire[1]-.061
  const belt=spline(van?[[fx,.949],[-a,1.083],[base,1.091],[-.611,1.049],[B,1.077],[.782,1.102],
    [1.237,1.183],[1.623,1.221],[rx,1.172]]:lexus?(suv?[[fx,.948],[-a,1.077],[base,1.104],[B,1.125],[1.314,1.194],[rx,1.157]]:
    [[fx,.818],[-a,.939],[base,.982],[B,.99],[1.302,1.038],[rx,1.008]]):suv?[[fx,.937],[-a,1.049],[base,1.072],[0,1.087],[B,1.109],[1.29,1.184],[rx,1.189]]:
    [[fx,.746],[-a,.907],[base,.949],[.13,.981],[.89,1.033],[a,1.086],[rx,1.041]])
  const rail=spline(van?[[base,1.143],[-.798,1.414],[top,1.648],[.154,1.722],[1.103,1.74],[end,1.711],[deck,1.244]]:lexus?(suv?[[base,1.154],[-.711,1.403],[top,1.563],[.413,H-.038],[1,1.613],[end,1.556],[deck,1.219]]:
    [[base,1.028],[-.547,1.243],[top,1.397],[.625,H],[.972,H-.027],[end,1.369],[deck,1.063]]):suv?[[base,1.129],[-.757,1.365],[top,1.55],[.341,1.61],[1,1.594],[end,1.549],[deck,1.248]]:
    [[base,1.003],[-.745,1.193],[top,1.389],[.413,H],[.813,H-.016],[end,1.374],[deck,1.097]])
  const edge=spline(van?[[base,.814],[top,.79],[1.2,.802],[end,.766],[deck,.755]]:[[base,.728],[top,.654],[.86,.668],[end,.635],[deck,.608]])
  const roof=(x,v,h=0)=>[x,rail(x)-.038*v*v+h,edge(x)*v]
  const section=spline([[0,-.031],[.158,-.021],[.264,-.049],[.44,-.029],[.704,-.008],[.789,0],[.851,-.007],[1,-.078]])
  const sill=d.clearance+.071
  const width=(x,y)=>{
    const t=(y-sill)/(belt(x)-sill),flare=Math.exp(-(((Math.abs(x)-a)/.405)**2))
    const scoop=(1-curve(.61,.887,t))*curve(.08,.455,t)
    const line=van?.018*Math.exp(-(((t-.37-.218*Math.sin(2.875*x-.982))/.056)**2))*scoop:lexus?.015*Math.exp(-(((t-.348-.114*x)/.054)**2))*scoop:suv?.004:.022*Math.exp(-(((t-.341-.21*Math.sin(1.822*x))/.067)**2))*scoop
    return W/2-(suv?.028:.018)+.016*flare-.037*curve(1.78,rx,x)-.045*curve(-1.695,fx,x)+section(t)-line
  }
  const finish=material('Piano black arches',0x21232a,.37,.253)
  paint.color.setHex(d.color)
  paint.metalness=suv?.33:.52
  glass.opacity=.53
  privacy.opacity=.766
  const arch=i=>d.tire[i]+(suv?.051:.033)
  for(const s of sides){
    const at=(x,y,k=0)=>[x,y,s*(width(x,y)+k)]
    const side=rhd?(s>0?'Left':'Right'):label(s)
    for(let j=0;j<4;j++){
      const cuts=[fx,hinge,B,cut,rx]
      const lo=cuts[j]+(j?.0024:0),hi=cuts[j+1]-(j<3?.0024:0)
      const label=['front fender','front door','rear door','rear quarter panel'][j]
      begin(side+' '+label,[j<2?-.31:.35,.27,1.28*s])
      const xs=seq(26,t=>mix(lo,hi,t))
      if(j===0||j===3){
        const i=j===0?0:1,c=i?a:-a
        xs.push(...seq(44,t=>c+arch(i)*Math.cos(t*Math.PI)),c-arch(i)+.00001,c+arch(i)-.00001)
        xs.sort((u,v)=>u-v)
      }
      const row=x=>seq(25,t=>{
        const i=x>0?1:0,dx=Math.abs(x)-a
        const low=Math.abs(dx)<arch(i)?d.tire[i]+Math.sqrt(arch(i)**2-dx**2):sill
        const bend=curve(.578,cut,x)*(1-curve(cut,1.86,x))
        const u=x+(suv?.249:.307)*bend*curve(.607,.984,t)
        return at(u,Math.max(low,mix(sill,belt(u),t)))
      })
      const rows=xs.map(row)
      skin(paint,rows,([x,y])=>{
        const u=(width(x-.001,y)-width(x+.001,y))/.002,v=(width(x,y-.001)-width(x,y+.001))/.002
        const k=1/Math.hypot(1,u,v)
        return [u*k,v*k,s*k]
      })
      if(j===1||j===2){
        for(const k of [0,-1]){
          const returnWall=([x,y])=>[x,y,s*.791]
          skin(gasket,[rows.at(k),rows.at(k).map(returnWall)])
          skin(gasket,rows.map(line=>[line.at(k),returnWall(line.at(k))]))
        }
        skin(gasket,rows.map(row=>row.map(([x,y])=>[x,y,s*.794])))
        const x=j===1?B-.181:van?B+.161:cut-.042,y=belt(x)-.137
        const handle=(t,q,h)=>at(x+.1*t,y+q*.017*Math.sqrt(1-t**8)+.005*t,h)
        skin(black,seq(18,t=>[handle(2*t-1,-1,.004),handle(2*t-1,1,.004)]))
        box(paint,...at(x,y,suv||lexus?.019:.006),.178,.026,suv||lexus?.038:.012,.009)
        if(lexus)box(chrome,...at(x,y+.005,.037),.169,.009,.005,.002)
        begin(side+(j===1?' front':' rear')+' door card',[.06,.35,s*.771],'cab')
        const midpoint=(lo+hi)/2
        if(van){
          // The Sienna has a wider door cavity. Keep the armrest side at
          // the same depth and bring the backing out to the sliding skin.
          const [left,right,top]=j===1?[-.97,.003,1.046]:[.075,1.082,1.11]
          const cx=(left+right)/2,cy=(top+.308)/2
          box(gasket,cx,cy,s*.882,right-left,top-.308,.127,.046)
          box(cladding,cx,cy,s*.789,right-left-.034,top-.34,.107,.045)
        }else box(cladding,midpoint,(belt(midpoint)+sill)/2-.019,s*.771,hi-lo-.033,belt(midpoint)-sill-.081,.072,.033)
        box(gasket,midpoint,y-.185,s*.702,.577,.077,.087,.026)
        rod(chrome,[midpoint-.192,y-.092,s*.724],[midpoint+.213,y-.156,s*.724],.009)
      }
    }
    begin(side+' arch cladding and rocker',[0,.14,1.21*s])
    for(const i of [0,1]){
      const x=i?a:-a
      const lip=(k,h)=>[
        at(x-arch(i)-k,sill,h),
        ...seq(44,t=>at(x-(arch(i)+k)*Math.cos(t*Math.PI),d.tire[i]+(arch(i)+k)*Math.sin(t*Math.PI),h)),
        at(x+arch(i)+k,sill,h)]
      const inner=lip(0,0).map(([x,y])=>[x,y,s*.646])
      skin(gasket,[lip(0,.005),inner])
      panel(gasket,inner.map(([x,y])=>[x,y]),(x,y)=>[x,y,s*.646])
      skin(suv&&!van?finish:paint,[lip(0,.004),lip(.012,.013),lip(suv&&!van?.075:.018,.009),lip(suv&&!van?.086:.026,.003)])
      if(suv&&!lexus&&!van&&i===0){
        // The bZ4X's front cladding tapers into the outside corner of the lamp.
        const span=spline([[fx,.886],[-1.85,.923],[-1.457,.893],[-1.162,.831],[-.979,.612],[-.938,.286]])
        skin(finish,seq(68,t=>{
          const q=mix(fx,-.938,t),z=q+a
          const floor=Math.abs(z)<arch(i)?d.tire[0]+Math.sqrt(arch(i)**2-z*z):sill
          return seq(22,u=>at(q,mix(floor,Math.max(span(q),floor),u),.007))
        }))
      }
    }
    for(const [left,right] of [[fx,-a-arch(0)],[-a+arch(0),a-arch(1)],[a+arch(1),rx]]){
      skin(suv?cladding:paint,seq(25,t=>{
        const x=mix(left,right,t)
        return [at(x,sill+.061,-.003),at(x,sill+.023,.021),at(x,sill-.014,.019),at(x,sill-.059),[x,sill-.056,.734*s]]
      }))
    }
    begin(side+' roof and window pillars',[0,.71,1.08*s])
    const sideAt=(x,t,h=0)=>[x,mix(belt(x),roof(x,s)[1],t),s*(mix(width(x,belt(x)),edge(x),t)+.012*Math.sin(t*Math.PI)+h)]
    const A=t=>hinge+.128*t,B1=t=>B-.062+.084*t,B2=t=>B+.068+.069*t,C=t=>cut+.113-.095*t,D=t=>C(t)+.078
    const quarter=t=>van?2.275-.18*t:(lexus?(suv?1.688:1.684):(suv?1.568:1.644))-(lexus?.39:.241)*t**2
    const strip=(mat,lo,hi,max=1)=>skin(mat,seq(15,u=>seq(14,t=>sideAt(mix(lo(t*max),hi(t*max),u),t*max))))
    strip(suv&&!lexus?finish:paint,()=>base,A)
    strip(black,B1,B2)
    strip(black,C,D)
    strip(privacy,D,quarter,.908)
    strip(van?black:paint,quarter,()=>deck)
    // Blend the last corner of rear glass into the aft shoulder. A long
    // trunk leaves more room between the glass foot and the tail lamp.
    skin(paint,seq(17,t=>{
      const x=mix(deck,rx,t)
      return [[x,belt(x),s*width(x,belt(x))],roof(deck,s)]
    }))
    for(const [i,l,h] of [[0,A,B1],[1,B2,C]]){
      begin(side+(i?' rear':' front')+' door glass',[0,.55,1.19*s])
      strip(i?privacy:glass,l,h,.904)
      bead(black,seq(26,t=>sideAt(mix(l(0),h(0),t),0)),.012)
      if(lexus||van)bead(chrome,seq(23,t=>sideAt(mix(l(0),h(0),t),0,.009)),.009)
      for(const u of [l,h])bead(black,seq(17,t=>sideAt(u(t*.904),t*.904)),.005)
    }
    begin(side+' mirror',[-.18,.45,s*1.22])
    rod(black,at(hinge+.138,belt(hinge+.138)-.032),[hinge+.242,belt(hinge+.138)+.032,s*.956],.022)
    box(black,hinge+.262,belt(hinge+.138)+.066,s*.957,.151,.119,.213,.051)
    box(chrome,hinge+.343,belt(hinge+.138)+.065,s*.957,.009,.089,.172,.004)
    bead(m.led,[[hinge+.184,belt(hinge+.138)+.056,s*.944],[hinge+.207,belt(hinge+.138)+.056,s*1.038]],.003)
    begin(side+' roof rail and threshold',[0,.32,.74*s])
    if(van||lexus)for(const [l,h] of [[B1,B2],[C,quarter]]){
      bead(chrome,seq(19,t=>sideAt(mix(l(0),h(0),t),0,.009)),.009)
    }
    if(van){
      // Hidden upper guide and outboard carriage clear the flared rear arch.
      bead(black,seq(31,t=>{
        const x=mix(cut+.239,2.193,t)
        return at(x,belt(x)-.03,.006)
      }),.011)

      for(const u of [.162,.608,.909]){
        const x=mix(top,end,u)
        rod(black,roof(x,s*.957),roof(x,s*.957,.044),.018)
      }
      bead(black,seq(39,t=>roof(mix(top,end,t),s*.957,.046)),.016)
    }
    if(lexus){
      bead(chrome,seq(47,t=>sideAt(mix(A(.899),quarter(.899),t),.899,.006)),.008)
      for(const edge of [A,quarter])bead(chrome,seq(23,t=>sideAt(edge(t*.9),t*.9,.006)),.008)
      if(suv)bead(chrome,seq(42,t=>roof(mix(top,end,t),s*.952,.012)),.013)
      bead(chrome,seq(38,t=>at(mix(-.911,.941,t),sill+.057,.009)),.009)
    }
    skin(suv&&!lexus&&!van?finish:paint,seq(64,t=>{
      const x=mix(base,deck,t)
      return [roof(x,.918*s),roof(x,.969*s,.003),roof(x,s),sideAt(x,.923,.005),sideAt(x,.896)]
    }))
    skin(black,seq(45,t=>{
      const x=mix(base,deck,t)
      return [sideAt(x,.915,.001),sideAt(x,.889),roof(x,.912*s,-.052)]
    }))
    for(const x of [hinge,B,cut]){
      box(gasket,x,.5*(belt(x)+sill),s*.778,.078,belt(x)-sill,.082,.019)
    }
    // A fixed jamb behind each closure seals the cabin and the rear wheel well.
    skin(gasket,seq(16,t=>{
      const x=cut+.266*t
      return [[x,sill,s*.718],[x,belt(x),s*.773],at(x,belt(x))]
    }))
    box(cladding,.064,sill+.04,s*.773,1.884,.123,.104,.032)
  }
  for(const [title,l,h,mat] of [['Windshield',base,top,glass],['Panoramic roof glass',top,end,m.roof],
    [suv?'Rear glass':'Rear windshield',end,deck,privacy]]){
    begin(title,[l<0?-.18:.28,1.02,0])
    skin(mat,seq(36,u=>seq(32,v=>roof(mix(l,h,u),2*v-1))))
    for(const x of [l,h])bead(black,seq(30,t=>roof(x,t*2-1)),.009)
  }
  begin('Footwells and carpet backing',[0,.364,0],'cab')
  box(gasket,.126,d.clearance+.162,0,van?2.595:2.184,.038,1.522,.013)
  begin('Interior mirror',[0,.37,0],'cab')
  rod(black,roof(top,0,-.011),[top+.104,rail(top)-.141,0],.014)
  box(black,top+.104,rail(top)-.141,0,.039,.084,.261,.019)
  box(chrome,top+.126,rail(top)-.141,0,.006,.072,.237,.002)
  if(d.port){
    const door=begin((suv?'Left':'Right')+' charge door',[0,.26,suv?.83:-.83])
    const [cx,cy,cz]=d.port
    if(d.portSlope){
      const [u,v]=d.portSlope
      const surface=(x,y,depth)=>[cx+x,cy+y,cz+u*x+v*y-depth]
      // Follow the oval access opening moulded into the right quarter.
      const outline=r=>[-1,1].flatMap(sign=>seq(18,t=>{
        const a=(t-.5)*Math.PI
        return [sign*(.043+r*Math.cos(a)),sign*r*Math.sin(a)]
      }))
      panel(gasket,outline(.076),(x,y,t)=>surface(x,y,.009-t),.009)
      panel(paint,outline(.073),(x,y,t)=>surface(x,y,.014-t),.005)
      door.userData.chargeHinge={point:surface(.119,0,.01),axis:[0,1,v]}
    }else{
      box(gasket,cx,cy,cz,.172,.174,.014,.007)
      box(suv?finish:paint,cx,cy,cz+Math.sign(cz)*.017,.168,.168,.016,.008)
    }
  }
  interior({...b,captainChairs:van,controls:o=>electricControls({...o,dash:base+.164,h:belt(base+.164)},d),black,seal:gasket,trim:chrome,
    ground:d.clearance+.033,base:base+.517,axis:van?a:a-.324,deck,belt,rail,v:{seats:van?7:5,make:lexus?'Lexus':null},suv,W:W/2,H})
  ends(b,m,{f,r,fx,rx,base,top,deck,end,belt,roof,width,sill})
  b.finish()
}
