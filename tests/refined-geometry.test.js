import test from 'node:test'
import assert from 'node:assert/strict'
import {BufferGeometry,Float32BufferAttribute,Mesh,PlaneGeometry} from 'three'
import {hoodLiner} from '../src/directory/hoodLiner.js'
import {splitRoof} from '../src/directory/reinforcement.js'

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b)

test('hood felt and each lip follow the sloped inner pressing',()=>{
 const height=(x,z)=>1+x/8+z/16
 // A lower, upward-facing sheet is closer to the rays but should lose
 // to the inner pressing. Its incline also exposes transposed grid hits.
 const points=[]
 for(const y of [0,-.25])for(const [x,z] of [[-3,-1],[0,-1],[0,1],[-3,1]])
  points.push(x,height(x,z)+y,z)
 const g=new BufferGeometry()
 g.setAttribute('position',new Float32BufferAttribute(points,3))
 g.setIndex([0,1,2,0,2,3,4,6,5,4,7,6])
 const shell=new Mesh(g)
 shell.material.userData.bodyPaint=true
 const output=[['hood',shell]]
 hoodLiner('edge',output,new Set())
 const positions=name=>output.find(([,mesh])=>mesh.material.name===name)[1].geometry.attributes.position
 const depth=(p,i)=>height(p.getX(i),p.getZ(i))-p.getY(i)
 const felt=positions('Hood acoustic felt'),paint=positions('Hood inner pressing')
 const grid=21*29,border=2*(20+28)+1
 assert.equal(felt.count,grid+2*border)
 assert.equal(paint.count,4*border)
 near(depth(felt,0),.023)
 near(depth(felt,10*29+14),.026)
 for(let i=0;i<paint.count;i++)near(depth(paint,i),[.016,.021,.021,.007][Math.floor(i/border)])
 // Each of the 14 clips has two 16-sided cylinders with separate cap vertices.
 assert.equal(positions('Insulator retainers').count,14*2*(2*17+2*16))
 assert.ok(positions('Hood latch striker').count>0)
})

for(const long of [false,true])test((long?'Four':'Two')+'-door roof preserves area and UVs at panel seams',()=>{
 const plane=new PlaneGeometry(3,1,8,4).rotateX(-Math.PI/2).translate(.5,.9,0)
 const g=long?plane.toNonIndexed():plane
 // Position can follow other attributes in imported geometry.
 const {position}=g.attributes
 g.deleteAttribute('position').setAttribute('position',position)
 const original=new Mesh(g),output=[['roof',original]]
 splitRoof(output,long)
 const joint=long?.296:.574
 const areas={topLeft:(1+joint)/2,topRight:(1+joint)/2,roof:2-(long?1.117:joint)}
 if(long)areas.middleRoof=1.117-joint
 assert.deepEqual(output.map(([key])=>key),Object.keys(areas))
 for(const [key,mesh] of output){
  assert.equal(mesh.material,original.material)
  const {position:p,normal,uv}=mesh.geometry.attributes
  let area=0
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i)
   near(uv.getX(i),(x+1)/3)
   near(uv.getY(i),.5-z)
   near(normal.getY(i),1)
   if(key==='topLeft')assert.ok(z>=0)
   if(key==='topRight')assert.ok(z<=0)
   if(i%3===0)area+=((p.getX(i+2)-x)*(p.getZ(i+1)-z)-(p.getX(i+1)-x)*(p.getZ(i+2)-z))/2
  }
  near(area,areas[key])
 }
})
