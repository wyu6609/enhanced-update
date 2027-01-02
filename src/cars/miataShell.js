import {BufferGeometry,BufferAttribute,Mesh} from 'three'
import {rigTop} from './miataTop.js'
import {rearOptics} from './miataOptics.js'
import {material} from './bodyKit.js'

// Ddiaz Design, 2015 Mazda MX-5, adapted under CC BY-NC-SA 4.0.
// See docs/references/39-miata.md for provenance and conversion.
const panels=[
  ['Body shell and wheel arches',0,.54,0],['Windshield',-.48,1,0],
  ['Hood',-.77,1.04,0],['Trunk lid',1.25,.85,0],
  ['Front bumper and grille',-1.65,.15,0],['Rear bumper',1.62,.12,0]
]
for(const [name,x,y,z] of [['front fender',-.45,.36,1.22],['LED headlight',-1.27,.52,.85],
  ['rear lamp',1.31,.54,.84],['door',-.35,.24,1.35],['mirror',-.55,.84,1.75]]){
  panels.push(['Driver '+name,x,y,z],['Passenger '+name,x,y,-z])
}
panels.push(['Convertible soft top',.48,1.53,0])
export async function loadBody({signal}){
  const url=new URL('./miata.bin',import.meta.url)
  const response=typeof document==='undefined'
    ? new Response(process.getBuiltinModule('fs').readFileSync(url))
    : await fetch(url,{signal})
  if(!response.ok)throw Error('MX-5 shell '+response.status)
  const stream=response.body.pipeThrough(new DecompressionStream('gzip'))
  return decodeMiata(await new Response(stream).arrayBuffer())
}
export function decodeMiata(bytes){
  const data=new Uint16Array(bytes),batches=[]
  for(let i=0;i<data.length;){
    const group=data[i++],slot=data[i++],count=data[i++],size=data[i++]
    if(!count||!size||!panels[group]||i+6*count+size>data.length)throw Error('Invalid MX-5 panel')
    const source=new Int16Array(bytes,2*i,6*count)
    const position=new Float32Array(count*3),normal=new Int16Array(count*3)
    for(let j=0;j<count;j++)for(let k=0;k<3;k++){
      position[3*j+k]=source[6*j+k]*.0001
      normal[3*j+k]=source[6*j+k+3]
    }
    i+=6*count
    batches.push({group,slot,position,normal,index:data.subarray(i,i+size)})
    i+=size
  }
  return {install(part){
    const groups=panels.map(([name,...offset])=>part(name,'body',offset))
    const panes=[]
    const bezel=material('Smoked garnet housing',0x461722,.32,.2)
    const finishes={
      19:material('Heated rear window',0x698496,.18,.075,0,.38),
      20:material('Woven edge seam',0x292b32,.05,.66),
      21:material('Black fabric',0x181a20,.015,.84),
      0:material('Charcoal trim',0x22242a,.09,.55),
      1:material('Laminated glass',0x7894a5,.18,.08,0,.23),
      2:material('Pearl white',0xeeeff0,.335,.244),
      4:material('Ruby tail lens',0xa50715,.27,.17,0x360006),
      5:material('Reflector',0x777e87,.68,.21),
      9:material('Windshield surround',0x101318,.28,.28),
      10:material('Mirror silver',0xb2c3ce,.72,.13),
      12:material('Piano black',0x111317,.32,.21),
      14:material('Amber reflector',0xf37618,.15,.22),
      15:material('Clear lamp lens',0xcddfed,.22,.09,0,.26)
    }
    for(const {group,slot,position,normal,index} of batches){
      const geo=new BufferGeometry()
      geo.setAttribute('position',new BufferAttribute(position,3))
      geo.setAttribute('normal',new BufferAttribute(normal,3,true))
      geo.setIndex(new BufferAttribute(index,1))
      const tail=group===10||group===11
      const mesh=new Mesh(geo,tail&&slot===4?bezel:finishes[slot])
      if((group===12||group===13)&&slot===1)panes.push(mesh)
      if(group===4&&slot===0)mesh.userData.lowerIntake=true
      groups[group].add(mesh)
    }
    rearOptics(groups[10],1)
    rearOptics(groups[11],-1)
    rigTop(groups[16],panes)
  },dispose(){}}
}
