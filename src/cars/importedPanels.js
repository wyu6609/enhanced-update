import {panelValues} from '../model/panelValues.js'
import {unpackPanels} from '../panelDownload.js'
import {refinePaint} from '../model/panelNormals.js'
import * as T from 'three'

// Offline-baked panels from tools/import_panels.py. Never register a partial
// car if the asset was omitted from an offline export or cannot be decoded.
export async function importedPanels(path,parts,materials,decorate,report,signal){
  try{
    const response=typeof document==='undefined'
      ?new Response(process.getBuiltinModule('fs').readFileSync('public/'+path))
      :await fetch(path,{signal})
    if(!response.ok)throw new Error('HTTP '+response.status)
    const bytes=await unpackPanels(response,report)
    const size=new DataView(bytes).getUint32(0,true)
    const [table,images]=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,size)))
    const groups=new Map()
    let offset=4+size
    for(const [key,finish,count,length,uvScale,mount] of table){
      if(!parts[key]||!materials[finish])throw new Error('Unknown panel or finish '+key+'/'+finish)
      const points=panelValues(new Int16Array(bytes,offset,count*3))
      offset+=count*6
      const normals=new Int8Array(bytes,offset,count*3)
      offset+=count*3+(count%2)
      const indices=new Uint16Array(bytes,offset,length)
      offset+=length*2
      const geometry=new T.BufferGeometry()
      geometry.setAttribute('position',new T.BufferAttribute(points,3))
      geometry.setAttribute('normal',new T.BufferAttribute(normals,3,true))
      geometry.setIndex(new T.BufferAttribute(indices,1))
      if(uvScale){
        const uv=panelValues(new Int16Array(bytes,offset,count*2),uvScale)
        offset+=count*4
        geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
      }
      refinePaint(geometry,materials[finish])
      const mesh=new T.Mesh(geometry,materials[finish])
      mesh.name=parts[key][0]
      if(mount)mesh.userData.door=mount
      if(!groups.has(key))groups.set(key,[])
      groups.get(key).push(mesh)
    }
    for(const [name,width,height] of images){
      const pixels=new Uint8Array(bytes,offset,width*height*4)
      offset+=pixels.length
      const map=new T.DataTexture(pixels,width,height)
      map.wrapS=map.wrapT=T.RepeatWrapping
      map.generateMipmaps=true
      map.minFilter=T.LinearMipmapLinearFilter
      map.magFilter=T.LinearFilter
      map.colorSpace=T.SRGBColorSpace
      map.needsUpdate=true
      materials[name].map=map
      materials[name].addEventListener('dispose',()=>map.dispose())
    }
    if(!groups.has('shell')||offset!==bytes.byteLength)throw new Error('Incomplete panel file')
    return ({part})=>{
      for(const [key,meshes] of groups){
        const [name,direction,doorHinge]=parts[key]
        const group=part(name,'body',direction)
        group.add(...meshes)
        if(doorHinge)group.userData.doorHinge=new T.Vector3(...doorHinge)
      }
      decorate?.(part,materials)
    }
  }catch(error){
    // Leaving design.exterior undefined selects the existing procedural body.
    console.warn('Using procedural body for '+path,error)
    return undefined
  }
}
