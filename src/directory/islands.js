export function islands(g,cb,weld=true){
 const p=g.attributes.position,idx=g.index,count=idx?.count??p.count
 const root=new Int32Array(p.count)
 function find(i){while(root[i]!==i){root[i]=root[root[i]];i=root[i]}return i}
 if(weld){
  // Keep the first index at each 10-micron grid point. An occupied hash
  // slot is only a candidate, so compare all three rounded coordinates
  // before welding. Store one-based indices to leave zero for empty slots.
  let size=16
  while(size<2*p.count)size*=2
  const table=new Uint32Array(size),mask=size-1
  for(let i=0;i<p.count;i++){
   const x=Math.round(p.getX(i)*1e5),y=Math.round(p.getY(i)*1e5),z=Math.round(p.getZ(i)*1e5)
   let slot=(Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791))&mask
   while(table[slot]){
    const j=table[slot]-1
    if(Math.round(p.getX(j)*1e5)===x&&Math.round(p.getY(j)*1e5)===y&&Math.round(p.getZ(j)*1e5)===z)break
    slot=(slot+1)&mask
   }
   if(!table[slot])table[slot]=i+1
   root[i]=table[slot]-1
  }
 }else for(let i=0;i<p.count;i++)root[i]=i
 const at=i=>idx?idx.getX(i):i
 for(let j=0;j<count;j+=3){
  const a=find(at(j));root[find(at(j+1))]=a;root[find(at(j+2))]=a
 }
 // Preserve first-face order. Repeated references belong in the index
 // list, but only the first visit can grow the island bounds.
 const seen=new Uint8Array(p.count),byRoot=new Array(p.count),order=[]
 for(let j=0;j<count;j++){
  const i=at(j),k=find(i)
  let obj=byRoot[k]
  if(!obj){
   obj={lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity],indices:[]}
   byRoot[k]=obj
   order.push(obj)
  }
  obj.indices.push(i)
  if(seen[i])continue
  seen[i]=1
  for(let d=0;d<3;d++){
   const v=p.getComponent(i,d)
   obj.lo[d]=Math.min(v,obj.lo[d]);obj.hi[d]=Math.max(v,obj.hi[d])
  }
 }
 for(const obj of order)cb(obj)
}
