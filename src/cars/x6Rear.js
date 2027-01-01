import {material,seq,mix,curve} from './bodyKit.js'
import {reverseLens} from './f90Optics.js'
import {splitBmwTail} from './bmwRearPanel.js'

export function rearFascia(c){
  splitBmwTail(c,[[.338,.644],[.392,.66],[.438,.687],[.565,.787],[.59,.821],
    [.641,.963],[.643,1.055],[.666,1.149],[.695,1.201],[.72,1.29]],.34,.95)
}

const sides=[-1,1]
const close=p=>[...p,p[0]]

// G06 LCI M60i. Road heights follow the X6 drawing, the lamp folds
// and divided tailpipe trims follow the M60i studio rear and detail.
export function x6Rear(c,flag,roundel){
  const {begin,tail,flank,rx,deckAt,patch,panel,strip,skin,line,oval,
    trim,gun,satin,alloy,rubber,black,paint,red,led}=c
  const ruby=material('X6 smoked ruby lens',0x410914,.27,.22,0x100103)
  const cover=material('X6 lamp cover',0xb08899,.12,.073,0,.107)
  function rear(u,y,d=0){
    const p=tail(u,(y-.34)/.95,d)
    p[0]=Math.min(p[0],2.5785)
    return p
  }

  // Leave clearance for the thickness of the small moulded outlines
  // at the rear overhang. The bumper skin sets the published length.
  const bead=(u,y,d)=>{
    const p=rear(u,y,d)
    p[0]=Math.min(p[0],2.5743)
    return p
  }

  begin('Liftgate emblems',[.91,1.023,0])
  roundel((u,v,d=0)=>rear(-u/.974,1.116+v,.009+d),.043)
  flag((u,v)=>rear(-.451-u,.982+v,.011))
  const six=[[.032,.012],[.007,.012],[0,-.008],[.005,-.012],
    [.027,-.012],[.03,-.002],[.003,-.002]]
  // Keep the X6 and M marks below the two movable lamp sections.
  for(const [u,path] of [[.597,[[0,-.012],[.034,.012]]],
    [.597,[[.03,-.012],[.006,.012]]],[.553,six]]){
    strip(alloy,path.map(([a,b])=>rear(u-a,.982+b,.013)),.003)
  }
  begin('Liftgate lip and centre stop lamp',[1.028,.701,0])
  const edge=(v,a,h)=>{
    const p=deckAt(a+.044*v**4,v)
    p[1]+=h*(1-v**6)
    return p
  }
  skin(black,[[.218,.001],[.117,.009],[.015,.022],[.002,.017],
    [.002,.005],[.218,.001]].map(([a,h])=>seq(48,t=>edge((t*2-1)*.814,a,h))))
  strip(led,seq(14,t=>edge(.47*t-.235,.003,.012)),.0038)
  for(const s of sides){
    const face=(u,y,d=0)=>rear(s*u,y,d*(1-.72*curve(.882,1,u)))
    line(trim,face,[[.666,1.149],[.695,1.201],[.72,1.288]],.005,.0026)
    line(trim,face,[[.643,1.055],[.641,.963],[.59,.821],[.565,.787],
      [.438,.687],[.392,.66],[.338,.644],[0,.644]],.005,.0026)
    line(black,face,[[0,.821],[.356,.821],[.593,.823]],.005,.003)
  }
  for(const s of sides){
    const face=(u,y,d=0)=>rear(s*u,y,d*(1-.72*curve(.882,1,u)))
    const wing=(x,y,d=0)=>flank(s,x,y,d*.28)

    begin((s>0?'Driver':'Passenger')+' L-shaped rear lamp',[1.092,.43,s*.844])
    const inner=[[.213,1.147],[.657,1.153],[.64,1.054],[.352,1.055],
      [.298,1.063],[.226,1.095]]
    const outer=[[.665,1.153],[.729,1.196],[.787,1.209],[.88,1.209],
      [.951,1.196],[1,1.172],[1,1.073],[.911,1.057],[.648,1.054]]
    const lamp=(p,inset,guide,bar)=>{
      patch(ruby,face,p,.009,.014)
      line(black,face,close(p),.01,.0025)
      patch(black,face,inset,.012,.005)
      line(red,face,guide,.014,.012)
      line(led,face,guide,.021,.0064)
      line(red,face,bar,.014,.006)
      patch(cover,face,p,.029,0)
    }
    c.onDoor('hatch',()=>{
      lamp(inner,[[.226,1.119],[.648,1.111],[.642,1.084],[.283,1.085],[.238,1.101]],
        [[.236,1.122],[.479,1.121],[.65,1.121]],[[.381,1.069],[.637,1.069]])
      reverseLens(c,face,[.286,1.077],[.375,1.069],.014,.004)
    })
    lamp(outer,[[.662,1.114],[.744,1.132],[.819,1.168],[.869,1.17],[.935,1.08],[.654,1.083]],
      [[.664,1.121],[.73,1.134],[.81,1.169],[.848,1.175],
        [.878,1.17],[.909,1.146],[.957,1.078]],[[.656,1.069],[.912,1.072]])
    line(rubber,face,[[.661,1.153],[.644,1.054]],.021,.003)
    patch(red,face,[[.914,1.176],[1,1.16],[1,1.083],[.972,1.084]],.014,.006)
    const side=[[rx,1.172],[2.226,1.193],[2.126,1.194],[2.076,1.176],
      [2.053,1.15],[2.058,1.124],[2.086,1.104],[2.158,1.073],[rx,1.073]]
    patch(ruby,wing,side,.012,.018)
    line(black,wing,close(side),.012,.0019)
    patch(red,wing,[[rx,1.16],[2.23,1.179],[2.132,1.176],[2.073,1.149],
      [2.109,1.112],[2.161,1.09],[rx,1.083]],.015,.007)
    line(led,wing,[[rx,1.154],[2.228,1.165],[2.163,1.12],[2.144,1.098]],.02,.003)
    patch(cover,wing,side,.026,0)
    line(trim,wing,[[2.15,1.074],[2.105,1.035],[2.006,1.003],[1.76,.936]],.008,.002)
  }

  begin('Rear valance and exhaust surrounds',[1.201,-.127,0])
  c.onDoor('hatch',()=>{
    const mount=(z,y,d=0)=>[2.498+.211*(y-.649)+d,y,z]
    patch(trim,mount,[[-.17,.813],[.17,.813],[.166,.651],[-.166,.651]],.011,.058)
    patch(black,mount,[[-.153,.808],[.153,.808],[.153,.656],[-.153,.656]],.015,.007)
    for(const s of sides)for(const y of [.669,.796]){
      oval(satin,(z,h)=>mount(z,h,.017),.09*s,y,.0033,.0033,.0012)
    }
    oval(black,(u,y)=>bead(u,y,.009),0,.826,.01,.008,.004)
  })

  // Broad dark bumper insert rises beneath both reflectors. Bridge
  // its upper edge over the pipe pockets, then roll it into the wings.
  for(const s of sides){
    const face=(u,y,d)=>rear(s*u,y,d)
    const wing=(x,y,d)=>flank(s,x,y,d)
    const marker=[[.587,.79],[.605,.829],[.815,.827],[.852,.818],
      [.875,.792],[.847,.789]]
    patch(black,face,marker,.008,.012)
    patch(red,face,[[.598,.794],[.607,.823],[.81,.822],[.846,.812],
      [.863,.795]],.013,.006)
    line(ruby,face,[[.643,.806],[.832,.806]],.015,.003)
    const vent=[[2.114,.583],[2.115,.626],[2.206,.932],[2.25,.965],
      [2.251,.915],[2.197,.689],[2.156,.599],[2.136,.577]]
    patch(rubber,wing,vent,.008,.011)
    line(black,wing,close(vent),.01,.003)
    for(let i=0;i<4;i++){
      const y=.643+.079*i,x=2.126+.024*i
      line(trim,wing,[[x,y],[x+.054,y+.004]],.014,.004)
    }
    const brow=[[0,.633],[.346,.633],[.408,.645],[.567,.712],[.62,.721],
      [.766,.721],[.822,.706],[.859,.674],[.924,.552],[1,.47]]
    skin(trim,c.trace(brow,(u,y)=>[u,y],0).map(([u,y])=>seq(10,t=>{
      const h=mix(y,.514-.084*curve(.838,1,u),t)
      const p=face(u,Math.max(.532,h),.008+.013*Math.sin(t*Math.PI))
      p[1]=h
      return p
    })))
    line(black,face,brow,.007,.003)
    line(gun,(u,y,d)=>bead(s*u,y,d),[[.166,.591],[.428,.591],[.632,.624],[.743,.642]],.021,.004)
    for(const u of [.295,.807])oval(black,(u,y)=>bead(s*u,y,.021),u,.568,.013,.012,.002)
    // Two divided trapezoidal trim pieces, each surrounding a pair
    // of separate round pipes attached to the rear silencer.
    const rim=[[.539,.493],[.551,.513],[.571,.517],[.776,.517],[.801,.506],
      [.813,.483],[.821,.421],[.812,.394],[.794,.379],[.6,.379],[.577,.391]]
    const inner=[[.561,.49],[.571,.5],[.652,.5],[.675,.482],[.675,.41],
      [.656,.394],[.609,.394],[.593,.403]]
    const outer=[[.688,.479],[.705,.499],[.772,.499],[.79,.486],
      [.802,.428],[.79,.402],[.773,.394],[.704,.394],[.688,.409]]
    const cap=(z,y,d=0)=>[2.529-.094*(z-.68)+.11*(y-.444)-d,y,s*z]
    panel(black,rim,cap,.124,[inner,outer])
    for(const path of [inner,outer])strip(gun,close(path).map(([z,y])=>cap(z,y)),.0039)
    panel(trim,[[.511,.545],[.792,.539],[.861,.461],[.877,.355],[.492,.355]],
      (z,y,d)=>cap(z,y,d+.009),.071,[rim])
    skin(trim,seq(14,t=>seq(14,k=>face(mix(.843,1,k),.351+t*(.202-.081*k),.013))))
    skin(black,seq(18,t=>seq(12,k=>face(mix(.49,.88,k),.341+.033*t,.014))))
    patch(black,wing,[[rx,.469],[2.168,.408],[1.959,.387],[1.947,.291],
      [2.109,.308],[rx,.347]],.011,.015)
  }
  // Body-coloured lower insert with three pressed V flutes.
  // Use a separate rolled face here: two offset copies of the cover
  // would coincide at the maximum overhang and obscure the paint.
  skin(black,seq(20,t=>seq(40,k=>rear((k*2-1)*.546,.342+.172*t,.001))))
  const insert=(z,y,r=0)=>{
    const taper=curve(.433,.354,y)
    return [2.5785-.034*taper-.05*z*z-r,y,z]
  }
  skin(paint,seq(19,t=>{
    const y=.367+.139*t
    const w=.531-.078*curve(.365,.504,y)
    return seq(50,i=>insert(w*(2*i-1),y,.001+.003*t**8))
  }))
  skin(paint,seq(32,t=>{
    const u=t*2-1
    return [insert(u*.453,.506,.004),insert(u*.431,.511,.005),
      insert(u*.428,.516,.023)]
  }))
  for(const s of sides){
    skin(paint,seq(19,t=>{
      const y=.367+.139*t,z=s*(.531-.078*curve(.365,.504,y))
      return [insert(z,y,.001+.003*t**8),insert(z+s*.007,y,.005),
        insert(z+s*.009,y,.044)]
    }))
  }
  for(const z of [-.347,0,.347]){
    skin(paint,[[.483,.043],[.424,.024],[.399,.018],[.389,.023]]
      .map(([y,w])=>[insert(z-w,y,.002),insert(z-w*.52,y),insert(z+w*.52,y),insert(z+w,y,.002)]))
    for(const s of sides){
      skin(gun,[[.483,.042],[.427,.024],[.398,.017]].map(([y,w])=>
        [insert(z+s*w,y),insert(z+s*(w-.006),y)]))
    }
  }
}
