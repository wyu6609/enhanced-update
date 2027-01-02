import {mixVehicle,engineSample} from './mix.js'
import {tourDoors} from './tourDoors.js'
import {doorCue,poweredDoor} from './doorSound.js'
import {knollBuffer} from './knollSound.js'
import {vehicleProfile} from './activity.js'

// Vite fingerprints the samples. Only the selected car's layers are decoded.
// Native narration must remain playable when Web Audio is blocked or unavailable.
const urls=import.meta.glob('./effects/*.mp3',{query:'?url',import:'default',eager:true})
const url=name=>urls['./effects/'+name+'.mp3']
const taps=['seat','release','air','unlatch','door','hatch','catch']

export function createVehicleSound(){
  let ctx,bus,level=0,closed=false,beat,move,lastDrag=-Infinity,direction,revision=0
  const samples=new Map(),loops=new Map(),shots=new Set()
  function load(name){
    const previous=samples.get(name)
    // A failed transfer should not permanently silence a layer after reconnect.
    if(!previous||previous.retryAt<=performance.now()){
      const item={}
      item.ready=fetch(url(name),{priority:'low'}).then(r=>{
        if(!r.ok)throw Error('Missing sound effect')
        return r.arrayBuffer()
      }).catch(()=>{item.retryAt=performance.now()+15000;return null})
      samples.set(name,item)
    }
    const item=samples.get(name)
    if(ctx&&!item.decoding){
      item.decoding=item.ready.then(bytes=>bytes&&!closed?ctx.decodeAudioData(bytes):null)
        .then(buffer=>item.buffer=buffer).catch(()=>null)
    }
    return item
  }
  let vehicle
  function warm(id=vehicle){
    vehicle=id
    if(!level||closed)return
    for(const name of taps)load(name)
    if(id){
      if(poweredDoor(id,'hatch'))load('strut')
      const profile=vehicleProfile(id)
      const sample=engineSample(profile)
      load(sample?.[0]??'pump')
      if(sample)load(profile.kind==='diesel'?'valves':'accessory')
      if(profile.hybrid)load('inverter')
    }
  }
  function activate(){
    if(!level||closed)return
    try{
      if(!ctx){
        const Context=window.AudioContext||window.webkitAudioContext
        if(!Context)return
        ctx=new Context()
        bus=ctx.createGain()
        bus.gain.value=level
        bus.connect(ctx.destination)
        warm()
      }
      if(ctx.state!=='running')ctx.resume().catch(()=>{})
    }catch{ /* The original track still plays on devices without Web Audio. */ }
  }
  function volume(value){
    level=value
    if(bus)bus.gain.setTargetAtTime(level,ctx.currentTime,.012)
    if(!level)stop()
  }
  function voice(buffer,rate,pan){
    const source=ctx.createBufferSource(),amp=ctx.createGain()
    source.buffer=buffer
    source.playbackRate.value=rate
    source.connect(amp)
    const stereo=ctx.createStereoPanner?.()
    if(stereo){
      stereo.pan.value=pan
      amp.connect(stereo).connect(bus)
    }else amp.connect(bus)
    const v={source,amp,stereo}
    source.onended=()=>{
      shots.delete(v)
      source.disconnect()
      amp.disconnect()
      stereo?.disconnect()
    }
    return v
  }
  function fade(v){
    const now=ctx.currentTime
    const value=v.amp.gain.value
    v.amp.gain.cancelScheduledValues(now)
    v.amp.gain.setValueAtTime(value,now)
    v.amp.gain.setTargetAtTime(0,now,.013)
    v.source.stop(now+.08)
  }
  function once(name,gain,rate=1,pan=0,job){
    if(!bus||!level||closed)return
    const token=revision,when=ctx.currentTime
    function start(buffer){
      if(!buffer||closed||job?.cancelled||token!==revision||ctx.currentTime-when>(name==='tappet' ? .1 : .35))return
      const v=voice(buffer,rate,pan)
      v.amp.gain.value=gain
      if(job)job.voice=v
      shots.add(v)
      v.source.start()
    }
    const item=load(name)
    if(item.buffer)start(item.buffer)
    else item.decoding.then(start)
  }
  let clock,tourTime,tourClock,lastLatch
  const actuators=new Map()
  function cancelMotor(key){
    const job=actuators.get(key)
    if(!job)return
    job.cancelled=true
    if(shots.has(job.voice))fade(job.voice)
    actuators.delete(key)
  }
  function cancelDoors(){
    for(const key of actuators.keys())cancelMotor(key)
    lastLatch=undefined
  }
  function doorLatch(state,key,opening){
    if(!bus||closed||!level||document.hidden)return
    // 'Open all' and near-simultaneous finishes share one solid impact.
    if(lastLatch?.opening===opening&&ctx.currentTime-lastLatch.time<.085)return
    lastLatch={opening,time:ctx.currentTime}
    const {sample,gain,rate,pan}=doorCue(state,key,opening)
    once(sample,gain,rate,pan)
  }
  function doorMotion(state,key,move,finished,reduced){
    cancelMotor(key)
    if(!bus||closed||!level||document.hidden||!move.length)return
    if(finished){
      if(!move.to)doorLatch(state,key,false)
      return
    }
    if(!move.from&&move.to)doorLatch(state,key,true)
    if(!reduced&&move.length>180&&poweredDoor(state.carId,key)){
      const job={}
      actuators.set(key,job)
      const speed=Math.min(1.45,1280/move.length)
      once('strut',.113,move.to?speed:speed*.92,doorCue(state,key,true).pan,job)
    }
  }
  function layer(name,gain,rate,pan){
    let v=loops.get(name)
    if(!v){
      const {buffer}=load(name)
      if(!buffer||buffer.duration<=.2)return
      v=voice(buffer,rate,pan)
      v.amp.gain.value=0
      // A 100 ms cyclic guard on either side avoids MP3 encoder edges.
      v.source.loop=true
      v.source.loopStart=.1
      v.source.loopEnd=buffer.duration-.1
      v.source.start(0,.1+(clock*rate)%(buffer.duration-.2))
      loops.set(name,v)
    }
    v.used=true
    const now=ctx.currentTime
    if(v.gain!==gain)v.amp.gain.setTargetAtTime(gain,now,.055)
    if(v.rate!==rate)v.source.playbackRate.setTargetAtTime(rate,now,.045)
    if(v.stereo&&v.pan!==pan)v.stereo.pan.setTargetAtTime(pan,now,.05)
    v.pan=pan
    v.rate=rate
    v.gain=gain
  }
  function quiet(){
    // Discard delayed transients on a seek, including unfinished decodes.
    if(tourTime!==undefined){
      tourTime=undefined
      cancelDoors()
      for(const v of shots)fade(v)
      shots.clear()
      revision++
    }else if(beat!==undefined)revision++
    for(const v of loops.values())fade(v)
    loops.clear()
    beat=undefined
  }
  function update(state){
    if(!bus||closed||!level||ctx.state!=='running')return
    if(!state.activity)return quiet()
    if(state.film){
      const now=ctx.currentTime
      tourDoors(state,tourTime,(key,opening)=>doorLatch(state,key,opening),now-tourClock)
      tourClock=now
      tourTime=state.time
    }
    clock=state.film?state.time:state.engineTime
    for(const v of loops.values())v.used=false
    const accent=mixVehicle(state,layer)
    if(accent&&accent.beat===beat+1){
      once('tappet',accent.level,1+(accent.beat%3-1)*.049,accent.beat%2 ? .16 : -.16)
    }
    beat=accent?.beat
    for(const [name,v] of loops){
      if(!v.used){fade(v);loops.delete(name)}
    }
  }
  // The slider and the button share the same latch samples. Sweeps are
  // interruptible, so a mid-travel reversal cannot leave a late lock sound.
  function cancelMove(){
    if(move?.v&&ctx.currentTime<move.end)fade(move.v)
    move=null
  }
  function travel(out,duration){
    cancelMove()
    const job=move={start:ctx.currentTime,end:ctx.currentTime+duration}
    const item=load('air')
    function begin(buffer){
      const now=ctx.currentTime,left=duration-(now-job.start)
      if(!buffer||move!==job||left<.09)return
      const v=job.v=voice(buffer,out ? .86 : 1.18,0)
      const gain=v.amp.gain,rate=v.source.playbackRate
      rate.setValueAtTime(rate.value,now)
      rate.linearRampToValueAtTime(out?1.32:.71,now+left)
      gain.setValueAtTime(0,now)
      gain.linearRampToValueAtTime(.18,now+.33*left)
      gain.linearRampToValueAtTime(0,now+left)
      v.source.start(0,.1)
      v.source.stop(now+left)
    }
    if(item.buffer)begin(item.buffer)
    else item.decoding.then(begin)
  }
  function latch(out){
    cancelMove()
    if(out)once('seat',.25,1.28,.14)
    else once('seat',.53,.94)
  }
  function separate(from,to,instant=false){
    if(!bus||!level||from===to)return
    const out=to>from
    if(instant)return latch(out)
    once('release',out ? .5 : .29,out?1.08:.79,-.12)
    travel(out,.96)
  }
  function drag(from,to){
    if(!bus||!level||from===to)return
    const out=to>from,now=ctx.currentTime
    if(to===0||to===1)latch(out)
    else if(now-lastDrag>.15||direction!==out){
      if(from===0||from===1)once('release',.34,out?1.08:.79)
      travel(out,.23)
      lastDrag=now
    }
    direction=out
  }
  const sweeps=new Map()
  let knoll
  function cancelKnoll(){
    if(knoll?.voice&&shots.has(knoll.voice))fade(knoll.voice)
    knoll=null
  }
  function knollStart(entering,progress,duration){
    cancelKnoll()
    if(!bus||!level||closed||document.hidden)return
    knoll={entering}
    // Seek into the mirrored sweep on reversal. An instant snap only clicks.
    const elapsed=entering?progress:1-progress
    if((1-elapsed)*duration<60)return
    if(!sweeps.has(entering))sweeps.set(entering,knollBuffer(ctx,entering))
    const buffer=sweeps.get(entering)
    const v=knoll.voice=voice(buffer,buffer.duration*1000/duration,0)
    const now=ctx.currentTime
    v.amp.gain.setValueAtTime(0,now)
    v.amp.gain.linearRampToValueAtTime(entering?1:.78,now+.015)
    shots.add(v)
    v.source.start(now,elapsed*buffer.duration)
  }
  function knollEnd(){
    if(!knoll)return
    const {entering}=knoll
    cancelKnoll()
    if(!document.hidden)once('seat',entering ? .32 : .4,entering?1.19:.96)
  }
  function stop(){
    knoll=null
    revision++
    quiet()
    cancelDoors()
    cancelMove()
    for(const v of shots)fade(v)
    shots.clear()
  }
  // Feed a second destination only during a local recording. Do not route
  // the playing element through the graph or monitor the narration twice.
  function capture(stream){
    if(!bus||ctx.state!=='running')return
    const source=ctx.createMediaStreamSource(stream)
    const output=ctx.createMediaStreamDestination()
    source.connect(output)
    bus.connect(output)
    return {track:output.stream.getAudioTracks()[0],release(){
      source.disconnect()
      bus.disconnect(output)
      output.stream.getTracks().forEach(t=>t.stop())
    }}
  }
  function dispose(){
    closed=true
    stop()
    samples.clear()
    sweeps.clear()
    ctx?.close().catch(()=>{})
  }
  return {warm,activate,volume,update,quiet,doorMotion,cancelDoors,separate,latch,drag,knollStart,knollEnd,cancelKnoll,stop,capture,dispose}
}
