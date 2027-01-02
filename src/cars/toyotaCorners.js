import * as T from 'three'
import {Casting,X,Y,Z,add,circle} from './castings.js'

const black=0x141618,matte=0x33373b,slate=0x525960
const cast=0x808990,bright=0xb8bfc2,white=0xe3e5e6,red=0xd51f24
const both=[-1,1]

export function label(g,p,tangent,up,k=1){
  // Two coloured GR fields with white strokes. Bake into the parent.
  const at=(x,y)=>add(add(p,tangent,x*.001*k),up,y*.001*k)
  const u=new T.Vector3(...tangent),v=new T.Vector3(...up)
  const basis=new T.Matrix4().makeBasis(u,v,new T.Vector3().crossVectors(u,v))
  const q=new T.Quaternion().setFromRotationMatrix(basis)
  for(const [s,c] of [[-1,black],[1,red]])g.box(c,at(s*14,0),[.027*k,.02*k,.0015],0,q)
  for(const coords of [[-4,6,-18,6,-22,-6,-9,-6,-7,0,-13,0],[5,-6,9,6,20,6,18,0,7,0],[14,0,18,-6]]){
    for(let i=0;i<coords.length-2;i+=2)g.rod(white,at(coords[i],coords[i+1]),at(coords[i+2],coords[i+3]),.00165*k,.00165*k,5)
  }
}

// Keep the rotating hub, moving door and removable service parts on the
// original pick/animation pivots. Only merge unique, untextured castings.
function enrich(mesh,draw){
  if(!mesh?.isMesh||!mesh.geometry.attributes.color)return
  const g=new Casting()
  draw(g)
  if(!g.parts.length)return
  const old=mesh.geometry
  g.parts.unshift(old)
  mesh.geometry=g.merge()
  old.dispose()
}

export function toyotaCorners({id,find,low}){
  const rally=id==='gryaris'||id==='grcorolla',ceramic=id==='grgt'
  for(const front of [true,false])for(const s of both){
    const ev=id==='bz4x'
    const key=ev?(s>0?'Driver ':'Passenger ')+(front?'front ':'rear '):
      (front?'Front ':'Rear ')+(s>0?'left ':'right ')
    const rotor=find(key+(ev?'ventilated brake rotor':'ventilated rotor'))||find(key+'solid rotor')
    const clamp=find(new RegExp('^'+key+'.*brake caliper$'))
    const disc=rotor?.children[0]
    if(!disc?.geometry||!clamp)continue
    const p=disc.geometry.attributes.position
    let r=0,half=0
    for(let i=0;i<p.count;i++){
      const rad=Math.hypot(p.getX(i),p.getY(i))
      if(rad>r)r=rad
      if(rad>.124)half=Math.max(half,Math.abs(p.getZ(i)))
    }
    const {x,y,z}=disc.position
    const d=front||ev?1:-1
    const at=(u,v,h)=>[x+d*(r-.024+u),y+v,z+s*(half+h)]
    const fixed=/[46]-piston/.test(clamp.name)
    const paint=ceramic?0xd73221:rally?0xd81524:id==='supra'?0xe50724:0x5c6265
    enrich(disc,g=>{
      const point=(a,b,c)=>[Math.cos(a)*b,Math.sin(a)*b,s*c]
      if(ceramic||rally){
        // Slotted friction faces on GR-FOUR, darker carbon discs on GR GT.
        if(ceramic)g.lathe(0x5d6162,[0,0,s*half],Z,[[r*.57,0],[r*.57,s*.0004],[r*.988,s*.0004],[r*.988,0]],low?32:54)
        circle(low?8:12,a=>{
          if(ceramic){
            for(const u of [.67,.79,.91])g.disk(matte,point(a+u*.48,r*u,half+.00055),Z,.003,.0006,6)
          }else g.bar(slate,point(a,r*.636,half+.00035),point(a+.139*s,r*.947,half+.00035),.002,.001)
        })
      }
      if(!ceramic&&!rally)g.lathe(0x949a9d,[0,0,s*half],Z,
        [[r*.612,0],[r*.612,s*.0005],[r*.625,s*.0005],[r*.625,0]],low?24:42)
      if(!low)circle(8,a=>g.disk(steelTone(id),point(a,r*.573,half+.0005),Z,.0035,.0017,6))
    })
    enrich(clamp.children[0],g=>{
      const h=ev?.026:fixed ? .052:.036
      // Bridge and pad retention hardware; brake hydraulics remain in place.
      g.box(paint,at(0,0,h),[fixed ? .043:.032,fixed ? .135:.093,.006],.002)
      for(const u of both){
        g.disk(bright,at(.004,u*(fixed ? .055:.036),h+.004),Z,.0045,.004,6)
        if(fixed)g.bar(bright,at(.023,u*.053,.036),at(.023,u*.053,-half*2-.036),.004,.005)
      }
      if(rally||ceramic)label(g,at(0,0,h+.004),Y,[-s,0,0])
      else if(id==='supra'){
        for(let j=-1;j<=1;j++)g.box(white,at(.004*j,0,h+.0035),[.0018,.053,.001])
      }else g.bar(cast,at(-.003,-.028,h+.004),at(-.003,.028,h+.004),.005,.004)
    })
    // The rim is an instanced axle template. Never modify the shared mesh.
    const wheel=find(new RegExp('^'+key+'.*wheel and tire$'))?.children[0]
    if(ev&&wheel?.geometry?.attributes.color){
      enrich(wheel,g=>{
        g.lathe(bright,[0,0,s*.082],Z,[[.024,0],[.024,s*.002],[.03,s*.002],[.03,0]],22)
      })
      continue
    }
    const rim=wheel?.children.find(m=>m.isMesh&&m.material.metalness>.5)
    if(!rim?.geometry?.attributes.color)continue
    const a=rim.geometry.attributes.position
    let face=0
    for(let i=0;i<a.count;i++)if(Math.hypot(a.getX(i),a.getY(i))<.031)face=Math.max(face,a.getZ(i))
    if(!(face>.035))continue
    const g=new Casting()
    const metal=ceramic?slate:bright
    g.lathe(metal,[0,0,face],Z,[[.028,0],[.028,.0015],[.031,.0015],[.031,0]],24)
    g.disk(black,[0,0,face+.001],Z,.028,.0015,22)
    if(rally||ceramic||id==='gr86')label(g,[0,0,face+.0025],X,Y,.78)
    else for(const [u,v] of [[.021,.013],[.007,.013],[.018,.006]]){
      const path=[]
      for(let i=0;i<=18;i++)path.push([Math.cos(i*Math.PI/9)*u,Math.sin(i*Math.PI/9)*v+(v<.01 ? .006 : 0),face+.0028])
      for(let i=1;i<path.length;i++)g.bar(bright,path[i-1],path[i],.0016,.0016)
    }
    g.bake(wheel,rim.material)
  }
}
export const steelTone=id=>id==='grgt'?0x9b8973:0x90979e
