import * as T from 'three'
import {TessellateModifier} from 'three/addons/modifiers/TessellateModifier.js'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {material} from './bodyKit.js'

// Raised, extended lettering drawn in normalized 10-unit cap-height
// coordinates. Counters are separate cutouts so R, P and O remain legible
// when the hatch is viewed close up or with its paint made transparent.
function contour(start,...segments){
  const s=new T.Shape()
  s.moveTo(...start)
  for(const p of segments){
    if(p.length===2)s.lineTo(...p)
    else s.quadraticCurveTo(...p)
  }
  s.closePath()
  return s
}
const bowl=()=>contour([2,2],[7.4,2],[8.5,2,8.5,3],[8.5,3.5],[8.5,4.5,7.4,4.5],[2,4.5])
function glyph(c){
  let s
  switch(c){
    case 'C':return [contour([10,0],[10,2],[3,2],[2,2,2,3],[2,7],[2,8,3,8],[10,8],[10,10],[2.8,10],[0,10,0,7.2],[0,2.8],[0,0,2.8,0]),10]
    case 'R':s=contour([0,0],[7.4,0],[10.5,0,10.5,2.8],[10.5,3.8],[10.5,6.2,7.8,6.4],[10.8,10],[8.2,10],[5.1,6.4],[2,6.4],[2,10],[0,10]);s.holes.push(bowl());return [s,10.8]
    case 'V':return [contour([0,0],[2.4,0],[5.5,7.7],[8.6,0],[11,0],[6.6,10],[4.4,10]),11]
    case '-':return [contour([0,4],[5,4],[5,6],[0,6]),5]
    case 'S':return [contour([10,0],[10,2],[3,2],[2,2,2,3],[2,3.5],[2,4,3,4],[7.3,4],[10,4,10,6.7],[10,7.4],[10,10,7.3,10],[0,10],[0,8],[7,8],[8,8,8,7],[8,6.8],[8,6,7,6],[2.7,6],[0,6,0,3.5],[0,2.7],[0,0,2.7,0]),10]
    case 'P':s=contour([0,0],[7.5,0],[10.5,0,10.5,2.8],[10.5,3.8],[10.5,6.4,7.5,6.4],[2,6.4],[2,10],[0,10]);s.holes.push(bowl());return [s,10.5]
    case 'O':s=contour([2.7,0],[7.3,0],[10,0,10,2.7],[10,7.3],[10,10,7.3,10],[2.7,10],[0,10,0,7.3],[0,2.7],[0,0,2.7,0]);s.holes.push(contour([3,2],[7,2],[8,2,8,3],[8,7],[8,8,7,8],[3,8],[2,8,2,7],[2,3],[2,2,3,2]));return [s,10]
    case 'T':return [contour([0,0],[10,0],[10,2],[6,2],[6,10],[4,10],[4,2],[0,2]),10]
    case 'U':return [contour([0,0],[2,0],[2,7],[2,8,3,8],[7,8],[8,8,8,7],[8,0],[10,0],[10,7.3],[10,10,7.3,10],[2.7,10],[0,10,0,7.3]),10]
    case 'I':return [contour([0,0],[2,0],[2,10],[0,10]),2]
    case 'N':return [contour([0,0],[2,0],[8,7],[8,0],[10,0],[10,10],[8,10],[2,3],[2,10],[0,10]),10]
    case 'G':return [contour([10,0],[10,2],[3,2],[2,2,2,3],[2,7],[2,8,3,8],[8,8],[8,6],[5.5,6],[5.5,4],[10,4],[10,10],[2.7,10],[0,10,0,7.3],[0,2.7],[0,0,2.7,0]),10]
    case 'H':return [contour([0,0],[2,0],[2,4],[8,4],[8,0],[10,0],[10,10],[8,10],[8,6],[2,6],[2,10],[0,10]),10]
    case 'Y':return [contour([0,0],[2.3,0],[5,4],[7.7,0],[10,0],[6,6],[6,10],[4,10],[4,6]),10]
    case 'B':s=contour([0,0],[7,0],[10,0,10,2.5],[10,4,8.5,4.8],[10.5,5.3,10.5,7.4],[10.5,10,7.4,10],[0,10]);s.holes.push(contour([2,2],[7,2],[8,2,8,3],[8,4,7,4],[2,4]),contour([2,6],[7.4,6],[8.5,6,8.5,7],[8.5,8,7.4,8],[2,8]));return [s,10.5]
    case 'D':s=contour([0,0],[6.2,0],[10.5,0,10.5,4],[10.5,6],[10.5,10,6.2,10],[0,10]);s.holes.push(contour([2,2],[6,2],[8.5,2,8.5,4],[8.5,6],[8.5,8,6,8],[2,8]));return [s,10.5]
    default:throw Error('Unsupported CR-V badge letter '+c)
  }
}

function wordShapes(word,width,height,slant=0){
  const letters=[...word].map(glyph),gap=1.65
  const length=letters.reduce((sum,[,w])=>sum+w,0)+gap*(letters.length-1)+slant
  let start=0
  return letters.map(([shape,w])=>{
    const transform=p=>new T.Vector2(((start+p.x+slant*(1-p.y/10))/length-.5)*width,(p.y/10-.5)*height)
    const mapped=new T.Shape(shape.getPoints(5).map(transform))
    mapped.holes=shape.holes.map(h=>new T.Path(h.getPoints(5).map(transform)))
    start+=w+gap
    return mapped
  })
}

// Project the raised letters against the outer paint of the actual imported
// hatch. Only triangles in the small badge belt need to be examined. This
// follows the compound curve without a flat plane or per-frame raycasting.
function liftgateSurface(paint){
  const p=paint.geometry.attributes.position,idx=paint.geometry.index.array,triangles=[]
  for(let i=0;i<idx.length;i+=3){
    const tri=[idx[i],idx[i+1],idx[i+2]].map(j=>[p.getX(j),p.getY(j),p.getZ(j)])
    const ys=tri.map(v=>v[1]),zs=tri.map(v=>v[2]),loY=Math.min(...ys),hiY=Math.max(...ys),loZ=Math.min(...zs),hiZ=Math.max(...zs)
    if(hiY<.79||loY>.89||hiZ<-.61||loZ>.61||loZ>-.36&&hiZ<.36)continue
    const [a,b,c]=tri,uy=b[1]-a[1],uz=b[2]-a[2],vy=c[1]-a[1],vz=c[2]-a[2],det=uy*vz-uz*vy
    if(Math.abs(det)>1e-12)triangles.push({a,b,c,uy,uz,vy,vz,det,loY,hiY,loZ,hiZ})
  }
  return (y,z)=>{
    let x=-Infinity
    for(const t of triangles){
      if(y<t.loY-1e-7||y>t.hiY+1e-7||z<t.loZ-1e-7||z>t.hiZ+1e-7)continue
      const dy=y-t.a[1],dz=z-t.a[2]
      const u=(dy*t.vz-dz*t.vy)/t.det,v=(t.uy*dz-t.uz*dy)/t.det
      if(u>=-1e-6&&v>=-1e-6&&u+v<=1+1e-6)x=Math.max(x,t.a[0]+u*(t.b[0]-t.a[0])+v*(t.c[0]-t.a[0]))
    }
    if(!Number.isFinite(x))throw Error('CR-V badge outside liftgate skin')
    return x
  }
}

function plaque(w,h){
  const r=Math.min(.0015,h/3),a=w/2,b=h/2
  return contour([-a+r,-b],[a-r,-b],[a,-b,a,-b+r],[a,b-r],[a,b,a-r,b],[-a+r,b],[-a,b,-a,b-r],[-a,-b+r],[-a,-b,-a+r,-b])
}

export function installCRVBadges(gate){
  const paint=gate.children.find(m=>m.material.userData.bodyPaint)
  const surface=liftgateSurface(paint)
  const dark=material('Gloss black liftgate lettering',0x14181e,.58,.21)
  const satin=material('Satin hybrid badge alloy',0xb7c3cf,.60,.25)
  const blue=material('Hybrid badge blue',0x246fbb,.36,.24)
  const bright=material('Touring badge lettering',0xc9d0d6,.62,.2)
  function mount(name,shapes,finish,z,y,depth,bevel,base=0){
    const original=new T.ExtrudeGeometry(shapes,{depth,curveSegments:3,bevelEnabled:true,bevelSegments:1,bevelThickness:bevel,bevelSize:bevel})
    // Subdivide the long caps so the small plates cannot cut across the
    // curved paint. Transform the bevel normals through the same local
    // surface mapping instead of generating a faceted reflection.
    const g=new TessellateModifier(.010,6).modify(original)
    original.dispose()
    const p=g.attributes.position,n=g.attributes.normal
    const cache=new Map(),delta=.002
    for(let i=0;i<p.count;i++){
      const side=z-p.getX(i),height=y-p.getY(i),relief=depth-p.getZ(i)+base
      const key=height.toFixed(6)+','+side.toFixed(6)
      let station=cache.get(key)
      if(!station){
        station=[surface(height,side),
          (surface(height+delta,side)-surface(height-delta,side))/(2*delta),
          (surface(height,side+delta)-surface(height,side-delta))/(2*delta)]
        cache.set(key,station)
      }
      const [x,sy,sz]=station,nz=n.getZ(i)
      p.setXYZ(i,x+relief,height,side)
      const nx=-nz,ny=-n.getY(i)+sy*nz,nt=-n.getX(i)+sz*nz,m=Math.hypot(nx,ny,nt)||1
      n.setXYZ(i,nx/m,ny/m,nt/m)
    }
    g.deleteAttribute('uv')
    const compact=mergeVertices(g,1e-6)
    g.dispose()
    const m=new T.Mesh(compact,finish)
    m.name=gate.name
    m.userData.badge=name
    gate.add(m)
  }
  // Positive Z is the driver's side (left as viewed from the rear).
  mount('CR-V',wordShapes('CR-V',.154,.030),dark,.503,.851,.0025,.00045,.0006)
  mount('SPORT',wordShapes('SPORT',.129,.023,2.2),dark,-.503,.851,.0022,.00035,.0006)
  mount('HYBRID plaque',plaque(.103,.016),satin,.526,.816,.0014,.00022,.0008)
  mount('HYBRID',wordShapes('HYBRID',.077,.0095,1.1),dark,.516,.816,.00065,.00012,.0024)
  mount('HYBRID blue accent',plaque(.007,.010),blue,.569,.816,.00065,.0001,.0024)
  mount('TOURING plaque',plaque(.109,.016),dark,-.503,.816,.0014,.00022,.0008)
  mount('TOURING',wordShapes('TOURING',.098,.0095,1),bright,-.503,.816,.00065,.00012,.0024)
}
