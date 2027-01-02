import {seatedEye} from './model/sightlines.js'

// Metres in the assembled car frame. Drivers face -X. Right-hand drive uses -Z.
// Use the same lateral alignment as the steering stations in teslaVision.
const fixed = {
  r34:[.063,1.04,-.345],r35:[.052,1.022,.392],
  amggt3:[.505,.932,.406],
  sentra:[0,1.15,.398],
  juniper:[-.005,1.30,.393],
  model3:[.16,1.136,.375],
  modelx:[.024,1.24,.396],
  models:[.005,1.136,.396],
  cybertruck:[-.51,1.456,.401],
}

// Longitudinal clearance behind the wheel hub depends on where the front
// headrest sits. Short coupes and sport buckets need a closer viewpoint.
const setback = {
  sienna:.434,ls500h:.41,nx350h:.412,bz4x:.415,seal:.40,f150:.41,raptor:.41,crv:.37,camry:.35,camryhybrid:.52,f90:.30,g90:.37,x6:.32,
  supra:.52,m3:.40,m2:.44,rs7r:.47,rs3:.44,rs5:.47,'4runner':.31,k5:.42,miata:.255,
  gryaris:.30,grcorolla:.30,civic:.44,ascent:.21,forester:.275,outback:.28,brz:.42,
  pilot:.44,palisade:.45,passport:.41,hrv:.44,sonata:.52,sonatahybrid:.41,
  elantra:.48,elantran:.391,kona:.52,tucson:.52,venue:.52,santafe:.42,gr86:.23,
}
const instrumentClearance={edge:.36,elantran:.317,captiva:.32,'4runner':.332,sienna:.327,ls500h:.285,nx350h:.316,bz4x:.337,seal:.302,g90:.36,m3:.36,k5:.385,m2:.36}

export function driverSeat(id,parts){
  if(id==='rav4')return seatedEye.toArray()
  if(Object.hasOwn(fixed,id))return [...fixed[id]]
  const wheel=parts?.find(p=>p.system==='cab' && /steering (wheel|yoke)/i.test(p.name))
  if(!wheel)return null
  const {min,max}=wheel.bounds
  // Intermediate shafts extend toward the firewall, so the box centre
  // would put the camera inside the steering assembly. Use the rim edges.
  const rise=instrumentClearance[id]??.26
  return [max.x-.07+(setback[id]??.30),max.y-.18+rise,(min.z+max.z)/2]
}
