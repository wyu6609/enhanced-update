import {finishCargo} from './fleetCargo.js'
import {finishFleetCabin} from './fleetCabinFinish.js'
import {finishFleetDrive} from './fleetDriveFinish.js'
import {finishFleetExterior} from './fleetExteriorFinish.js'
import {packCasting} from './packCasting.js'
import {createDivoBoost,secondPairAt} from './divoBoost.js'
import {explodedPitch} from '../explodedPitch.js'
import {prepareExterior,placeExterior} from './exteriorSpread.js'
import {prepareClearance} from './explodedClearance.js'
import {operatingFlow} from './operatingFlow.js'
import {installPerformanceService} from './performanceService.js'
import {installJapanHardware} from './japanHardware.js'
import {installBrakeCircuit} from './brakeHydraulics.js'
import {vehicleActivity} from '../audio/activity.js'
import {createIdle,exhaustPorts} from '../animation/idle.js'
import {fleetSource} from './fleetSource.js'
import {models} from './models.js'
import donors from './donors.json' with {type:'json'}
import {driverSeat} from '../driverSeats.js'
import {detailSurface,selectionFinishes} from '../model/surfaceDetail.js'
import {createDissolve} from '../animation/rav4Dissolve.js'
import {createTourCamera,createCutaways} from './cinematicTour.js'
import {createPanelMotion} from './panelMotion.js'
import {createMechanicalAnnotations} from '../animation/tourAnnotations.js'
import * as T from 'three'
import {glassMaterial,wholeCarFade} from '../animation/xray.js'
import {defaultTransparency,mechanicalReveal} from '../animation/transparency.js'
import {resolution} from '../renderQuality.js'

const rad=Math.PI/180
const power=new Set(['engine','blower','intake','boost'])
const electric=['hybrid','gearbox','drive','battery','cables']
const isFlow=mode=>['ev','regen','series','direct','combined','pack'].includes(mode)
const shell=new Set(['body','cab'])
const landmarks=new Set(['body','wheels','frame'])
const frontLeft=/^(front left|driver front) /i
// A perspective fit is the maximum projection onto four frustum planes.
// For each plane only one corner of an axis-aligned box can win.
function support({x,y,z},min,max,offset){
  return x*((x>0?max.x:min.x)+offset.x)
    +y*((y>0?max.y:min.y)+offset.y)
    +z*((z>0?max.z:min.z)+offset.z)
}
function visibleIn(part,mode) {
  if(mode==='all'||mode===part.group.userData.inspection)return true
  if(mode==='wheelBrake')return frontLeft.test(part.name) &&
    (part.system==='brakes'||(part.system==='suspension'&&/hub flange/i.test(part.name)))
  if(mode==='drum')return part.system==='brakes' && /^rear left /i.test(part.name)
  if(mode==='headlights'&&part.name==='Headlights')return true
  if(mode==='taillights'&&part.name==='Taillights')return true
  if(mode==='headlights')return /head(?:light|lamp)$/i.test(part.name)
  if(mode==='taillights')return /(?:tail|rear) (?:light|lamp)$/i.test(part.name)
  if(mode==='seats')return part.system==='cab'&&/seat/i.test(part.name)
  if(mode==='cockpit')return part.system==='cab'&&/dashboard|control|cockpit|display|steering (?:wheel|yoke)|pedals|console|selector|projector|instruments/i.test(part.name)
  if(mode==='pack')return part.system==='battery'||part.system==='hybrid'||part.system==='cables'
  if(isFlow(mode))return electric.includes(part.system) || (mode!=='regen'&&mode!=='ev'&&power.has(part.system))
  if(mode==='hybrid')return ['hybrid','gearbox'].includes(part.system)
  if(mode==='engine')return power.has(part.system)
  if(mode==='valves')return part.system==='engine' && /camshaft|valve train|piston|connecting rod|crankshaft|timing chains|rocker pair|timing belt(?! covers)/.test(part.name)
  if(mode==='lift')return shell.has(part.system)||visibleIn(part,'frame')
  if(mode==='suspension')return part.system==='suspension'||part.name.includes('solid axle tubes')
  if(mode==='air')return ['intake','boost'].includes(part.system)
  if(mode==='differential')return part.system==='drive'&&/^(Active M Differential|Rear (differential|final drive|drive pinion|torque splitter))/i.test(part.name)
  if(mode==='drive'&&/Front differential and output stubs/.test(part.name))return true
  if(mode==='exhaust'&&/exhaust collector/.test(part.name))return true
  if(mode==='frame')return ['frame','suspension','drive','gearbox','brakes','hybrid','battery','cables'].includes(part.system)
  return part.system===mode
}

// Fetch only the selected family's fittings, in parallel with the body archive.
function fittings(id){
  if(['gr86','gt86','grgt','gryaris','grcorolla','supra'].includes(id))
    return import('./toyotaSportDetail.js').then(m=>m.toyotaSportDetail)
  if(['camry','camry2020','camryhybrid','corolla','corollahatch'].includes(id))
    return import('./toyotaSedanDetail.js').then(m=>m.toyotaSedanDetail)
  if(['sienna','highlander','grandhighlander','4runner','bz4x'].includes(id))
    return import('./toyotaUtilityDetail.js').then(m=>m.toyotaUtilityDetail)
  if(['model3','modelx','models','cybertruck'].includes(id))
    return import('./teslaDetail.js').then(m=>m.teslaDetail)
}

// Only enclosed internals in a fully opaque car. Keep all pivots and
// transforms live for an immediate switch to the inspection modes.
const enclosed=/forged crankshaft$|^Cylinder [0-9]+ (piston and rings|connecting rod)$| (valve train, cylinder [0-9]+|camshaft and phaser)$|^K[12] .*wet clutch and piston$|^MG[12] .*(rotor and magnets|stator and windings)$|^(Front|Rear) (stator windings|traction motor rotor - |motor rotor - |eAxle (laminated stator|rotor pinion|countershaft))/

// A single hierarchy drives picking, component separation and the film camera.
// Keep original finishes by reference so a cutaway never changes stored colors.
export async function mechanicalViewer({renderer,profile,scene,camera,shadow,grid,progress,glassFade,frameCamera,handoff,signal,preview,loadLog,takeBody},
    {id,motor:createEngine,chassis,cabin,exterior,loadBody,fitBody,chapters,flow,tourTime,panels:buildPanels=createPanelMotion,tourSpans={},rearSuspensionView=false}) {
  const finishesByMaterial=new Map()
  function serviceFinish(p,base){
    if(!base.isMeshStandardMaterial||!base.vertexColors)return base
    const plastic=/shroud|air cleaner|battery,|polymer tank|hose|wiring|manifold|reservoir/i.test(p.name)
    const cast=/cylinder block|cylinder head|bellhousing|gearbox|differential|transfer unit|compressor|pump|knuckle|alternator/i.test(p.name)
    if(!cast&&!plastic)return base
    const key=base.uuid+plastic
    if(!finishesByMaterial.has(key)){
      const mat=base.clone()
      mat.metalness=plastic?0:.7
      mat.roughness=plastic?.6:.45
      finishesByMaterial.set(key,mat)
      materials.add(base)
    }
    return finishesByMaterial.get(key)
  }
  const parts=[], materials=new Set(), geometry=new Set(), hits=[], sealedCells=[]
  const skin=glassMaterial(.84,1,glassFade)
  const tires=glassMaterial(1.03,.58,glassFade)
  const hardware=glassMaterial(.78,.47,glassFade)
  const structure=glassMaterial(.52,.83,glassFade)
  const focus=Symbol('selected')
  const finishes=selectionFinishes()
  const glass=(color,opacity)=>new T.MeshPhongMaterial({color,opacity,transparent:true,
    depthWrite:false,side:T.DoubleSide,forceSinglePass:true,shininess:72,specular:0x688198})
  const lifting=glass(0x768ca2,1)
  const veil=glass(0x7994ae,.074), cast=glass(0x456b90,.028), ghost=glass(0x617994,.041)
  const fadeCutaway=wholeCarFade(veil,cast,ghost)
  // Share the powertrain cutaway between the installed and moving layouts.
  // A translucent part also lets picks pass through to the mechanism.
  function xrayFinish({system,group,name},mode,operation){
    if(mode==='all'&&operation?.key==='brake')return system==='brakes'?null:ghost
    if(shell.has(system))return system==='body'?veil:ghost
    if(group.userData.housing)return cast
    if(mode==='all'&&['cooling','wheels','frame','suspension','brakes'].includes(system))return ghost
    if(system==='engine'&&/manifold|alternator|timing chains/i.test(name))return cast
    if(system==='intake'&&mode==='engine')return cast
    if(system==='blower'&&/cooler|intake runners|throttle body/i.test(name))return cast
    return null
  }
  function part(name,system,offset,description) {
    const group=new T.Group()
    group.name=name
    const entry={key:parts.length,group,name,system,description:typeof description==='string'?description:undefined,offset:new T.Vector3(...offset),meshes:[]}
    parts.push(entry)
    scene.add(group)
    return group
  }
  async function stage(fraction,status,create) {
    progress(fraction,status)
    await new Promise(requestAnimationFrame)
    signal?.throwIfAborted()
    const result=create({part,profile,id})
    if(loadLog){await result;loadLog.mark(status+' complete')}
    return result
  }
  const body=(takeBody?takeBody():loadBody?loadBody({signal,profile}):Object.hasOwn(donors,fleetSource(id))?import('./fleetBody.js').then(m=>m.loadFleet(id,{signal,profile})):null)?.catch(error=>{
    if(signal?.aborted||error?.name==='AbortError'||typeof document==='undefined'||!exterior)throw error
    console.warn('Using fallback body for '+id,error)
  })
  // Observe early aborts while the engine and chassis are being built.
  // The original promise still propagates its error to each awaiting stage.
  body?.catch(()=>{})
  const box=new T.Box3(),center=new T.Vector3(),point=new T.Vector3(),out=new T.Vector3()
  const right=new T.Vector3(),up=new T.Vector3(),delta=new T.Vector3(),ray=new T.Raycaster()
  const top=new T.Vector3(),bottom=new T.Vector3(),leftEdge=new T.Vector3(),rightEdge=new T.Vector3()
  const filtered=[]
  let visible=filtered,installed
  function prepareFinish(p,base){
    for(const m of [base].flat()){
      if(materials.has(m))continue
      materials.add(m)
      const kind=/pearl/i.test(m.name)?'pearl':
        /leather|fabric|bolster/i.test(m.name)||(p.system==='cab'&&m.vertexColors&&m.roughness>.59)?'hide':
        p.system==='wheels'&&m.roughness>.8?'rubber':null
      if(kind)detailSurface(m,kind,profile)
    }
  }
  const detail=fittings(id)
  detail?.catch(()=>{}) // Awaited below after all of its host assemblies exist.
  const refined=!!detail||id==='gt3rs'
  const early=!!preview
  // Battery floors and glass engine covers expose the powertrain immediately.
  // Only defer the inspection setup on those cars.
  const deferMotor=early&&!models[id]?.electric&&!['chiron','divo','zr1','sto','gt3rs','grgt'].includes(id)
  if(early&&body&&renderer?.initTexture)body.then(adapted=>{
    if(!signal?.aborted)adapted?.primeTextures?.(renderer)
  }).catch(()=>{}) // The full draw can retry and report any upload failure.
  if(body&&loadLog)body.then(()=>loadLog.mark('bodyReady'),()=>{})
  let motor,ports=[]
  if(!deferMotor)motor=await stage(.12,'Building the powertrain',createEngine)
  const runningGear=await stage(deferMotor ? .12 : .33,'Assembling the chassis',ctx=>chassis({...ctx,bodyReady:body,
    collectExhaust:running=>{ports=exhaustPorts(id,running)}}))
  const idle=createIdle(ports)
  const chassisCount=parts.length
  async function completeHardware(fraction){
    const exteriorEnd=parts.length
    motor=await stage(fraction,'Building the powertrain',createEngine)
    const engineParts=parts.splice(exteriorEnd)
    const exteriorParts=parts.splice(chassisCount)
    parts.unshift(...engineParts)
    installServiceParts()
    parts.push(...exteriorParts)
    // Picking, panels and tours must see the original registry order.
    parts.forEach((p,index)=>{p.key=index})
    // Restore scene order too, including translucent and overlapping trim.
    const order=new Map(parts.map(p=>[p.group,p.key]))
    scene.children.sort((a,b)=>(order.get(a)??Infinity)-(order.get(b)??Infinity))
  }
  function installServiceParts(){
    installBrakeCircuit(id,part,parts)
    installJapanHardware(id,part,parts)
  }
  if(!deferMotor)installServiceParts()
  if(cabin)await stage(deferMotor ? .28 : .60,'Fitting the cab and cooling pack',cabin)
  const adapted=await body
  const releaseExterior=await stage(deferMotor ? .42 : .71,'Fitting the body and glass',async ctx=>{
    if(!adapted)return exterior(ctx)
    // Existing exterior builders also make seats, door cards and charge flaps.
    // Keep those interactive parts while excluding the old shell from the scene.
    if(!adapted.includesCabin)await exterior({...ctx,cabinOnly:true,part(name,system,offset){
      if(system==='body'&&!/charge door$/i.test(name))return new T.Group()
      return part(name,system,offset)
    }})
    adapted.install(part,parts)
    fitBody?.(parts,profile,part)
  })
  if(early){
    // A failed download uses the standard fully assembled fallback.
    if(adapted||!body){
      const bounds=new T.Box3()
      box.makeEmpty()
      for(const p of parts){
        p.bounds=new T.Box3().setFromObject(p.group)
        if(p.bounds.isEmpty())continue
        if(p.system==='body'||p.system==='wheels')bounds.union(p.bounds)
        box.union(p.bounds)
        visible.push(p)
        p.group.traverse(node=>{
          if(node.userData.sealedCells)node.visible=false
          if(node.isMesh)prepareFinish(p,node.material)
        })
      }
      box.getCenter(center)
      try{
        const shown=preview({showroomBounds:bounds,draw(state,orbit){
          const radius=pose(orbit.yaw,orbit.pitch,orbit.zoom,camera.aspect,state.mobile ? .98 : .90)
          frameCamera?.(camera,radius)
        }})
        if(shown)await new Promise(requestAnimationFrame)
      }catch(error){console.warn(id+' preview unavailable',error)}
    }
    if(deferMotor)await completeHardware(.73)
  }
  // Both Raptor cooling packs are built with their cabins. Wait for those anchors.
  installPerformanceService(id,part,parts)
  if(detail){
    const install=await detail
    signal?.throwIfAborted()
    install({id,parts,part,profile})
  }
  finishFleetExterior({id,parts,part,profile})
  finishFleetDrive({id,parts,part,profile})
  finishFleetCabin({id,parts,part,profile})
  finishCargo({id,parts,profile})
  progress(.9,'Preparing the X-ray view')
  // Measure the installed shell once, before doors or exploded offsets move it.
  const showroomBounds=new T.Box3()
  for(const p of parts) {
    // A preview may have measured a part before its final fittings were added.
    if(p.bounds)p.bounds.setFromObject(p.group)
    else p.bounds??=new T.Box3().setFromObject(p.group)
    if(p.system==='body'||p.system==='wheels')showroomBounds.union(p.bounds)
    p.group.traverse(mesh=>{
      if(!mesh.isMesh)return
      mesh.userData.part=p.key
      if(mesh.userData.sealedCells)sealedCells.push(mesh)
      if(refined&&!geometry.has(mesh.geometry))packCasting(mesh.geometry,early)
      geometry.add(mesh.geometry)
      if(!shell.has(p.system))mesh.material=serviceFinish(p,mesh.material)
      const base=mesh.material
      prepareFinish(p,base)
      p.meshes.push({mesh,base})
    })
  }

  const current=flow?.(scene)
  const turboLesson=id==='divo'?createDivoBoost(scene,parts):null
  const positionLayers=prepareExterior(parts,id==='modelx'||id==='models')
  const signals=operatingFlow(scene,parts)
  // The installed bounds and pick order do not change when the cameras orbit
  // or the engine turns. Keep animation visibility and the hit list live.
  installed=parts.filter(p=>!p.bounds.isEmpty())
  const installedBounds=new T.Box3(),installedMeshes=[],tourCasings=[],internals=[]
  let largest,volume=-1
  for(const p of installed){
    installedBounds.union(p.bounds)
    const {x,y,z}=p.bounds.getSize(point)
    if(x*y*z>volume){largest=p;volume=x*y*z}
    const cutaway=xrayFinish(p,'all')
    const covered=refined&&enclosed.test(p.name)
    for(const {mesh,base} of p.meshes){
      if(mesh.name.endsWith(' charge')||mesh.name==='Energy pulse')continue
      if(covered&&mesh.visible&&!mesh.userData.sealedCells)internals.push(mesh)
      installedMeshes.push({mesh,base,cutaway})
      if(id==='rs3'&&/turbocharger housings/i.test(p.name))tourCasings.push(mesh)
    }
  }
  // Any box entirely inside the largest installed box can never project
  // beyond it. This shortens just the camera fit, never rendering or picking.
  const outline=installed.filter(p=>p===largest||!largest.bounds.containsBox(p.bounds))
  function installedLayout(xray){
    visible=installed
    for(const {group} of parts)group.visible=true
    for(const {group} of installed)group.position.set(0,0,0)
    for(const mesh of tourCasings)mesh.renderOrder=0
    for(const {mesh,base,cutaway} of installedMeshes){
      mesh.material=xray&&cutaway?cutaway:base
      if(mesh.visible&&!(xray&&cutaway))hits.push(mesh)
    }
    box.copy(installedBounds).getCenter(center)
  }
  // Paint is opaque, while the tour's glass shader sits behind the active
  // mechanism. Ease the actual finishes out before bringing up the glass
  // rims. Copies share textures and never mutate the original materials.
  const fading=new Map()
  let painted=false, glassTour=false, tourGlass, rs3BoostContext=0, rs3HousingOpacity=1
  const boostFinishes=new Map(),ductFinishes=new Map(),inspectionFinishes=new Map()
  const cabinFinishes=new Map()
  function boostFinish(base,opacity,cache=boostFinishes){
    if(opacity>=.999)return base
    if(Array.isArray(base))return base.map(m=>boostFinish(m,opacity,cache))
    let mat=cache.get(base)
    if(!mat){mat=base.clone();mat.transparent=true;mat.depthWrite=false;mat.forceSinglePass=true;cache.set(base,mat)}
    mat.opacity=base.opacity*opacity
    return mat
  }
  function softened(base,opacity) {
    if(Array.isArray(base))return base.map(m=>softened(m,opacity))
    let finish=fading.get(base)
    if(!finish) {
      finish=base.clone()
      if(base.color)finish.color=base.color
      finish.transparent=true
      finish.forceSinglePass=true
      fading.set(base,finish)
    }
    finish.opacity=base.opacity*opacity
    return finish
  }
  // Heavy panels and narrow links need different weights at the same setting.
  function surroundingGlass({system,group}){
    if(system==='body')return skin
    if(system==='wheels')return tires
    if(system==='cab'||system==='frame'||group.userData.housing)return structure
    return hardware
  }
  // In Interior the roof trim and the near door would otherwise conceal
  // the seats. Fade each cover independently. A full explosion, selection
  // or a move to the opposite side restores the original surface.
  function cabinOpacity(cover,yaw,amount){
    const side=cover==='left'?1:-1
    const facing=cover==='roof'?1:T.MathUtils.smoothstep(side*Math.sin(yaw*rad),-.09,.27)
    return 1-.987*facing*(1-T.MathUtils.smoothstep(amount,.12,.67))
  }
  // Mode membership is fixed after assembly. Brake focus, trim fades,
  // hit testing and context still depend on the current frame.
  const membership=new Uint8Array(parts.length)
  let lastMode=null
  function layout(mode,amount,{yaw=0,xray=false,selected,highlight=false,inCar=false,context=false,frameBody=false,keepFrame=false,focusBrake=false,spread=false,operation,hideSealedCells=false,opaque=false}) {
    panels.restore()
    positionLayers(spread?amount:0)
    visible=filtered
    visible.length=hits.length=0
    // Keep the module groups in the camera fit and reset on every layout,
    // including a direct switch from the exterior to a tour or cutaway.
    for(const mesh of sealedCells)mesh.visible=!hideSealedCells
    // Keep the part groups registered for selection and the system list.
    // Restore mesh visibility even when switching directly to a film shot.
    for(const mesh of internals)mesh.visible=!opaque
    box.makeEmpty()
    const mix=painted && glassTour && handoff?.active && (inCar||handoff.filmWeight>0) ? handoff.filmWeight : null
    if(mode==='all'&&!amount&&!inCar&&!context&&!highlight&&!selected&&!operation&&mix===null){
      installedLayout(xray)
      return
    }
    if(mode!==lastMode){
      for(const p of parts)membership[p.key]=visibleIn(p,mode)
      lastMode=mode
    }
    // Hand off at low but visible paint opacity. Both sides must retain the
    // silhouette, including when the switch falls between display frames.
    const opacity=mix===null || mix>=.82 ? 0 : .045+.955*(1-T.MathUtils.smoothstep(mix,0,.82))**2
    if(mix!==null && !inCar)glassFade.set(tourGlass)
    for(const p of parts) {
      const {group,system,meshes}=p
      const bounds=(spread&&p.spreadBounds)||p.bounds
      // Keep the far caliper and rotor in X-ray during the guided detail
      // shot. The free camera and exploded view still show all four brakes.
      const match=!!membership[p.key]&&(!focusBrake||frontLeft.test(p.name))
      const surrounding=context && (!match || (mode==='all' && selected && p.key!==selected.key))
      group.visible=inCar||context||match||(highlight&&landmarks.has(system))
      if(!group.visible||bounds.isEmpty())continue
      // Keep the case translucent and the running gear distinct from the cab.
      let override=null
      if(inCar && mode==='all' && id==='4runner' && /^(Boxed ladder frame rails|Frame crossmembers)$/.test(p.name)) {
        // The first and last shots explicitly trace the two frame rails.
        override=null
      } else if(inCar && (!match || shell.has(system) || (mode==='all' && landmarks.has(system)))) {
        override=surroundingGlass(p)
      } else if(inCar && system==='intake' && (mode==='intake'||mode==='air')) {
        // Air ducts are covers in engine shots but the subject here.
        override=null
      } else if(highlight) {
        override=match ? (selected&&p.key!==selected.key ? cast : focus) : system==='body'?veil:ghost
      } else if(mode==='lift'&&shell.has(system)) {
        lifting.opacity=.044+.956*(1-T.MathUtils.smoothstep(amount,0,.46))
        override=lifting
      } else if(p.key===selected?.key)override=focus
      else if(xray)override=xrayFinish(p,mode,operation)
      // Decide what can be picked before applying the surrounding finish.
      // Glass must never change which parts the X-ray lets us reach.
      // Keep installed internals accessible through the cover. Bring
      // the case back as a selectable part once the stack separates.
      const inspect=!inCar && !override && match && group.userData.housing && (
        mode===group.userData.inspection || (mode==='drum' && /brake drum$/i.test(p.name)) ||
        ((mode==='hybrid'||mode==='gearbox') && (system==='hybrid'||system==='gearbox')) ||
        ((mode==='battery'||mode==='pack') && system==='battery' &&
          (group.userData.inspection || /cover|lid|^High-voltage battery enclosure$/i.test(p.name))))
      const cover=group.userData.cabinCover
      const trimAlpha=cover&&mode==='cab'&&!override?cabinOpacity(cover,yaw,amount):1
      if(trimAlpha<1&&!cabinFinishes.has(cover))cabinFinishes.set(cover,new Map())
      const pickable=trimAlpha>.35 && (!inspect||amount>.18) && !inCar && match && (highlight || !override || override===focus)
      if(surrounding)override=surroundingGlass(p)
      if(inCar && (override===cast || override===ghost))override=structure
      const fade=mix!==null && (shell.has(system)||landmarks.has(system)) && (!inCar || override?.isShaderMaterial)
      if(fade&&!inCar)override=surroundingGlass(p)
      for(const {mesh,base} of meshes) {
        // The charge animation controls its own color, opacity and visibility.
        if(mesh.name.endsWith(' charge') || mesh.name==='Energy pulse') {
          if(highlight || surrounding || (inCar && !match))mesh.visible=false
          continue
        }
        // RS3 has one turbo. Its cast compressor and turbine shells should remain
        // recognizable while the shaft and blades turn inside them. The charge
        // path fades up as the narration moves from turbine to intercooler.
        const rs3Boost=inCar&&id==='rs3'&&mode==='boost'&&system==='boost'
        const casing=rs3Boost&&/turbocharger housings/i.test(p.name)
        const duct=rs3Boost&&/cooler|pipe|inlet/i.test(p.name)
        if(id==='rs3'&&/turbocharger housings/i.test(p.name))mesh.renderOrder=casing?12:0
        mesh.material=casing?boostFinish(base,rs3HousingOpacity):duct?boostFinish(base,.12+.88*rs3BoostContext,ductFinishes):fade && opacity>0 ? (opacity===1?base:softened(base,opacity)) : override===focus ? finishes.get(base) : override||base
        if(inspect){
          const lid=system==='battery'
          mesh.material=boostFinish(base,.045+(lid?.28:.77)*T.MathUtils.smoothstep(amount,.04,.82),inspectionFinishes)
        }
        if(trimAlpha<1)mesh.material=boostFinish(base,trimAlpha,cabinFinishes.get(cover))
        if(operation&&mesh.material===base)mesh.material=signals.accent(base,operation,p)
        if(pickable && mesh.visible)hits.push(mesh)
      }
      if(context && !match){
        group.position.set(0,0,0)
        // A showroom pick changes materials and hit targets, not the bounds
        // used to fit the vehicle. Keep the whole installed car in the fit.
        if(keepFrame || (frameBody && (system==='body'||system==='wheels'))){
          visible.push(p)
          box.union(bounds)
        }
        continue
      }
      if(mode==='lift')group.position.set(0,shell.has(system)?2.2*amount:0,0)
      else if(spread && p.spread)placeExterior(p,amount)
      else if(amount && mode==='all' && panels.separate)panels.separate(group,system,p.offset,amount)
      else group.position.copy(p.offset).multiplyScalar(amount)
      visible.push(p)
      box.expandByPoint(point.copy(bounds.min).add(group.position))
      box.expandByPoint(point.copy(bounds.max).add(group.position))
    }
    box.getCenter(center)
  }

  // A raised door changes both the silhouette and the camera target. Fit
  // its transformed bounds without changing the original inspection bounds.
  function posedBounds(values){
    panels.set(values)
    box.makeEmpty()
    for(const p of visible){
      p.posed??=new T.Box3()
      p.posed.copy(p.bounds)
      if(p.group.quaternion.w!==1)p.posed.applyMatrix4(p.group.matrix)
      else p.posed.translate(p.group.position) // Sliding doors stay parallel to the body.
      panels.expandBounds?.(p,p.posed)
      box.union(p.posed)
    }
    box.getCenter(center)
  }
  // Each support direction combines depth with one signed screen edge.
  // This is the same perspective fit at every yaw, aspect and separation.
  function pose(yaw,pitch,zoom,aspect,fill=.9,posed=false,spread=false) {
    yaw*=rad
    pitch=T.MathUtils.clamp(pitch,-86,86)*rad
    out.set(-Math.cos(yaw)*Math.cos(pitch),Math.sin(pitch),Math.sin(yaw)*Math.cos(pitch))
    right.crossVectors(camera.up,out).normalize()
    up.crossVectors(out,right)
    let radius=.15
    const scale=fill*Math.tan(camera.fov*.5*rad)
    top.copy(out).addScaledVector(up,1/scale)
    bottom.copy(out).addScaledVector(up,-1/scale)
    rightEdge.copy(out).addScaledVector(right,1/(aspect*scale))
    leftEdge.copy(out).addScaledVector(right,-1/(aspect*scale))
    const fit=!posed&&visible===installed?outline:visible
    for(const p of fit) {
      const {min,max}=posed?p.posed:(spread&&p.spreadBounds)||p.bounds
      if(posed)delta.copy(center).negate()
      else delta.copy(p.group.position).sub(center)
      radius=Math.max(radius,support(top,min,max,delta),support(bottom,min,max,delta),
        support(leftEdge,min,max,delta),support(rightEdge,min,max,delta))
    }
    camera.aspect=aspect
    camera.position.copy(center).addScaledVector(out,radius)
    camera.lookAt(center)
    camera.zoom=zoom
    camera.near=.005*radius
    camera.far=4*radius
    camera.updateProjectionMatrix()
    return radius
  }
  const powerMounts=parts.filter(p=>power.has(p.system)||p.system==='gearbox')
  let heave=0
  function idlePose(seconds,activity,showExhaust){
    heave=idle.update(scene,seconds,activity,showExhaust)
    if(heave)for(const {group} of powerMounts)group.position.y+=heave
  }
  function animate(t,spread,phase,combustion,parked=false,operation,age,previous) {
    const wheelTime=parked||operation?.stationary?0:t
    if(!previous||previous.time!==t||previous.combustion!==combustion)
      motor(id==='ioniq5n'?wheelTime:t,spread,phase,combustion,operation,age)
    if(!previous||!parked&&previous.time!==t)runningGear?.(wheelTime,spread,phase,operation)
  }
  // The full car's pick list, finishes, hinges and fit boxes do not depend
  // on the camera. Remember only the last uninterrupted exterior pose.
  // Door controls edit their values in place, so snapshot each hinge.
  let exteriorPose
  function draw(state,orbit) {
    const {mode,amount,selected,xray,highlight,context,engineTime=0,thumbnail,mobile}=state
    fadeCutaway(state)
    turboLesson?.show(null)
    painted=mode==='all' && !xray && !highlight && !context && !selected
    const parked=(!xray&&!state.vision&&(painted||mode==='exhaust'))||(id==='ioniq5n'&&mode==='charging')
    const operation=thumbnail?null:state.operation
    const doors=panels.set && painted && !amount && !state.vision && state.doors
    const fullCar=mode==='all'&&!highlight&&!context&&!selected&&!operation&&!state.film&&
      !state.vision&&!state.compute&&!state.knoll&&!handoff?.active
    const cacheable=fullCar&&!thumbnail&&!state.transition&&!state.doorMoves
    const hideSealedCells=fullCar&&!xray&&!amount
    const opaque=hideSealedCells&&!state.transparency&&!state.transition&&!state.doors?.hood&&!state.doors?.hatch
    const reuse=cacheable&&exteriorPose&&exteriorPose.amount===amount&&exteriorPose.xray===xray&&
      exteriorPose.opaque===opaque&&!!doors===!!exteriorPose.doors&&
      (!doors||panels.keys?.every(k=>doors[k]===exteriorPose.doors[k]))
    const t=state.activity?.drive?.time??engineTime,combustion=operation?.combustion??state.activity?.combustion
    // An orbit changes only the camera when the entire installed pose is
    // reusable and neither the engine clock nor the idle mounts have moved.
    const stationary=!!(reuse&&hideSealedCells&&parked&&!heave&&!state.activity&&
      exteriorPose.time===t&&exteriorPose.combustion===combustion)
    animate(t,amount,operation?.phase,combustion,parked,operation,undefined,reuse&&exteriorPose)
    const trace=!amount&&!thumbnail&&!highlight&&!selected
    const flowMode=operation?mode==='all'?operation.phase:null:(mode==='pack'||mode==='all'&&xray)?'pack':null
    current?.show(trace?flowMode:null,operation?.time??engineTime)
    const keepFrame=state.keepFrame && !thumbnail
    const frameBody=!keepFrame && mobile && context && mode==='drive' && !thumbnail
    // The AI board belongs to the survey overlay. During that cutaway
    // everything in this model, including the battery, is context.
    const spread=mode==='all'&&amount>0&&!state.film&&!state.vision&&!state.compute
    if(!reuse){
      layout(state.compute?'computer':mode,amount,
        {yaw:orbit.yaw,xray,selected,highlight,context,frameBody,keepFrame,spread,inCar:state.vision&&xray,operation,hideSealedCells,opaque})
      signals.show(operation,mode,!trace)
      if(doors)posedBounds(doors)
      exteriorPose=cacheable?{amount,xray,opaque,doors:doors&&{...doors}}:null
    }else if(heave){
      // The previous frame's engine vibration must not affect camera fit
      // or accumulate on the next frame when layout is skipped.
      for(const {group} of powerMounts)group.position.y=0
    }
    if(xray||highlight||context)shadow.visible=false
    if(exteriorPose){
      exteriorPose.time=t
      exteriorPose.combustion=combustion
    }
    const fill=thumbnail ? .965 : frameBody || (mobile && (mode==='all'||keepFrame) && !state.vision) ? .98 : .90
    // A steeper three-quarter view gives the shaft and rear axle room on phones.
    const angle=frameBody && camera.aspect<1.5
    const pitch=spread?explodedPitch(orbit.pitch,amount):orbit.pitch
    const radius=pose(orbit.yaw-(angle?8:0),pitch+(angle?14:0),orbit.zoom,camera.aspect,fill,!!doors,spread)
    frameCamera?.(camera,radius)
    const live=(xray||parked)&&!amount&&!state.transition&&!thumbnail&&!state.reducedMotion?.matches
    idlePose(engineTime,live?state.activity:null,mode==='all'||mode==='exhaust')
    return stationary&&!heave
  }
  const size=resolution(profile)
  const annotate=createMechanicalAnnotations(parts,rearSuspensionView,id)
  const panels=buildPanels(parts,id,chapters)
  prepareClearance(parts,id,panels.separate)
  for(const p of parts){
    const path=p.spread
    const offset=path?path.to.clone():p.offset.clone()
    if(path?.fan)offset.add(path.fan)
    if(id.startsWith('bronco')&&p.name==='Body shell')offset.y=Math.max(offset.y,1.6)
    p.group.userData.explodeOffset=offset

  }
  const cutaway=createCutaways(parts)
  const electricDrive=chapters.includes('battery')
  const plaid=id==='modelx'||id==='models'
  let dissolve
  // Frame only the narrated assembly. The rest of the car remains at its
  // installed coordinates. Bounds are static, even while the hardware turns.
  const mounts=new Map()
  function mount(mode) {
    if(mounts.has(mode))return mounts.get(mode)
    const span=tourSpans[mode]??{engine:1.35,valves:.98,boost:1.16,blower:1.14,air:1.47,
      intake:1.28,gearbox:1.18,differential:.87,hybrid:1.05,
      pack:id==='x6'?1:2.65,suspension:1.82,drive:3.18,exhaust:3.26,brakes:1.04,
      regen:3.12,series:2.65,combined:3.1,direct:2.5,ev:3.1}[mode]
    if(!span)return
    const bounds=new T.Box3()
    for(const p of parts) {
      if(!visibleIn(p,mode))continue
      if(mode==='engine'&&p.system!=='engine')continue
      if(mode==='hybrid'&&(p.system!=='hybrid'||/cables/i.test(p.name)))continue
      if(mode==='pack'&&p.system!=='battery')continue
      // Keep the separate auxiliary battery out of the rear inlet's framing.
      if(id==='ioniq5n'&&mode==='charging'&&/^Low-voltage battery/.test(p.name))continue
      if(mode==='suspension' && (p.bounds.getCenter(point).x>0)!==rearSuspensionView)continue
      if(mode==='brakes'&&!frontLeft.test(p.name))continue
      if(mode==='boost'&&/cooler|pipe|inlet/i.test(p.name))continue
      bounds.union(p.bounds)
    }
    if(bounds.isEmpty())return
    const shot={target:bounds.getCenter(new T.Vector3()),span}
    if(mode==='brakes')shot.span=1.04
    // Rear transaxles share the gearbox category with a clutch at the
    // engine. Framing their combined bounds aims into the empty tunnel.
    if(mode==='gearbox'&&!electricDrive){
      const rear=parts.find(p=>p.system==='gearbox'&&/rear .*?(transaxle|gearbox)/i.test(p.name))
      if(rear)rear.bounds.getCenter(shot.target)
    }
    if(mode==='gearbox'&&electricDrive){
      const gear=parts.find(p=>/^front reduction gear/i.test(p.name))
      if(gear){
        shot.target=gear.bounds.getCenter(new T.Vector3())
        shot.span=.94
        shot.circuit={target:bounds.getCenter(new T.Vector3()),span}
      }
    }
    if(id==='rs3'&&mode==='boost'){
      const circuit=new T.Box3()
      for(const p of parts)if(p.system==='boost')circuit.union(p.bounds)
      shot.span=.48
      shot.circuit={target:circuit.getCenter(new T.Vector3()),span:Math.max(1.35,circuit.getSize(new T.Vector3()).length()*1.04)}
    }
    if((id==='sonatahybrid'||id==='camryhybrid')&&mode==='pack'){
      const circuit=new T.Box3()
      for(const p of parts)if(visibleIn(p,'pack'))circuit.union(p.bounds)
      shot.circuit={target:circuit.getCenter(new T.Vector3()),span:circuit.getSize(new T.Vector3()).length()*1.06}
    }
    mounts.set(mode,shot)
    return shot
  }
  // Reuse the narrated camera mount for installed systems. For a direct
  // pick or an exploded system, follow a real member as it moves apart.
  const anchors=new Map(),cursor=new T.Vector3()
  function inspectionTarget({mode,amount,selected,operation}){
    const step=operation?.step
    const match={Inverter:/inverter/i,Motor:/motor rotor|rotor shaft/i,Pedal:/pedal/i,
      Hydraulics:/cylinder|hydraulic/i,'ABS valves':/modulator|valve/i}[step]
    if(!selected&&!amount&&!match){
      const shot=mount(mode)
      if(shot)return mode==='boost'?{target:shot.target,span:Math.min(.5,shot.span)}:shot
    }
    const key=match?mode+step:mode
    if(!selected&&!anchors.has(key)){
      const members=parts.filter(p=>!p.bounds.isEmpty()&&visibleIn(p,mode))
      const preferred=match?members.filter(p=>match.test(p.name)):mode==='boost'?members.filter(p=>/turbo|turbine|compressor/i.test(p.name)):[]
      const choices=preferred.length?preferred:members
      const size=p=>p.bounds.getSize(cursor).lengthSq()
      anchors.set(key,choices.reduce((best,p)=>!best||size(p)>size(best)?p:best,null))
    }
    const p=selected?parts[selected.key]:anchors.get(key)
    if(!p)return
    const span=T.MathUtils.clamp(p.bounds.getSize(cursor).length()*1.35,.44,3)
    const target=p.bounds.getCenter(cursor).add(p.group.position)
    return {target,span}
  }
  const rail=createTourCamera(chapters,rearSuspensionView,(mode,elapsed)=>{
    const shot=mount(mode)
    if(shot&&plaid&&mode==='brakes'){
      // Start at wheel scale, then push in as the narration switches to
      // friction braking. Leave room for the whole disc on portrait phones.
      return {target:shot.target,span:T.MathUtils.lerp(.76,.60,T.MathUtils.smootherstep(elapsed,2,5.5))}
    }
    if(!shot?.circuit)return shot
    // Start at the component, then trace the connected assembly.
    const amount=mode==='pack'?T.MathUtils.smootherstep(elapsed,4.1,6.6):
      mode==='boost'?T.MathUtils.smootherstep(elapsed,4.2,6.5):T.MathUtils.smootherstep(elapsed,5.2,8.6)
    return {target:shot.target.clone().lerp(shot.circuit.target,amount),
      span:T.MathUtils.lerp(shot.span,shot.circuit.span,amount)}
  },id)
  function renderFilm(time,orbit,dt,markers,labels,follow=true,transparency,activity) {
    exteriorPose=null
    signals.show(null)
    fadeCutaway({film:true})
    const {clientWidth:w,clientHeight:h}=renderer.domElement
    const ratio=size(w,h,dt,true)
    if(renderer.domElement.width!==Math.floor(w*ratio)||renderer.domElement.height!==Math.floor(h*ratio))
      renderer.setDrawingBufferSize(w,h,ratio)
    time=T.MathUtils.clamp(time,0,90)
    const index=Math.min(chapters.length-1,Math.floor(time/10))
    const chapter=chapters[index],elapsed=time-index*10
    // A paused seek needs the same piston pose, even when the sound and
    // vapor layers are off. The paint override changes only the finish.
    const combustion=activity?.combustion??vehicleActivity(id,{film:true,time,chapters}).combustion
    const reveal=transparency===undefined?mechanicalReveal(time,id):Number(transparency>0)
    const open=transparency!==0
    const doors=panels.at?.(time)
    glassTour=reveal>0
    tourGlass=transparency??defaultTransparency
    const [yaw,pitch]=rail.angles(time)
    if(!handoff)grid.visible=shadow.visible=false
    else if(grid.visible)grid.material.uniforms.pixelRatio.value=ratio
    if(!handoff?.active && shadow.material){
      shadow.visible=reveal<1
      shadow.material.opacity=1-reveal
    }
    renderer.setViewport(0,0,w,h)
    let framed=false
    function render(i,glass) {
      const mode=glass?chapters[i]:'all', age=time-i*10
      rs3BoostContext=id==='rs3'&&mode==='boost'?T.MathUtils.smootherstep(age,4.2,6.5):0
      rs3HousingOpacity=1-.43*T.MathUtils.smootherstep(age,2.2,3.7)
      const lift=mode==='lift'?1.15/2.2*(T.MathUtils.smootherstep(age,.65,3.6)-T.MathUtils.smootherstep(age,6.4,9.35)):0
      // The camera survey starts with stationary wheels at phase zero.
      // Coast to that exact pose over the final two seconds.
      // Park the Plaid while the doors move, with continuous wheel phase
      // at the entrance, exit and handoff to the camera demonstration.
      const spin=plaid?T.MathUtils.clamp(time,10,80)-80:electricDrive?(time<88?time-89:-((90-time)**2)/4):time
      // Exterior shots are stationary. The cutaway still demonstrates the
      // driven wheels, axle shafts and brakes at the authored lesson speed.
      animate(tourTime?.(mode,age)??spin,0,mode,combustion,mode==='all',undefined,age)
      current?.show(mode,time)
      layout(mode,lift,glass ? {xray:true,inCar:true,focusBrake:follow&&plaid&&mode==='brakes'} : {})
      if(doors)posedBounds(doors)
      if(!framed){
        const fill=.9*(open&&!doors?panels.framing(time):1)
        const radius=pose(yaw+orbit.yaw,pitch+orbit.pitch,orbit.zoom,w/h,fill,!!doors)
        if(glassTour && follow)rail.focus(camera,time)
        frameCamera?.(camera,radius)
        framed=true
      }
      try{
        if(open&&!doors)panels.apply(time)
        if(glass)cutaway(mode,age)
        turboLesson?.show(mode,age)
        idlePose(time,activity,true)
        renderer.render(scene.parent,camera)
      }finally{
        if(open||doors)panels.restore()
      }
    }
    // Dissolve the two finishes at the *same* time and pose. Everywhere
    // outside these short windows the tour stays a single render pass.
    const edge=Math.min(elapsed,10-elapsed)
    const neighbor=index+(elapsed<5?-1:1)
    const mix=reveal<1?1-reveal:chapters[neighbor] ? .5*(1-T.MathUtils.smoothstep(edge,0,.65)):0
    try{
      if(glassTour && mix>0 && renderer.copyFramebufferToTexture){
        dissolve??=createDissolve(renderer,scene,true)
        render(reveal<1?index:neighbor,reveal===1)
        dissolve.capture(mix)
      }
      render(index,glassTour)
    }finally{
      dissolve?.clear()
    }
    if(markers&&!markers.hidden){
      // Follow the two narration lines, then clear the callouts as the
      // panels close for the camera survey.
      const doorLabel=id==='modelx'&&time>=80 ? (time<85?'wings':doors.hatch?'doorLayout':'frontDoors')
        : id==='models'&&time>=80?'liftback'
        : doors && (doors.wings?'wings':doors.front?'frontDoors':null)
      const view=doorLabel||(!open?'exterior':!glassTour?null:rs3BoostContext>.8?'boostCircuit':chapter)
      const opacity=chapters[neighbor]||doorLabel?T.MathUtils.smoothstep(edge,0,.7):1
      if(markers.style)markers.style.opacity=String(doorLabel?opacity:open?reveal*opacity:1)
      const second=turboLesson&&view==='boost'&&elapsed>=secondPairAt
      annotate(markers,second?'secondaryBoost':view,camera,w,h)
    }
  }
  return {
    showroomBounds,idle,renderInstalled:adapted?.renderInstalled,
    panelPose:panels.at??panels.timeline,
    assemblies:parts,draw,renderFilm,chapters,inspectionTarget,driverEye:driverSeat(id,parts),visionCamera:camera,doorKeys:panels.keys,hatchLabel:panels.hatchLabel,
    pick(x,y) {
      ray.setFromCamera({x,y},camera)
      const hit=ray.intersectObjects(hits,false)[0]
      if(!hit)return null
      const {key,name,description}=parts[hit.object.userData.part]
      return {key,name,description,system:parts[key].system}
    },
    dispose(){
      idle.dispose()
      adapted?.dispose()
      if(typeof releaseExterior==='function')releaseExterior()
      dissolve?.dispose()
      current?.dispose()
      turboLesson?.dispose()
      signals.dispose()
      for(const p of parts)for(const {mesh} of p.meshes)if(mesh.isInstancedMesh)mesh.dispose()
      finishes.dispose()
      for(const cache of cabinFinishes.values())for(const mat of cache.values())mat.dispose()
      for(const g of geometry)g.dispose()
      for(const m of [...materials,...fading.values(),...boostFinishes.values(),...ductFinishes.values(),...inspectionFinishes.values(),veil,cast,ghost,lifting,skin,tires,hardware,structure])m.dispose()
      scene.clear()
    }
  }
}
