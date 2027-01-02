import {BufferGeometry,BufferAttribute,Mesh,Group,Vector3,Box3} from 'three'

// Keep each split panel's bounds local to its own vertices. Merely changing
// the index leaves the other panel in Three's bounding box and hinge math.
function subset(source,indices){
  // Both source and destination vertices are dense. Record each source
  // once in first-use order, then replay that order for every attribute.
  const geometry=new BufferGeometry(),count=source.attributes.position.count
  const remap=new Uint32Array(count),order=new Uint32Array(Math.min(count,indices.length))
  let size=0
  for(let i=0;i<indices.length;i++){
    const src=indices[i]
    if(!remap[src]){
      order[size]=src
      remap[src]=++size
    }
    indices[i]=remap[src]-1
  }
  geometry.setIndex(indices)
  for(const [key,a] of Object.entries(source.attributes)){
    const n=a.itemSize,out=new a.array.constructor(size*n)
    for(let dst=0;dst<size;dst++){
      const start=n*order[dst]
      for(let k=0;k<n;k++)out[n*dst+k]=a.array[start+k]
    }
    geometry.setAttribute(key,new BufferAttribute(out,n,a.normalized))
  }
  return geometry
}

// Weld coincident seam vertices for classification only. Splitting a bumper
// by a plane would tear triangles along the curved hatch or hood seam.
function classifyIslands(p,idx,select,{weld=true}={}){
  const keys=new Map(),root=new Uint32Array(p.count)
  for(let i=0;i<p.count;i++){
    if(!weld){root[i]=i;continue}
    // Exact integer key for three signed 17-bit coordinates at the existing
    // 0.1 mm weld tolerance. Keep out-of-range points distinct on long bodies.
    const x=Math.round(p.getX(i)*1e4),y=Math.round(p.getY(i)*1e4),z=Math.round(p.getZ(i)*1e4)
    const key=Math.max(Math.abs(x),Math.abs(y),Math.abs(z))<65536
      ?(x*131072+y)*131072+z:x+','+y+','+z
    const first=keys.get(key)
    if(first===undefined)keys.set(key,i)
    root[i]=first??i
  }
  function find(i){
    while(root[i]!==i){root[i]=root[root[i]];i=root[i]}
    return i
  }
  for(let i=0;i<idx.length;i+=3){
    const a=find(idx[i])
    root[find(idx[i+1])]=a
    root[find(idx[i+2])]=a
  }
  const boxes=new Array(p.count),v=new Vector3()
  for(let i=0;i<p.count;i++){
    const k=root[i]=find(i)
    const box=boxes[k]??=new Box3()
    box.expandByPoint(v.fromBufferAttribute(p,i))
  }
  // All triangles sharing one island have exactly the same bounds.
  const selected=new Uint8Array(p.count)
  for(let i=0;i<boxes.length;i++)if(boxes[i]&&select(boxes[i]))selected[i]=1
  return i=>selected[root[i]]
}

export function moveIslands(from,to,material,select,options){
  transfer(from,to,null,material,select,options)
}

export function transfer(from,to,select,material,island,options){
  for(const mesh of [...from.children]){
    if(material&&mesh.material!==material)continue
    const geo=mesh.geometry,p=geo.attributes.position,idx=geo.index.array
    const classified=island&&classifyIslands(p,idx,island,options)
    const moving=new Uint8Array(idx.length/3)
    let count=0
    for(let i=0;i<idx.length;i+=3){
      const a=idx[i],b=idx[i+1],c=idx[i+2]
      const move=classified?classified(a):select(
        (p.getX(a)+p.getX(b)+p.getX(c))/3,
        (p.getY(a)+p.getY(b)+p.getY(c))/3,
        (p.getZ(a)+p.getZ(b)+p.getZ(c))/3)
      if(move){moving[i/3]=1;count+=3}
    }
    if(!count)continue
    if(count===idx.length){to.add(mesh);continue}
    const take=new Array(count),leave=new Array(idx.length-count)
    let t=0,l=0
    for(let i=0;i<idx.length;i+=3){
      if(moving[i/3]){
        take[t++]=idx[i];take[t++]=idx[i+1];take[t++]=idx[i+2]
      }else{
        leave[l++]=idx[i];leave[l++]=idx[i+1];leave[l++]=idx[i+2]
      }
    }
    mesh.geometry=subset(geo,leave)
    to.add(new Mesh(subset(geo,take),mesh.material))
    geo.dispose()
  }
}

// Keep the hatch-mounted sections selectable as taillights. Panel motion
// binds these children to the lid, leaving the quarter lamps stationary.
export function hatchLights(groups,select,material,island){
  for(const side of ['L','R']){
    const lamp=groups.get('tail'+side),moving=new Group()
    transfer(lamp,moving,select,material,island)
    for(const mesh of moving.children)mesh.userData.door='hatch'
    lamp.add(...moving.children)
  }
}

// Preserve the authored vertex normals at sharp edges and UV seams.
export function alignWinding({attributes:{position,normal},index}){
  const a=new Vector3(),b=new Vector3(),c=new Vector3(),n=new Vector3()
  const ids=index.array
  for(let i=0;i<ids.length;i+=3){
    const u=ids[i],v=ids[i+1],w=ids[i+2]
    a.fromBufferAttribute(position,u)
    b.fromBufferAttribute(position,v).sub(a)
    c.fromBufferAttribute(position,w).sub(a)
    n.fromBufferAttribute(normal,u).add(a.fromBufferAttribute(normal,v)).add(a.fromBufferAttribute(normal,w))
    if(b.cross(c).dot(n)<0){ids[i+1]=w;ids[i+2]=v}
  }
}

// On the Corvette and 911 the side skin is one continuous surface through
// the shut line. Split triangles on that line, sharing the exact same new
// vertices between the door and the fixed trim. Keep UVs and smooth normals.
export function splitPanel(from,to,material,distance){
  for(const mesh of [...from.children]){
    if(mesh.material!==material)continue
    const geo=mesh.geometry,pos=geo.attributes.position,idx=geo.index.array
    const d=Array.from({length:pos.count},(_,i)=>distance(pos.getX(i),pos.getY(i),pos.getZ(i)))
    if(!d.some(v=>v>0))continue
    if(!d.some(v=>v<0)){to.add(mesh);continue}
    const cuts=new Map(),extra=[],moving=[],fixed=[]
    function cross(a,b){
      if(a>b)return cross(b,a)
      const key=a*pos.count+b
      if(!cuts.has(key)){
        cuts.set(key,pos.count+extra.length)
        extra.push([a,b,d[a]/(d[a]-d[b])])
      }
      return cuts.get(key)
    }
    function fan(indices,poly){
      for(let i=2;i<poly.length;i++)indices.push(poly[0],poly[i-1],poly[i])
    }
    for(let i=0;i<idx.length;i+=3){
      const stay=[],move=[]
      for(let j=0;j<3;j++){
        const a=idx[i+j],b=idx[i+(j+1)%3]
        if(d[a]>=0)stay.push(a)
        if(d[a]<=0)move.push(a)
        if(d[a]*d[b]<0){
          const v=cross(a,b)
          stay.push(v)
          move.push(v)
        }
      }
      // Assign coplanar faces once. A vertex on a crossing edge belongs to both halves.
      if(d[idx[i]]>0||d[idx[i+1]]>0||d[idx[i+2]]>0)fan(fixed,stay)
      fan(moving,move)
    }
    const source=new BufferGeometry()
    for(const [key,attr] of Object.entries(geo.attributes)){
      const n=attr.itemSize,out=new attr.array.constructor(attr.array.length+extra.length*n)
      out.set(attr.array)
      let offset=attr.array.length
      for(const [a,b,t] of extra)for(let j=0;j<n;j++){
        out[offset++]=attr.array[n*a+j]*(1-t)+attr.array[n*b+j]*t
      }
      source.setAttribute(key,new BufferAttribute(out,n,attr.normalized))
    }
    mesh.geometry=subset(source,moving)
    to.add(new Mesh(subset(source,fixed),material))
    geo.dispose()
  }
}
