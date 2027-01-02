import {vehicles} from './directory/vehicles.js'
import {styleFor} from './directory/styles.js'
import {read,persist} from './storage.js'

// The card renderer and interactive studio share these exact sRGB finishes.
export const showroomColors={
  r34:0x124ed0,r35:0xf4f3ef,
  chiron:0x087ac8,
  divo:0x414851,
  durango:0x861f30,
  ioniq5n:0xafd2e5,
  velostern:0xa7cadf,
  sto:0x1277aa,
  gt63:0xb8bdc2,
  grgt:0xb9bdc0,
  gt86:0xe36018,
  elantran:0xa5c6e4,
  camry2020:0x8a949f,
  fk8:0x1975ce,
  captiva:0xedeeef,
  gt3rs:0x77b835,taycanct:0x507f9e,
  models:0xb41427,civictyper:0xeeeae0,bz4x:0xf1f1ee,
  raptor:0x194fa4,everest:0xededec,
  u9:0xff660b,seal:0x89b8ce,ls500h:0x454950,gx550:0xb49f82,nx350h:0x384738,
  m2:0x94b9d7,rs7r:0x555965,zr1:0xfa5719,
  model3:0x275697,modelx:0x103f95,cybertruck:0xb2b3b5,
  rav4:0xebebea,juniper:0xb0b6bf,f150:0xca0c1b,crv:0x405a72,camry:0xf3f1ea,
  camryhybrid:0x536d78,
  supra:0xc81522,
  f90:0x233f6c,g90:0x496459,x6:0x474d56,m3:0x0754bf,rs5:0xb71a23,
  rs3:0x9ba6ae,'4runner':0x8faec6,sienna:0x8e1822,k5:0x8594a2,miata:0xb50e24,grcorolla:0x82878b,gryaris:0xeeeff0,
  g700:0x1f2226,amggt3:0xbfc8cf,
  ...Object.fromEntries(Object.keys(vehicles).map(id=>[id,styleFor(id,vehicles[id]).color])),
}
export const colorHex=n=>'#'+n.toString(16).padStart(6,'0')
export const validRgb=n=>Number.isInteger(n)&&n>=0&&n<=0xffffff

export function savedPaint(id){
  const color=read('paint',{})?.[id]
  return validRgb(color)?color:showroomColors[id]
}
export function savePaint(id,color){
  if(!Object.hasOwn(showroomColors,id)||!validRgb(color))return false
  const prefs={...read('paint',{})}
  if(color===showroomColors[id])delete prefs[id]
  else prefs[id]=color
  return persist('paint',prefs)
}

// Keep each original material, including its maps, batch colors and inspection
// shaders. Standard paints get a tighter reflection from the base layer.
// Physical paints use the Model S lacquer over the existing metallic base.
function glossPaint(material){
  if(!material.isMeshStandardMaterial||material.userData.authoredFinish)return
  if(material.isMeshPhysicalMaterial){
    material.roughness=Math.min(material.roughness,.16)
    material.clearcoatRoughness=material.clearcoat?Math.min(material.clearcoatRoughness,.065):.065
    material.clearcoat=1
  }else material.roughness=Math.min(material.roughness,.12)
}

// Capture only the original opaque paint. Glass, badges, optics, tires,
// mechanical parts and X-ray shaders can share the same visible color.
export function bodyFinish(group,id){
  const finishes=new Set(),batches=[]
  group.traverse(node=>{
    if(!node.isMesh)return
    for(const m of [node.material].flat()){
      if(!m?.color||m.transparent)continue
      if(!/^(Pearl white|Oxford white pearl|Platinum White Pearl|Wind Chill Pearl|Metallic pearl|pearl-paint)$/i.test(m.name)
        && !m.userData?.bodyPaint){
        // Painted pressings, two-tone trim and enamel keep their factory colors.
        if(m.userData?.fixedPaint||/\b(?:painted|enamel)\b|carpaint_second/i.test(m.name))glossPaint(m)
        continue
      }
      if(node.isBatchedMesh)batches.push([node,m])
      else finishes.add(m)
    }
  })
  for(const m of finishes)glossPaint(m)
  for(const [,m] of batches)glossPaint(m)
  return {
    size:finishes.size+batches.length,
    apply(rgb){
      if(!validRgb(rgb))return
      for(const m of finishes)m.color.setHex(rgb)
      for(const [mesh,m] of batches){
        m.userData.base.setHex(rgb)
        for(let i=0;i<mesh.userData.keys.length;i++)mesh.setColorAt(i,m.userData.base)
      }
    },
  }
}
