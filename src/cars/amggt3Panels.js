import {moveIslands,splitPanel} from './fleetFit.js'
import {Group,Raycaster,Vector3,DataTexture,Float32BufferAttribute,LinearFilter,LinearMipmapLinearFilter,RepeatWrapping} from 'three'
import {builder,material} from './bodyKit.js'

// Project a two-over-two twill in panel coordinates. The imported UVs
// reference a shared vehicle atlas and would stretch the weave at the duct.
function carbonPanels(groups,textures){
  const size=32,pixels=new Uint8Array(size*size*4)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const warp=((Math.floor(x/8)+Math.floor(y/8))%4)<2
    const u=warp?x:y,v=warp?y:x
    const shade=(warp?111:82)+32*Math.sin(Math.PI*(u%8)/8)+16*Math.cos(Math.PI*v/8)
    pixels.set([shade,shade,shade,255],4*(y*size+x))
  }
  const weave=new DataTexture(pixels,size,size)
  weave.wrapS=weave.wrapT=RepeatWrapping
  weave.magFilter=LinearFilter
  weave.minFilter=LinearMipmapLinearFilter
  weave.generateMipmaps=true
  weave.anisotropy=4
  weave.needsUpdate=true
  textures.set('amg-carbon',weave)
  const carbon=material('Clear-coated carbon twill',0x46474a,.31,.32)
  carbon.map=weave
  function coat(mesh,key){
    const g=mesh.geometry,p=g.attributes.position,uv=new Float32Array(p.count*2)
    for(let i=0;i<p.count;i++){
      const y=key==='hood'||key==='roof'?0:p.getY(i)
      uv[2*i]=(p.getX(i)-y*.71)*48
      uv[2*i+1]=(p.getZ(i)+y*.71)*48
    }
    g.setAttribute('uv',new Float32BufferAttribute(uv,2))
    mesh.material=carbon
  }
  for(const key of ['hood','roof','lid','wing','diffuser'])for(const mesh of groups.get(key).children){
    if(key==='diffuser'||mesh.material.userData.bodyPaint)coat(mesh,key)
  }

  // Split only the painted islands. Rejoin the original parent so glass,
  // door motion and exploded assembly selection remain independent of finish.
  function accent(key,name,select,cut){
    const group=groups.get(key),parts=new Group()
    const paint=group.children.find(m=>m.material.userData.bodyPaint).material
    moveIslands(group,parts,paint,select)
    if(cut)splitPanel(group,parts,paint,cut)
    for(const mesh of [...parts.children]){
      mesh.name=name
      coat(mesh,key)
      group.add(mesh)
    }
  }
  for(const side of ['L','R'])accent('front'+side,'Carbon mirror cover',
    b=>b.min.y>.82&&b.max.y<.97&&Math.abs(b.min.z)>.8)
  const nose=groups.get('nose'),paint=nose.children.find(m=>m.material.userData.bodyPaint).material
  // Reuse the flush lower lens contours as painted fascia inserts. Keep
  // the main headlights independent and the bumper continuous on paint changes.
  for(const side of ['L','R']){
    const lamps=groups.get('head'+side),insert=new Group()
    moveIslands(lamps,insert,null,b=>b.min.y>.24&&b.max.y<.42&&b.max.z-b.min.z>.25)
    for(const m of [...insert.children]){
      m.material=paint
      m.name='Lower bumper infill'
      nose.add(m)
    }
  }
  const old=new Group()
  moveIslands(nose,old,paint,b=>b.max.x<-1.75&&b.min.y>.18&&b.max.y<.38)
  for(const m of old.children)m.geometry.dispose()
  accent('nose','Carbon front splitter',()=>false,(x,y)=>.138-y)

  // The blades follow the rocker and rear valance, inboard of the tire
  // openings. Turn their outer edges up toward the rear wheel and diffuser.
  const kit=builder(key=>groups.get(key))
  kit.begin('nose')
  const fascia=nose.children.filter(m=>m.material===paint)
  const probe=new Raycaster(new Vector3(),new Vector3(1,0,0))
  // Two staggered dive planes per corner. The inner root overlaps the
  // curved fascia while the thin outboard tip sweeps back and rises.
  for(const s of [-1,1])for(const upper of [false,true]){
    const rows=[]
    for(let i=0;i<=24;i++){
      const t=i/24,z=.676+(upper?.298:.334)*t
      const rise=t**3

      const y=(upper?.282:.187)+(upper?.098:.127)*rise
      const depth=(upper?.114:.141)*(.68+.32*Math.sin(Math.PI*t)-.59*rise)
      probe.ray.origin.set(-3,y,s*z)
      const x=probe.intersectObjects(fascia,false)[0].point.x
      const pt=(u,d)=>[x+.009-u*(depth+.009),y+d-.023*u*(1-t)+.01*u*t,s*z]
      rows.push([pt(0,0),pt(.7,.001),pt(1,0),pt(1,-.012),pt(0,-.013),pt(0,0)])
    }
    kit.skin(carbon,rows)
    for(const r of [rows[0],rows.at(-1)])kit.skin(carbon,[[r[0],r[1],r[2]],[r[4],r[3],r[3]]])
  }
  for(const key of ['shell','bumper']){
    kit.begin(key)
    const rear=key==='bumper'
    const outline=rear
      ? [[1.727,.91],[1.727,1.003],[1.81,1.028],[1.957,1.013],[2.087,.969],
         [2.197,.883],[2.291,.684],[2.296,.592],[2.16,.591],[2.02,.819]]
      : [[-.928,.967],[-.908,1.018],[-.792,1.038],[.655,1.038],[.887,1.028],
         [.909,.958],[.62,.941],[-.74,.941]]
    for(const s of [-1,1])kit.panel(carbon,outline,(x,z,d)=>{
      const rise=rear?.112*(x-1.727):.032*Math.max(0,(x-.65)/.26)**2
      return [x,(rear?.105:.088)+rise+d,s*z]
    },.018)
  }
  kit.finish()
  const planes=nose.children.at(-1)
  planes.name='Twin carbon canards'
  coat(planes,'nose')
  for(const key of ['shell','bumper']){
    const blade=groups.get(key).children.at(-1)
    blade.name=key==='shell'?'Carbon side splitters':'Carbon rear splitters'
    coat(blade,key)
  }
}

// Clip both wire directions to a convex opening. Batch the strips in one
// mesh per panel so the screen moves with its owner in every view.
function screen(kit,mat,path,at,pitch,width){
  for(const axis of [0,1]){
    const values=path.map(p=>p[axis])
    for(let t=Math.min(...values)+pitch/2;t<Math.max(...values);t+=pitch){
      const hits=[]
      path.forEach((a,i)=>{
        const b=path[(i+1)%path.length]
        if((a[axis]>t)===(b[axis]>t))return
        const f=(t-a[axis])/(b[axis]-a[axis])
        hits.push(a[1-axis]+f*(b[1-axis]-a[1-axis]))
      })
      if(hits.length!==2)continue
      kit.skin(mat,hits.map(v=>[-1,1].map(s=>axis?at(v,t+s*width/2,.0006):at(t+s*width/2,v,0))))
    }
  }
}

export function amgPanels(groups,textures){
  const hood=groups.get('hood')
  const shell=groups.get('shell')
  // The two mesh screens, flush locks and their fixings were packed
  // with the fixed cowl and front fascia in the donor.
  const screens=hood.children.length
  moveIslands(shell,hood,null,b=>b.min.x>-.9&&b.max.x<-.6&&b.min.y>.79&&b.max.z-b.min.z>.25)
  for(const m of hood.children.slice(screens))m.name='Hood vent screens'
  for(const from of [shell,groups.get('nose')])
    moveIslands(from,hood,null,b=>b.min.x>-1.91&&b.max.x<-1.76&&b.min.y>.65&&
      Math.min(Math.abs(b.min.z),Math.abs(b.max.z))>.44&&Math.max(Math.abs(b.min.z),Math.abs(b.max.z))<.53)

  // The inner fastener decals originally hung well below the skin.
  // Shorten the pattern at the cowl and seat it against the inner panel.
  const inner=hood.children.slice(),ray=new Raycaster(new Vector3(),new Vector3(0,1,0))
  moveIslands(shell,hood,null,b=>b.min.x>-1.12&&b.max.x<-.55&&b.min.y>.679&&b.max.y<.69&&
    b.min.z>-.3&&b.max.z<.3)
  for(const m of hood.children.slice(inner.length)){
    m.name='Hood liner fasteners'
    const g=m.geometry,p=g.attributes.position
    for(let i=0;i<p.count;i++){
      const x=-1.11+(p.getX(i)+1.11)*.64
      ray.ray.origin.set(x,.7,p.getZ(i))
      const hit=ray.intersectObjects(inner,false)[0]
      if(hit)p.setXYZ(i,x,hit.point.y-.0006,p.getZ(i))
    }
    g.computeBoundingBox()
    g.computeBoundingSphere()
  }
  // Leading edges of both wing endplates are separate paint islands.
  moveIslands(shell,groups.get('wing'),null,b=>b.min.x>1.9&&b.min.y>1&&Math.abs(b.min.z)>.91)
  carbonPanels(groups,textures)
  const kit=builder(key=>groups.get(key))
  const wire=material('Graphite grille mesh',0x171a1d,.38,.48)
  // Close the gap between the firewall edge and the hinge pillar.
  // The jamb is fixed to the shell. Its outer flange turns forward
  // behind the fender so it stays clear of the moving door trim.
  kit.begin('shell')
  const jamb=material('Hinge pillar lining',0x25292e,.18,.66)
  const seal=material('Door aperture seal',0x101215,.04,.85)
  const pillar=[
    // height, firewall, jamb face, outer half-width
    [.265,-.441,-.405,.867],[.318,-.423,-.395,.87],
    [.49,-.355,-.382,.87],[.608,-.312,-.365,.873],
    [.69,-.277,-.352,.871],[.745,-.272,-.336,.873],
    [.777,-.278,-.324,.854],[.796,-.294,-.318,.814]
  ]
  for(const s of [-1,1]){
    kit.skin(jamb,pillar.map(([y,x,f,w])=>[
      [x-.034,y,s*.708],[x+.003,y,s*.752],[x+.003,y,s*.77],
      [f+.012,y,s*.798],[f,y,s*(w-.012)],[f-.012,y,s*w],
      [f-.085,y,s*(w+.036)],[f-.154,y,s*(w+.042)]
    ]))
    kit.skin(seal,pillar.map(([y,x,f,w])=>[
      [f+.008,y,s*(w-.043)],[f+.013,y,s*(w-.038)],
      [f+.012,y,s*(w-.031)],[f+.003,y,s*(w-.025)]
    ]))
  }
  // Return the duct into the fixed sill, ahead of the door hinge.
  // The backing blocks oblique sight lines through the wheel arch.
  const liner=material('Recessed side vent liner',0x101215,.05,.78)
  for(const s of [-1,1]){
    kit.begin(s>0?'fenderL':'fenderR')
    const rows=[[.266,-.69],[.32,-.735],[.45,-.83],[.56,-.905],[.64,-.922],[.66,-.921]]
    kit.skin(liner,rows.map(([y,x])=>[
      [x,y,s*.944],[x+.024,y,s*.914],[x+.055,y,s*.897],
      [-.646,y,s*.888],[-.605,y,s*.875],[-.575,y,s*.831]
    ]))
    const aperture=[[-.655,.309],[-.78,.455],[-.871,.62],[-.636,.625]]
    screen(kit,wire,aperture,(x,y,d)=>[x,y,s*(.904+d)],.012,.0016)
  }
  kit.begin('hood')
  const edge=[[-1.861,0],[-1.849,.125],[-1.814,.215],[-1.765,.246],[-1.709,.254],
    [-1.643,.247],[-1.58,.232],[-1.546,.212],[-1.523,.179],[-1.517,0]]
  const outline=edge.concat(edge.slice(1,-1).reverse().map(([x,z])=>[x,-z]))
  screen(kit,wire,outline,(x,z,d)=>[x,.641-.144*(x+1.52)+d,z],.009,.0018)

  // Follow the rising diffuser and leave its strakes exposed below the grille.
  kit.begin('bumper')
  const backing=material('Rear vent lining',0x080a0c,.08,.85)
  const face=(z,y,d)=>[2.29-.167*z*z+d,y,z]
  for(const s of [-1,1]){
    const side=[[.166,.273],[.34,.271],[.465,.223],[.613,.198],[.63,.27],[.576,.365],[.166,.375]]
    const path=side.map(([z,y])=>[s*z,y])
    kit.panel(backing,path,(z,y)=>face(z,y,-.018))
    screen(kit,wire,path,face,.014,.003)
  }
  const center=[[-.17,.26],[.17,.26],[.17,.405],[-.17,.405]]
  kit.panel(backing,center,(z,y)=>face(z,y,-.018))
  screen(kit,wire,center,face,.014,.003)
  kit.finish()
}
