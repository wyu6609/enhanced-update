import {MathUtils, Vector3} from 'three'
import {cameraCurve} from '../animation/timeline.js'
import {focusMount} from '../animation/focusMount.js'

const ease=MathUtils.smootherstep
// Two bearings per subject. The first lets the camera arrive, the second
// keeps it moving toward the next assembly during a narrated hold.
const bearings={
  engine:[38,19,14,12], valves:[59,28,96,37],
  intake:[29,40,64,52], air:[38,30,19,43], boost:[34,29,24,21],
  blower:[82,26,51,16], gearbox:[54,18,79,12],
  drive:[59,42,102,29], differential:[116,17,142,24],
  suspension:[34,19,65,12], rear:[137,20,111,12],
  brakes:[73,15,108,9], exhaust:[81,23,123,15],
  pack:[110,46,74,35], battery:[53,43,89,25], hybrid:[73,16,47,29],
  charging:[107,18,138,31], ev:[49,33,78,42], series:[71,46,41,33],
  direct:[53,34,75,23], combined:[73,31,97,38], regen:[112,27,75,45],
  lift:[49,13,88,17],
}

export function createTourCamera(chapters,rearSuspensionView,mount,id) {
  const plaid=id==='modelx'||id==='models'
  const keys=plaid ? [[0,32,16],[4.5,48,15],[7.5,65,12]] : [[0,32,16],[4.5,52,19],[7.5,69,29]]
  for(let i=1;i<chapters.length-1;i++){
    const mode=chapters[i]
    const port=mode==='charging'&&({taycanct:[-38,22,-67,14],seal:[220,21,246,14],ioniq5n:[211,26,238,18],bz4x:[38,22,67,14]})[id]
    const [a,b,c,d]=port||bearings[mode==='suspension'&&rearSuspensionView?'rear':mode]||[47,20,77,26]
    keys.push([10*i+2,a,b],[10*i+7.45,c,d])
  }
  // End on the exact explorer pose. On Teslas the camera survey picks
  // up here, on the same frame, before pulling back to show coverage.
  // Show the four rear outlets, then dip below the diffuser for the second pair.
  if(id==='chiron')keys.push([82.5,166,6],[84,173,-7],[86,154,-34],[88,98,2],[90,32,16])
  else if(id==='models')keys.push([82.5,140,22],[84.5,136,19],[87,95,14],[90,32,16])
  else if(plaid)keys.push([82.5,120,14],[85.2,106,15],[87.6,68,18],[90,32,16])
  else keys.push([82.5,113,26],[86.3,63,21],[90,32,16])
  const angles=cameraCurve(keys)
  const point=new Vector3()
  function focus(camera,time) {
    // Interpolate in vehicle space, including on a reverse seek. Ease the
    // lens wider on long moves so the viewer sees how the parts connect.
    const from=Math.max(0,Math.min(chapters.length-2,Math.floor((time-2.15)/10)))
    const age=time-from*10
    const a=mount(chapters[from],age), b=mount(chapters[from+1],age-10)
    if(!a && !b)return
    // Pull back to the fitted exterior framing before the exhaust cutaway closes.
    if(id==='chiron'&&b&&time>=85.4)return focusMount(camera,b.target,b.span,88-time,2.6)
    // The Plaid exterior takes over at 80.4 s. Finish pulling away from
    // the charging port before that pass stops applying the focus mount.
    const start=plaid&&from===0?8.2:plaid&&!b?6.4:7.85
    const end=plaid&&!b?10.4:12.15
    const u=MathUtils.clamp((age-start)/(end-start),0,1)
    if(!a)return focusMount(camera,b.target,b.span,u,1)
    if(!b)return focusMount(camera,a.target,a.span,1-u,1)
    const t=ease(u,0,1)
    // Interpolate magnification in stops so macro subjects don't whip
    // past on the way to a wide shot. Open the lens during long pans.
    const span=a.span*(b.span/a.span)**t+3*t*(1-t)*a.target.distanceTo(b.target)
    focusMount(camera,point.copy(a.target).lerp(b.target,t),span,1,1)
  }
  return {angles,focus}
}

// Separate only the piece that would obscure a working mechanism.
// The crank, shafts, gears and electrical connections stay with their
// assemblies. Moving an entire engine would break those relationships.
export function createCutaways(parts) {
  const moves=new Map()
  const add=(mode,part,y,z=0,delay=0)=>{
    if(!moves.has(mode))moves.set(mode,[])
    moves.get(mode).push({group:part.group,y,z,delay})
  }
  for(const p of parts){
    const {name,system,offset}=p
    if(system==='engine'){
      if(/oil pan|oil sump/i.test(name))add('engine',p,-.105)
      if(/(?:valve|cam|acoustic|timing belt) cover/i.test(name)){
        add('engine',p,.125,0,.28)
        add('valves',p,.19,0,.22)
      }
    }
    if(system==='blower'&&/intercooler lid/i.test(name))add('blower',p,.145)
    if(system==='gearbox'&&/case|bellhousing|reduction (?:drive )?housing/i.test(name))
      add('gearbox',p,-.16)
    if(system==='battery'){
      // The Toyota packs have a separate upper stamping and perimeter
      // flange. Open both above the cell links, including the HEV pack shot.
      if(/battery cover and stamped ribs/i.test(name)){
        add('battery',p,.39)
        add('pack',p,.32)
      }
      if(/battery cover seal and flange bolts/i.test(name)){
        add('battery',p,.32,0,.12)
        add('pack',p,.255,0,.12)
      }
      if(/voltage sense looms and terminal guards/i.test(name)){
        add('battery',p,.27,0,.25)
        add('pack',p,.18,0,.25)
      }
      if(/battery enclosure/i.test(name)&&!/^High-voltage battery enclosure$/i.test(name))add('battery',p,-.12)
      if(/bus bars/i.test(name))add('battery',p,.22,0,.42)
      if(/cell module/i.test(name))add('battery',p,.064,0,.2)
      if(/battery tray|battery enclosure/i.test(name))add('pack',p,-.1)
    }
    if(system==='hybrid'){
      if(/traction inverter/i.test(name))add('hybrid',p,.18)
      if(/motor rotor/i.test(name)&&Math.abs(offset.z)>.7)
        add('hybrid',p,0,.24*Math.sign(offset.z),.5)
    }
    if(system==='wheels'&&/^(?:front left|driver front) /i.test(name))
      add('brakes',p,0,.39)
  }
  return (mode,elapsed)=>{
    for(const {group,y,z,delay} of moves.get(mode)??[]){
      const t=ease(elapsed,.65+delay,2.85+delay)-ease(elapsed,6.9-delay,9.35-delay)
      group.position.set(0,y*t,z*t)
    }
  }
}
