import {Matrix4,Quaternion,Vector3} from 'three'

// Times are milliseconds. Height is in world metres, radii scale with the layout.
export const vortex={
  duration:1500,reverseDuration:1000,staggerMs:115,
  funnelHeight:2.1,spinTurns:1.12,heroRadiusScale:1.12,spreadMs:180
}

const axes=[new Vector3(1,0,0),new Vector3(0,1,0),new Vector3(0,0,1)]
const turn=(axis,sign=1)=>new Quaternion().setFromAxisAngle(axes[axis],sign*Math.PI/2)
const categories=[
  /glass|window|lamp|light|lens|windshield|mirror/i,
  /door|fender|bumper|hood|bonnet|roof|tailgate|liftgate|body|shell|quarter|spoiler|trunk/i,
  /chassis|frame|floor|sill|pillar|crossmember|underbody/i,
  /wheel|tire|tyre|brake|caliper|rotor|suspension|spring|strut|knuckle|damper|hub/i,
  /seat|console|interior|cabin|dashboard|carpet|steering wheel|headliner/i
]
const order=[5,0,1,2,4,3]

// Rotate around the actual assembly center, even when its authoring pivot is
// the vehicle origin. The thinnest axis becomes vertical, facing outwards.
export function profile(name,system,box){
  const center=box.getCenter(new Vector3()),size=box.getSize(new Vector3())
  const {x,y,z}=size
  const q=y<=Math.min(x,z)?new Quaternion():z<=x?turn(0,center.z>0?-1:1):turn(2,center.x<0?-1:1)
  const flat=box.clone().applyMatrix4(new Matrix4().makeRotationFromQuaternion(q))
  const d=flat.getSize(new Vector3())
  if(d.z>d.x)q.premultiply(turn(1))
  const category=categories.findIndex(re=>re.test(name+' '+system))
  return {name,center,size,q,width:Math.max(d.x,d.z),depth:Math.min(d.x,d.z),height:d.y,
    category:order[category]??3, pair:name.toLowerCase().replace(/left|right|\b(lh|rh)\b/g,'')
      .replace(/^(fl|fr|rl|rr)_/,'').replace(/front|rear/g,part=>category===3?'':part).replace(/\s+/g,' ').trim()}
}

export function pack(parts,aspect,gap=.14){
  const families=new Map()
  for(const p of parts){
    const key=p.category+':'+p.pair
    if(!families.has(key))families.set(key,{category:p.category,area:0,items:[]})
    const f=families.get(key)
    f.area=Math.max(f.area,p.width*p.depth)
    f.items.push(p)
  }
  const sorted=[...families.values()].sort((a,b)=>a.category-b.category||b.area-a.area)
  const portrait=aspect<1
  const ratio=portrait?1/aspect:aspect
  const area=parts.reduce((sum,p)=>sum+(p.width+gap)*(p.depth+gap),0)
  const min=Math.max(...parts.map(p=>p.width))
  let best
  // Try a range of shelf widths against the actual canvas, scoring the
  // projected scale, not just packing density.
  for(let i=0;i<=28;i++){
    const limit=Math.max(min,Math.sqrt(area*ratio)*(.84+i*.028))
    const rows=[]
    let row
    for(const {items} of sorted){
      const span=items.reduce((s,p)=>s+gap+p.width,-gap)
      if(items.length>=2&&items.length<=4&&span<=limit&&row&&row.w+gap+span>limit)row=null
      for(const p of items){
        if(!row||row.w+gap+p.width>limit){
          row={w:0,h:0,items:[]}
          rows.push(row)
        }
        row.w+=(row.items.length?gap:0)+p.width
        row.h=Math.max(row.h,p.depth)
        row.items.push(p)
      }
    }
    const w=Math.max(...rows.map(r=>r.w)),h=rows.reduce((s,r)=>s+r.h+gap,-gap)
    const score=Math.max(w/ratio,h)
    if(!best||score<best.score)best={rows,w,h,score}
  }
  const {rows,w,h}=best
  const radius=Math.min(w,h)*.36
  let index=0,v=-h/2
  for(const row of rows){
    let u=-row.w/2
    for(const p of row.items){
      const a=u+p.width/2,b=v+row.h/2
      p.target=new Vector3(portrait?-b:a,p.height/2,portrait?a:b)
      const layer=(index++*.61803398875)%1
      const hero=p.width*p.depth>.75||/wheel|tire|chassis|shell|subframe/i.test(p.name)
      const radiusFactor=hero?vortex.heroRadiusScale*(.78+.22*layer):.28+.46*layer
      // A restrained turn in the direction of travel keeps panel faces legible.
      p.bank=new Quaternion().setFromAxisAngle(axes[1],hero?-.65:-1.45)
      p.swirl={
        delay:vortex.staggerMs*(.68*p.category/5+.32*layer),
        radius:radius*radiusFactor,
        height:vortex.funnelHeight*(.22+.48*radiusFactor+.30*layer),
        angle:Math.atan2(p.target.z,p.target.x),
        sweep:2*Math.PI*vortex.spinTurns*(hero ? .58 : .9+.2*layer),
      }
      p.rotation=portrait?p.q.clone().premultiply(turn(1,-1)):p.q
      u+=p.width+gap
    }
    v+=row.h+gap
  }
  return {width:(portrait?h:w)+2*gap,depth:(portrait?w:h)+2*gap,height:Math.max(...parts.map(p=>p.height))}
}

const smooth=x=>x*x*(3-2*x)
const clamp=x=>Math.min(1,Math.max(0,x))

// The sound and the parts follow the same angular acceleration and braking.
export function vortexTravel(u){
  const align=clamp((u-.35)/.4)
  const travel=u<.35 ? .35*(u/.35)**2 : .35+.4*align*(2-align)
  return travel/.75
}

// Matrices are rigid deltas around each measured center. Multiplying the
// original world matrix preserves scale, including mirrored glass and trim.
export function pose(p,progress){
  const {delay,radius,height,angle,sweep}=p.swirl
  const u=clamp((progress*vortex.duration-delay)/(vortex.duration-vortex.staggerMs))
  if(u===0)return new Matrix4()
  const lift=smooth(clamp(u/.35))
  const align=clamp((u-.35)/.4)
  const blend=smooth(align)
  const settle=clamp((u-.75)/.25)
  const theta=angle-sweep*(1-vortexTravel(u))
  const center=p.center.clone()
  const rotation=new Quaternion().slerp(p.bank,lift).slerp(p.rotation,blend)
  if(u>=.75){
    center.copy(p.target)
    // A small downward bias at contact, without passing through the plane.
    center.y+=height*(1-smooth(settle))*(1-.68*settle)
  }else{
    center.x+=(radius*Math.cos(theta)-center.x)*lift
    center.z+=(radius*Math.sin(theta)-center.z)*lift
    center.x+=(p.target.x-center.x)*blend
    center.z+=(p.target.z-center.z)*blend
    // Protect the low edge of a long panel as it tips onto its broad side.
    const up=new Vector3(0,1,0).applyQuaternion(rotation.clone().invert())
    const half=(Math.abs(up.x)*p.size.x+Math.abs(up.y)*p.size.y+Math.abs(up.z)*p.size.z)/2
    center.y=half+(p.center.y-p.size.y/2)*(1-lift)+height*lift
  }
  return new Matrix4().makeRotationFromQuaternion(rotation)
    .setPosition(center.sub(p.center.clone().applyQuaternion(rotation)))
}
