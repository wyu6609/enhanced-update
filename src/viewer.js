import {renderStationary} from './model/renderStationary.js'
import {beginKnoll} from './knollView.js'
import {markComponent} from './componentFocus.js'
import {fitStage} from './showroomFit.js'
import {createShowroomStage} from './showroomStage.js'
import {disposeTree} from './model/renderResources.js'
import {createParkedRoad} from './animation/teslaRoad.js'
import {frameDriver} from './driverView.js'
import {driverSeat} from './driverSeats.js'
import {createSavingsScene} from './animation/teslaSavings.js'
import {visionTime,savingsStart} from './animation/teslaSequence.js'
import {bodyFinish,savedPaint} from './paint.js'
import * as T from 'three'
import {deviceProfile, resolution, graphicsSettings, renderStats} from './renderQuality.js'
import {createStillFilter} from './stillFilter.js'
import {studioMap, groundShadow, studioGrid} from './lights.js'
import {createVehicleLights,drivingMode} from './vehicleLights.js'
import {createGlassFade,showroomFinish} from './animation/transparency.js'
import {createViewTransition} from './animation/viewTransition.js'
import {loaders} from './vehicleLoaders.js'

const tick=()=>new Promise(requestAnimationFrame)
async function build(steps, stepProgress) {
  let last=performance.now()
  for (;;) {
    const step=steps.next()
    if(step.done)return step.value
    stepProgress?.(step.value)
    if(performance.now()-last>12) {
      await tick()
      last=performance.now()
    }
  }
}

export function createViewer(canvas,quality,invalidate) {
  const renderer=new T.WebGLRenderer({
    canvas,alpha:true,antialias:deviceProfile(quality).antialias,
    powerPreference:'high-performance'
  })
  const profile=deviceProfile(quality,renderer.capabilities.maxTextureSize)
  renderer.toneMapping=T.NeutralToneMapping
  renderer.toneMappingExposure=.93
  const studio=studioMap(profile.stillDpr?256:512)
  const pmrem=new T.PMREMGenerator(renderer)
  const map=pmrem.fromEquirectangular(studio)
  studio.dispose()
  pmrem.dispose()
  const grid=studioGrid(profile.ceiling)
  const shadow=groundShadow()
  shadow.position.y=-.004
  const key=new T.DirectionalLight(0xfffcf8,.89)
  key.position.set(-4,4.2,9)
  const rim=new T.DirectionalLight(0xf7f9ff,.82)
  rim.position.set(4,4.55,-9)
  const scene=new T.Scene()
  scene.environment=map.texture
  scene.environmentIntensity=.81
  const sky=new T.HemisphereLight(0xf4f6ff,0xd5d1cb,.51)
  scene.add(shadow,grid,key,rim,sky)
  const camera=new T.PerspectiveCamera(18)
  camera.layers.enable(1)
  const showroom=createShowroomStage({world:scene,renderer,shadow,grid,camera,key,rim,sky})
  const size=resolution(profile,true)
  const stats=graphicsSettings().stats?renderStats(canvas,renderer,profile.tier):null
  let stillFilter,settled=false,cachedMist
  const slots=new Map()
  const glassFade=createGlassFade()
  const handoff=createViewTransition()
  const constrained=profile.tier==='Low'||profile.recommended==='Low'
  // A tour and an exploded view share a slot. Keep only the most recently
  // viewed vehicles resident, releasing GPU buffers before building another.
  // A high-DPI phone can render at High quality without having room for
  // two fully decoded interiors, textures and their GPU buffers at once.
  const capacity=constrained||profile.mobile?1:3
  let active,parked,savings
  const inside=new T.PerspectiveCamera()
  inside.layers.enable(1)

  let flat
  function endKnoll(){
    flat?.dispose()
    flat=null
  }
  function release(job) {
    if(active===job)endKnoll()
    slots.delete(job.id)
    if(active===job)active=null
    job.group.removeFromParent()
    job.vision?.dispose()
    job.parkedCabin?.dispose()
    job.lights?.dispose()
    if(job.car)job.car.dispose()
    // A failed build can share textures with a detached, cached vehicle.
    else disposeTree(job.group,scene,...Array.from(slots.values(),slot=>slot.group))
    renderer.renderLists.dispose()
  }

  function acquire(id,report,prepared,signal,options) {
    // A vehicle is assembled only when selected. Reuse it on later visits.
    const found=slots.get(id)
    if(found) {
      slots.delete(id)
      slots.set(id,found)
      if(report) {if(!found.car)found.report=report; report(found.fraction)}
      return found.done
    }
    // useStudio serializes loads, so the oldest slot is fully constructed.
    if(slots.size>=capacity)release(slots.values().next().value)
    const job={id,fraction:0,report}
    slots.set(id,job)
    function progress(value,stage,transfer) {
      job.fraction=Math.max(job.fraction,value)
      job.report?.(job.fraction,stage,transfer)
    }
    const group=new T.Group()
    group.visible=false
    scene.add(group)
    job.group=group
    job.done=(async()=>{
      try {
        const mod=await (options.module??loaders[id]())
        options.log?.mark('moduleReady')
        signal?.throwIfAborted()
        progress(.06,'Preparing components')
        shadow.scale.set(1,1,1)
        // The two largest compressed panel sets stream before assembly. Give
        // the download its own range without regressing as builders report.
        const weight=id==='rav4' ? .53 : id==='modelx' ? .34 : 0
        const expected=typeof __PANEL_SIZES__==='undefined'?0:__PANEL_SIZES__[id]
        const download=(bytes,size)=>{
          const total=size||expected
          progress(.06+weight*(total?Math.min(1,bytes/total):0),'Downloading model',{bytes,total})
        }
        const assemble=(fraction,stage)=>progress(weight+fraction*(1-weight),stage)
        // The temporary draw handle shares this slot and renderer. It cannot
        // publish a cache hit, enable selection, or replace the active vehicle.
        const preview=options.preview&&((car)=>{
          const partial={id,group,car,stageFit:fitStage(car.showroomBounds)}
          bodyFinish(group,id).apply(savedPaint(id))
          return options.preview(state=>{
            if(signal.aborted||job.car)return
            group.visible=true
            try{draw(state,0,partial)}finally{group.visible=false}
          })
        })
        job.car=await mod.loadCar({preview,takeBody:options.takeBody,loadLog:options.log,renderer,profile,shadow,grid,glassFade,environment:map.texture,scene:group,camera,build,progress:assemble,prepared,download,signal,
          frameCamera:handoff.frameCamera,handoff})
        // Builders own intermediate resources. Let them finish, then use
        // the normal disposal path if a newer selection superseded this one.
        signal?.throwIfAborted()
        job.stageFit=fitStage(job.car.showroomBounds)
        job.createVision=mod.createTeslaVision
        job.createParkedCabin=mod.createParkedCabin
        job.finish=bodyFinish(group,id)
        job.finish.apply(savedPaint(id))
        progress(.97,'Rendering vehicle')
        job.report=null
        return job
      }catch(e) {
        // An interrupted preview may have primed GPU textures before the
        // full car exists. Close its archive and release the partial tree.
        if(!job.car)options.discardBody?.()
        release(job)
        throw e
      }
    })()
    return job.done
  }

  return {
    profile,endKnoll,
    knollControls:()=>flat,
    settled:()=>settled,
    animateExhaust(state){
      if(!cachedMist||!state.activity?.engineGain)return false
      const {idle}=active.car
      idle.update(active.group,state.engineTime,state.activity)
      if(idle.mist!==cachedMist)return false
      stats?.begin()
      try{stillFilter.exhaust(camera,cachedMist)}
      finally{stats?.end()}
      return true
    },
    ready(vehicle){return !!slots.get(vehicle)?.presented},
    // Called after outstanding loads settle, including on context loss.
    dispose(){
      stats?.dispose()
      stillFilter?.dispose()
      for(const job of slots.values())release(job)
      parked?.dispose()
      savings?.dispose()
      showroom.dispose()
      disposeTree(scene)
      map.dispose()
      renderer.dispose()
    },
    async load(vehicle,report,prepared,signal,options={}) {
      signal?.throwIfAborted()
      endKnoll()
      handoff.reset()
      // Three updates world matrices even on invisible subtrees. Keep the
      // warm GPU resources in their slot, outside the active render tree.
      if(active && active!==slots.get(vehicle))active.group.removeFromParent()
      active=await acquire(vehicle,report,prepared,signal,options)
      if(active.group.parent!==scene)scene.add(active.group)
      active.group.visible=true
      if(!active.presented)await tick()
      signal?.throwIfAborted()
      active.eye=active.car.driverEye??driverSeat(vehicle)
      return {panelPose:active.car.panelPose,chapters:active.car.chapters,
        hasDriver:!!active.eye,keys:active.car.doorKeys??[],hatchLabel:active.car.hatchLabel??'Liftgate'}
    },
    draw(state,dt=0) {
      if(!stats)return draw(state,dt)
      stats.begin()
      try{return draw(state,dt)}
      finally{stats.end()}
    },
    repaint(rgb){active?.finish?.apply(rgb)},
    pick(x,y,language){return active.car.pick(x,y,language)},
  }

  function draw(state,dt=0,view=active) {
      const active=view
      settled=false
      cachedMist=null
      const w=state.viewport?.width??canvas.clientWidth,h=state.viewport?.height??canvas.clientHeight
      if(!w||!h||!active)return
      if(flat&&!state.knoll&&!state.knollExit)endKnoll()
      const next=handoff.begin(state)
      if(state.film&&!next.film&&state.markers) {
        for(const tag of state.markers.children)tag.hidden=true
      }
      state=showroomFinish(next)
      if(!state.film&&!state.look&&!state.thumbnail&&!state.amount&&(state.context||state.xray)){
        state={...state,keepFrame:true}
      }
      const {film,time,orbit,amount,spin}=state
      const car=active.car
      if(film || state.context)glassFade.set(state.transparency)
      const inspection=film?state.inspection:state
      if(film||state.look)showroom.update({active:false})
      const ground=1-handoff.filmWeight
      grid.visible=ground>0 && inspection?.mode==='all' && !inspection.xray && !inspection.thumbnail && inspection.orbit.pitch>0
      grid.position.y=-.008-1.85*amount
      grid.material.uniforms.strength.value=1.2*ground
      shadow.position.set(0,-.004,0)
      shadow.scale.set(active.id==='f150'?1.27:1,active.id==='f150'?1.17:1,1)
      shadow.visible=ground>0 && inspection?.mode==='all' && !inspection.context && !inspection.xray && !inspection.highlight && amount<.18
      shadow.material.opacity=ground*Math.max(0,1-amount/.18)
      if(film&&time>=savingsStart(active.id)){
        savings??=createSavingsScene()
        const ratio=size(w,h,dt,true)
        if(canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio))renderer.setDrawingBufferSize(w,h,ratio)
        grid.visible=false
        savings({id:active.id,renderer,scene,car,camera,shadow,state,time:time-savingsStart(active.id),w,h})
        active.presented=true
        return handoff.active
      }
      const vision=film ? visionTime(active.id,time) : null
      if(vision!==null){
        active.vision??=active.createVision(active.id,active.group,invalidate)
        const ratio=size(w,h,dt,true)
        if(canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio))renderer.setDrawingBufferSize(w,h,ratio)
        camera.aspect=w/h
        grid.visible=false
        renderer.setViewport(0,0,w,h)
        active.vision.draw({renderer,scene,car,shadow,state,time:vision,w,h})
        active.presented=true
        return handoff.active
      }
      if(film && car.renderFilm){
        car.renderFilm(time,orbit,dt,state.markers,state.labels,state.follow,state.transparency,
          state.reducedMotion?.matches?null:state.activity)
        active.presented=true
        return handoff.active
      }
      const exploding=!!state.transition && active.id!=='rav4'
      // Show the interactive first frame before compiling the still filter.
      const moving=!!(!active.presented||dt||spin||exploding||state.handling||state.doorMoves||state.glide||
        state.coast||state.transition||state.xray||handoff.active||state.operation&&!state.operation.paused)
      const ratio=size(w,h,dt,false,profile.stillDpr?moving:!!(dt||spin||exploding),true,exploding)
      if(canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio)) {
        renderer.setDrawingBufferSize(w,h,ratio)
      }
      camera.aspect=w/h
      if(state.look && active.eye){
        // Fit the same assembled, painted geometry without feeding a first
        // person camera back into exterior framing or film transitions.
        car.draw({mode:'all',amount:0,doors:state.doors},orbit)
        grid.visible=shadow.visible=false
        parked??=createParkedRoad()
        scene.add(parked.group)
        if(active.createParkedCabin){
          active.parkedCabin??=active.createParkedCabin(active.id)
          scene.add(active.parkedCabin.group)
        }
        frameDriver(inside,active.eye,state.look,w/h)
        // Exterior tint is too dark when viewed from behind the glass.
        if(!active.glazing){
          active.glazing=new Map()
          active.group.traverse(node=>{
            if(!node.isMesh)return
            for(const m of [node.material].flat()){
              if(m?.transparent&&m.opacity>.2&&m.opacity<.9&&/glass|windscreen|windshield|window/i.test(m.name+' '+node.parent.name))
                active.glazing.set(m,m.opacity)
            }
          })
        }
        for(const m of active.glazing.keys())m.opacity=.16
        try{renderer.render(scene,inside)}
        finally{
          for(const [m,alpha] of active.glazing)m.opacity=alpha
          active.parkedCabin?.group.removeFromParent()
          parked.group.removeFromParent()
        }
        return handoff.active
      }
      const stationary=!flat&&car.draw(state,orbit)===true
      grid.material.uniforms.pixelRatio.value=ratio
      const mode=drivingMode(state)
      if(!flat)showroom.update({...state,active:!film,lights:mode!=='off',handoff,fit:active.stageFit})
      if((state.knoll&&!state.transition)||flat){
        if(!flat)flat=beginKnoll(active,scene,camera.clone(),canvas,invalidate)
        showroom.update({active:false})
        shadow.visible=grid.visible=false
        const progress=flat.draw(renderer,state,w,h)
        if(!state.knoll&&progress===0){
          endKnoll()
          state.knollExit?.()
          return true
        }
        return progress!==1||!state.knoll
      }
      if(!film)markComponent(camera,car,state)
      const still=profile.stillDpr&&!moving&&!film
      if(still){
        stillFilter??=createStillFilter(renderer)
        if((state.mode==='all'||state.mode==='exhaust')&&!state.highlight&&!state.selected&&!amount&&!state.operation){
          cachedMist=car.idle?.mist
        }
      }
      const render=()=>{
        if(cachedMist)stillFilter.capture(scene,camera,cachedMist)
        else if(stationary&&mode==='off'&&active.presented)renderStationary(renderer,scene,camera,active.group)
        else renderer.render(scene,camera)
      }
      if(mode==='off'){
        if(car.renderInstalled&&state.mode==='all'&&!amount&&!state.xray&&!state.context&&
           !state.operation&&!state.highlight&&!state.selected&&!state.transition&&!handoff.active){
          car.renderInstalled(render)
        }else render()
      }
      else{
        active.lights??=createVehicleLights(active.group,active.id)
        active.lights.apply(mode,orbit.pitch)
        // Keep the studio highlights, but let the vehicle illuminate the floor.
        // Restore everything before handing off to a tour or another vehicle.
        scene.environmentIntensity=.25
        key.intensity=.23
        rim.intensity=.39
        sky.intensity=.16
        try{render()}
        finally{
          active.lights.restore()
          scene.environmentIntensity=.81
          key.intensity=.89
          rim.intensity=.82
          sky.intensity=.51
        }
      }
      if(still){
        if(!cachedMist)stillFilter.apply()
        settled=true
      }
      active.presented=true
      return handoff.active
  }
}
