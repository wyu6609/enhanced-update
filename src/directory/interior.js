import {material,seq,mix} from '../cars/bodyKit.js'

export function interior({begin,controls,seat,benches,captainChairs,skin,panel,box,rod,bead,black,seal,trim,ground,base,axis,deck,belt,rail,v,suv,coupe,W,H}){
  const fabric=material('Woven fabric',0x30353e,.055,.77)
  const leather=material('Seat leather',v.make==='Lexus'?0x9a2029:0x22242a,.05,.64)
  const lcd=material('Instrument glass',0x142735,.15,.134,0x081321)
  const ink=material('Instrument graphics',0xdcefff,.03,.14,0x516983)
  const floor=ground+.125
  const dash=base+.164,h=belt(dash)
  const rows=v.seats>5?3:2
  const start=dash+(coupe?.49:.57),last=rows===3?Math.min(axis+.148,deck-.425):Math.min(deck-.475,axis-.199)
  begin('Cabin carpet and rear shelf',[0,.47,0],'cab')
  box(seal,(base+deck)*.5,floor+.01,0,deck-base,.04,W*1.24,.012)
  if(!suv)box(fabric,last+.214,belt(last)-.086,0,Math.max(.33,deck-last-.13),.054,W*1.36,.023)
  for(let j=0;j<rows;j++){
    const n=captainChairs?(j===2?3:2):j===0||v.seats===6?2:j===rows-1&&[4,7].includes(v.seats)?2:coupe?2:3
    const x=mix(start,last,j/(rows-1)),y=floor+(suv?.261:.194)+(j?.018:0)
    const bench=benches?.[j]
    let cursor=bench?-bench.span/2:0
    // The rear corners of each head restraint must clear the sloping glass.
    const head=Math.min(rail(x+.258)-.1,H-(j===0?.159:coupe?.283:.214),y+.739)
    for(let i=0;i<n;i++){
      const w=bench?bench.span*bench.split[i]:n===3?.423:.476
      const z=bench?cursor+w/2:n===2?(i-.5)*.787:(i-1)*w
      cursor+=w
      const upholstery=benches?fabric:leather
      begin('Row '+(j+1)+' seat '+(i+1),[j*.43-.17,.79+.35*j,z*1.73],'cab')
      for(const d of [-1,1])box(black,x-.012,floor+.077,z+d*.153,.421,.074,.041,.011)
      if(seat){
        seat({box,rod,bead,skin,leather,trim,black,fabric,x,y,z,w,head,j,i})
        continue
      }
      box(upholstery,x,y-.062,z,.454,.177,w-.012,.062)
      box(fabric,x-.023,y+.017,z,.373,.048,w*.685,.019)
      box(upholstery,x+.186,(head+y)/2-.061,z,.151,head-y-.116,w-.032,.067)
      box(fabric,x+.117,(head+y)/2-.079,z,.041,head-y-.173,w*.68,.02)
      for(const s of [-1,1]){
        box(upholstery,x+.12,(head+y)/2-.092,z+s*w*.377,.151,head-y-.16,.088,.044)
        rod(trim,[x+.185,head-.16,z+s*.067],[x+.185,head,z+s*.067],.008)
      }
      box(upholstery,x+.194,head,z,.128,.154,w*.536,.053)
    }
  }
  if(controls)return controls({begin,box,rod,bead,skin,panel,black,seal,trim,floor,dash,h,leather,fabric,lcd,ink,W})
  begin('Dashboard and climate controls',[-.44,1.03,0],'cab')
  box(fabric,dash-.08,h-.127,0,.349,.26,W*1.603,.062)
  box(black,dash+.077,h-.096,0,.087,.08,W*1.492,.02)
  for(let i=0;i<4;i++)box(trim,dash+.121,h-.115+i*.012,0,.008,.003,W*1.467)
  const screen=v.name==='Lexus IS 350'?.43:v.make==='Ford'?.36:.279
  box(black,dash+.078,h+.011,0,.062,.176,screen,.017)
  box(lcd,dash+.11,h+.013,0,.004,.151,screen-.018)
  for(let i=0;i<5;i++)box(ink,dash+.114,h+.062-i*.023,-.043,.004,.004,.117-i*.012)
  box(black,dash+.106,h-.025,.38,.082,.131,v.name==='Lexus IS 350'?.38:.314,.025)
  if(v.name==='Lexus IS 350'){
    box(lcd,dash+.15,h-.025,.38,.005,.115,.347,.009)
    for(const z of [.29,.47])rod(ink,[dash+.154,h-.03,z],[dash+.157,h+.013,z+.019],.003)
  }else for(const z of [.319,.445]){
    rod(lcd,[dash+.146,h-.016,z],[dash+.15,h-.016,z],.056,24)
    rod(ink,[dash+.153,h-.016,z],[dash+.153,h+.022,z+.022],.002)
  }
  begin('Steering wheel and tilt column',[-.28,1.14,.62],'cab')
  const pivot=[dash+.327,h-.087,.391]
  const pt=(a,r)=>[pivot[0]-.31*r*Math.sin(a),pivot[1]+r*Math.sin(a),pivot[2]+r*Math.cos(a)]
  rod(seal,[dash+.08,h-.173,.391],pivot,.04)
  bead(leather,seq(40,u=>pt(Math.PI*2*u,.169)),.018)
  for(const a of [0,Math.PI,1.5*Math.PI])rod(black,pivot,pt(a,.169),.023)
  box(leather,...pivot,.062,.112,.14,.029)
  begin('Console and selector',[0,.69,.066],'cab')
  box(black,dash+.5,floor+.165,0,.715,.287,.226,.042)
  box(leather,dash+.674,floor+.316,0,.311,.088,.215,.028)
  rod(trim,[dash+.296,floor+.31,0],[dash+.341,floor+.449,0],.018)
  box(leather,dash+.341,floor+.448,0,.079,.066,.071,.03)
}
