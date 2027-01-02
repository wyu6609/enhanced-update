import * as T from 'three'
import {moveIslands} from './fleetFit.js'

// Keep the X290's mouldings in the moving assemblies they belong to.
// Splitting by connected island preserves all seams and the hinge bounds.
function fitDoors(groups){
  for(const side of ['L','R']){
    // The archive interchanges the fixed sail and the two-piece rear door glass.
    const fixed=groups.get('rearPane'+side)
    groups.set('rearPane'+side,groups.get('quarter'+side))
    groups.set('quarter'+side,fixed)
  }
  // The right rear door also contains the front belt seal and speaker.
  moveIslands(groups.get('rearR'),groups.get('frontR'),null,({min})=>min.x<0)
  moveIslands(groups.get('rearCardR'),groups.get('frontCardR'),null,({max})=>max.x<0)
}

// Use the existing faces, including the original embossed hub and surrounds.
// Never recolor a material shared by the rest of the body.
function refinish(group,name,select,finish,project){
  const selected=new T.Group()
  const sources=new Set(group.children.map(m=>m.material).filter(m=>m.name===name))
  for(const source of sources)moveIslands(group,selected,source,select)
  for(const mesh of [...selected.children]){
    mesh.material=finish
    project?.(mesh.geometry)
    group.add(mesh)
  }
}

function graphic(width,height,draw){
  const canvas=document.createElement('canvas')
  canvas.width=width
  canvas.height=height
  draw(canvas.getContext('2d'))
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace
  return texture
}

function projectUV(geometry,uv){
  const p=geometry.attributes.position
  const coords=new T.BufferAttribute(new Float32Array(p.count*2),2)
  for(let i=0;i<p.count;i++)coords.setXY(i,...uv(p.getX(i),p.getY(i),p.getZ(i)))
  geometry.setAttribute('uv',coords)
}

// Radial microperforations on the stock speaker faces. A shared mipmapped
// pattern avoids thousands of holes and aliasing at showroom scale.
function speakerGrilles(groups){
  const map=graphic(384,224,ctx=>{
    ctx.fillStyle='#aeb5be'
    ctx.fillRect(0,0,384,224)
    ctx.fillStyle='#303744'
    for(let ring=2;ring<45;ring++){
      const count=ring*6
      for(let i=0;i<count;i++){
        const angle=2*Math.PI*i/count+ring*.018
        ctx.beginPath()
        ctx.arc(184+ring*5.5*Math.cos(angle),112+ring*5.5*Math.sin(angle),1.8,0,2*Math.PI)
        ctx.fill()
      }
    }
  })
  const grille=new T.MeshStandardMaterial({name:'Perforated speaker grille',map,
    metalness:.56,roughness:.36,side:T.DoubleSide})
  grille.addEventListener('dispose',()=>map.dispose())
  for(const side of ['L','R']){
    refinish(groups.get('frontCard'+side),'Aluminium',
      ({min,max})=>min.y>.865&&max.y<.958&&min.x<-.47&&max.x<-.30,
      grille,g=>projectUV(g,(x,y)=>[(x+.49)/.192,(y-.856)/.112]))
  }
}

// The display buttons flank the glass touchpad. Project into the existing
// switch recesses in body coordinates so moving the console carries the legends.
function consoleDisplay(consoleGroup){
  const trim=consoleGroup.children.find(m=>m.material.name==='Moulded trim')
  if(!trim)return
  const map=graphic(512,384,ctx=>{
    ctx.fillStyle='#25282d'
    ctx.fillRect(0,0,512,384)
    ctx.translate(256,304)
    ctx.scale(2,2)
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    ctx.font='bold 10px sans-serif'
    // Face centres in millimetres, viewed from above with the nose up.
    for(const [z,x,label] of [[86,-125,'C'],[81,-81,'M'],[71,-38,'spring'],[62,5,'ESP'],
      [-85,-125,'audio'],[-81,-81,'A'],[-71,-38,'wing'],[-62,5,'exhaust']]){
      ctx.save()
      ctx.translate(-z,x)
      ctx.fillStyle='#0b131d'
      ctx.fillRect(-9,-7,18,14)
      ctx.strokeStyle=ctx.fillStyle=label==='A'?'#72dfac':'#67c3ff'
      ctx.lineWidth=1.3
      ctx.lineJoin=ctx.lineCap='round'
      if(label==='audio')ctx.fill(new Path2D('M-6 -2H-3L1 -5V5L-3 2H-6ZM3 -3Q6 0 3 3Q9 0 3 -3'))
      else if(label==='spring')ctx.stroke(new Path2D('M-4 5L-2 3L-4 0L2 2L-2 -2L4 0L2 -3L4 -5'))
      else if(label==='wing')ctx.stroke(new Path2D('M-6 -2L6 -4M-3 -2L0 2M-6 3L6 2'))
      else if(label==='exhaust')ctx.stroke(new Path2D('M-7 -4L-4 -1H4L7 -4M-4 -1V4H-7V1ZM4 -1V4H7V1Z'))
      else ctx.fillText(label,0,.5,16)
      ctx.restore()
    }
  })
  trim.material=trim.material.clone()
  trim.material.color.set(0xffffff)
  trim.material.map=map
  trim.material.addEventListener('dispose',()=>map.dispose())
  projectUV(trim.geometry,(x,y,z)=>[.5-z/.256,1-(x+.152)/.192])
}

export function gt63Cabin(groups){
  fitDoors(groups)
  const bright=new T.MeshStandardMaterial({name:'Polished steering emblem',color:0xe0e5ea,
    side:T.DoubleSide,metalness:.65,roughness:.24})
  refinish(groups.get('wheel'),'Moulded trim',({min,max})=>
    min.z>.33&&max.z<.40&&min.y>.89&&max.y<.96&&min.x>-.29,bright)
  const ambient=new T.MeshStandardMaterial({name:'Cabin light guide',color:0x496f92,
    emissive:0x204d97,roughness:.38,side:T.DoubleSide})
  for(const side of ['L','R']){
    refinish(groups.get('frontCard'+side),'Aluminium',
      ({min,max})=>max.x-min.x>.55&&(min.x<-.48||min.y<.7),ambient)
    for(const mesh of groups.get('rearCard'+side).children){
      if(mesh.material.name==='Contrast stitching')mesh.material=ambient
    }
  }
  refinish(groups.get('dash'),'Contrast stitching',({max})=>max.y<.96,ambient)
  if(typeof document!=='undefined'){
    speakerGrilles(groups)
    consoleDisplay(groups.get('console'))
  }
}
