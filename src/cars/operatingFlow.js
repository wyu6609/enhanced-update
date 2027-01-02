import * as T from 'three'
import {brakePressure,pressureDirection} from '../brakePressure.js'

const tones={hydraulic:0xef4136,electric:0x168dff,recovery:0x12bf78,mechanical:0xf59b23,combined:0xf59b23}
const frontLeft=/^(?:Front left|Driver front) | - front left$/i

// The friction material starts 0.5 mm off each face. Translate both shoes
// of the combined mesh independently without scaling the backing plates.
function padMotion(mesh,z){
  const {geometry}=mesh
  const p=geometry.attributes.position
  const d=new Float32Array(p.count*3)
  for(let i=0;i<p.count;i++)d[i*3+2]=Math.sign(z-p.getZ(i))*.0005
  geometry.morphTargetsRelative=true
  geometry.morphAttributes.position=[new T.BufferAttribute(d,3)]
  mesh.updateMorphTargets()
  return pressure=>{mesh.morphTargetInfluences[0]=pressure}
}

// Centre lines are taken from the very same coordinates as the tube meshes.
// Draw pulses as a key to pressure transmission, not parcels of brake fluid.
export function operatingFlow(scene,parts){
  const fans=[],runs=[],actuators=[],accents=new Map()
  let beads,positions
  for(const {group,name,meshes} of parts){
    const data=group.userData,fl=frontLeft.test(name)
    if(data.radiatorFan)fans.push({mesh:meshes[0].mesh,axis:data.fanAxis??'x'})
    for(const field of ['brakePath','brakeFlex','powerPath','chargePath','hotPath','returnPath']){
      const line=data[field]
      if(!line)continue
      runs.push({group,field,fl,path:new T.CatmullRomCurve3(line.map(p=>new T.Vector3(...p)))})
    }
    if(data.padCentre!=null)actuators.push({fl,set:padMotion(meshes[0].mesh,data.padCentre)})
    if(data.shoeTravel){
      const node=meshes[0].mesh,start=node.position.x
      actuators.push({fl,set:p=>{node.position.x=start+data.shoeTravel*p}})
    }
  }
  const point=new T.Vector3()
  function show(op,mode,separated){
    if(beads)beads.visible=false
    // The electric fan has its own shaft. Illustrate fan-on operation even
    // at a standstill without coupling it to front wheel revolutions.
    if(op)for(const fan of fans)fan.mesh.rotation[fan.axis]=op.time*9
    for(const {fl,set} of actuators)set(separated?0:brakePressure(op,fl))
    if(!op||separated||!runs.length)return
    const cooling=mode==='cooling'&&op.combustion
    const field=cooling?'hotPath':op.key==='brake'?'brakePath':op.key==='charge'?'chargePath':
      (['regen','ev','assist','awd'].includes(op.key))?'powerPath':null
    if(!field)return
    if(!beads){
      const geo=new T.BufferGeometry()
      positions=new T.BufferAttribute(new Float32Array(runs.length*3*3),3)
      geo.setAttribute('position',positions)
      geo.setAttribute('color',new T.BufferAttribute(new Float32Array(positions.array.length),3))
      const material=new T.PointsMaterial({vertexColors:true,size:4.8,sizeAttenuation:false,
        transparent:true,depthWrite:false,depthTest:false,toneMapped:false})
      material.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
          'diffuseColor.a*=1.0-smoothstep(.34,.5,length(gl_PointCoord-.5));\n#include <opaque_fragment>')
      }
      beads=new T.Points(geo,material)
      beads.name='Circuit indicators'
      beads.renderOrder=15
      beads.frustumCulled=false
      scene.add(beads)
    }
    let count=0
    const color=new T.Color()
    for(const run of runs){
      if(!run.group.visible||run.field!==field&&!(field==='brakePath'&&run.field==='brakeFlex')&&!(cooling&&run.field==='returnPath'))continue
      if(run.group.userData.rearMotorPath&&op.phase!=='awd')continue
      if(field==='brakePath'&&mode!=='all'&&mode!=='brakes')continue
      color.setHex(cooling?(run.field==='hotPath'?0xfa712d:0x188ce3):op.kind==='combined'?tones.electric:tones[op.kind])
      const direction=pressureDirection(op,run.fl)
      if(!direction)continue
      const reverse=op.key==='regen'||op.key==='charge'||direction<0
      const size=run.field==='brakeFlex'?1:3
      for(let i=0;i<size;i++){
        const u=(op.time*.62+i/size)%1
        run.path.getPointAt(reverse?1-u:u,point)
        beads.geometry.attributes.color.setXYZ(count,color.r,color.g,color.b)
        positions.setXYZ(count++,point.x,point.y,point.z)
      }
    }
    beads.visible=count>0
    beads.geometry.setDrawRange(0,count)
    beads.geometry.attributes.color.needsUpdate=true
    positions.needsUpdate=true
  }

  function accent(base,op,part){
    if(!base.emissive)return base
    const {name,system}=part
    let station
    if(op.key==='brake'){
      if(system!=='brakes'||!/caliper|brake shoe|brake pads|wheel cylinder|pressure valves|modulator|hydraulic (control|block)|flex hose/i.test(name))return base
      station=frontLeft.test(name)?1:0
    }else if(['ev','regen','charge'].includes(op.key)){
      if(op.key==='charge'){
        if(system==='charging')station=0
        else if(/onboard charger|power conversion|charging unit|charge contactor/i.test(name))station=1
        else if(/bus bar|busbar|main contactor/i.test(name))station=2
        else return base
      }else{
        if(/main contactor|bus bar|busbar/i.test(name))station=0
        else if(/inverter|power module/i.test(name))station=1
        else if(/stator|windings/i.test(name))station=2
        else return base
        if(op.key==='regen')station=2-station
      }
    }else{
      if(!['idle','handoff','launch','cruise','high','low','assist','series','awd'].includes(op.key))return base
      if(op.key==='awd')return base
      if(system==='engine'&&/crankshaft|crank and/i.test(name))station=0
      else if(op.key==='idle')return base
      else if(system==='gearbox'&&/pinion|drive gear|countershaft|mainshaft|pulley|lock-up|gear pair|input shaft/i.test(name))station=1
      else if(system==='drive'&&/half shaft|halfshaft|propeller shaft|output shaft|drive shaft/i.test(name))station=2
      else return base
      if(op.key==='series'&&station===1)return base
      if(op.key==='handoff'&&station===1&&(/pulley/i.test(name)?op.time<2.3:/launch/i.test(name)&&op.time>2.8))return base
    }
    let row=accents.get(base)
    if(!row){row=[];accents.set(base,row)}
    const material=row[station]??=base.clone()
    material.emissive.setHex(tones[op.kind])
    material.emissiveIntensity=op.key==='brake'?.72*brakePressure(op,station===1):
      .14+.49*Math.pow(.5+.5*Math.cos(op.time*4-station*1.7),3)
    return material
  }
  return {show,accent,dispose(){
    if(beads){beads.geometry.dispose();beads.material.dispose();beads.removeFromParent()}
    for(const row of accents.values())row.forEach(m=>m.dispose())
  }}
}
