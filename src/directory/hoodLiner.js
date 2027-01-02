import {DoubleSide,Group,Vector3} from 'three'
import {builder,material,perimeter,seq} from '../cars/bodyKit.js'
import {projectTrim} from '../cars/trimProjection.js'

// Dimensions in the same chassis coordinates as the transformed donor hoods.
const fit={
 bronco2:{latch:-1.845},
 broncosport:{latch:-2.113,nose:-2.005,cowl:-1.111,width:.564},
 edge:{latch:-2.195,nose:-2.078,cowl:-1.355,width:.589}
}

export function hoodLiner(id,output,materials){
 const spec=fit[id]
 if(!spec)return
 const hood=output.filter(([key])=>key==='hood').map(([,m])=>m)
 const shell=hood.find(m=>m.material.userData.bodyPaint)
 if(!shell)return
 // The two-door donor includes a formed pad, a painted inner stamping, and
 // mounting dimples. The other two donors have only the outside panel.
 const pad=hood.find(m=>m.material.name==='BRBumperFront_XSG9')
 const felt=material('Hood acoustic felt',0x222529,0,.97)
 const clips=material('Insulator retainers',0x0f1215,.08,.44)
 const steel=material('Hood latch striker',0xacb4bb,.77,.32)
 const kit=builder(()=>new Group())
 const group=kit.begin('Hood',[0,0,0])
 shell.material.side=DoubleSide
 if(pad)pad.material=felt

 // The first downward face is the inner pressing. Where the hood is a
 // single sheet, use the reverse of its outer normal for the clip axes.
 function project(mesh,points){
  const origins=points.map(([x,,z])=>new Vector3(x,0,z))
  return projectTrim([mesh],origins,new Vector3(0,1,0),n=>n.y<-.2?2:n.y>.2?1:0)
 }
 function surface(x,z,hit){
  if(!hit)return
  const n=hit.face.normal.clone()
  if(n.y>0)n.negate()
  return (depth,u=0,v=0)=>[x+depth*n.x+u,hit.point.y+depth*n.y-(u*n.x+v*n.z)/n.y,z+depth*n.z+v]
 }
 function clip(at,y){
  if(!at)return
  const dy=y===undefined?0:y-at(0)[1]
  function point(d){
   const p=at(d)
   p[1]+=dy
   return p
  }
  kit.rod(clips,point(-.006),point(.003),.014,16)
  kit.rod(clips,point(.003),point(.005),.009,16)
 }
 if(pad){
  // Reuse the original twelve retaining recesses.
  const points=[-1,1].flatMap(side=>[[-1.713,.141],[-1.691,.410],[-1.357,.494],[-1.072,.503],[-.986,.395],[-.982,.125]]
   .map(([x,z])=>[x,0,z*side]))
  const hits=project(pad,points)
  points.forEach(([x,,z],i)=>clip(surface(x,z,hits[i])))
 }else if(spec.nose){
  const {nose,cowl,width}=spec
  // Chamfered corners, a shallow recessed center and a turned felt edge.
  // Keep the grid in XZ to avoid folding across the hood's styling creases.
  const grid=seq(20,t=>seq(28,s=>{
   const x=nose+t*(cowl-nose)
   const z=(1-2*s)*(width-.117*Math.max(0,1-Math.min(t,1-t)*7))
   const rim=Math.min(t,1-t,s,1-s)
   const depth=.023+.009*Math.min(1,rim*20)-.006*Math.min(1,Math.max(0,(rim-.12)*15))
   return [x,depth,z]
  }))
  // Project the pad and all four lips together. Reuse the pad hits at the
  // retaining clips so every fastener follows the same local surface.
  const mid=(nose+cowl)/2,border=perimeter(grid)
  const lips=[[1.012,.016],[1.025,.021],[1.065,.021],[1.085,.007]].map(([scale,depth])=>
   border.map(([x,,z])=>[mid+(x-mid)*scale,depth,z*scale]))
  const points=grid.flat(),hits=project(shell,points.concat(lips.flat()))
  const rows=grid.map((row,i)=>row.map(([x,depth,z],j)=>{
   const hit=hits[i*row.length+j]
   if(hit)return [x,hit.point.y-depth,z]
  }))
  if(rows.every(row=>row.every(Boolean))){
   kit.skin(felt,rows)
   const edge=perimeter(rows)
   const rings=lips.map((lip,i)=>lip.map(([x,depth,z],j)=>{
    const hit=hits[points.length+i*lip.length+j]
    return [x,(hit?.point.y??edge[j][1])-depth,z]
   }))
   kit.skin(felt,[edge,rings[0]])
   const paint=material('Hood inner pressing',shell.material.color,.42,.36)
   paint.userData.bodyPaint=true
   kit.skin(paint,rings)
   for(const [i,j] of [[1,4],[1,11],[6,1],[12,1],[17,2],[19,5],[19,11]]){
    for(const k of [j,28-j]){
     const [x,y,z]=rows[i][k]
     clip(surface(x,z,hits[i*rows[i].length+k]),y)
    }
   }
  }
 }

 const mount=surface(spec.latch,0,project(shell,[[spec.latch,0,0]])[0])
 if(mount){
  // The short Bronco's inner panel already includes the mounting plinth.
  const d=pad ? .001 : .014
  if(!pad)kit.panel(steel,[[-.028,-.059],[.028,-.059],[.034,-.051],[.034,.051],[.028,.059],[-.028,.059],[-.034,.051],[-.034,-.051]],
   (u,v,h)=>mount(.002+h,u,v),d-.002)
  for(const side of [-1,1]){
   kit.rod(steel,mount(d-.002,0,.044*side),mount(d+.005,0,.044*side),.009,6)
  }
  kit.bead(steel,[[d-.001,-.02],[d+.037,-.02],[d+.043,-.014],[d+.043,.014],[d+.037,.02],[d-.001,.02]]
   .map(([depth,z])=>mount(depth,0,z)),.005,12)
 }
 kit.finish()
 materials.add(felt)
 for(const mesh of group.children){
  materials.add(mesh.material)
  output.push(['hood',mesh])
 }
}
