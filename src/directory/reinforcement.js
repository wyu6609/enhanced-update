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
  const vertices=Array.from({length:p.count},(_,i)=>entries.flatMap(([,a])=>Array.from({length:a.itemSize},(_,k)=>a.getComponent(i,k))))
  const offset=entries.slice(0,entries.findIndex(([key])=>key==='position')).reduce((n,[,a])=>n+a.itemSize,0)
  for(const [name,tests] of planes){
   const rows=[]
   for(let n=0;n<(idx?.count??p.count);n+=3){
    let poly=[0,1,2].map(k=>vertices[idx?idx.getX(n+k):n+k])
    for(const [axis,edge,sign] of tests){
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
 if(id!=='bronco2'){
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
   for(const x of long?[.302,1.173,end]:[.622,end])rod(paint,[x,deck+.054,z],[x,y,z],.042,16)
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
