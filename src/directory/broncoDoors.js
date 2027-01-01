// January Bronco donor geometry, in metres in the vehicle frame.
// Opposing door cards share materials with the dash, pillars, belts and seats.
// Resolve the individual islands before the general cabin classification.
export function broncoDoor(id,i,x,y,z,lo,hi){
 if(!lo||lo[2]*hi[2]<=0)return
 const side=z>0?'L':'R'
 const inner=Math.min(Math.abs(lo[2]),Math.abs(hi[2]))
 const outer=Math.max(Math.abs(lo[2]),Math.abs(hi[2]))
 if(id==='bronco2'&&i===47){
  // Use original index connectivity for this primitive. Its door lining
  // touches the fixed sill at a UV seam, sharing positions but not indices.
  if(lo[0]<-.478||hi[0]>.506||lo[1]<.648||hi[1]>1.319)return
  if(lo[0]>.354&&hi[1]<.80)return // fixed belt anchor
  if(inner>.702||inner>.686&&lo[0]>-.295&&hi[0]<.09&&lo[1]>1.0)return 'f'+side
 }
 if(id==='broncosport'&&i>=30&&i<=64&&inner>.665&&outer<.77&&lo[1]>.67&&hi[1]<1.28){
  // Each set includes the lining, handle insert, armrest and storage pocket.
  if(lo[0]>-.71&&hi[0]<.17&&[33,34,38,40,41,45,46,53,63,64].includes(i))return 'f'+side
  if(lo[0]>.4&&hi[0]<1.09&&[39,42,48,51,54,56,61,62].includes(i))return 'r'+side
 }
}
