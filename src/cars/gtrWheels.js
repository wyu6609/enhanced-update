import * as T from 'three'
import {Casting,Z,circle,mountingFace,radial,tau} from './castings.js'
import {factoryFinish,spoke} from './factoryAlloy.js'

// Aftermarket BBS LM reference: https://bbs-japan.co.jp/en/products/1142/
// Keep the model's hub and track positions, including the LB-WORKS conversion.
// Dish profiles and clearances here describe the illustration, not a fit guide.
const origin=[0,0,0],chrome=0xeff2f6,silver=0xa7b1bd,gunmetal=0x353941,black=0x111317

function centerCap(wheel,z,low){
  wheel.disk(chrome,[0,0,z],Z,.035,.006,low?24:40)
  wheel.disk(black,[0,0,z+.003],Z,.033,.005,low?24:40)
  // Raised gold lettering, with open counters. No texture or additional draw.
  function path(points,x){
    return points.map(([u,v])=>new T.Vector2((u+x+.22*v)*.001,v*.001))
  }
  for(const x of [-24,-8]){
    const b=new T.Shape(path([[0,-8],[11,-8],[14,-6],[14,-2],[12,0],[14,2],[14,6],[11,8],[0,8]],x))
    for(const y of [-5,2])b.holes.push(new T.Path(path([[4,y],[4,y+3],[10,y+3],[10,y]],x)))
    wheel.put(new T.ShapeGeometry(b),0xffce57,[0,0,z+.0057])
  }
  const s=new T.Shape(path([[0,-8],[12,-8],[15,-5],[15,-1],[12,2],[4,2],[4,5],[15,5],
    [15,8],[3,8],[0,5],[0,1],[3,-2],[11,-2],[11,-5],[0,-5]],8))
  wheel.put(new T.ShapeGeometry(s),0xffce57,[0,0,z+.0057])
}

export function bbsLM({B,lip,low,fit,running,front}){
  const wheel=new Casting(),finish=factoryFinish(fit)
  const [shadow,face,edge]=finish
  const n=low?40:80,small=B<.24
  const flange=small?.086:front?.096:.09
  const outer=B-.016,inner=outer-.021
  // Bead seats and turned lip, stepping down into the bolted outer flange.
  wheel.lathe(gunmetal,origin,Z,[[B-.012,-lip],[B+.005,-lip],[B+.005,-lip+.008],
    [B,-lip+.014],[B,lip-.004],[B-.012,lip-.004],[outer,flange],
    [outer,-lip+.016],[B-.012,-lip]],n)
  wheel.lathe(chrome,origin,Z,[[B-.013,lip-.01],[B+.006,lip-.009],[B+.007,lip-.003],
    [B+.006,lip],[B-.004,lip],[B-.007,lip-.002],[B-.007,lip-.008],
    [B-.012,lip-.009],[outer-.001,flange],[outer+.004,flange],[B-.013,lip-.01]],n)
  wheel.lathe(face,origin,Z,[[inner,flange-.016],[outer+.003,flange-.016],
    [outer+.003,flange],[inner+.003,flange],[inner,flange-.003],[inner,flange-.016]],n)
  // Pierced pad and tapered annular shoulder around five recessed wheel nuts.
  const seat=.037,top=.069
  wheel.put(mountingFace(.076,.033,5,running.lugRadius,top-seat,low),face,[0,0,seat])
  wheel.lathe(edge,origin,Z,[[.069,top-.004],[.079,top-.004],[.081,top+.005],
    [.073,top+.006],[.069,top+.001],[.069,top-.004]],n)
  circle(5,a=>{
    const at=z=>radial(running.lugRadius,a,z)
    wheel.disk(shadow,at(top),Z,.012,.002,12)
    wheel.disk(black,at(top+.001),Z,.0105,.002,12)
    wheel.disk(chrome,at(top+.005),Z,.009,.011,6)
    if(!low)wheel.disk(gunmetal,at(top+.011),Z,.004,.0015,8)
  })
  centerCap(wheel,top+.003,low)

  // Two branches meet at each of ten roots. The arch lifts over the
  // outboard brake pistons before tapering back to the assembly bolts.
  circle(10,a=>{
    const root=a+tau/20
    for(const sign of [-1,1]){
      const rows=[
        [.073,sign*.076,.012,top+.005],
        [.091,sign*.102,.01,flange+.001],
        [.114,sign*.135,.0076,flange+.005],
        [inner-.011,sign*.206,.0063,flange+.002],
        [inner+.004,sign*.208,.009,flange]
      ]
      if(low)rows.splice(2,1)
      spoke(wheel,root,rows,finish)
    }
  })
  circle(20,a=>{
    const at=z=>radial(inner+.011,a,z)
    wheel.disk(black,at(flange),Z,.0058,.002,low?6:10)
    wheel.disk(silver,at(flange+.0025),Z,.0046,.004,6)
    if(!low)wheel.disk(gunmetal,at(flange+.0046),Z,.0024,.0006,6)
  })
  const valve=z=>radial(outer+.003,tau/40,z)
  wheel.disk(black,valve(lip-.012),Z,.004,.022,8)
  wheel.disk(chrome,valve(lip-.002),Z,.0045,.006,8)

  const mesh=new T.Mesh(wheel.merge(),new T.MeshStandardMaterial({
    vertexColors:true,metalness:.67,roughness:.295
  }))
  mesh.name='BBS LM '+(small?'LM194':front?'LM238':'LM239')
  return mesh
}
