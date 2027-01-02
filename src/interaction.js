import {forwardLook,lookAround} from './driverView.js'
import {home} from './catalog.js'
import {interruptOrbit,returnToOrbit} from './showroomMotion.js'

const clamp=(n,min,max)=>Math.min(max,Math.max(min,n))
const turntable=home('all')

export function createControls(canvas, state, paint, select) {
  const touches=new Map()
  let orbitOnly=false
  let drag=false, lastVelocity=0, lastMove=0, pinched=false
  let pinchSpan=0, pinchZoom=1
  const span=()=>{
    const [a,b]=touches.values()
    return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)
  }
  // Anchor the gesture to its starting distance. Two fingers move in
  // separate events, so compounding clamped deltas can drift at a limit.
  function startPinch(){
    pinchSpan=span()
    pinchZoom=(state.look??state.orbit).zoom
    pinched=drag=true
    lastVelocity=0
  }
  function setZoom(value){
    if(state.look)state.look.zoom=clamp(value,.85,2.3)
    else state.orbit.zoom=clamp(value,.45,5)
  }
  function zoom(factor) {
    if(state.knoll)return state.viewer.knollControls()?.zoom(factor)
    interruptOrbit(state)
    setZoom((state.look??state.orbit).zoom*factor)
    returnToOrbit(state,performance.now(),turntable,1200)
    paint()
  }
  function rotate(dx,dy) {
    if(state.look){
      lookAround(state.look,dx,dy)
      return paint()
    }
    state.orbit.yaw -= dx * .34
    if(state.loadTrace&&!state.loadTrace.row.dragged){state.loadTrace.row.dragged=true;state.loadTrace.mark("firstDrag")}
    state.orbit.pitch=clamp(state.orbit.pitch+dy*.26,-76,78)
    paint()
  }
  function cancel() {
    touches.clear()
    state.handling=false
    interruptOrbit(state)
  }
  function reset() {
    if(state.knoll)return state.viewer.knollControls()?.reset()
    cancel()
    if(state.look){
      state.look=forwardLook()
      return paint()
    }
    state.orbit=home('all',state.film)
    if(state.ready)select(null)
    paint()
  }
  canvas.onpointerdown=e=>{
    if(state.knoll||state.knollExit)return
    if((!state.ready&&!state.previewDraw) || (e.pointerType!=='touch'&&e.button!==0))return
    if(!touches.size)orbitOnly=!state.ready
    canvas.dataset.orbit=''
    canvas.setPointerCapture(e.pointerId)
    touches.set(e.pointerId,e)
    if(touches.size===1){drag=false;pinched=false;lastVelocity=0;lastMove=e.timeStamp}
    if(touches.size===2)startPinch()
    state.handling=true
    interruptOrbit(state)
  }
  canvas.onpointermove=e=>{
    const last=touches.get(e.pointerId)
    if(!last)return
    const x=e.clientX-last.clientX,y=e.clientY-last.clientY
    if(!drag&&Math.hypot(x,y)<4)return
    drag=true
    touches.set(e.pointerId,e)
    if(touches.size===2){
      if(!pinchSpan)return startPinch()
      setZoom(pinchZoom*span()/pinchSpan)
      paint()
    }else if(touches.size===1){
      lastVelocity=.55*lastVelocity-.45*x*.34/Math.max(8,e.timeStamp-lastMove)
      lastMove=e.timeStamp
      rotate(x,y)
    }
  }
  function release(e,up){
    if(!touches.delete(e.pointerId))return
    if(touches.size===2)startPinch()
    if(touches.size)return
    state.handling=false
    if(state.look||state.film||!state.ready)return
    const flick=up&&drag&&!pinched&&!state.reducedMotion?.matches&&e.timeStamp-lastMove<75&&Math.abs(lastVelocity)>.035
    const speed=flick?clamp(lastVelocity,-.44,.44):0
    const now=performance.now()
    if(state.spin){
      // Resume auto-rotation at the user's magnification, including
      // after the next one-finger drag. Leave the shared preset intact.
      const home=pinched||e.pointerType==='touch'?{...turntable,zoom:state.orbit.zoom}:turntable
      returnToOrbit(state,now,home,pinched?1000:0,speed*1000)
    }else if(flick){
      state.coast={from:state.orbit.yaw,speed,start:now}
    }
    if(up&&!drag&&!orbitOnly){
      const bounds=canvas.getBoundingClientRect()
      const x=(e.clientX-bounds.left)/bounds.width*2-1
      const y=1-(e.clientY-bounds.top)/bounds.height*2
      select(state.viewer.pick(x,y,state.lang))
    }
    paint()
  }
  canvas.onpointerup=e=>release(e,true)
  canvas.onpointercancel=canvas.onlostpointercapture=e=>release(e,false)
  canvas.onwheel=e=>{
    if(state.knoll||state.knollExit)return
    e.preventDefault()
    zoom(Math.exp(-.0012*e.deltaY))
  }
  // A keyboard focus ring must not follow the user into a pointer drag.
  canvas.onblur=()=>{delete canvas.dataset.orbit}
  canvas.onkeydown=e=>{
    if(state.knoll||state.knollExit)return
    delete canvas.dataset.orbit
    const directions={ArrowLeft:[28,0],ArrowRight:[-28,0],ArrowUp:[0,30],ArrowDown:[0,-30]}
    if(directions[e.key]){
      interruptOrbit(state)
      rotate(...directions[e.key])
      returnToOrbit(state,performance.now(),turntable,400)
    }else if(e.key==='Home')reset()
    else if('+-='.includes(e.key))zoom(e.key==='-'?.8:1.25)
    else return
    e.preventDefault()
  }
  function disengage(){
    if(!touches.size)return
    cancel()
    returnToOrbit(state,performance.now(),turntable)
    paint()
  }
  return {zoom,reset,cancel,disengage}
}
