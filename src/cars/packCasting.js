import {BufferAttribute,StaticDrawUsage} from 'three'

// WebGL decodes normalized attributes in the vertex fetch. Keep float
// positions, indices, UVs and every authored seam exactly as built. The
// largest error in either shader input is less than 1 / 65534.
export function packCasting(g,preview=false){
  const {normal,color,uv}=g.attributes
  if(uv||!normal||!color||g.morphAttributes.normal||g.morphAttributes.color)return
  for(const a of [normal,color]){
    if(a.itemSize!==3||a.isInterleavedBufferAttribute||a.normalized||
      a.usage!==StaticDrawUsage||!(a.array instanceof Float32Array))return
  }
  const rgb=color.array,n=normal.array
  const tint=new Uint16Array(rgb.length),dir=new Int16Array(n.length)
  for(let i=0;i<rgb.length;i++){
    // Preserve HDR colours, out-of-range vectors and custom attributes.
    if(!(rgb[i]>=0&&rgb[i]<=1&&Math.abs(n[i])<=1.000001))return
    tint[i]=Math.round(rgb[i]*65535)
    dir[i]=Math.round(n[i]*32767)
  }
  // The first-paint preview may already have uploaded the old buffers.
  if(preview)g.dispose()
  g.setAttribute('color',new BufferAttribute(tint,3,true))
  g.setAttribute('normal',new BufferAttribute(dir,3,true))
}
