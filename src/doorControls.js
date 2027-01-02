// High beams use the same tail and marker lamps as normal night driving.
// Dipping the beams keeps those lamps on. The main switch turns both off.
export function toggleHeadlights(current,control){
  if(control==='driving')return current==='off'?'low':'off'
  if(control==='high')return current==='high'?'low':'high'
  return current
}

// One clock per hinge set. A second tap reverses from its current pose,
// while any other doors already moving continue on their own clocks.
const duration={wings:1540,front:880,rear:920,hatch:1330,hood:1030,port:550,roof:2400}
export function toggleDoors(state,key,now,reduced,keys,onMotion){
  if(key==='all'&&!keys?.length)return state.doorTargets
  if(key!=='all'&&(!Object.hasOwn(duration,key)||(keys&&!keys.includes(key))))return state.doorTargets
  // A tap can land between animation frames. Reverse from the current
  // clock position even if the last drawn frame is several ticks old.
  advanceDoors(state,now,reduced,onMotion)
  const targets={...state.doorTargets}
  if(key==='all'){
    if(keys.includes('roof'))keys=keys.filter(k=>k!=='roof')
    const open=!keys.every(k=>targets[k])
    for(const k of keys)targets[k]=open
  }else targets[key]=!targets[key]
  state.doors??={}
  const moves=state.doorMoves??={}
  for(const k of Object.keys(targets)){
    if(state.doorTargets?.[k]===targets[k])continue
    const from=state.doors[k]||0,to=Number(targets[k])
    const move=moves[k]={from,to,start:now,length:duration[k]*Math.abs(to-from)}
    if(k!=='roof')onMotion?.(state,k,move,false,reduced)
  }
  state.doorTargets=targets
  advanceDoors(state,now,reduced,onMotion)
  return targets
}

export function advanceDoors(state,now,reduced,onMotion){
  if(!state.doorMoves)return
  for(const [k,move] of Object.entries(state.doorMoves)){
    const {from,to,start,length}=move
    const t=reduced||!length?1:Math.min(1,Math.max(0,(now-start)/length))
    state.doors[k]=from+(to-from)*t*t*(3-2*t)
    if(t===1){
      delete state.doorMoves[k]
      if(k!=='roof')onMotion?.(state,k,move,true,reduced)
    }
  }
  if(!Object.keys(state.doorMoves).length){
    state.doorMoves=null
    if(!Object.values(state.doorTargets).some(Boolean))state.doors=null
  }
}
