import {BackSide,FrontSide,Matrix4,Mesh,Ray,Raycaster,Triangle,Vector3} from 'three'

const identity=new Matrix4()

// A trim strip sends many parallel, axis-aligned rays at one stationary
// sheet. Sweep its triangles once and test only the samples inside each
// triangle's projected bounds. Keep Three's intersection and face rules.
// Optional face ranks prefer the nearest hit in the highest positive rank
// (for example, the inner face of a hood before its painted outer face).
export function projectTrim(meshes,origins,direction,rank){
  const hits=new Array(origins.length)
  if(!origins.length)return hits
  const priorities=rank&&new Float64Array(origins.length)
  function accept(i,distance,normal){
    if(rank){
      const priority=rank(normal)
      if(!(priority>0)||priority<priorities[i])return false
      if(priority>priorities[i]){
        priorities[i]=priority
        return true
      }
    }
    return !hits[i]||distance<hits[i].distance
  }
  const u=direction.x?'y':'x',v=direction.z?'y':'z'
  const samples=origins.map((point,i)=>({i,u:point[u],v:point[v],ray:new Ray(point,direction)}))
  samples.sort((a,b)=>a.u-b.u)
  const a=new Vector3(),b=new Vector3(),c=new Vector3(),point=new Vector3(),normal=new Vector3()
  const epsilon=1e-9,first=samples[0].u,last=samples.at(-1).u
  for(const mesh of meshes){
    // Some seats include accessory meshes in their own coordinate systems.
    // Use normal raycasting for those while still batching the main cushions.
    const {geometry:g,material}=mesh
    if(mesh.raycast!==Mesh.prototype.raycast||!mesh.matrixWorld.equals(identity)||
      mesh.morphTargetInfluences||Array.isArray(material)||!mesh.layers.isEnabled(0)){
      const cast=new Raycaster()
      for(let i=0;i<origins.length;i++){
        cast.set(origins[i],direction)
        for(const hit of cast.intersectObject(mesh,false)){
          if(accept(i,hit.distance,hit.face.normal))hits[i]=hit
          if(!rank)break
        }
      }
      continue
    }
    const p=g.attributes.position,index=g.index?.array
    const {start,count}=g.drawRange,end=Math.min(index?.length??p.count,start+count)
    const reverse=material.side===BackSide,cull=reverse||material.side===FrontSide
    for(let j=start;j<end;j+=3){
      a.fromBufferAttribute(p,index?index[j]:j)
      b.fromBufferAttribute(p,index?index[j+1]:j+1)
      c.fromBufferAttribute(p,index?index[j+2]:j+2)
      const low=Math.min(a[u],b[u],c[u])-epsilon,high=Math.max(a[u],b[u],c[u])+epsilon
      if(high<first||low>last)continue
      let left=0,right=samples.length
      while(left<right){
        const mid=(left+right)>>1
        if(samples[mid].u<low)left=mid+1
        else right=mid
      }
      if(samples[left].u>high)continue
      const min=Math.min(a[v],b[v],c[v])-epsilon,max=Math.max(a[v],b[v],c[v])+epsilon
      for(let k=left;k<samples.length&&samples[k].u<=high;k++){
        const {i,v:offset,ray}=samples[k]
        if(offset<min||offset>max)continue
        if(!ray.intersectTriangle(reverse?c:a,b,reverse?a:c,cull,point))continue
        const distance=point.distanceTo(ray.origin)
        if(rank)Triangle.getNormal(a,b,c,normal)
        if(accept(i,distance,normal)){
          hits[i]={distance,point:point.clone()}
          if(rank)hits[i].face={normal:normal.clone()}
        }
      }
    }
  }
  return hits
}
