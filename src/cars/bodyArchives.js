import {fleetSource} from './fleetSource.js'

// Start the selected archive alongside the vehicle module and Three.js.
export async function readFleet(id,signal){
  signal?.throwIfAborted()
  const path=fleetSource(id)+'/body.bin'
  const response=typeof document==='undefined'
    ? new Response(process.getBuiltinModule('fs').readFileSync('public/'+path))
    : await fetch('./'+path,{signal})
  if(!response.ok)throw Error('Missing body '+id)
  return response.arrayBuffer()
}

export async function readHighlander(signal){
  const local=typeof document==='undefined'
  const response=local
    ? new Response(process.getBuiltinModule('fs').readFileSync(new URL('../../public/highlander/body.bin',import.meta.url)))
    : await fetch((import.meta.env?.BASE_URL??'/')+'highlander/body.bin',{signal})
  if(!response.ok)throw Error('Highlander body '+response.status)
  return new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}

export async function readM3(signal){
  const local=typeof document==='undefined'
  const response=local?new Response(process.getBuiltinModule('fs').readFileSync(new URL('../../public/m3/modified.glb',import.meta.url))):await fetch((import.meta.env?.BASE_URL??'/')+'m3/modified.glb',{signal})
  if(!response.ok)throw Error('M3 body '+response.status)
  return response.arrayBuffer()
}

export async function readCRV(signal){
  const response=typeof document==='undefined'
    ? new Response(process.getBuiltinModule('fs').readFileSync(new URL('../../public/crv/body.bin',import.meta.url)))
    : await fetch((import.meta.env?.BASE_URL??'/')+'crv/body.bin',{signal})
  if(!response.ok)throw Error('CR-V body '+response.status)
  return new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}
