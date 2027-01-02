import {BufferGeometry,Float32BufferAttribute,Group,Mesh} from 'three'
import {builder,material} from '../cars/bodyKit.js'

// Cut only the removable roof at its parting planes. Interpolate every vertex
// channel at a crossing so closing the panels restores the same UVs and normals.
export function splitRoof(output,long){
 const joint=long?.296:.574
 const planes=[['topLeft',[[0,joint,-1],[2,0,1]]],['topRight',[[0,joint,-1],[2,0,-1]]],
  ['roof',[[0,long?1.117:joint,1]]]]
 if(long)planes.push(['middleRoof',[[0,joint,1],[0,1.117,-1]]])
 for(const [i,[key,m]] of [...output.entries()].reverse()){
  if(key!=='roof')continue
  const g=m.geometry,idx=g.index,p=g.attributes.position
  g.computeBoundingBox()
  if(g.boundingBox.min.x>=(long?1.117:joint))continue
  output.splice(i,1)
  const entries=Object.entries(g.attributes)
  const vertices=new Array(p.count)
  for(let i=0;i<p.count;i++){
   const row=[]
   for(const [,attr] of entries)for(let k=0;k<attr.itemSize;k++)row.push(attr.getComponent(i,k))
   vertices[i]=row
  }
  const offset=entries.slice(0,entries.findIndex(([key])=>key==='position')).reduce((n,[,a])=>n+a.itemSize,0)
  for(const [name,tests] of planes){
   const rows=[]
   for(let n=0;n<(idx?.count??p.count);n+=3){
    let poly=[vertices[idx?idx.getX(n):n],vertices[idx?idx.getX(n+1):n+1],vertices[idx?idx.getX(n+2):n+2]]
    for(const [axis,edge,sign] of tests){
     // Most triangles lie wholly to one side of the joint. Only create
     // a clipped polygon for those that actually straddle the seam.
     let inside=0
     for(const point of poly)if(sign*(point[offset+axis]-edge)>=0)inside++
     if(inside===poly.length)continue
     if(!inside){poly.length=0;break}
     const clipped=[]
     for(let j=0;j<poly.length;j++){
      const u=poly[j],v=poly[(j+1)%poly.length]
      const a=sign*(u[offset+axis]-edge),b=sign*(v[offset+axis]-edge)
      if(a>=0)clipped.push(u)
      if(a*b<0)clipped.push(u.map((x,k)=>x+(v[k]-x)*a/(a-b)))
     }
     poly=clipped
    }
    for(let j=2;j<poly.length;j++)rows.push(poly[0],poly[j-1],poly[j])
   }
   if(!rows.length)continue
   const geometry=new BufferGeometry()
   let start=0
   for(const [key,a] of entries){
    const values=new Float32Array(rows.length*a.itemSize)
    for(let j=0;j<rows.length;j++)for(let k=0;k<a.itemSize;k++)values[j*a.itemSize+k]=rows[j][start+k]
    geometry.setAttribute(key,new Float32BufferAttribute(values,a.itemSize))
    start+=a.itemSize
   }
   output.push([name,new Mesh(geometry,m.material)])
  }
  g.dispose()
 }
}

// The short Bronco has two separate rear seats between the wheel houses.
// Follow the rake of the imported backrests and the curved wheel liners.
function shortBroncoRear(kit,start,steel){
 const {rod,box,skin}=kit
 const hinge=material('Seat hinge and latch',0x323b43,.58,.41)
 const liner=material('Wheel housing liner',0x1c2126,.03,.72)
 for(const s of [-1,1]){
  start(s>0?'halfLeft':'halfRight')
  const z1=s*.151,z2=s*.428
  const pivot=[1.29,.908],top=[1.447,1.408]
  for(const z of [z1,z2]){
   kit.bead(steel,[[.845,.89,z],[1.073,.862,z],[1.24,.859,z],[...pivot,z]],.011,12)
   rod(steel,[...pivot,z],[...top,z],.012)
   rod(hinge,[...pivot,z-.013],[...pivot,z+.013],.031,20)
   rod(steel,[...pivot,z-.016],[...pivot,z+.016],.012,12)
   box(hinge,.89,.867,z,.085,.045,.037,.006)
   box(hinge,1.271,.872,z,.079,.062,.035,.006)
  }
  for(const [x,y] of [[.845,.89],[1.073,.862]])rod(steel,[x,y,z1],[x,y,z2],.01)
  for(const t of [0,.31,.64,1]){
   const point=pivot.map((v,i)=>v+t*(top[i]-v))
   rod(steel,[...point,z1],[...point,z2],t===0?.016:.009)
  }
  box(hinge,1.436,1.374,z2,.033,.048,.047,.006)
 }
 start('tubs')
 // Longitudinal station, cargo-pan shoulder and arch crown measured
 // against the two-door shell. Taper before the rear sport bar foot.
 const profile=[
  [.976,.772,.944],
  [1,.78,.959],[1.055,.783,.992],[1.11,.783,1.012],
  [1.165,.783,1.026],[1.22,.782,1.035],[1.275,.777,1.037],
  [1.33,.774,1.033],[1.385,.794,1.021],[1.44,.781,1.008],
  [1.495,.767,.988],[1.55,.74,.959],[1.605,.731,.914],
  [1.65,.72,.863],[1.72,.703,.769]
 ]
 for(const s of [-1,1]){
  skin(liner,profile.map(([x,base,y])=>{
   const outer=.693-.095*Math.min(1,Math.max(0,(x-1.54)/.09))
   return [[x,base+.012,s*.568],[x,y-.017,s*.568],[x,y,s*.585],
    [x,y,s*outer],[x,y-.009,s*outer]]
  }))
 }
}

export function reinforce(id,output,materials,firewall,deck){
 const truck=id.startsWith('bronco'),long=id==='broncosport',edge=id==='edge'
 const steel=material('Stamped steel',0x626e76,.7,.45),foam=material('Impact foam',0x242a2e,0,.6)
 const kit=builder(()=>new Group()),groups=[]
 const start=k=>groups.push([k,kit.begin(k,[0,0,0])])
 const {rod,box}=kit
 const front=truck?(long?-.79:-.59):edge?-.92:-.85
 const joint=truck?(long?.28:.63):.21
 const side=truck?(long?.811:.804):edge?.812:.796
 for(const s of [-1,1]){
  for(const [key,a,b] of [['f',front,joint],['r',joint,1.145]]){
   if(!long&&truck&&key==='r')continue
   start(key+(s>0?'L':'R'))
   rod(steel,[a+.095,deck+.23,s*side],[b-.096,deck+.365,s*side],.021,12)
  }
 }
 start('pedals')
 for(const z of [.291,.434]){
  rod(steel,[firewall+.035,deck+.319,z],[firewall+.174,deck+.106,z],.012)
  box(foam,firewall+.174,deck+.106,z,.023,.076,z>.4?.096:.046,.007)
 }
 rod(foam,[firewall-.03,deck+.286,.373],[firewall+.032,deck+.286,.373],.046,20)
 if(id==='bronco2')shortBroncoRear(kit,start,steel)
 else{
  for(const [key,a,b] of [['bench60',-.62,.121],['bench40',.137,.62]]){
   start(key)
   const x=long?1.31:1.084,h=deck+.185
   for(const z of [a,b])rod(steel,[x,h,z],[x+.156,h+.501,z],.013)
   for(const f of [0,.36,.68,1])rod(steel,[x+f*.156,h+f*.501,a],[x+f*.156,h+f*.501,b],.011)
  }
 }
 if(truck){
  const paint=material('Sport bar paint',0x54748a,.35,.28)
  paint.userData.bodyPaint=true
  const y=long?1.669:1.735,end=long?1.91:1.685
  start('cage')
  for(const s of [-1,1]){
   const z=.651*s
   rod(paint,[front+.24,y,z],[end,y,z],.036,16)
   for(const x of long?[.302,1.173,end]:[.622,end])rod(paint,[x,x>1?.881:deck+.054,z],[x,y,z],.042,16)
  }
  for(const x of [joint,end])rod(paint,[x,y,-.65],[x,y,.65],.037,16)
  for(const s of [-1,1]){
   start(s>0?'airLeft':'airRight')
   rod(foam,[front+.28,y-.04,s*.628],[end-.21,y-.04,s*.628],.025,14)
   rod(steel,[end-.365,y-.04,s*.628],[end-.159,y-.04,s*.628],.028,14)
  }
 }else{
  start('impact')
  const x=edge?-2.178:-1.979
  box(steel,x,deck+.191,0,.079,.092,1.426,.014)
  box(foam,x-.055,deck+.195,0,.041,.106,1.39,.016)
  start('crossRear')
  box(steel,edge?2.193:1.947,deck+.126,0,.084,.087,1.356,.01)
  if(!edge){
   start('well')
   rod(steel,[1.67,.258,0],[1.67,.361,0],.309,44)
  }
 }
 kit.finish()
 for(const [key,g] of groups)for(const m of [...g.children]){
  materials.add(m.material)
  output.push([key,m])
 }
}
