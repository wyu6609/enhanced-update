// Expand a fixed-point archive channel directly into its final GPU buffer.
// TypedArray.from with a callback first collects the iterable as JS numbers.
// Keep the source precision until the single write to the Float32 array.
export function panelValues(channel,units=10000){
  const out=new Float32Array(channel.length)
  for(let i=0;i<channel.length;i++)out[i]=channel[i]/units
  return out
}
