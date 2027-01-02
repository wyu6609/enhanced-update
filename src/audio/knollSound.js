import {vortex,vortexTravel} from '../knollLayout.js'

// Render once per direction. Two moving bands of filtered air give the
// funnel weight on headphones and a second, lighter pass on phone speakers.
export function knollBuffer(ctx,entering){
  const rate=24000
  const buffer=ctx.createBuffer(2,Math.round(rate*vortex.duration/1000),rate)
  const left=buffer.getChannelData(0),right=buffer.getChannelData(1)
  let seed=1381
  function wind(){
    let low=0,band=0
    return (hz,damping)=>{
      seed=(Math.imul(seed,1664525)+1013904223)>>>0
      const noise=seed/2147483648-1
      const f=2*Math.PI*hz/rate
      low+=f*band
      band+=f*(noise-low-damping*band)
      return band
    }
  }
  const body=wind(),air=wind()
  for(let i=0;i<buffer.length;i++){
    const t=i/(buffer.length-1)
    const angle=vortexTravel(t)*vortex.spinTurns*2*Math.PI
    const speed=t<.35?t/.35:Math.max(0,(.75-t)/.4)
    const lift=Math.sin(Math.PI*t)
    const pass=.5-.5*Math.cos(2*angle)
    const pan=.52*Math.sin(angle)*lift
    const rumble=body(115+155*speed,.42)*lift
    const rush=air(460+790*speed,.78)*speed*(.36+.64*pass)
    const sample=.33*rumble+.16*rush
    const j=entering?i:buffer.length-1-i
    left[j]=sample*Math.sqrt(1-pan)
    right[j]=sample*Math.sqrt(1+pan)
  }
  return buffer
}
