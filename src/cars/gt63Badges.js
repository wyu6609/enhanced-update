import * as T from 'three'
import {moveIslands} from './fleetFit.js'

// The X290 has a curved metal medallion on the bumper brow, below the
// bonnet shut line. Map the enamel onto the donor surface itself.
function roundel(mesh){
  if(typeof document==='undefined')return
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=256
  const ctx=canvas.getContext('2d')
  if(!ctx)return
  ctx.translate(128,128)
  const silver='#e4e8ef',enamel='#111d2e'
  ctx.fillStyle=silver
  ctx.fillRect(-128,-128,256,256)
  for(const [r,color] of [[117,enamel],[83,silver],[76,'#141a22']]){
    ctx.beginPath()
    ctx.arc(0,0,r,0,2*Math.PI)
    ctx.fillStyle=color
    ctx.fill()
  }
  ctx.fillStyle=silver
  ctx.font='bold 19px Arial, sans-serif'
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  for(const [word,r,step] of [['MERCEDES',-100,.205],['BENZ',100,-.23]]){
    Array.from(word).forEach((letter,i)=>{
      ctx.save()
      ctx.rotate((i-(word.length-1)/2)*step)
      ctx.fillText(letter,0,r)
      ctx.restore()
    })
  }
  for(const side of [-1,1]){
    for(let i=0;i<10;i++){
      ctx.save()
      ctx.rotate(side*(.99+i*.17))
      for(const s of [-1,1]){
        ctx.beginPath()
        ctx.ellipse(0,-100+s*4,8,2.2,s*side*.46,0,Math.PI*2)
        ctx.fill()
      }
      ctx.restore()
    }
  }
  for(let i=0;i<3;i++){
    for(const s of [-1,1]){
      ctx.beginPath()
      ctx.moveTo(0,0)
      ctx.lineTo(0,-78)
      ctx.lineTo(s*12,-7)
      ctx.fillStyle=s<0?silver:'#9baabb'
      ctx.fill()
    }
    ctx.rotate(2*Math.PI/3)
  }
  const p=mesh.geometry.attributes.position
  const uv=new T.BufferAttribute(new Float32Array(2*p.count),2)
  for(let i=0;i<p.count;i++){
    const v=(p.getX(i)+2.30496)*.819+(p.getY(i)-.74571)*.574
    uv.setXY(i,.5+p.getZ(i)/.0597,.5+v/.05735)
  }
  mesh.geometry.setAttribute('uv',uv)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  mesh.material=new T.MeshStandardMaterial({
    name:'Mercedes-Benz roundel',map,metalness:.36,roughness:.29,side:T.DoubleSide
  })
  mesh.material.addEventListener('dispose',()=>map.dispose())
}

export function gt63Badges(groups){
  const nose=groups.get('nose')
  if(!nose)return
  // Both emblems and the radar cover stay on the grille assembly. The rear
  // star and lettering are already part of the imported liftback.
  const finish=(name,select,apply)=>{
    const material=nose.children.find(m=>m.material.name===name)?.material
    if(!material)return
    const pieces=new T.Group()
    moveIslands(nose,pieces,material,select)
    for(const mesh of [...pieces.children]){
      apply(mesh)
      nose.add(mesh)
    }
  }
  // The archive batches the clear shield over the sculpted grille star
  // together with opaque mouldings. Keep the black backing behind the star.
  finish('Moulded trim',({min,max})=>min.x< -2.385&&min.y>.43&&max.y<.635&&
      min.z>-.098&&max.z<.098,mesh=>{
    mesh.material=new T.MeshStandardMaterial({
      name:'Radar cover',color:0x29303c,transparent:true,opacity:.09,
      roughness:.12,depthWrite:false,side:T.DoubleSide
    })
    mesh.material.forceSinglePass=true
  })
  finish('Bright trim',({min,max})=>min.x< -2.325&&max.x< -2.27&&
      min.y>.72&&max.y<.77&&min.z>-.031&&max.z<.031,roundel)
}
