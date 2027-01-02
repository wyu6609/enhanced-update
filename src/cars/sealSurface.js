import {BufferGeometry,Float32BufferAttribute} from 'three'

// Bake each panel into its parent casting. Keep separate strips at creases
// so the normals follow the fold even when the two edges share coordinates.
export function surface(c,color,points,indices){
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(points.flat(),3))
  g.setIndex(indices)
  g.computeVertexNormals()
  c.put(g,color)
}

// Connect matching stations on successive cross sections, in local metres.
export function skin(c,color,rows){
  const n=rows[0].length,indices=[]
  for(let j=1;j<rows.length;j++)for(let i=1;i<n;i++){
    const a=(j-1)*n+i-1
    indices.push(a,a+1,a+n,a+n,a+1,a+n+1)
  }
  surface(c,color,rows.flat(),indices)
}
