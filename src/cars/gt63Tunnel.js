import {BufferGeometry,Float32BufferAttribute,Mesh} from 'three'

// X290 rear carpet in the axle-centred body frame. Each measured section is
// [x, crown height, ...heights at the lateral stations], in millimetres.
// The crown clears the prop shaft and centre bearing, the flanks clear the
// diagonal stays and the two rear footwells step up over the saddle tank.
const stations=[0,76,101,116,132,153,184,220,249,291,410,451,476,500,529,573]
const sections=[
  [296,445,435,381,309,282,281,281,281,281,281,281,281,281,281,281,281],
  [367,462,452,410,329,284,282,281,281,281,281,281,281,281,281,281,281],
  [404,465,459,431,363,294,292,289,289,289,289,289,289,289,289,287,277],
  [430,468,465,452,418,347,333,311,301,298,297,297,297,297,297,295,277],
  [456,470,467,462,451,407,383,349,310,301,299,299,299,299,299,296,275],
  [478,471,468,464,456,438,407,369,329,307,302,302,302,302,302,297,274],
  [503,471,468,464,457,443,416,380,344,323,316,316,316,314,310,295,271],
  [523,470,468,463,457,442,421,385,359,348,346,346,346,343,325,291,270],
  [549,469,466,462,455,438,416,391,377,373,373,373,373,364,331,289,269],
  [575,467,464,460,451,432,410,390,384,383,383,383,383,372,335,288,266],
  [632,463,460,456,447,429,407,390,385,384,384,384,384,373,336,286,265],
  [691,461,458,454,446,428,410,394,389,388,388,388,388,380,351,300,270],
  [727,461,458,455,451,441,432,424,422,422,422,422,422,416,406,398,365],
  [770,464,461,457,453,447,443,438,436,436,436,436,436,436,436,436,433],
  [802,461,458,454,451,446,442,438,436,436,436,436,436,436,436,436,436],
]

export function gt63Tunnel(groups){
  const floor=groups.get('floor')
  const carpet=floor.children.find(m=>m.material.name==='Carpet fabric').material
  const positions=[],indices=[]
  const half=stations.length-1,width=2*half+1
  for(const [x,...heights] of sections){
    for(let i=-half;i<=half;i++){
      const j=Math.abs(i),k=positions.length/3
      positions.push(x*.001,heights[j]*.001,Math.sign(i)*stations[j]*.001)
      if(k>=width&&i<half)indices.push(k-width,k-width+1,k,k-width+1,k+1,k)
    }
  }
  const shape=new BufferGeometry()
  shape.setAttribute('position',new Float32BufferAttribute(positions,3))
  shape.setIndex(indices)
  shape.computeVertexNormals()
  const liner=new Mesh(shape,carpet)
  liner.name='Transmission tunnel and rear footwell liner'
  floor.add(liner)
}
