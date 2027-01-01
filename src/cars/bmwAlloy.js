import * as T from 'three'
import {circle,radial,Z} from './castings.js'

// A radial loft preserves the dish, fork angles and relief of the reference
// faces at both rim diameters. Each section is radius, angle, half width,
// axial setback, all lengths normalized to the measured rim or lip.
export function bmwAlloy({wheel,B,lip,color,style}){
  const star=style==='818M'
  const metal=star?0xb5b9bf:0x767c83
  function profile(a,s,rows,front,trim=false){
    const pos=[],indices=[]
    for(const [i,[r,t,w,h]] of rows.entries()){
      const angle=a+s*t*Math.PI/180
      for(const [k,d] of [[-1,0],[1,0],[1,-.018],[-1,-.018]]){
        const x=B*r,z=lip*h+d
        const p=radial(x,angle,z)
        pos.push(p[0]-k*w*Math.sin(angle),p[1]+k*w*Math.cos(angle),z)
      }
      if(!i)continue
      const n=4*i
      for(let j=0;j<(trim?1:4);j++){
        const u=n+j,v=n+(j+1)%4
        indices.push(u-4,u,v,v,v-4,u-4)
      }
    }
    if(!trim){
      const n=pos.length/3-4
      indices.push(0,1,2,2,3,0,n,n+3,n+2,n+2,n+1,n)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setIndex(indices)
    g.computeVertexNormals()
    wheel.put(g,front)
  }
  circle(5,a=>{
    // Five lug pockets sit between the pairs of spokes.
    for(const s of [-1,1]){
      if(star){
        // The F96's 818 M casting alternates high and low forks. Keep the
        // shorter roots behind the lug pockets and carry the edges to the rim.
        for(const overLug of [false,true]){
          const root=overLug?.275:.214,split=overLug?.445:.356
          const center=a+(overLug?0:Math.PI/5)
          profile(center,s,[[root,4,.013,.647],[split,2.4,.013,.767],
            [.59,7.8,.009,.872],[.845,12,.009,.981],[.981,14,.01,.988]],color)
          profile(center,s,[[split,3.5,.004,.778],[.59,8.6,.004,.883],
            [.845,12.5,.004,.992],[.98,14.4,.005,.999]],metal,true)
        }
      }else{
        const center=a+Math.PI/5
        profile(center,s,[[.23,5,.014,.702],[.43,7,.011,.786],[.616,7.5,.012,.932],[.962,6,.011,.994]],color)
        profile(center,s,[[.54,7.4,.011,.882],[.70,14,.009,.936],[.96,23,.012,.974]],color)
        profile(center,s,[[.29,7,.004,.746],[.43,7,.004,.794],[.616,7.5,.004,.943],[.968,6,.004,1.002]],metal,true)
        profile(center,s,[[.565,8,.003,.903],[.70,14,.003,.945],[.959,23,.004,.985]],metal,true)
      }
    }
  })
  const cap=lip*.53+.034
  wheel.disk(0x10141a,[0,0,cap],Z,.033,.005,32)
  for(let i=0;i<4;i++){
    const face=new T.CircleGeometry(.022,9,i*Math.PI/2,Math.PI/2)
    wheel.put(face,i%2?0x1286d0:0xf4f5fa,[0,0,cap+.003])
  }
  wheel.lathe(0xbec3c9,[0,0,cap],Z,[[.031,.003],[.033,.003],[.033,.001]],32)
}
