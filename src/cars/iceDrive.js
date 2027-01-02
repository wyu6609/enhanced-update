// Angular positions in radians on the crank's slow demonstration clock.
// Gear charts and approximations are documented in docs/gear-operation.md.
const tau=2*Math.PI
const k120=new Set(['corolla','corollahatch'])
const aa8=new Set(['is350','is500'])
const variable=new Set(['civic','accord','hrv','altima','murano','rogue','sentra','kicks','versa',
  'outback','forester','legacy','impreza','crosstrek','ascent','elantra','kona','venue','forte',
  'seltos','k4','soul','captiva'])
// [launch ratio, cruise ratio, launch axle, cruise axle]. A dual-output
// gearbox may feed different pinions even with one common crown wheel.
const selections={
  r34:[3.827,1],r35:[4.056,1.001],
  // The STO's odd-gear path uses Dana's combined axle reductions
  // for first and fifth. See docs/collection-internals.md.
  chiron:[3.176,1.057],divo:[3.176,1.057],sto:[15.332/4.8937,4.789/4.8937],
  gt86:[3.626,1],velostern:[3.083,1.276,4.333,3.250],
  amggt3:[36/12,26/24],
  grcorolla:[3.538,.902,4.058,3.45],gryaris:[3.538,.902,4.058,3.45],
  brz:[3.626,1],gr86:[3.626,1],wrx:[3.455,1.029],
  civictyper:[3.625,1.125],fk8:[3.625,1.125],
  m2:[4.11,1],miata:[5.087,1],mustang:[3.237,1],zr1:[2.289,1],
  rs3:[3.56,1.02],k5:[3.643,1.321,4.077,2.944],elantran:[3.083,1.276,4.154,3.176],
  santafe:[3.429,1.621,4.846,3.316],gt3rs:[3.75,1.34],
}
// Gearbox input / output ratios. One selected demonstration gear per
// mode, without inferring a controller shift map or converter slip.
const first={
  durango:4.71,gt63:5.36,
  f150:4.696,raptor:4.696,everest:4.696,explorer:4.714,edge:4.689,broncosport:4.714,bronco2:4.714,
  gx550:4.923,camry:5.519,camry2020:5.519,highlander:5.519,grandhighlander:5.519,
  f90:5,x6:5,m3:5,rs5:5,rs7r:4.714,supra:5.25,g700:5.36,
  mazda3:3.552,mazda3hatch:3.552,cx30:3.552,cx5:3.552,cx50:3.552,cx9:3.487,
  tucson:4.717,sportage:4.717,sonata:4.717,telluride:4.808,palisade:4.808,sorento:4.487,
  pilot:5.246,passport:4.713,pathfinder:4.713,
}
export const hasLaunch=id=>k120.has(id)||aa8.has(id)||variable.has(id)||Object.hasOwn(selections,id)||Object.hasOwn(first,id)
export const camryDrive=(seconds,key)=>iceDrive('camry',seconds,key,{finalDrive:2.561})

// The published K120 forward ratio and axle ratios are rounded. These are
// display tooth counts, chosen to realize those ratios at the quoted precision.
// Never rotate a meshed pair from the rounded number. It causes phase drift.
export const launchTeeth=[21,46,24,37]
const sedanTeeth=[32,46,22,58],crossTeeth=[37,56,23,61]
export const finalTeeth=spec=>spec.finalDrive===4.014?crossTeeth:sedanTeeth
const reduction=([a,b,c,d])=>b*d/(a*c)
const gearRatio=reduction(launchTeeth)
export const k120Final=spec=>reduction(finalTeeth(spec))

// The independent pulley remains driven while its C2 clutch is open.
// Park holds the primary shaft downstream of the converter. Start and
// cruise sample the low and high ends of the original demonstration sweep.
export const beltRate=key=>key==='launch'||key==='handoff'?.68:key==='idle'?0:key==='cruise'||key==='brake'?1.32:null
export function secondaryAngle(t,key){
  const rate=beltRate(key)
  if(rate!==null)return tau*t*rate
  const cycle=Math.PI/4
  return tau*(t+.32*Math.sin(t*cycle)/cycle)
}

// Repeatable demonstration of the clutch transfer. The output changes
// speed continuously after S1 opens. Integrate the easing polynomial so
// scrubbing the clock never produces a discontinuity in output angle.
export function k120State(seconds,key){
  const ramp=(t,start,duration)=>Math.max(0,Math.min(1,(t-start)/duration))
  const launch=key==='launch',shift=key==='handoff'
  const input=key==='idle'?0:seconds*tau
  const belt=secondaryAngle(seconds,key)
  const c1=launch?1:shift?1-ramp(seconds,1.8,.5):0
  const fork=launch?1:shift?1-ramp(seconds,2.3,.5):0
  const c2=key==='idle'||launch?0:shift?ramp(seconds,2.3,2):1
  let driven=belt
  if(launch||shift){
    driven=input/gearRatio
    if(shift){
      const u=ramp(seconds,2.8,1.5)
      const area=1.5*u**3*(1-u/2)+Math.max(0,seconds-4.3)
      driven+=tau*area*(beltRate(key)-1/gearRatio)
    }
  }
  return {input,belt,driven,c1,fork,c2}
}

export function iceDrive(id,seconds,key,spec){
  if(!key||spec.electric||spec.parallelHybrid||spec.hybridUnit)return
  if(key==='idle')return 0
  if(aa8.has(id))return seconds*tau*(key==='launch'?(44/82)*(30/74):1)/spec.finalDrive
  if(k120.has(id))return k120State(seconds,key).driven/k120Final(spec)
  if(variable.has(id))return secondaryAngle(seconds,key)/spec.finalDrive
  if(selections[id]){
    const k=key==='launch'?0:1,r=selections[id]
    return tau*seconds/(r[k]*(r[k+2]??spec.finalDrive))
  }
  if(first[id])return tau*seconds/((key==='launch'?first[id]:1)*spec.finalDrive)
}
