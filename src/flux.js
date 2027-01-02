// Port of the Flux tour's analytic poses. Seconds are measured from the
// start of the audio so that a seek is equivalent to uninterrupted play.
export function shot(time) {
  const chapter = Math.min(9,Math.floor(time / 18))
  const t = time - chapter * 18
  const ease = (a,b) => {
    const p = Math.min(1,Math.max(0,(t-a)/(b-a)))
    return p*p*(3-2*p)
  }
  let mode = ['all','suspension','pack','charging','thermal','rear','front','cut','sensors','all'][chapter]
  let yaw = [33,69,59,112,35,130,45,47,73,119][chapter] + (chapter===3?-1:1)*t*2.15
  let pitch = [10,25,39,30,29,24,23,31,40,17][chapter]+5*Math.sin(t*.18)
  let amount=0, angle=0
  if(chapter===0) {
    amount=.88*ease(9,17.5)
    pitch+=17*amount
  } else if(chapter===1) amount=.28*ease(5.8,10)
  else if(chapter===2) amount=.9*ease(.3,8)-.48*ease(12,18)
  else if(chapter===4) {
    yaw=72+t*2.3
    pitch=35+14*ease(3,12)
  } else if(chapter===5 || chapter===6) {
    amount=.82*(ease(.2,5.8)-ease(8,11.7))
    yaw=chapter===5?130-t*1.8:-132+t*2.1
    pitch=22-7*ease(7,13)
    angle=.30*t/.35605
  } else if(chapter===7) {
    const v=Math.min(5.8,t), d=Math.max(0,t-5.8)
    angle=.06*(1.5*v*v+17.4*d-8.7/12.2*d*d)/.35605
  } else if(chapter===9) {
    mode=t<6?'cabin':t<12?'cut':'all'
    yaw=t<6?135-3*t:t<12?77-2*t:36+(t-12)*3
    pitch=t<6?22:t<12?30:14
    if(t>=12) amount=1-ease(12,14.95)
  }
  return {mode,yaw,pitch,amount,angle,exterior:mode==='all'&&amount<=.01,reversing:chapter===7&&t>=5.8}
}

// Flux/Parts.cpp keeps the receiving ports attached to the visible coolant runs.
const thermalHardware = new Set([
  'compressorHV', 'packCooling', 'pcs', 'packTray', 'front_case', 'rear_case',
  'front_inverter', 'rear_inverter', 'front_inverter_lid', 'rear_inverter_lid',
  'aiComputer', 'aiCover',
])
const switchgear=new Set(['ancillaryBay','bayCover','pcs','mainContactors','fastContactor','packHVC','pyroDisconnect','currentShunt'])
const cover = /^(packLid|bayCover|aiCover)$|(_case|_inverter_lid)$/

export function includesPart({key,id,node}, mode, spread, filmTime = null) {
  const film = filmTime !== null
  const shell = key.startsWith('shell_')
  if(mode==='headlights') return key==='frontLightbar'||key==='headlightL'||key==='headlightR'
  if(mode==='taillights') return key==='rearBar'||key==='rearLightL'||key==='rearLightR'
  if(mode==='all') return !shell || spread>.23
  if(mode==='front'||mode==='rear') {
    // Keep the camera on the gear train, clear of its lid and half shafts.
    if(film && (key==='front_inverter' || key.endsWith('_cv'))) return false
    return id===mode && (!cover.test(key) || (!film && spread>.08))
  }
  if(mode==='switchgear')return switchgear.has(key) && (key!=='bayCover'||spread>.08)
  if(mode==='brakeControls')return node?.userData.inspection===mode
  if(mode==='wheelBrake')return id==='wheels' && /^fl_(hub|rotor|caliper)$/.test(key)
  if(mode==='brakes')return id==='brakes'||(id==='wheels'&&/_(hub|rotor|caliper)$/.test(key))
  if(mode==='suspension') {
    if(filmTime>=18 && filmTime<23.8 && id==='pack') return !cover.test(key)
    return id==='suspension' || (id==='structure' && !shell) || (!film && key==='steerWheel') ||
      (id==='wheels' && /(_hub|_rotor|_caliper)$/.test(key))
  }
  if(mode==='sensors') return (id==='sensors' && key!=='windCamCover' && !key.startsWith('repeater')) ||
    key==='aiComputer' || key==='computerCooling' || (key==='aiCover' && spread>.03)
  if(mode==='thermal') return id==='thermal' || thermalHardware.has(key)
  if(mode==='cabin') return id==='cabin' || key==='cabinCam' || key==='steering_column'
  if(mode==='charging' && id==='charging') return true
  if(mode==='pack' || mode==='charging') return id==='pack' && (!cover.test(key) || (!film && spread>.08))
  if(mode==='cut') {
    // The final line of the braking chapter calls out the friction brakes.
    if(filmTime>=137.7 && filmTime<144 && id==='wheels' && /(_tire|_rim|_cover)$/.test(key)) return false
    return !shell && !cover.test(key) && !['charging','body','cabin','sensors'].includes(id)
  }
  return id===mode
}

export const generatedWheel=s=>s.id==='wheels' && /_(rim|cover|tire)$/.test(s.key)
export const juniperArchive=import.meta.env?.PROD?'juniper-v3':'juniper-v2'

// Prefix sums invert the channel-wise delta encoding in tools/pack-juniper.mjs.
export function decode(data, bytes) {
  const {vertices,indices} = data
  if (bytes.byteLength !== 12*vertices+4*indices) throw Error('Incomplete vehicle download')
  const channels=new Int16Array(bytes,0,6*vertices)
  const faces=new Int32Array(bytes,12*vertices,indices)
  // Carry the prefix sum in a register. Only the low 16 (or 32) bits
  // survive each typed-array write, including at signed wrap boundaries.
  for(let axis=0;axis<6;axis++){
    let sum=0
    const end=(axis+1)*vertices
    for(let i=axis*vertices;i<end;i++)channels[i]=sum=(sum+channels[i])|0
  }
  let face=0
  for(let i=0;i<indices;i++)faces[i]=face=(face+faces[i])|0
  return ({first,length,start,count}) => {
    const position=new Float32Array(length*3)
    const normal=new Int16Array(length*3)
    for(let i=first,k=0;i<first+length;i++,k+=3){
      position[k]=channels[i]/12000
      position[k+1]=channels[i+vertices]/12000
      position[k+2]=channels[i+2*vertices]/12000
      normal[k]=channels[i+3*vertices]
      normal[k+1]=channels[i+4*vertices]
      normal[k+2]=channels[i+5*vertices]
    }
    const index=length>65535?new Uint32Array(count):new Uint16Array(count)
    for(let i=0;i<count;i++) index[i]=faces[start+i]-first
    return {position,normal,index}
  }
}
