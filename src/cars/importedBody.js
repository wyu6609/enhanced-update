import {refinePaint} from '../model/panelNormals.js'
import * as T from 'three'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'

// See tools/import-body.mjs for the packed section layout. Keep the shared
// decoder lazy so other vehicle pages pay no mesh decoder startup cost.
export async function decodeBody(bytes,material,scale=12000,sections){
  await MeshoptDecoder.ready
  const size=new DataView(bytes).getUint32(0,true)
  sections??=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,size))).sections
  const assemblies=new Map()
  // The packed attributes are temporary. One scratch buffer per archive
  // can serve every section without being retained by the installed car.
  const raw=new Uint8Array(sections.reduce((max,s)=>Math.max(max,s[2]*s[3]),0))
  const data=new Int16Array(raw.buffer)
  let cursor=4+size
  for(const [key,id,count,stride,length,v,f,uvScale=16000] of sections){
    MeshoptDecoder.decodeGltfBuffer(raw,count,stride,new Uint8Array(bytes,cursor,v),'ATTRIBUTES')
    cursor+=v
    // Meshopt can write directly into Three's final index width.
    const indices=count<=65535?new Uint16Array(length):new Uint32Array(length)
    MeshoptDecoder.decodeGltfBuffer(new Uint8Array(indices.buffer),length,indices.BYTES_PER_ELEMENT,new Uint8Array(bytes,cursor,f),'TRIANGLES')
    cursor+=f
    const pos=new Float32Array(count*3),normal=new Int16Array(count*3)
    // Optional trailing vertex data is either two scaled UVs or a padded RGB tint.
    const color=uvScale==='rgb'?new Uint8Array(count*3):null
    const uv=stride===16&&!color?new Float32Array(count*2):null
    for(let i=0,j=0;i<pos.length;i+=3,j+=stride/2){
      pos[i]=data[j]/scale
      pos[i+1]=data[j+1]/scale
      pos[i+2]=data[j+2]/scale
      normal[i]=data[j+3]
      normal[i+1]=data[j+4]
      normal[i+2]=data[j+5]
    }
    if(color)for(let i=0,j=12;i<color.length;i+=3,j+=stride){
      color[i]=raw[j]
      color[i+1]=raw[j+1]
      color[i+2]=raw[j+2]
    }
    if(uv)for(let i=0,j=6;i<uv.length;i+=2,j+=8){
      uv[i]=data[j]/uvScale
      uv[i+1]=data[j+1]/uvScale
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(pos,3))
    g.setAttribute('normal',new T.BufferAttribute(normal,3,true))
    if(color)g.setAttribute('color',new T.BufferAttribute(color,3,true))
    if(uv)g.setAttribute('uv',new T.BufferAttribute(uv,2))
    g.setIndex(new T.BufferAttribute(indices,1))
    if(!assemblies.has(key))assemblies.set(key,new T.Group())
    assemblies.get(key).add(new T.Mesh(g,material(id,key)))
  }
  return assemblies
}

export async function loadBody(path,textureFiles,finishes,archive){
  const local=typeof document==='undefined'
  const response=archive?null:local
    ?new Response(process.getBuiltinModule('fs').readFileSync('public/'+path))
    :await fetch('./'+path)
  if(response&&!response.ok)throw Error('Missing vehicle asset '+path+' ('+response.status+')')
  const textures={}
  const dispose=()=>{for(const texture of Object.values(textures))texture.dispose()}
  try{
    if(!local){
      const base='./'+path.slice(0,path.lastIndexOf('/')+1)
      const loader=new T.TextureLoader()
      const files=await Promise.allSettled(Object.entries(textureFiles).map(async([key,name])=>{
        const tex=await loader.loadAsync(base+name)
        tex.colorSpace=T.SRGBColorSpace
        tex.flipY=false
        tex.wrapS=tex.wrapT=T.RepeatWrapping
        tex.anisotropy=4
        textures[key]=tex
      }))
      const failure=files.find(file=>file.status==='rejected')
      if(failure)throw failure.reason
    }
    const groups=await decodeBody(archive??await response.arrayBuffer(),finishes(textures))
    for(const group of groups.values()){
      for(const mesh of group.children)refinePaint(mesh.geometry,mesh.material)
    }
    return {groups,dispose}
  }catch(error){dispose();throw error}
}
