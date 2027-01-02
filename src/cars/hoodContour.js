import {Box3,Vector3} from 'three'

// Sample the actual stamping in car space. Projecting triangles onto this
// sparse XZ grid avoids firing hundreds of rays into high-detail imports.
// Missing samples are retained so the lining can't seal an open extractor.
export function hoodContour(group){
  group.updateWorldMatrix(true,true)
  const bounds=new Box3().setFromObject(group)
  const {min,max}=bounds
  if(max.x-min.x<.55||max.z-min.z<.79||max.x>0)return
  const columns=32,rows=40,stride=columns+1
  const dx=(max.x-min.x)/columns,dz=(max.z-min.z)/rows
  const top=new Float32Array(stride*(rows+1)).fill(-Infinity)
  const bottom=new Float32Array(top.length).fill(Infinity)
  const a=new Vector3(),b=new Vector3(),c=new Vector3()
  group.traverse(mesh=>{
    if(!mesh.isMesh||mesh.isInstancedMesh||mesh.userData.liftStay)return
    const {index,attributes:{position}}=mesh.geometry
    function read(v,i){
      v.fromBufferAttribute(position,index?index.getX(i):i).applyMatrix4(mesh.matrixWorld)
      v.x=(v.x-min.x)/dx
      v.z=(v.z-min.z)/dz
    }
    const count=index?.count??position.count
    for(let i=0;i<count;i+=3){
      read(a,i)
      read(b,i+1)
      read(c,i+2)
      const x0=Math.ceil(Math.min(a.x,b.x,c.x)),x1=Math.floor(Math.max(a.x,b.x,c.x))
      const z0=Math.ceil(Math.min(a.z,b.z,c.z)),z1=Math.floor(Math.max(a.z,b.z,c.z))
      if(x0>x1||z0>z1)continue
      b.sub(a)
      c.sub(a)
      const area=b.x*c.z-b.z*c.x
      if(Math.abs(area)<1e-8)continue
      for(let j=z0;j<=z1;j++)for(let k=x0;k<=x1;k++){
        const u=((k-a.x)*c.z-(j-a.z)*c.x)/area
        const v=((j-a.z)*b.x-(k-a.x)*b.z)/area
        if(u<-.00001||v<-.00001||u+v>1.00001)continue
        const y=a.y+u*b.y+v*c.y,n=j*stride+k
        top[n]=Math.max(top[n],y)
        bottom[n]=Math.min(bottom[n],y)
      }
    }
  })
  function point(i,j,depth=0,radius=0){
    const n=(j+rows/2)*stride+i
    if(!Number.isFinite(top[n]))return
    // Ignore unrelated intake boxes below a clamshell. Preserve an
    // existing inner stamping up to 60 mm below the outside skin.
    const y=top[n]-bottom[n]<.06?bottom[n]:top[n]
    if(y<max.y-.42)return
    if(radius){
      // A clip centered on a steep shoulder still has to clear the
      // downhill side of that shoulder. Avoid mounting across cutouts.
      const left=point(i-1,j),right=point(i+1,j),front=point(i,j-1),back=point(i,j+1)
      if(!left||!right||!front||!back)return
      const sx=Math.max(0,y-left[1],y-right[1])/dx
      const sz=Math.max(0,y-front[1],y-back[1])/dz
      if(sx+sz>1.75)return
      depth+=Math.hypot(sx,sz)*radius
    }
    return [min.x+dx*i,y-depth,min.z+dz*(j+rows/2)]
  }
  return {point,max,min,dx,dz}
}
