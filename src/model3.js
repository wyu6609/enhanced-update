import {panelValues} from './model/panelValues.js'
import {importedLiner} from './cars/cockpitLiners.js'
import {refinePaint} from './model/panelNormals.js'
export {createTeslaVision,createParkedCabin} from './animation/teslaVision.js'
import * as T from 'three'
import {mechanicalViewer} from './cars/mechanicalViewer.js'
import {addWindowPanes} from './cars/panelMotionGlass.js'
import {moveIslands} from './cars/fleetFit.js'
import {teslaAero} from './cars/teslaAero.js'
import {wheelAngle} from './cars/evOperation.js'
import {highland,highlandMotor,highlandChassis,highlandBrakes} from './cars/model3Systems.js'

// Generated from the credited RBLXSupercars geometry by tools/import-model3.mjs.
// Every fragment is attached to a native selectable part, including glass.
const groups={
  console:['Centre console','cab',[.12,.9,0]],
  display:['Touchscreen display','cab',[-.21,1.14,0]],
  bench:['Rear bench seat','cab',[.52,1.18,0]],
  seat:['Front seat','cab',[0,1.3,.21]],
  rearTrim:['Rear door trim','cab',[.14,.23,1.06]],
  frontTrim:['Front door trim','cab',[-.14,.23,1.06]],
  dash:['Dashboard and air outlets','cab',[-.32,.93,0]],
  steering:['Steering wheel and controls','cab',[-.17,.75,.51]],
  roof:['Headliner and overhead controls','cab',[0,1.47,0]],
  liner:['Cabin floor and interior trim','cab',[0,.52,0]],
  cargo:['Trunk trim and cargo floor','cab',[1.36,.47,0]],
  frontTub:['Front trunk liner','body',[-.47,.5,0]],
  frontDoor:['Front door','body',[-.18,.09,1.64]],
  rearDoor:['Rear door','body',[.18,.09,1.64]],
  headlight:['LED headlight','body',[-1.15,.31,.66]],
  tail:['LED tail light','body',[1.12,.32,.63]],
  mirror:['Side mirror','body',[-.47,.43,1.75]],
  glass:['Windshield','body',[-.51,1.19,0]],
  sideGlass:['Side windows','body',[0,.61,1.38]],
  backlight:['Rear glass','body',[.62,1.39,0]],
  panorama:['Panoramic glass roof','body',[0,1.85,0]],
  hood:['Hood and reinforcement','body',[-.76,.94,0]],
  fender:['Front fender','body',[-.41,.13,1.07]],
  quarter:['Rear quarter panel','body',[.41,.13,1.07]],
  rail:['Roof rail','body',[0,.83,.75]],
  repeater:['Side camera and repeater','body',[-.46,.135,1.26]],
  rocker:['Sill and arch trim','body',[0,-.24,.82]],
  bumper:['Rear bumper and diffuser','body',[1.22,-.07,0]],
  lid:['Trunk lid','body',[.9,.93,0]],
  nose:['Front fascia and air intake','body',[-1.16,-.06,0]],
  lower:['Underbody aero shields','body',[0,-.92,0]],
  pillar:['B-pillar and trim','body',[0,.44,.66]],
  tire:['tire','wheels',[0,-.18,1.62]],
  wheel:['alloy wheel','wheels',[0,-.18,.89]],
  cover:['Photon wheel cover','wheels',[0,-.18,1.95]]
}
const colors={
  paint:[0xb0b6bf,.43,.215],screen:[0x13283b,.18,.19,1,0x10192a],
  intake:[0x101216,.03,.85],trim:[0x1b1e24,.34,.28],black:[0x22242a,.18,.43],
  accent:[0x345267,.29,.28],rubber:[0x191a1d,.03,.84],
  glass:[0x354350,.15,.11,.48],smoke:[0x182633,.19,.11,.68],
  roof:[0x101a22,.26,.12,.84],silver:[0xb2b8bd,.72,.22],
  alloy:[0x808791,.71,.24],mirror:[0xb7c9db,.89,.11],
  lens:[0x323e4b,.21,.12,.4],led:[0xf1fbff,.12,.13,1,0xa6cbec],
  reflector:[0x828c9b,.73,.16],red:[0xb5121c,.22,.36],
  amber:[0xef8114,.22,.19,1,0x762805],tail:[0xbd101a,.29,.19,1,0x6c0505],
  tailGlass:[0x55050b,.22,.16,.55],upholstery:[0xcccac4,.02,.63]
}
function material(key){
  const [color,metalness,roughness,opacity=1,emissive=0]=colors[key]
  const name=key==='paint'?'Metallic pearl':key==='upholstery'?'Seat leather':key
  const m=new T.MeshStandardMaterial({name,color,metalness,roughness,opacity,emissive,side:T.DoubleSide,
    transparent:opacity<1,depthWrite:opacity===1,forceSinglePass:true})
  if(key==='paint')m.userData.bodyPaint=true
  return m
}
async function archive(){
  const url='./model3/geometry.dat'
  // Node captures resolve from the repository root without a browser base URL.
  if(typeof document==='undefined')return new Response(process.getBuiltinModule('fs').readFileSync('public/'+url))
  const response=await fetch(url)
  if(!response.ok)throw Error('Cannot load Model 3 geometry')
  return response
}
export async function highlandBody({part,profile,rotating=[]}){
  const wheels=teslaAero('model3',profile)
  for(const k of [-1,1])for(const s of [1,-1]){
    const prefix=(k<0?'Front ':'Rear ')+(s>0?'Left ':'Right ')
    for(const [type,source] of [['tire',wheels.tire],['wheel',wheels.rim],['cover',wheels.cover]]){
      const [label,system,[x,y,z]]=groups[type]
      const mesh=source.clone()
      mesh.position.set(k*highland.axle,highland.radius,s*highland.track)
      mesh.rotation.set(0,s<0?Math.PI:0,0,'ZYX')
      part(prefix+label,system,[x,y,z*s]).add(mesh)
      rotating.push(mesh)
    }
  }
  const response=await archive()
  const bytes=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const len=new DataView(bytes).getUint32(0,true)
  const sections=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,len)))
  let cursor=4+len+len%2
  const parts=new Map(),materials=new Map()
  function read(Type,n,stride){
    const a=new Type(bytes,cursor,n)
    cursor+=a.byteLength
    for(let j=stride;j<n;j++)a[j]+=a[j-stride]
    return a
  }
  for(const [key,finish,n,count] of sections){
    const type=key.replace(/[FR]?[LR]$/,'')
    const [label,system,offset]=groups[type]
    const sign=key.endsWith('R')?-1:1
    // Skip every archived rim and tire section without allocating its buffers.
    if(system==='wheels'){
      cursor+=(n*6+count)*2
      continue
    }
    if(!parts.has(key)){
      const prefix=type===key?'':sign===1?'Left ':'Right '
      parts.set(key,part(prefix+label,system,[offset[0],offset[1],offset[2]*sign]))
    }
    const geometry=new T.BufferGeometry()
    const position=panelValues(read(Int16Array,n*3,3),12000)
    geometry.setAttribute('position',new T.BufferAttribute(position,3))
    geometry.setAttribute('normal',new T.BufferAttribute(read(Int16Array,n*3,3),3,true))
    geometry.setIndex(new T.BufferAttribute(read(Uint16Array,count,1),1))
    if(!materials.has(finish))materials.set(finish,material(finish))
    refinePaint(geometry,materials.get(finish))
    const mesh=new T.Mesh(geometry,materials.get(finish))

    if(type==='sideGlass')addWindowPanes(parts.get(key),mesh,.367,'front','rear')
    else parts.get(key).add(mesh)
  }
  importedLiner(parts.get('liner'),'model3')
  // In the Highland archive each rear door includes two disconnected
  // sections of the wheel opening: the dark liner and its painted return.
  // Keep their complete islands on the quarter, including the curved edge.
  for(const side of ['L','R']){
    moveIslands(parts.get('rearDoor'+side),parts.get('quarter'+side),null,
      ({min,max})=>min.x>1&&min.y<.23&&max.y<.65)
  }
  // Recessed grille liner behind the two open slats in the artist mesh.
  const grille=new T.PlaneGeometry(1.175,.12,18,1).rotateY(-Math.PI/2)
  const points=grille.attributes.position
  for(let i=0;i<points.count;i++){
    const z=points.getZ(i)
    points.setXYZ(i,-2.154+.3*z*z,.263+points.getY(i),z)
  }
  parts.get('nose').add(new T.Mesh(grille,materials.get('intake')))
  if(cursor!==bytes.byteLength)throw Error('Invalid Model 3 archive length')
}
export function loadCar(studio){
  const rotating=[]
  return mechanicalViewer(studio,{id:'model3',motor:highlandMotor,
    chassis:options=>{
      const chassis=highlandChassis(options),brakes=highlandBrakes(options)
      return (time,spread,phase)=>{
        chassis(time,spread,phase)
        brakes(time,spread,phase)
        for(const mesh of rotating)mesh.rotation.z=wheelAngle(time,phase)
      }
    },
    exterior:options=>highlandBody({...options,rotating}),
    tourSpans:{battery:2.96,hybrid:3.58,gearbox:3.62,drive:3.72,brakes:3.95,charging:1.55},
    chapters:['all','battery','hybrid','gearbox','drive','suspension','brakes','charging','all']})
}
