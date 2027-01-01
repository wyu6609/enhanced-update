export function islands(g,cb,weld=true){
 const p=g.attributes.position,idx=g.index,count=idx?.count??p.count
 const root=Int32Array.from({length:p.count},(_,i)=>i)
 function find(i){while(root[i]!==i){root[i]=root[root[i]];i=root[i]}return i}
 const welded=new Map()
 if(weld)for(let i=0;i<p.count;i++){
  const k=Math.round(p.getX(i)*1e5)+","+Math.round(p.getY(i)*1e5)+","+Math.round(p.getZ(i)*1e5)
  if(welded.has(k))root[i]=welded.get(k)
  else welded.set(k,i)
 }
 const at=i=>idx?idx.getX(i):i
 for(let j=0;j<count;j+=3){
  const a=find(at(j));root[find(at(j+1))]=a;root[find(at(j+2))]=a
 }
 const map=new Map()
 for(let j=0;j<count;j++){
  const i=at(j),k=find(i)
  if(!map.has(k))map.set(k,{lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity],indices:[]})
  const obj=map.get(k)
  for(let d=0;d<3;d++){
   const v=p.getComponent(i,d)
   obj.lo[d]=Math.min(v,obj.lo[d]);obj.hi[d]=Math.max(v,obj.hi[d])
  }
  obj.indices.push(i)
 }
 for(const obj of map.values())cb(obj)
}
