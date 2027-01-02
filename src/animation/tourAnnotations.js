import {MathUtils,Vector3} from 'three'
import {createLabelLayout} from './labels.js'

function anchor(node,label,point=new Vector3()) {
  return {node,label,point,screen:new Vector3()}
}

// Follow the main solid mesh in the named assembly, not the stationary group
// or the changing gas volume above a piston. Resolve each target only once.
function movingPart(parts,match,label) {
  const part=parts.find(p=>match.test(p.name))
  if(!part)return
  const size=new Vector3()
  let node,largest=0
  for(const {mesh} of part.meshes) {
    if(mesh.name.endsWith(' charge')||mesh.name==='Energy pulse')continue
    const geometry=mesh.geometry
    if(!geometry.boundingBox)geometry.computeBoundingBox()
    const span=geometry.boundingBox.getSize(size).multiply(mesh.scale).lengthSq()
    if(span>largest){node=mesh;largest=span}
  }
  if(!node)return
  const center=node.geometry.boundingBox.getCenter(new Vector3())
  // The Plaid lettering runs through the centre of the casting. Pin its
  // upper shoulder and keep the badge visible throughout the braking shot.
  if(label==='Caliper'&&part.name==='Driver front brake caliper'){
    center.lerp(node.geometry.boundingBox.max,.56)
    center.z=node.geometry.boundingBox.max.z-.014
  }
  // Long, bent pipes and harnesses can miss the center of their bounds.
  // Attach the callout to the nearest vertex on the actual run.
  if(label==='HV cables'||label==='Exhaust pipe'||label==='Charge port') {
    // The port shares a mesh with the cable and onboard charger. The
    // socket is at the upper, outboard corner on the left rear fender.
    if(label==='Charge port')center.copy(node.geometry.boundingBox.max)
    const vertices=node.geometry.attributes.position
    const point=new Vector3(),nearest=new Vector3()
    let best=Infinity
    for(let i=0;i<vertices.count;i++) {
      const distance=point.fromBufferAttribute(vertices,i).distanceToSquared(center)
      if(distance<best){nearest.copy(point);best=distance}
    }
    return anchor(node,label,nearest)
  }
  return anchor(node,label,center)
}

function layout(views,beforeRender=false) {
  const groups=new Map(Object.entries(views).map(([key,list])=>[key,list.filter(Boolean)]))
  const position=createLabelLayout(groups,true)
  return (markers,view,camera,w,h)=>{
    if(beforeRender) {
      camera.updateMatrixWorld()
      for(const {node} of groups.get(view)??[])node.updateWorldMatrix(true,false)
    }
    position(markers,view,camera,w,h)
  }
}

export function createMechanicalAnnotations(parts,rearSuspensionView=false,id) {
  const part=(label,match)=>movingPart(parts,match,label)
  if(id==='ioniq5n'){
    const battery=part('Battery',/^Battery row 4 /)
    const front=part('Front motor',/^Front permanent magnet motor rotor/)
    const rear=part('Rear motor',/^Rear permanent magnet motor rotor/)
    return layout({
      all:[battery,rear],exterior:[part('Wheel',/^Front left .*tire/i)],
      battery:[battery],hybrid:[front,rear],
      gearbox:[part('Reduction gears',/^Front reduction gear/)],
      drive:[part('Differential',/^Rear differential carrier/)],
      suspension:[part('Damper',/^Rear left damper/)],
      brakes:[part('Caliper',/^Front left .*caliper/i)],
      charging:[part('Charge port',/^Right rear charge inlet/)],
    })
  }
  if(['model3','cybertruck','modelx','models','bz4x','u9','seal','taycanct'].includes(id)){
    const battery=part('Battery',/^high[- ]voltage cell/i)
    const front=part('Front motor',/^front (traction )?motor rotor/i)
    const rear=part('Rear motor',/^(?:driver )?rear (traction )?motor rotor/i)
    return layout({
      all:[battery,rear],
      wings:[part('Falcon wing',/^Driver falcon wing rear door$/)],
      frontDoors:[part('Front door',/^Driver front door$/)],
      liftback:[part('Liftgate',/^Liftgate panel/)],
      doorLayout:[part('Front door',/^Driver front door$/),part('Liftgate',/^Rear liftgate/)],
      exterior:[part('Wheel',/^(front left|driver front) .*tire/i)],
      battery:[battery],
      hybrid:[front,rear],
      gearbox:[part('Reduction gears',/^front reduction gear/i)],
      drive:[part('Half shaft',/^(front left|driver front) CV half shaft/i)],
      suspension:[part(['model3','bz4x','seal','u9'].includes(id)?'Damper':'Air spring',/^(front left|driver front) (damper|air spring)/i)],
      brakes:[part('Caliper',/^(front left|driver front) brake caliper/i)],
      charging:[part('Charge port',/charging socket/i)],
    })
  }
  const piston=part('Piston',/^Cylinder 1 .*piston/i)
  const engine=part('Engine',/crankshaft/i)
  const transmission=part('Transmission',/planetary gearset 1|primary CVT pulley|speed (?:manual|sequential) input shaft|constant mesh countershaft|countershaft and driven gears|torque converter impeller|dual-clutch input shaft/i)
    ||part('Transmission',/odd concentric input shaft|transaxle input shaft and clutch packs/i)
    ||part('Transmission',/rear .*?(transaxle|gearbox)/i)
  const axle=part('Rear axle',/^Rear (differential carrier|4\.10 final drive|torque splitter input|ring gear)/i)
  const shaft=part('Driveshaft',/(?:driveshaft|propeller shaft) inside .*tube/i)
    ||part('Driveshaft',/rear (?:AWD )?\s*propeller shaft/i)||part('Driveshaft',/^Front left CV (drive axle|half shaft)/i)
  const rotor=part('Rotor',/traction motor rotor|starter-generator rotor|transaxle motor-generator rotor/i)
  const suspension=rearSuspensionView?/^Rear left damper/i:/^Front left (damper|MacPherson)|^Left front FOX/i
  const battery=part('Battery',/^(?:(?:high-voltage cell|48 V cell|hybrid battery) module|hybrid battery module group|cell stack) 1\b/i)
  return layout({
    all:[engine,axle||transmission],
    exterior:[part('Wheel',/^Front left .*tire/i)],
    engine:[piston,part('Crankshaft',/crankshaft/i)],
    valves:[part('Camshaft',/(?:intake|SOHC) camshaft/i),piston],
    boost:[part('Turbocharger',/turbine, shaft and compressor|primary turbocharger shaft/i)],
    secondaryBoost:[part('Turbocharger',/secondary turbocharger shaft/i)],
    boostCircuit:[part('Turbocharger',/turbine, shaft and compressor/i),part('Intercooler',/^Front charge air cooler/i)],
    blower:[part('Rotor',/^(?:Drive four-lobe TVS rotor|Three-lobe supercharger rotor)/i)],
    air:[part('Intercooler',/liquid charge cooler|water-to-air charge cooler|compressor inlet and charge cooler|air-to-air intercooler|charge air (inter)?cooler/i)],
    intake:[part('Intake',/intake plenum|intake manifold|lower plenum and eight intake runners/i)],
    gearbox:[transmission],
    drive:[shaft,axle],
    differential:[part('Differential',/^Rear differential carrier/i)||part('Torque splitter',/^Rear torque splitter input/i)],
    suspension:[id==='gt63'?part('Air spring',/^Rear left air spring/i):part('Damper',suspension)],
    brakes:[part('Caliper',/^Front left .*caliper/i)],
    exhaust:[part('Exhaust pipe',/centre pipe|left catalysts and exhaust pipes|left downward diffuser tailpipe/i),
      part('Muffler',/TRD cat-back muffler|rear silencer and tailpipe|left rear muffler and valve|titanium rear silencer/i)],
    lift:[part('Frame rail',/^Left boxed frame rail/i)],
    hybrid:[rotor], battery:[battery], pack:[battery], ev:[rotor,battery], regen:[rotor,battery],
    series:[part('Generator',/^Generator rotor/i),part('HV cables',/high-voltage battery cables to inverter/i)],
    direct:[part('Clutch',/low and high engine lock-up clutches/i),shaft],
    combined:[engine,rotor],
  })
}

// Juniper uses batched geometry. Its assembly nodes are already positioned
// at the pivot of each named part and drive the same transforms as the GPU.
export function createJuniperAnnotations(parts) {
  const part=(key,label)=>parts.has(key)&&anchor(parts.get(key).node,label)
  const battery=part('cells','Battery')
  const position=layout({
    exterior:[part('frontLightbar','Light bar')], tail:[part('rearBar','Light bar')],
    all:[battery,part('rear_rotor','Rear motor')],
    suspension:[part('fl_damper','Damper')], rearSuspension:[part('rl_damper','Damper')], pack:[battery],
    conversion:[part('pcs','Converter')],
    charging:[part('inlet','Charge port')], thermal:[part('octovalve','Octovalve')],
    rear:[part('rear_rotor','Rotor')], front:[part('front_rotor','Rotor')],
    brakes:[part('fl_caliper','Caliper')], sensors:[part('aiComputer','Computer')],
    camera:[part('cabinCam','Cabin camera')], cabin:[part('frontTouch','Touchscreen')],
  },true)
  return (markers,mode,camera,time,installed)=>{
    let view=mode
    if(mode==='all'&&!installed)view=time<18?'exterior':'tail'
    if(mode==='suspension'&&time<23.8)view='pack'
    if(mode==='suspension'&&time>=30.5&&time<36)view='rearSuspension'
    if(mode==='charging'&&time>=61&&time<72)view='conversion'
    if(mode==='cut')view=time>=137.7&&time<144?'brakes':'all'
    if(mode==='sensors'&&time%18>=11.7)view='camera'
    if(markers.style){
      const distance=mode==='suspension'?Math.min(Math.abs(time-23.8),Math.abs(time-30.5)):
        mode==='charging'?Math.abs(time-61):mode==='cut'?Math.abs(time-137.7):Infinity
      const fade=MathUtils.smoothstep(distance,0,.42)
      markers.style.opacity=String(Math.min(Number(markers.style.opacity||1),fade))
    }
    position(markers,view,camera,markers.clientWidth,markers.clientHeight)
  }
}
