import * as T from 'three'
import {Casting,X,Y,Z,rot} from '../cars/castings.js'

const felt=0x22262b,lip=0x13161b,black=0x0d1013,trim=0x30363c,steel=0x969da3
const sides=[-1,1]

// Profile rows in installed vehicle coordinates. Use the same perimeter for
// the wheel tub and its return so there is no gap along the rolled edge.
function strip(c,color,rows){
  const g=new T.BufferGeometry(),n=rows[0].length,idx=[]
  for(let j=1;j<rows.length;j++)for(let i=1;i<n;i++){
    const k=j*n+i
    idx.push(k-n-1,k-1,k,k-n-1,k,k-n)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(rows.flat(2),3))
  g.setIndex(idx)
  g.computeVertexNormals()
  c.put(g,color)
}

// Width, fascia return (x,y) and rear edge (x,y), measured in the
// installed L34 shell. The apron rises to the underside of the grille
// and wraps out to meet each wheel liner ahead of the front tires.
export function splashShield(c){
  const half=[
    [0,-2.258,.248,-1.805,.175],[.335,-2.258,.249,-1.805,.175],
    [.446,-2.258,.250,-1.805,.175],[.481,-2.254,.259,-1.805,.175],
    [.55,-2.238,.259,-1.805,.175],[.586,-2.219,.256,-1.749,.204],
    [.65,-2.184,.252,-1.751,.201],[.70,-2.151,.252,-1.753,.201],
    [.75,-2.116,.253,-1.755,.200],[.80,-2.064,.249,-1.762,.196],
    [.85,-1.969,.252,-1.78,.189],[.873,-1.851,.252,-1.78,.189]
  ]
  const full=half.slice(1).reverse().map(([z,...row])=>[-z,...row]).concat(half)
  const top=full.map(([z,x,y,end,h])=>[[x,y,z],[x+.18*(end-x),y+.26*(h-y),z],
    [x+.72*(end-x),y+.92*(h-y),z],[end,h,z]])
  const bottom=top.map(row=>row.map(([x,y,z])=>[x,y-.007,z]))
  strip(c,lip,top)
  strip(c,lip,bottom.slice().reverse())
  strip(c,lip,[top.map(r=>r[0]),bottom.map(r=>r[0])])
  strip(c,lip,[bottom.map(r=>r.at(-1)),top.map(r=>r.at(-1))])
  strip(c,lip,[bottom[0],top[0]])
  strip(c,lip,[top.at(-1),bottom.at(-1)])

  // The service hatch sits below the sump. A centre cutout at the rear
  // leaves the exhaust downpipe free, with two side wings at the cradle.
  c.box(lip,[-1.535,.171,0],[.56,.009,1.138],.004)
  c.box(trim,[-1.629,.164,-.115],[.292,.007,.337],.003)
  for(const s of sides){
    c.box(lip,[-1.156,.172,s*.361],[.216,.009,.403],.004)
    for(const z of [.271,.345,.416])c.box(trim,[-1.548,.166,s*z],[.462,.008,.009],.003)
    for(const dx of [-.116,.116])c.disk(steel,[-1.629+dx,.159,-.115+s*.144],Y,.007,.005,6)
    for(const x of [-1.465,-1.238])c.disk(trim,[x,.208,s*.303],Y,.016,.068,12)
  }
}

function wheelhouse(group,s,x,material){
  const c=new Casting(),rows=[],front=x<0
  const z=front?.586:.594,r=front?.392:.385
  for(let i=0;i<=36;i++){
    const a=-.365+(Math.PI+.73)*i/36
    const u=x+r*Math.cos(a),h=.331+(front?.424:.395)*Math.sin(a)
    const side=.897-.022*Math.abs(Math.cos(a))
    rows.push([[u,h,s*side],[u,h,s*.847],
      [x+.94*(u-x),.331+.915*(h-.331),s*.785],
      [x+.93*(u-x),.331+.90*(h-.331),s*(z+.035)],
      [x+.89*(u-x),.331+.85*(h-.331),s*z],
      [x+.096*Math.cos(a),.332+.1*Math.sin(a),s*z]])
  }
  strip(c,lip,rows)
  // Cover the inner apron on the leading and trailing flanks of the arch.
  for(const side of sides)strip(c,lip,[.195,.31,.454,.55,.595].map(h=>{
    const run=Math.sqrt(.355**2-(h-.332)**2)
    return [[x+side*run,h,s*.799],[x+side*run,h,s*.665],[x+side*.39,h,s*.649]]
  }))
  c.bake(group,material).name='Contoured splash liner and lower deflectors'
}

function underhood(part,panels,mat){
  const c=new Casting()
  const support=part('Upper radiator cover, latch and bulkhead insulation','body',[-.628,.591,0])
  // The cover bridges the factory radiator support and the back of the grille.
  const cover=[]
  for(let k=-9;k<=9;k++){
    const z=k*.063,t=(k/9)**2
    cover.push([[-2.184+.084*t,.732-.012*t,z],[-2.158+.077*t,.773-.017*t,z],
      [-2.065+.051*t,.77-.008*t,z],[-2.013+.017*t,.765,z],[-1.995+.017*t,.726,z]])
  }
  strip(c,trim,cover)
  c.path(lip,cover.map(r=>r[1]),.009,28)
  c.box(black,[-2.039,.769,0],[.088,.018,.148],.007)
  c.box(steel,[-2.04,.778,0],[.035,.006,.067],.003)
  c.box(black,[-2.04,.781,0],[.027,.009,.039],.002)
  for(const s of sides){
    for(const z of [.123,.331,.501]){
      c.disk(black,[-2.09+.13*z*z,.776-.02*z*z,s*z],Y,.014,.008,12)
      c.disk(trim,[-2.09+.13*z*z,.781-.02*z*z,s*z],Y,.007,.005,10)
    }
    c.disk(steel,[-1.971,.777,s*.55],Y,.012,.008,6)
    for(let j=0;j<6;j++)c.box(lip,[-2.091,.773,s*(.169+.023*j)],[.047,.006,.008],.002)
    const edge=[[-2.032,.737,.544],[-1.943,.783,.605],[-1.79,.821,.661],
      [-1.632,.843,.695],[-1.437,.878,.695],[-1.244,.896,.681],[-1.073,.909,.666]]
    c.path(lip,edge.map(([x,y,z])=>[x,y,s*z]),.009)
    strip(c,felt,edge.map(([x,y,z])=>[[x,y-.005,s*z],[x,y-.024,s*(z+.057)],
      [x,.687,s*(z+.032)],[x,.568,s*(z-.031)]]))
    for(let k of [2,4,5]){
      const [x,y,z]=edge[k]
      c.disk(steel,[x,y-.009,s*(z+.024)],Y,.009,.005,6)
    }
    c.box(trim,[-1.063,.91,s*.706],[.135,.045,.053],.006,rot(Z,.078))
    c.disk(steel,[-1.028,.943,s*.708],Z,.014,.061,10)
  }
  const bulk=[]
  for(let k=-6;k<=6;k++){
    const z=.118*k,d=.034*(k/6)**2
    bulk.push([[-.998,.263,z],[-1.023,.393,z],[-1.024,.877-d,z],
      [-1.044,.949-d,z],[-1.143,.958-d,z],[-1.155,.936-d,z]])
  }
  strip(c,felt,bulk)
  c.path(lip,bulk.map(r=>r[4]),.011)
  for(let s of sides)for(let i=0;i<14;i++){
    c.box(black,[-1.087,.956,s*(.157+i*.031)],[.053,.006,.012],.002)
  }
  panels.get('hood').userData.fittedBonnet=true
  const underside=new Casting()
  const blanket=[]
  for(let i=-7;i<=7;i++){
    const t=i/7,z=t*.532
    blanket.push([[-1.956+.113*t*t,.805-.027*t*t,z],[-1.787,.85-.032*t*t,z],
      [-1.627,.879-.019*t*t,z],[-1.445,.91-.019*t*t,z],[-1.253,.938-.022*t*t,z]])
  }
  strip(underside,felt,blanket)
  for(const row of [blanket[0],blanket[7],blanket[14]])
    for(const j of [0,2,4]){
      const [x,y,z]=row[j]
      underside.disk(black,[x,y-.004,z],Y,.013,.009)
    }
  for(const s of sides){
    const p=(x,y,z)=>[x,y,s*z]
    underside.path(trim,[p(-2.027,.802,.165),p(-1.901,.829,.45),p(-1.746,.847,.567),
      p(-1.398,.896,.59),p(-1.156,.94,.621)],.012)
  }
  underside.bake(panels.get('hood'),mat).name='Bonnet inner pressing and retainers'
  c.bake(support,mat).name='Cowl seal, radiator air guide and insulated firewall'
}

function trunk(part,panels,mat){
  // The rear glass is fixed. Only the felt pad, fasteners and latch travel
  // on the deck lid. The hinge feet and uninterrupted boot seal remain put.
  const fixed=new Casting(),pad=new Casting()
  const body=part('Trunk opening, weatherstrip and latch striker','body',[1.148,.387,0])
  const upper=[]
  for(let i=-8;i<=8;i++){
    const t=i/8,z=t*.505
    upper.push([[1.901-.078*t*t,1.024,z],[1.994-.039*t*t,1.032,z],
      [2.02-.031*t*t,.985,z],[2.012-.033*t*t,.915,z]])
  }
  strip(fixed,felt,upper)
  fixed.path(lip,upper.map(r=>r[1]),.012)
  for(const s of sides){
    const p=(x,y,z)=>[x,y,z*s]
    const side=[p(1.968,1.028,.488),p(2.084,.99,.54),p(2.231,.936,.548),
      p(2.299,.842,.504),p(2.316,.728,.47),p(2.327,.655,.405),p(2.327,.646,.313),p(2.337,.648,0)]
    fixed.path(lip,side,.012,29)
    strip(fixed,felt,side.map(([x,y,z])=>[[x,y,z],[x-.024,y-.019,z*.963],
      [Math.min(x-.046,2.28),.548,z*1.035]]))
    fixed.box(trim,p(1.811,1.019,.482),[.069,.076,.056],.008)
    fixed.disk(steel,p(1.811,1.049,.482),Z,.014,.074,10)
    const neck=[p(1.811,1.049,.482),p(1.837,.927,.482),p(1.903,.86,.482),
      p(1.977,.87,.482),p(2.011,.937,.482),p(2.071,1.017,.482)]
    pad.path(steel,neck,.014,26,8)
    pad.box(trim,p(2.078,1.018,.476),[.104,.017,.054],.006)
    for(const x of [2.041,2.241]){
      for(const z of [.102,.363])pad.disk(black,p(x,1.014-.088*(x-2)-.088*z*z,z),Y,.012,.013,12)
    }
    for(const z of [.225,.361])pad.disk(lip,p(2.328,.786,z),X,.012,.017,12)
  }
  fixed.box(trim,[2.321,.591,0],[.087,.082,.765],.013)
  for(let k=-16;k<=16;k++)if(Math.abs(k)>2)
    fixed.box(lip,[2.322,.632,k*.022],[.047,.004,.01],.002)
  fixed.box(black,[2.313,.633,0],[.04,.014,.085],.005)
  fixed.rod(steel,[2.313,.64,-.021],[2.313,.64,.021],.004)
  fixed.bake(body,mat).name='Carpeted luggage aperture and ribbed scuff trim'
  const rows=[]
  for(let k=-6;k<=6;k++){
    const z=.071*k,t=(k/6)**2
    rows.push([[2.021,1.018-.016*t,z],[2.23,1.006-.016*t,z],[2.307-.025*t,.96,z],
      [2.333-.027*t,.876,z],[2.328-.021*t,.724,z],[2.355-.026*t,.659,z]])
  }
  strip(pad,felt,rows)
  pad.box(lip,[2.333,.662,0],[.06,.049,.106],.012)
  pad.box(steel,[2.336,.635,0],[.031,.017,.043],.004)
  pad.box(black,[2.334,.631,0],[.019,.014,.026],.003)
  pad.bake(panels.get('lid'),mat).name='Trunk lid liner, clips and lock'
}

function jambs(panels,mat){
  const c=new Casting()
  for(const s of sides){
    const p=(x,y,z)=>[x,y,s*z]
    for(const rear of [false,true]){
      const key=(rear?'rearDoor':'door')+(s>0?'L':'R'),door=panels.get(key),d=new Casting()
      const x=rear?1.074:.164,y=rear?.767:.725
      const a=rear?.32:-.81,b=rear?.879:.153
      const top=rear?[p(.336,1.009,.712),p(.412,1.337,.605),p(.778,1.305,.602),p(1.222,1.164,.631),p(1.33,1.045,.69)]:
        [p(-.79,.978,.74),p(-.588,1.106,.699),p(-.241,1.288,.611),p(.026,1.344,.608),p(.235,1.341,.61),p(.213,1.023,.721)]
      c.path(black,top,.009,34)
      c.path(lip,[p(a,.97,.762),p(a,.596,.783),p(a+.032,.387,.776),p(a+.085,.351,.777),
        p(b-.042,.35,.775),p(b,.386,.772),p(x,.721,.76),p(rear?1.293:.204,.981,.737)],.009,48)
      c.box(trim,p((a+b)*.5,.328,.758),[b-a,.031,.096],.012)
      c.box(black,p(x+.035,y,.796),[.026,.072,.063],.006)
      c.path(steel,[p(x+.032,y-.019,.795),p(x+.006,y-.017,.795),p(x+.006,y+.018,.795),p(x+.032,y+.019,.795)],.005)
      for(const h of [.483,.818]){
        c.box(trim,p(a-.027,h,.817),[.049,.049,.041],.005)
        c.disk(steel,p(a-.034,h,.84),Y,.011,.059,12)
      }
      const speaker=rear?[.47,.481,.682]:[-.635,.487,.707]
      const [cx,cy,z]=speaker
      d.rod(felt,p(cx,cy,z+.055),p(cx,cy,z),.089,.084,28)
      for(const [r,w,finish] of [[.084,z,trim],[.079,z-.005,black]])
        d.disk(finish,p(cx,cy,w),Z,r,.012,26)
      for(let j=-6;j<=6;j++)d.box(trim,p(cx,cy+.01*j,z-.012),[2*Math.sqrt(.0053-.0001*j*j),.003,.003])
      d.box(lip,p(x+.014,y,.82),[.036,.064,.03],.005)
      for(const h of [-.019,.019])d.disk(steel,p(x+.014,y+h,.802),Z,.004,.006,8)
      d.bake(door,mat).name='Door latch and speaker grille'
    }
  }
  c.bake(panels.get('roof'),mat).name='Door opening seals, hinge pins and strikers'
}

export function altimaTrim(part,panels){
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.69,metalness:.11})
  for(const s of sides)for(const x of [-1.412,1.412]){
    const name=(x<0?'Front':'Rear')+(s>0?' left':' right')+' wheelhouse liner'
    wheelhouse(part(name,'body',[Math.sign(x)*.45,.22,s*.946]),s,x,mat)
  }
  underhood(part,panels,mat)
  trunk(part,panels,mat)
  jambs(panels,mat)
}
