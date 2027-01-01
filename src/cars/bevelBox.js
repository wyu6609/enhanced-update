import {BoxGeometry,BufferAttribute,BufferGeometry,Vector3} from 'three'

// The one-segment bevel used for castings and trim has the same 108
// triangles at every size. Faces share normals at the 56 grid points.
// Retain triangle order for picking. Textured parts still use their own UVs.
function bevelLayout(){
  const cube=new BoxGeometry(1,1,1,3,3,3)
  const signs=[],directions=[],ids=new Map()
  const normal=new Vector3()
  const indices=cube.index.array.map(index=>{
    normal.fromBufferAttribute(cube.attributes.position,index)
    const {x,y,z}=normal
    const key=Math.round(x*3+1.5)+4*Math.round(y*3+1.5)+16*Math.round(z*3+1.5)
    if(!ids.has(key)){
      ids.set(key,ids.size)
      const a=Math.sign(x),b=Math.sign(y),c=Math.sign(z)
      signs.push(a,b,c)
      normal.set(x-a/6,y-b/6,z-c/6).normalize()
      directions.push(normal.x,normal.y,normal.z)
    }
    return ids.get(key)
  })
  cube.dispose()
  return {indices,signs,directions}
}

let template
export function bevelBox(w,h,d,radius){
  const {indices,signs,directions}=template??=bevelLayout()
  const r=Math.min(w/2,h/2,d/2,radius)
  const x=w/2-r,y=h/2-r,z=d/2-r
  const positions=new Float32Array(signs.length)
  for(let i=0;i<positions.length;i+=3){
    positions[i]=x*signs[i]+directions[i]*r
    positions[i+1]=y*signs[i+1]+directions[i+1]*r
    positions[i+2]=z*signs[i+2]+directions[i+2]*r
  }
  // Castings can be rotated, mirrored and translated independently.
  const geometry=new BufferGeometry()
  geometry.setIndex(new BufferAttribute(indices.slice(),1))
  geometry.setAttribute('position',new BufferAttribute(positions,3))
  geometry.setAttribute('normal',new BufferAttribute(new Float32Array(directions),3))
  return geometry
}
