import * as T from 'three'
import {showroomColors} from '../paint.js'
import {readFleet} from './bodyArchives.js'

function finishes(id){
  const map={}
  const palette=[
    ['paint',showroomColors[id],.46,.21],['carbon',0x25272a,.32,.3],
    ['rubber',0x11151a,.06,.59],['glass',0x172536,.23,.13,.56],
    ['lens',0x4d5660,.16,.1,.24],['light',0xe5eff7,.32,.18],
    ['metal',0xa7b0b6,.78,.24],['red',0x9f0011,.32,.225],['amber',0xf98016,.21,.3],
    ['grille',0x1a1e23,.38,.42],['trim',0x242629,.08,.66]
  ]
  if(id==='altima')palette.push(
    ['silver',0xbac2c6,.77,.21],['graphite',0x33383c,.48,.35],
    ['mirror',0xacbfce,.83,.095],['soft',0x393b40,.08,.72],
    ['redLens',0x9d0010,.13,.15,.38],['print',0xffffff,.28,.38])
  for(const [key,color,metalness,roughness,opacity] of palette){
    const enamel=id==='altima'&&key==='paint'
    const mat=map[key]=enamel
      ? new T.MeshPhysicalMaterial({color,metalness:.38,roughness:.295,clearcoat:.9,
        clearcoatRoughness:.135,side:T.DoubleSide})
      : new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide})
    if(enamel)mat.userData.authoredFinish=true
    mat.name=key==='paint'?'Metallic pearl':key==='glass'?'Window glass':key
    if(key==='paint')mat.userData.bodyPaint=true
    if(opacity)Object.assign(mat,{opacity,transparent:true,depthWrite:false,forceSinglePass:true})
  }
  return map
}
// Millimetre-scale shell data, grouped offline by moving panel and finish.
// Decode shared indexed buffers once per selection, never during camera movement.
export async function prepareShell(id,{signal}={},labels,fit){
  const compressed=await readFleet(id,signal)
  const bytes=await new Response(new Response(compressed).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  signal?.throwIfAborted()
  let at=new DataView(bytes).getUint32(0,true)
  const records=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,at-4)))
  const m=finishes(id),groups=new Map()
  for(const [label,n,count,normalBits=8] of records){
    const [key,type]=label.split(' ')
    // Paint can use the full six bytes after XYZ for reflection precision.
    // Legacy meshes and texture-atlas entries retain the 8-bit normals.
    const pos=new Float32Array(n*3)
    const normal=normalBits===16?new Int16Array(n*3):new Int8Array(n*3)
    const xyz=new Int16Array(bytes,at,n*6),dir=new Int8Array(bytes,at,n*12)
    for(let i=0;i<n;i++)for(let d=0;d<3;d++){
      pos[i*3+d]=xyz[i*6+d]/10000
      normal[i*3+d]=normalBits===16?xyz[i*6+3+d]:dir[i*12+6+d]
    }
    at+=12*n
    const indices=n>65535?new Uint32Array(bytes,at,count):new Uint16Array(bytes,at,count)
    at+=(count+count%2)*indices.BYTES_PER_ELEMENT
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.BufferAttribute(pos,3))
    geometry.setAttribute('normal',new T.BufferAttribute(normal,3,true))
    // The Altima packs two 12-bit atlas coordinates into the three spare
    // bytes of a vertex. Only printed lamps and badges need a UV stream.
    if(type==='print'){
      const uv=new Float32Array(2*n)
      for(let i=0;i<n;i++){
        const k=12*i+9
        uv[2*i]=((dir[k]&255)+((dir[k+1]&15)<<8))/4095
        uv[2*i+1]=(((dir[k+1]&255)>>4)+((dir[k+2]&255)<<4))/4095
      }
      geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
    }
    geometry.setIndex(new T.BufferAttribute(indices,1))
    const mesh=new T.Mesh(geometry,m[type])
    mesh.name=mesh.userData.key=labels[key][0]
    if(!groups.has(key))groups.set(key,[])
    groups.get(key).push(mesh)
  }
  if(m.print){
    const atlas=new T.DataTexture(new Uint8Array(bytes,at,1024*1024*4),1024,1024)
    atlas.colorSpace=T.SRGBColorSpace
    atlas.generateMipmaps=true
    atlas.minFilter=T.LinearMipmapLinearFilter
    atlas.magFilter=T.LinearFilter
    atlas.needsUpdate=true
    m.print.map=atlas
  }
  return {includesCabin:true,install(part){
    const panels=new Map()
    for(const [key,meshes] of groups){
      const [name,offset]=labels[key],group=part(name,'body',offset)
      group.add(...meshes)
      panels.set(key,group)
    }
    fit(part,panels,m)
  },dispose(){
    for(const meshes of groups.values())for(const mesh of meshes)mesh.geometry.dispose()
    for(const material of Object.values(m))material.dispose()
    m.print?.map.dispose()
    groups.clear()
  }}
}
