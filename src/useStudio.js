import {vortex} from './knollLayout.js'
import {prepareVehicle} from './progressiveLoad.js'
import {beginLoad,progressiveFor} from './loadTiming.js'
import {updateBearingDisplay} from './bearingDisplay.js'
import {startOperation,mechanismTime} from './operatingModes.js'
import {createVehicleSound} from './audio/vehicleSound.js'
import {vehicleActivity,vehicleProfile} from './audio/activity.js'
import {read,persist} from './storage.js'
import {retryModuleLoad,viewerFailure} from './viewerRecovery.js'
import {forwardLook} from './driverView.js'
import {playbackFile} from './playbackFile.js'
import {tourRate} from './tourTiming.js'
import {models} from './cars/models.js'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createControls } from './interaction.js'
import { home } from './catalog.js'
import {advanceOrbit,interruptOrbit,returnToOrbit} from './showroomMotion.js'
import { deviceProfile, graphicsSettings } from './renderQuality.js'
import { prepareRav4 } from './prepareRav4.js'
import { automaticTransparency, defaultTransparency } from './animation/transparency.js'
import { advanceDoors, toggleDoors, toggleHeadlights } from './doorControls.js'
import { nextExplodedAmount } from './explodedToggle.js'

const turntable=home('all')

// The renderer owns the frame clock. A parked exhaust uses a slower cadence.
// Narration is the master clock for both playback and frame-accurate seeks.
export function useStudio(car, film, lang, track, labels, directEngine=false, mobile=false, previewEntry=false, knollRoute=false, changeKnoll) {
  // Keep film export paths unchanged. The browser and cache worker use the
  // same URL so an older, still-active worker cannot serve a previous mix.
  const audioSource=playbackFile(track.source)
  const captureFrame=useRef(null)
  const heading=useRef(), compass=useRef(), views=useRef()
  const canvas=useRef(), audio=useRef(), markers=useRef(), glow=useRef()
  const [restore,setRestore]=useState(0)
  const [preview,setPreview]=useState(false)
  const [progress,setProgress]=useState(3)
  const [transfer,setTransfer]=useState(null)
  const [status,setStatus]=useState('Starting viewer')
  const [loading,setLoading]=useState('startup'), [error,setError]=useState('')
  const [operation,setOperation]=useState(null)
  const [partFocused,setPartFocused]=useState(false)
  const partPin=useRef(null)
  const [mode,setMode]=useState('all'), [spin,setSpin]=useState(()=>{
    const profile=deviceProfile(graphicsSettings().preset)
    return !profile.stillDpr&&!matchMedia('(prefers-reduced-motion: reduce)').matches
  })
  const [selected,setSelected]=useState(null), [amount,setAmount]=useState(0)
  const [doorTargets,setDoorTargets]=useState(null)
  const [headlights,setHeadlights]=useState('off')
  const [panels,setPanels]=useState({keys:[]})
  const [knoll,setKnoll]=useState(false)
  const [xray,setXray]=useState(false)
  const follow=false
  // Undefined follows the storyboard. Zero and 75 are valid manual choices.
  const [glass,setGlass]=useState({})
  const glassKey=film?'tour':'inspection'
  const override=glass[glassKey]
  const setTransparency=value=>setGlass(prev=>({...prev,[glassKey]:value}))
  const inspecting=!film && (mode!=='all' || !!selected)
  const wholeCarXray=!film && xray && !inspecting
  const [time,setTime]=useState(0), [playing,setPlaying]=useState(false)
  const transparency=override ?? (film ? automaticTransparency(car.id,time) : defaultTransparency)
  const [audioError,setAudioError]=useState(false)
  const ref=useRef({ready:false,spin,mode:'all',amount:0,orbit:home('all'),time:0,queue:Promise.resolve()})
  const s=ref.current
  const [muted,setMuted]=useState(()=>read('muted',false)===true)
  const [effects,setEffects]=useState(()=>{
    const n=read('effects',75)
    return Number.isFinite(n)?Math.min(100,Math.max(0,n)):75
  })
  function syncVolume(){
    const a=audio.current
    if(!a)return
    s.sound?.volume(a.muted?0:s.effects/75*a.volume)
    paint()
  }
  function toggleMute(){
    const a=audio.current
    a.muted=!a.muted
    setMuted(a.muted)
    persist('muted',a.muted)
    syncVolume()
    if(!a.muted)s.sound?.activate()
  }
  function changeEffects(n){
    setEffects(n)
    persist('effects',n)
    s.effects=n
    syncVolume()
    s.sound?.activate()
  }
  const [seated,setSeated]=useState(false)
  function sit(enter){
    stopKnoll()
    if(enter&&(!s.ready||s.film||!panels.hasDriver||s.transition))return
    s.look=enter?forwardLook():null
    setSeated(enter)
    paint()
  }
  function leavePart(restore=true){
    if(!s.partFocus)return
    interruptOrbit(s)
    if(restore)s.orbit={...s.partFocus.orbit}
    s.spin=s.partFocus.spin
    s.partFocus=null
    setPartFocused(false)
    setSpin(s.spin)
  }
  function focusPart(){
    if(!s.ready||s.film||!s.context)return
    if(s.partFocus)leavePart()
    else{
      interruptOrbit(s)
      if(s.transparency===0)setTransparency(undefined)
      s.partFocus={orbit:{...s.orbit},spin:s.spin}
      s.spin=false
      s.orbit.zoom=1
      setSpin(false)
      setPartFocused(true)
    }
    paint()
  }
  function select(part){
    if(!s.film&&(part||s.selected))leavePart()
    s.selected=part
    setSelected(part)
    paint()
  }
  function rotate(enable){
    stopKnoll()
    leavePart()
    interruptOrbit(s)
    s.spin=enable
    if(enable)returnToOrbit(s,performance.now(),turntable)
    setSpin(enable)
    paint()
  }
  function steer(yaw){
    stopKnoll()
    if(!s.ready||s.film||s.look)return
    leavePart()
    interruptOrbit(s)
    const from={...s.orbit}
    const delta=((yaw-from.yaw)%360+540)%360-180
    const to={...turntable,yaw:from.yaw+delta}
    if(s.reducedMotion.matches){
      s.orbit=to
      returnToOrbit(s,performance.now(),turntable,1400)
    }
    else s.glide={from,to,start:performance.now(),duration:380+Math.abs(delta)*2.4}
    paint()
  }
  // Sync the bearing with the renderer without re-rendering the whole app.
  function updateBearing(){
    if(s.film||!heading.current)return
    const angle=((Math.round(s.orbit.yaw)%360)+360)%360
    const current=heading.current
    const rotating=s.spin&&!s.handling&&!s.glide&&!(s.returning?.start>performance.now())
    updateBearingDisplay(current,compass.current,views.current,angle,rotating)
  }

  function closeDoors(){
    if(!s.doorTargets)return
    s.sound?.cancelDoors()
    s.doors=s.doorTargets=s.doorMoves=null
    setDoorTargets(null)
  }
  function canUseExterior(){
    return s.ready&&!s.film&&s.mode==='all'&&!s.selected&&!s.xray&&!s.amount&&!s.transition
  }
  function switchLights(control){
    if(canUseExterior())setHeadlights(current=>toggleHeadlights(current,control))
  }
  function moveDoor(key){
    stopKnoll()
    if(!canUseExterior()||!panels.keys.length)return
    setDoorTargets(toggleDoors(s,key,performance.now(),s.reducedMotion.matches,panels.keys,s.sound?.doorMotion))
    paint()
  }
  function cutaway(enabled){
    if(enabled)closeDoors()
    s.xray=enabled
    setXray(enabled)
    select(null)
  }
  function operate(key,paused){
    stopKnoll()
    if(key&&(!s.ready||s.film||s.look))return
    const previous=s.operation
    const op=key?startOperation(s.carId,key,paused??!!s.reducedMotion?.matches):null
    if(key&&!op)return
    if(op){
      op.priorXray=previous?.priorXray??s.xray
      closeDoors()
      select(null)
      spread(0)
      if(s.mode==='all')cutaway(true)
      s.sound?.activate()
    }else if(previous&&s.mode==='all')cutaway(previous.priorXray)
    s.sound?.quiet()
    s.operation=op
    setOperation(op?{...op}:null)
    paint()
  }
  function pauseOperation(){
    if(!s.operation)return
    s.operation={...s.operation,paused:!s.operation.paused}
    setOperation({...s.operation})
    if(s.operation.paused)s.sound?.quiet()
    else s.sound?.activate()
    paint()
  }
  function toggleXray(){
    stopKnoll()
    // A zero transparency setting from a component must not mask the next cutaway.
    if(override===0)setTransparency(undefined)
    // Jump out of isolated trim or suspension views to reveal the whole system.
    const cutawayModes=['all','engine','hybrid','gearbox','blower','boost','drive','frame',
      'valves','intake','exhaust','differential','thermal','cooling',
      'battery','transaxle','inverter','rear','front','frontUnit','rearUnit','pack','cut','charging']
    if(s.operation&&s.mode==='all'&&s.xray){operate(null);cutaway(false);return}
    if(!s.xray&&!cutawayModes.includes(s.mode))system('all')
    cutaway(!s.xray)
  }
  function system(name,step=false,keepCamera=true){
    stopKnoll()
    if(!s.film)leavePart()
    // A renderer target can be shared. Keep semantic step identity on the
    // operation, and clear the route on an unrelated component selection.
    if(s.operation){
      if(step===false)operate(null)
      else{
        s.operation={...s.operation,step}
        setOperation({...s.operation})
      }
    }
    closeDoors()
    cutaway(!!s.operation&&name==='all'||['engine','blower','boost','hybrid','valves','frontUnit','rearUnit'].includes(name)||
      car.id==='juniper'&&['cut','front','rear'].includes(name))
    s.mode=name
    // Switching systems changes the materials, not the viewing angle.
    if(!keepCamera)s.orbit=home('all',s.film)
    else if(!s.spin)interruptOrbit(s)
    setMode(name)
    s.sound?.stop()
    spread(0)
    select(null)
    paint()
  }
  function stopKnoll(completed=false){
    if(!s.knoll&&!s.knollExit)return
    if(!completed)s.sound?.cancelKnoll()
    if(s.transition?.knoll)s.transition=null
    s.viewer?.endKnoll()
    s.knoll=false
    s.knollExit=null
    setKnoll(false)
    s.spin=s.savedSpin
    setSpin(s.spin)
  }
  function returnFromKnoll(){
    const to=s.savedSpread
    stopKnoll(true)
    if(to>0&&!s.reducedMotion.matches){
      s.transition={from:0,to,start:performance.now(),knoll:true}
    }else{
      if(to>0)spread(to)
      s.sound?.knollEnd()
    }
  }
  function toggleKnoll(){
    if(!s.ready||s.film||s.look)return
    if(s.knoll||s.knollExit){
      s.viewer.knollControls()?.reverse()
      s.knoll=!s.knoll
      s.knollExit=s.knoll?null:returnFromKnoll
      if(!s.knoll&&!s.viewer.knollControls()){stopKnoll();spread(s.savedSpread)}
    }else{
      const from=s.savedSpread=s.amount
      system('all')
      if(from>0&&!s.reducedMotion.matches){
        s.amount=from
        s.transition={from,to:0,start:performance.now(),knoll:true}
      }
      s.controls.cancel()
      s.savedSpin=s.spin
      s.spin=false
      setSpin(false)
      s.knoll=true
    }
    setKnoll(!!(s.knoll||s.knollExit))
    paint()
  }
  function adjustSpread(next){
    stopKnoll()
    s.sound?.drag(s.amount,next)
    spread(next)
  }
  function spread(next) {
    if(next)closeDoors()
    s.transition=null
    s.amount=next
    setAmount(next)
    paint()
  }
  function toggle() {
    stopKnoll()
    closeDoors()
    // The primary action always uses the full endpoints. The RAV4 50% detent
    // remains a manual slider stop for grouped-assembly inspection.
    const to = nextExplodedAmount(s.amount, s.transition)
    s.sound?.separate(s.amount,to,s.reducedMotion.matches)
    if(s.reducedMotion.matches)return spread(to)
    s.transition={from:s.amount,to,start:performance.now()}
    paint()
  }
  function seek(t) {
    t=Math.max(0,Math.min(car.duration,t))
    if(s.film)s.sound?.quiet()
    s.time=t
    audio.current.currentTime=t
    setTime(t)
    paint()
  }
  // Use the initiating tap to unlock narration in mobile browsers. Switching
  // the view later must not reset the src or interrupt this play request.
  function startFilm(start) {
    const a=audio.current
    if(!s.ready || s.film || !a)return
    if(a.getAttribute('src')!==audioSource)a.src=audioSource
    if(Number.isFinite(start))seek(start)
    play()
  }
  function play() {
    const a=audio.current
    if(!a.paused)return a.pause()
    if(s.time>=car.duration-.05)seek(0)
    if(a.error) {
      a.load()
      a.currentTime=s.time
      setAudioError(false)
    }
    s.sound?.activate()
    a.play().catch(e=>{
      if(e.name==='AbortError')return
      setPlaying(false)
      if(e.name!=='NotAllowedError')setAudioError(true)
    })
  }
  function paint(){
    s.parkedTick=false
    if((s.ready||s.previewDraw) && !s.raf && !document.hidden){
      clearTimeout(s.timer)
      s.raf=requestAnimationFrame(frame)
    }
  }
  function frame(now) {
    s.raf=0
    if(document.hidden)return
    if(!s.ready){
      if(s.previewDraw){
        try{s.previewDraw(s);recordDrag()}catch(error){stopPreview();console.warn('Continuing with full scene',error)}
      }
      return
    }
    const parkedTick=s.parkedTick
    s.parkedTick=false
    const gap=s.last?(now-s.last)/1000:0
    const lightPhone=!!s.viewer.profile.stillDpr
    // A slow frame during continuous motion still counts toward adaptation.
    const continuing=lightPhone&&(s.handling||s.spin||s.xray||s.transition||s.film||s.coast||s.glide)
    const dt=gap>0 && gap<.4 ? gap : continuing&&gap>=.4 ? .1 : 0
    s.last=now
    const orbiting=!document.hidden&&advanceOrbit(s,now,gap,turntable)
    updateBearing()
    advanceDoors(s,now,s.reducedMotion.matches,s.sound?.doorMotion)
    if(s.transition) {
      const {start,from,to}=s.transition
      // RAV4 assemblies already have staged paths. Keep the master clock
      // linear, including when reversing from a partial separation.
      const rav4=s.carId==='rav4'
      const duration=s.transition.knoll?vortex.spreadMs:rav4?970*Math.abs(to-from):970
      const k=duration?Math.min(1,Math.max(0,(now-start)/duration)):1
      s.amount=k===1?to:from+(to-from)*(rav4?k:k*k*(3-2*k))
      // Only the displayed percentage needs a React render.
      setAmount(Math.round(s.amount*100)/100)
      if(k===1){
        // The short spread leg belongs to the vortex. Lock only at the final pose.
        if(!s.transition.knoll)s.sound?.latch(to>0)
        else if(to>0)s.sound?.knollEnd()
        s.transition=null
      }
    }
    const inspection=!s.film&&!s.look&&!s.reducedMotion.matches
    const trace=!s.operation&&inspection&&s.carId==='camryhybrid'&&s.mode==='pack'&&!s.amount&&!s.selected&&!s.highlight
    const op=!s.film&&!s.look&&s.operation
    const live=op?!op.paused:inspection&&s.xray&&
      (s.carId!=='rav4'||!s.selected&&!s.amount&&!s.transition)
    const parked=!s.knoll&&!s.knollExit&&!op&&inspection&&!s.xray&&!s.selected&&!s.amount&&!s.transition&&
      (s.mode==='all'||s.mode==='exhaust')&&vehicleProfile(s.carId).kind!=='ev'
    // A complex shell on a slow GPU can miss the orbit clock's 400 ms
    // cutoff for every frame. Bound the idle step instead of freezing it.
    const step=Math.min(.4,Math.max(0,gap))
    if(op){
      if(live)op.time+=step
      s.engineTime=mechanismTime(op)
    }else if(live||parked||trace)s.engineTime=(s.engineTime||0)+step
    const running=s.film && !audio.current.paused
    if(running) {
      s.time=Math.min(s.duration,audio.current.currentTime)
      if(!s.report || now-s.report>=50) {setTime(s.time);s.report=now}
    }
    const audibleFrame=running&&!audio.current.seeking&&audio.current.readyState>=3
    const exhaustWasOn=s.activity?.combustion
    s.activity=live||parked||audibleFrame?vehicleActivity(s.carId,s):null
    if(!document.hidden){
      if(parked)s.sound?.quiet()
      else s.sound?.update(s)
    }
    // Move one backdrop with the orbit, using the existing frame clock.
    if(glow.current){
      const angle=(s.orbit.yaw+(s.film?s.time*5:0))*Math.PI/180
      const shift=s.reducedMotion.matches?0:Math.round(Math.sin(angle)*220)/10
      if(shift!==s.lightShift){
        glow.current.style.transform='translateX('+shift+'%)'
        s.lightShift=shift
      }
    }
    s.markers=markers.current
    s.partPin=partPin.current
    let transitioning
    // Hybrid battery phases have no visible condensation. Keep advancing
    // the simulation clock, but submit a frame only for the change of state.
    // Input always requests a regular frame and interrupts the idle timer.
    const moving=orbiting||s.transition||s.handling||s.doorMoves||running||live||trace
    const reuse=lightPhone&&parkedTick&&parked&&!moving&&s.viewer.settled()&&!captureFrame.current
    const skip=reuse&&!exhaustWasOn&&!s.activity.combustion
    // Waiting for the next wisp is not a slow orbit. Keep full still resolution.
    try {
      if(!skip&&!(reuse&&s.viewer.animateExhaust(s))){
        transitioning=s.viewer.draw(s,parkedTick&&!moving?0:dt)
      }
    } catch(e){fail(e,true);return}
    recordDrag()
    captureFrame.current?.()
    if(transitioning||orbiting||s.transition||s.doorMoves||running||live||trace)paint()
    else if(parked && !document.hidden){
      // Share one clock with X-ray, even while the hybrid is on battery.
      // Input, door motion and camera changes bypass this timer via paint().
      s.timer=setTimeout(()=>{
        if(s.ready&&!s.raf&&!document.hidden){
          s.parkedTick=true
          s.raf=requestAnimationFrame(frame)
        }
      },s.activity.combustion ? (lightPhone?66:32) : (lightPhone?300:160))
    }else if(dt) {
      // Recover full idle resolution after an orbit or drag.
      clearTimeout(s.timer)
      s.timer=setTimeout(()=>{if(!s.raf&&s.ready){s.last=0;paint()}},lightPhone?140:420)
    }
  }
  function recordDrag(){
    const log=s.loadTrace
    if(log?.row.dragged&&log.row.stages.dragFrame===undefined)log.frame('dragFrame',canvas.current)
  }
  function stopPreview(){
    if(!s.previewDraw)return
    s.previewDraw=null
    setPreview(false)
  }
  function fail(err,graphics=false) {
    stopPreview()
    s.loadTrace?.mark('error')
    s.sound?.stop()
    console.error(err)
    s.ready=false
    audio.current?.pause()
    setError(viewerFailure(err,graphics,navigator.onLine))
    setLoading(false)
  }
  useEffect(()=>{
    const c=canvas.current
    const sound=s.sound=createVehicleSound()
    s.effects=effects
    syncVolume()
    // Unlock within a real tap, including direct links into a moving cutaway.
    // An initially blocked autoplay can then join the current film in place.
    const activate=()=>{if(s.ready)sound.activate()}
    const visibility=()=>{
      s.last=0
      if(document.hidden){
        sound.stop()
        clearTimeout(s.timer)
        cancelAnimationFrame(s.raf)
        s.raf=0
        s.parkedTick=false
      }else paint()
    }
    const events=['pointerdown','click','keydown']
    for(const event of events)document.addEventListener(event,activate,true)
    document.addEventListener('visibilitychange',visibility)
    window.addEventListener('pagehide',sound.stop)
    window.addEventListener('pageshow',paint)
    // ResizeObserver runs after layout. Reuse these dimensions in every draw
    // instead of forcing geometry reads after bearing/glow DOM updates.
    const resize=()=>{s.viewport={width:c.clientWidth,height:c.clientHeight};paint()}
    const observer=new ResizeObserver(resize)
    observer.observe(c)
    resize()
    s.reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
    const onMotion=()=>{if(s.reducedMotion.matches)rotate(false);else paint()}
    s.reducedMotion.addEventListener('change',onMotion)
    s.controls=createControls(c,s,paint,select)
    window.addEventListener('blur',s.controls.disengage)
    let timeout
    function release(){
      sound.stop()
      s.ready=false
      s.controls.cancel()
      stopPreview()
      s.load?.abort()
      clearTimeout(s.timer)
      cancelAnimationFrame(s.raf)
      s.raf=0
      const viewer=s.viewer
      s.viewer=null
      // A model may still be decoding. Dispose it before a replacement
      // renderer starts using this canvas.
      if(viewer)s.queue=s.queue.then(()=>viewer.dispose()).catch(console.error)
    }
    function lost(event){
      event.preventDefault()
      s.lost=true
      release()
      audio.current?.pause()
      setLoading('switch')
      setStatus('Setting up 3D graphics')
      setProgress(3)
      clearTimeout(timeout)
      timeout=setTimeout(()=>fail(Error('Graphics context was not restored')),10000)
    }
    function restored(){
      if(!s.lost)return
      clearTimeout(timeout)
      s.lost=false
      setRestore(n=>n+1)
    }
    c.addEventListener('webglcontextlost',lost)
    c.addEventListener('webglcontextrestored',restored)
    return ()=>{
      clearTimeout(timeout)
      c.removeEventListener('webglcontextlost',lost)
      c.removeEventListener('webglcontextrestored',restored)
      s.reducedMotion.removeEventListener('change',onMotion)
      for(const event of events)document.removeEventListener(event,activate,true)
      document.removeEventListener('visibilitychange',visibility)
      window.removeEventListener('blur',s.controls.disengage)
      window.removeEventListener('pagehide',sound.stop)
      window.removeEventListener('pageshow',paint)
      observer.disconnect()
      sound.dispose()
      s.sound=null
      release()
    }
  },[])
  useLayoutEffect(()=>{
    if(s.lost)return
    const load=s.load=new AbortController()
    const {signal}=load
    const warm=s.viewer?.ready(car.id)
    const log=s.loadTrace=beginLoad(car.id,warm)
    const options={log}
    if(progressiveFor(car.id)&&!warm&&!restore&&!film&&!directEngine){
      const profile=s.viewer?.profile??deviceProfile(graphicsSettings().preset)
      prepareVehicle(car.id,profile,signal,options)
      if(previewEntry)options.preview=draw=>{
        if(signal.aborted||s.film||s.mode!=='all'||s.amount||s.xray||s.selected||
            s.lost||document.hidden||!canvas.current?.clientWidth||!canvas.current.clientHeight)return
        draw(s)
        s.previewDraw=draw
        setPreview(true)
        if(log){log.row.pilot=true;log.frame('orbit',canvas.current)}
        return true
      }
    }
    const report=(fraction,stage,bytes)=>{
      if(signal.aborted || warm)return
      if(stage&&log&&log.row.stages[stage]===undefined)log.mark(stage)
      setProgress(Math.min(99,Math.round(8+fraction*92)))
      setTransfer(bytes??null)
      if(stage)setStatus(stage)
    }
    s.ready=false
    s.duration=car.duration
    setLoading(warm ? false : s.viewer || restore ? 'switch' : 'startup')
    setTransfer(null)
    setProgress(warm?100:3)
    setStatus(s.viewer ? 'Preparing components' : 'Starting viewer')
    setError('')
    s.queue=s.queue.then(async()=>{
      if(signal.aborted)return
      let prepared
      if(!s.viewer){
        // Start mechanical assembly alongside the renderer download and
        // environment setup instead of waiting for the model import.
        const {preset}=graphicsSettings()
        if(car.id==='rav4') prepared=prepareRav4(undefined,{...deviceProfile(preset),signal})
        const {createViewer}=await import('./viewer.js')
        if(signal.aborted)return
        setProgress(7)
        setStatus('Setting up 3D graphics')
        try{s.viewer=createViewer(canvas.current,preset,paint)}
        catch(error){fail(error,true);return}
      }
      log?.mark('rendererReady')
      const available=await s.viewer.load(car.id,report,prepared,signal,options)
      if(signal.aborted)return
      stopPreview()
      s.panelPose=available.panelPose
      s.doorKeys=available.keys
      s.chapters=available.chapters
      s.activity=null
      setPanels(available)
      s.ready=true
      s.markers=markers.current
      try{s.viewer.draw(s)}catch(error){fail(error,true);return}
      log?.frame('full',canvas.current)
      persist('featuredVehicle',car.id)
      // Let the first interactive frame present before sharpening a still.
      // Input cancels this delay, including a drag during model handoff.
      if(s.viewer.profile.stillDpr&&!s.film&&!s.spin&&!s.xray&&!s.operation){
        clearTimeout(s.timer)
        s.timer=setTimeout(()=>{s.last=0;paint()},140)
      }else paint()
      if(!navigator.connection?.saveData)s.sound?.warm(car.id)
      setProgress(100)
      setLoading(false)
    }).catch(e=>{
      if(!signal.aborted&&!retryModuleLoad(e))fail(e)
    }).finally(()=>{
      // Drop references to the original compressed/decoded payloads even
      // while the viewer keeps an assembled car available for reuse.
      options.finishBody?.()
    })
    return ()=>{
      if(log&&log.row.stages.full===undefined)log.row.cancelled=true
      stopPreview()
      load.abort();s.ready=false;s.sound?.stop();audio.current?.pause()
    }
  },[car,restore])
  // Source changes and retries restore the default. Captions, chapters
  // and the scene still follow currentTime in the original media timeline.
  useLayoutEffect(()=>{
    const a=audio.current
    a.defaultPlaybackRate=tourRate
    a.preservesPitch=true
    a.playbackRate=a.defaultPlaybackRate
  },[])
  // A mode change only switches the camera and controller of the resident car.
  // It never re-enters the vehicle loader or remounts the audio element.
  useLayoutEffect(()=>{
    const a=audio.current
    if(s.look)sit(false)
    s.sound?.stop()
    stopKnoll()
    const sameCar=s.carId===car.id
    const priorOperation=s.operation
    if(!sameCar||film){
      s.operation=null
      setOperation(null)
    }
    if(!sameCar){
      leavePart(false)
      if(s.inspection?.partFocus){
        s.spin=s.inspection.partFocus.spin
        setSpin(s.spin)
      }
      s.inspection=null
      setHeadlights('off')
      s.engineTime=0
      // Honor a shared chapter link on entry only. Mode and language switches
      // must preserve the current playhead, including paused seeks.
      const start=film && !s.carId ? Number(new URLSearchParams(location.search).get('t')) : 0
      s.time=start>0 && start<car.duration ? start : 0
      setGlass({})
    }else if(film&&!s.film){
      // Keep inspection controls independent of the scripted camera and assembly.
      const {mode,amount,xray,selected,context,transparency,orbit}=s
      advanceDoors(s,performance.now(),true)
      s.inspection={mode,amount,xray,selected,context,transparency,operation:priorOperation,
        partFocus:s.partFocus,spin:s.spin,doors:s.doors,doorTargets:s.doorTargets,orbit:{...orbit}}
      s.partFocus=null
      setPartFocused(false)
    }else if(s.film&&!film){
      s.time=Math.min(s.duration,a.currentTime)
    }
    if(!film)a.pause()
    s.controls?.cancel()
    s.film=film
    s.carId=car.id
    s.last=0
    s.report=0
    s.transition=null
    setTime(s.time)
    setPlaying(!a.paused)
    if(!film && s.inspection && directEngine===!!(models[car.id]?.part && s.inspection.mode===(car.electric?'hybrid':'engine'))){
      Object.assign(s,s.inspection)
      setDoorTargets(s.doorTargets)
      setMode(s.mode)
      setAmount(s.amount)
      setXray(s.xray)
      setSelected(s.selected)
      setOperation(s.operation?{...s.operation}:null)
      setSpin(s.spin)
      setPartFocused(!!s.partFocus)
      paint()
    }else{
      system(directEngine?(car.electric?'hybrid':'engine'):'all',false,false)
    }
    if(!film)s.inspection=null
  },[car,film,directEngine])
  // Route changes, including Back and Forward, reuse the resident model.
  useLayoutEffect(()=>{
    if(!loading&&!error&&s.ready&&!film&&!!s.knoll!==knollRoute)toggleKnoll()
  },[car,film,directEngine,knollRoute,loading,error])
  useEffect(()=>{
    const a=audio.current
    const resume=!a.paused
    s.lang=lang
    s.labels=track.labels
    setAudioError(false)
    if(a.getAttribute('src')!==audioSource) {
      a.src=audioSource
      if(s.time)a.currentTime=s.time
      if(resume && film)play()
    }
    paint()
  },[track,lang,audioSource])
  // Changing the presentation must not reload the car or restart narration.
  useLayoutEffect(()=>{s.headlights=headlights;paint()},[headlights])
  useLayoutEffect(()=>{s.follow=follow;paint()},[follow])
  useLayoutEffect(()=>{
    s.mobile=mobile
    s.context=inspecting
    s.transparency=wholeCarXray?defaultTransparency:override
    // Also handle clearing a picked part and restoring an inspection after a tour.
    if(wholeCarXray){
      if(override!==undefined)setTransparency(undefined)
      if(s.amount||s.transition){
        s.sound?.stop()
        spread(0)
      }
    }
    paint()
  },[inspecting,wholeCarXray,override,mobile])
  useEffect(paint,[labels])
  const audioProps={
    ref:audio,preload:'none',muted,
    onVolumeChange:syncVolume,
    onPlaying:paint,
    onWaiting:()=>{if(s.film)s.sound?.quiet()},
    onSeeking:()=>{if(s.film)s.sound?.quiet()},
    onPlay:()=>{setPlaying(true);paint()},
    onPause:()=>{if(s.film)s.sound?.quiet();setPlaying(false);setTime(s.time);paint()},
    onEnded:()=>{s.time=s.duration;setTime(s.duration);paint()},
    onSeeked:paint,
    onError:()=>{if(s.film)s.sound?.quiet();if(audio.current?.hasAttribute('src'))setAudioError(true)}
  }
  function repaint(rgb){
    if(!s.ready)return
    s.viewer.repaint(rgb)
    paint()
  }
  return {knoll,toggleKnoll:changeKnoll??toggleKnoll,partPin,partFocused,focusPart,heading,compass,views,steer,canvas,audioProps,operation,operate,pauseOperation,repaint,muted,toggleMute,effects,changeEffects,
    captureSound:stream=>s.sound?.capture(stream),captureFrame,markers,glow,preview:preview&&!!loading&&!error,loading:!!loading,switching:loading==='switch',progress,status,transfer,error,mode,spin,selected,amount,time,playing,audioError,
    inspectionMode:s.inspection?.mode,follow,inspecting,transparency,setTransparency,automatic:override===undefined,
    seated,sit,panels,doorTargets,moveDoor,headlights,switchLights,xray,wholeCarXray,toggleXray,select,rotate,system,spread:adjustSpread,toggle,seek,startFilm,play,zoom:factor=>s.controls.zoom(factor),
    reset:()=>{leavePart(false);if(!s.look){closeDoors();setHeadlights('off')}s.controls.reset()}}
}
