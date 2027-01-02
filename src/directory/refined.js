import {reinforce,splitRoof} from './reinforcement.js'
import {fordDetails} from './fordDetails.js'
import {broncoLiftglass} from './broncoLiftglass.js'
import {cleanFordDonor} from './fordDonor.js'
import {hoodLiner} from './hoodLiner.js'
import {broncoCabin} from './broncoCabin.js'
import {broncoDoor} from './broncoDoors.js'
import {islands} from './islands.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {Vector3,DoubleSide,Matrix4,Mesh,BufferGeometry,BufferAttribute,BoxGeometry,CircleGeometry,CylinderGeometry,RingGeometry,MeshStandardMaterial} from 'three'

// Mesh indices refer to the credited, unmodified January GLBs.
const fit={
  edge:[1,.020,1.425,.375,.373],
  mazda3hatch:[100,-.131,1.367,.343,.325],
  bronco2:[100,0,1.29,.507,.406],
  broncosport:[1,.174,1.444,.425,.421]
}
const labels={
 liftglass:['Rear liftglass',[.86,1.68,0]],
 bay:['Upper radiator surround and cowl trim',[-.32,.72,.06],'frame'],
 bottle:['Washer bottle and filler cap',[-.56,.42,-.72],'cooling'],
 halfLeft:['Left rear folding seat frame',[.89,.38,.45],'cab'],
 halfRight:['Right rear folding seat frame',[.89,.38,-.45],'cab'],
 tubs:['Rear wheel housings',[.71,.37,.03],'frame'],
 topLeft:['Left MIC roof panel',[-.54,2.22,.91]],topRight:['Right MIC roof panel',[-.54,2.22,-.91]],
 middleRoof:['Center MIC roof panel',[.29,2.56,0]],
 cage:['Painted sport bar and roll cage',[.16,1.44,0],'frame'],
 airLeft:['Driver curtain airbag and inflator',[.06,1.24,1.17],'cab'],
 airRight:['Passenger curtain airbag and inflator',[.06,1.24,-1.17],'cab'],
 pedals:['Pedals and steering shaft grommet',[-.69,-.055,.67],'cab'],
 bench60:['Rear seat frame - 60 percent',[.787,.34,-.49],'cab'],
 bench40:['Rear seat frame - 40 percent',[.787,.34,.49],'cab'],
 well:['Spare wheel well',[.62,-.46,0],'frame'],
 impact:['Front crash bar and foam absorber',[-1.04,-.27,0],'frame'],
 crossRear:['Rear crash beam',[.97,-.24,0],'frame'],
 shell:['Body shell',[0,.75,0]],hood:['Hood',[-.55,1,0]],roof:['Roof panel',[0,1.5,0]],
 nose:['Front bumper',[-1.3,0,0]],rear:['Rear bumper',[1.3,0,0]],gate:['Liftgate',[1,.9,0]],
 dash:['Dashboard and instruments',[-.82,.93,0],'cab'],
 wheel:['Steering wheel and column',[-.63,1.21,.63],'cab'],
 console:['Center console and selector',[-.15,.82,0],'cab'],
 seatL:['Driver seat',[-.08,.95,.49],'cab'],
 seatR:['Passenger seat',[-.08,.95,-.49],'cab'],
 bench:['Rear seat assembly',[.67,.91,0],'cab'],
 mirror:['Rear view mirror',[-.42,1.46,0],'cab'],
 headliner:['Headliner and upper trim',[.05,1.57,0],'cab'],
 trimL:['Left interior trim',[.12,.49,.91],'cab'],
 trimR:['Right interior trim',[.12,.49,-.91],'cab'],
 cargo:['Cargo liner',[1.12,.5,0],'cab'],
 firewall:['Firewall',[-.57,.37,0],'cab'],
 floor:['Cabin floor', [0,-.66,0],'cab'],
 cab:['Cabin lining',[0,.44,0],'cab'],glass:['Windshield and fixed glass',[0,1.1,0]],
 lampsL:['Driver headlamp',[-1,.4,.4]],lampsR:['Passenger headlamp',[-1,.4,-.4]],tailsL:['Driver rear lamp',[1,.4,.4]],tailsR:['Passenger rear lamp',[1,.4,-.4]]
}

// Source meshes mix upholstery, dashboard trim and floor plastics. Keep each
// connected piece intact so normals, seams and material inserts stay paired.
function cabinPart(id,i,key,x,y,z,lo,hi){
 if(!['seat','cab','dash'].includes(key))return key
 const side=z>0?'L':'R',w=Math.abs(z),length=hi[0]-lo[0],width=hi[2]-lo[2]
 if(id==='edge'){
  if(i>=83&&i<=98)return i<91?'seatL':'seatR'
  if(i>=99&&i<=106)return 'bench'
  if(i>=185&&i<=188)return 'wheel'
  if(i>=198&&i<=202)return 'console'
  if(i>=203||i===189||i===190)return 'headliner'
  if(i>=174&&i<=179)return 'trim'+side
  if(i===130||i>=166&&i<=173&&y<.95)return 'console'
  if(key==='dash')return key
 }
 if(id==='mazda3hatch'&&i<=3||id==='bronco2'&&i>=110&&i<=114)return 'wheel'
 const tall=id.startsWith('bronco'),base=tall?.52:id==='edge'?.36:.265
 if(length>1.85)return 'cab'
 if(id==='bronco2'&&key==='cab'&&x<.59&&width<.44&&w<.19&&y<1.12)return 'console'
 if(id==='mazda3hatch'&&i===17)return 'mirror'
 if(id==='mazda3hatch'&&y>1.24&&w>.5)return 'trim'+side
 if(id==='broncosport'&&y>1.46&&w>.55)return 'trim'+side
 if(id==='broncosport'&&lo[0]>-.43&&hi[0]<-.2&&lo[1]>1.06&&hi[1]<1.44&&lo[2]>.21&&hi[2]<.61)return 'wheel'
 if(id==='broncosport'&&lo[0]<-.85&&hi[0]>.24&&lo[1]>1.21&&hi[1]>1.74&&lo[2]>.14)return 'trimL'
 if(id==='broncosport'&&x<-.33&&w>.22&&w<.53&&y>.91&&y<1.34&&width<.39&&z>0)return 'wheel'
 if(tall&&key==='cab'&&x<-.25&&y>.96)return 'dash'
 if(y<base+.1&&width>.32)return 'cab'
 if(lo[1]>base+1.02&&width>.55||y>base+1.09&&w<.23)return 'headliner'
 if(w>.635&&key!=='dash'&&(hi[1]-lo[1]>.36||x>-.35))return 'trim'+side
 if(x>1.47||x>1.22&&length>.64)return 'cargo'
 if(id==='bronco2'&&key==='seat')return x>.81?'bench':'seat'+side
 if(x<-.44||key==='dash'&&x<-.29){
  if(w<.16&&y<base+.41&&x>-.66)return 'console'
  return 'dash'
 }
 if(x>(tall?.70:.55))return 'bench'
 if(w<.13&&width<.42&&y<base+.59)return 'console'
 if(lo[1]<base+.08&&width>.95)return 'cab'
 if(w>.09&&w<.635&&width<.75&&x>-.44&&x<.71)return 'seat'+side
 if(y>base+.9&&width>.75)return 'headliner'
 return key==='seat'?(x>.48?'bench':w>.58?'trim'+side:w<.16?'console':'seat'+side):key
}
function role(id,i,x,y,z,lo,hi){
 const side=z>0?'L':'R'
 if(id==='edge'){
  if(i===230)return 'bay'
  if(i===226||i===227)return 'bottle'
  if((i===80||i===139)&&lo&&hi[0]-lo[0]>.46)return 'lampCase'
  if(i>=209||i>=64&&i<=69)return
  if(i>=14&&i<=45)return ['fL','fR','rL','rR'][Math.floor((i-14)/8)]
  if(i>=107&&i<=119)return i<115?'fL':'fR'
  if(i>=70&&i<=75)return ['fL','rL','glass','glass','rR','fR'][i-70]
  if(i===13)return 'hood'
  if(i>=52&&i<=55)return 'roof'
  if(i>=56&&i<=63)return 'gate'
  if(i===76)return 'glass'
  if(i>=77&&i<=82||i>=136&&i<=141||i>=156&&i<=165)return 'lamps'
  if(i>=142&&i<=155)return lo&&Math.max(Math.abs(lo[2]),Math.abs(hi[2]))<.718&&lo[0]>2?'gate':'tails'
  if(i>=83&&i<=106)return 'seat'
  if(i>=120&&i<=206)return 'dash'
  if(i===7||i===8)return 'cab'
  return i===9||i===10||i>=207?'nose':i>=48&&i<=51?'rear':'shell'
 }
 if(id==='mazda3hatch'){
  if(i===7&&x< -1.13&&x> -1.96&&Math.abs(z)<.51&&y<.86)return
  if(i===67||i>=102||i>=22&&i<=25||i===19||i===20)return
  if(i>=33&&i<=66)return i<41?'rL':i<49?'rR':i<58?'fL':'fR'
  if(i>=81&&i<=90)return i<86?'fL':'fR'
  if(i>=93)return 'gate'
  if(i===72||i===73)return 'hood'
  if(i===68||i===80)return 'roof'
  if(i===6||i===8)return 'glass'
  if(i<=3||i===9||i===10)return 'dash'
  if(i===13||i===14||i===21)return 'seat'
  if([11,12,16,17,18].includes(i))return 'cab'
  return i===26||i===32?'rear':i===27||i===28?'nose':i>=75&&i<=77?'tails':i===78||i===79?'lamps':'shell'
 }
 const card=broncoDoor(id,i,x,y,z,lo,hi)
 if(card)return card
 if(id==='bronco2'){
  // Discard the source model's second exhaust, skid and drivetrain.
  if(i===16&&lo&&hi[1]<=.82&&Math.max(Math.abs(lo[2]),Math.abs(hi[2]))<=.69)return
  if(i===10||i>=17&&i<=19||i>=152||i>=146&&i<150||i>=115&&i<=123)return
  // Separate the complete inner card, pocket, latch, stitching and decals.
  // The cowl mirrors, roll cage, jambs and seat belts stay on the tub.
  if(lo&&i!==47&&i>=46&&i<=66&&lo[2]*hi[2]>0&&Math.abs(z)>.685&&
    lo[0]>-.61&&hi[0]<.65&&lo[1]>.56&&hi[1]<1.375&&
    (x>-.46||hi[0]>.05)&&!(i===65&&hi[1]<.68))return 'f'+side
  if(i===86)return lo&&lo[2]*hi[2]>0&&Math.abs(z)>.62?'f'+side:'roof'
  if(i===93&&lo&&lo[2]*hi[2]>0&&Math.abs(z)>.67&&lo[0]>-.59&&hi[0]<.6&&hi[1]<1.8)return 'f'+side
  if(i>=150)return x>-.43&&x<.63&&Math.abs(z)>.63?'f'+side:'glass'
  if(i>=22&&i<=25)return 'f'+side
  if(i>=41&&i<=45)return 'hood'
  if(i>=79&&i<=95)return 'roof'
  if(i>=96&&i<=107)return 'seat'
  if(i>=110&&i<=114)return 'dash'
  if(i>=46&&i<=67)return 'cab'
  return i>=129?'gate':i>=124?'tails':i<6?'nose':i<12?'rear':i>=37&&i<=40?'lamps':'shell'
 }
 const w=Math.abs(z)
 if(i===65||i===66||y<.38&&Math.abs(x)<1.82)return
 if(i===28&&hi[1]<.61)return
 // The four-door file includes a second low transmission, tank and prop shaft.
 if(lo[1]<.46&&hi[1]<.59&&Math.max(Math.abs(lo[2]),Math.abs(hi[2]))<.58&&lo[0]>-1.62&&hi[0]<1.7)return
 if([2,3,5,184,185].includes(i)||i===4&&x>0||i>=171&&i<=173&&x>2&&w>.67)return 'tails'
 if([7,8,67,68,165,166,167,168,169,170].includes(i)||i===4&&x<0||i>=171&&i<=173&&x< -1.9&&y>.88&&w<.85)return 'lamps'
 if((i===1||i>=26&&i<=29||i>=152&&i<=164))return x>1.82&&w<.52?'gate':undefined
 if(hi[1]<.88&&hi[0]-lo[0]<.88&&w>.62&&Math.hypot(Math.abs(x)-1.475,y-.421)<.425)return
 if(i>=106&&i<=112)return ['fL','rL','fR','rR','fL','fR','rR'][i-106]
 if(i===174||i===177)return 'r'+side
 if(i===175||i===178)return 'f'+side
 if(i===176)return 'glass'
 if(i===122)return 'r'+side
 if(i===113)return 'r'+side
 // Keep each welded panel intact, including door cards, seals and handles.
 const outboard=Math.min(Math.abs(lo[2]),Math.abs(hi[2]))
 if(i===54&&Math.abs(z)>.66&&lo[0]>.72&&hi[0]<1.1&&lo[1]>1&&hi[1]<1.11)return 'r'+side
 const inDoor=lo[2]*hi[2]>0&&outboard>.625&&w<.91&&lo[1]>.553&&hi[1]<1.46&&lo[0]>-.81&&hi[0]<1.206
 if(inDoor&&hi[0]-lo[0]<1.11&&!(lo[0]<.18&&hi[0]>.37)&&!(i===31||i===54||i===52)){
  if(x<.18||x>.37||w>.83)return (x<.28?'f':'r')+side
 }
 if(hi[0]<-.88&&lo[1]>1.154&&w<.76&&i!==176)return 'hood'
 if(lo[0]>2.09&&w<.66&&lo[1]>.65&&hi[1]<1.47)return 'gate'
 if(i>=174&&i<=182)return 'glass'
 if(i>=30&&i<=64)return x<-.37?'dash':w<.69&&y>.52?'seat':'cab'
 return y>1.72?'roof':x< -2&&y<.87?'nose':x>2&&y<.65?'rear':'shell'
}
// Compact in first-use order. Share one pair of typed lookups across all
// pieces of a primitive, including the mirrored lamp assemblies.
function partition(g,groups,emit){
 const length=g.attributes.position.count
 const remap=new Int32Array(length).fill(-1),source=new Uint32Array(length)
 for(const [key,indices] of groups){
  const sub=new BufferGeometry()
  let count=0,identity=groups.size===1
  for(let n=0;n<indices.length;n++){
   const old=indices[n]
   if(remap[old]===-1){
    if(old!==count)identity=false
    source[count]=old
    remap[old]=count++
   }
   indices[n]=remap[old]
  }
  for(const [name,attr] of Object.entries(g.attributes)){
   const size=attr.itemSize
   const plain=!attr.isInterleavedBufferAttribute&&!attr.normalized&&attr.array instanceof Float32Array
   if(plain&&identity&&count===attr.count){
    sub.setAttribute(name,attr)
    continue
   }
   const values=new Float32Array(size*count)
   for(let next=0;next<count;next++){
    const old=source[next]
    for(let j=0;j<size;j++)values[next*size+j]=plain?attr.array[old*size+j]:attr.getComponent(old,j)
   }
   sub.setAttribute(name,new BufferAttribute(values,size))
  }
  if(groups.size>1)for(let i=0;i<count;i++)remap[source[i]]=-1
  sub.setIndex(indices)
  emit(key,sub)
 }
}

// The loader already resolves texture, UV and shader variants to different
// material objects. Reuse only untouched opaque copies of the same source.
// Keep each original material as well. Its ID controls opaque draw order
// for overlapping edges when the camera pulls back to the knolling sheet.
function shareTrim(output,sources,materials){
 const first=new Map(),copies=[]
 for(const [key,mesh] of output){
  const mat=mesh.material,source=sources.get(mat)
  if(source&&!key.startsWith('lamps')&&!key.startsWith('tails')&&
     !mat.transparent&&!mat.transmission&&!mat.vertexColors&&!mat.userData.bodyPaint&&
     !mat.emissive?.getHex()&&mat.color.equals(source.color)&&mat.map===source.map&&
     mat.side===source.side&&mat.roughness===source.roughness&&mat.metalness===source.metalness){
   if(!first.has(source))first.set(source,mat)
   const shared=first.get(source)
   if(shared!==mat)copies.push({mesh,original:mat,shared})
  }
  materials.add(mat)
 }
 // Only substitute for the draw call. Selection, films, lighting, and
 // component inspection always see the exact imported material objects.
 return function renderInstalled(draw){
  try{
   for(const {mesh,original,shared} of copies)if(mesh.material===original)mesh.material=shared
   draw()
  }finally{
   for(const {mesh,original,shared} of copies)if(mesh.material===shared)mesh.material=original
  }
 }
}

export async function prepare(id,{signal}={}){
 const local=typeof document==='undefined'
 const file='refined/'+id+'.glb'
 const response=local?new Response(process.getBuiltinModule('fs').readFileSync(new URL('../../public/'+file,import.meta.url))):await fetch((import.meta.env.BASE_URL||'./')+file,{signal})
 if(!response.ok)throw Error(file+' '+response.status)
 const loader=new GLTFLoader()
 if(local)loader.register(()=>({name:'geometryOnly',loadTexture:()=>Promise.resolve(null)}))
 const {scene}=await loader.parseAsync(await response.arrayBuffer(),'')
 const [unit,center,half,hub,radius]=fit[id]
 const scale= Math.abs(unit), ratio=({edge:1.42494,mazda3hatch:1.363,bronco2:1.27508,broncosport:1.47447})[id]/half
 const transform=new Matrix4().makeRotationY(unit>0?-Math.PI/2:Math.PI/2)
 transform.premultiply(new Matrix4().makeScale(scale*ratio,scale,scale))
 transform.setPosition(Math.sign(unit)*center*ratio,radius-hub,0)
 scene.updateMatrixWorld(true)
 const output=[],textures=new Set(),materials=new Set(),sources=new Map()
 let index=0
 scene.traverse(mesh=>{
  if(!mesh.isMesh)return
  const i=index++,mat=mesh.material.clone()
  if(id.startsWith('bronco'))mat.userData.donorIndex=i
  sources.set(mat,mesh.material)
  for(const t of Object.values(mat))if(t?.isTexture)textures.add(t)
  const glass=id==='edge'?/windowglass|darkglass/i.test(mat.name):id==='mazda3hatch'?[6,8,36,37,42,43,49,50,58,59,93,94].includes(i):id==='bronco2'?[142,143,150,151].includes(i):i>=167&&i<=182
  if(id==='edge'&&[142,149,77,136].includes(i)&&/clearglass/i.test(mat.name)){
   mat.color.set(0xe4edf4)
   Object.assign(mat,{transparent:true,opacity:.14,depthWrite:false,roughness:.14,metalness:.05})
  }
  if(id==='edge'&&/redglass/i.test(mat.name)){
   mat.color.set(0xc10916)
   mat.emissive.set(0x760209)
   Object.assign(mat,{transparent:false,opacity:1,roughness:.22,metalness:.18})
  }
  if(id==='broncosport'&&[2,3,5,184,185].includes(i)){
   mat.color.set(0xb10e16)
   mat.emissive.set(0x670309)
  }
  if(id==='broncosport'&&i>=152&&i<=164)mat.color.set(0x202124)
  if(id==='bronco2'&&i===133)mat.userData.bodyPaint=true
  if(glass){
   Object.assign(mat,{transparent:true,opacity:id==='mazda3hatch'?.19:.35,depthWrite:false,side:DoubleSide,roughness:.17,metalness:.1,forceSinglePass:true})
   mat.color.set(0x7995a5)
  }
  if(/carpaint\.002|1218030001|Pintura/.test(mat.name)||id==='bronco2'&&[25,27,32,45].includes(i))mat.userData.bodyPaint=true
  const whole=id!=='broncosport'&&role(id,i)
  const cabin=['cab','seat','dash'].includes(whole)
  if(id==='edge'&&[61,227,230].includes(i)){
   mat.color.set(i===227?0x2687cd:0x15191d)
   Object.assign(mat,{map:null,roughness:.68,metalness:0,side:DoubleSide})
  }
  const lampSplit=id==='edge'&&(i===80||i===139||i>=142&&i<=155)
  const split=lampSplit||cabin||id==='mazda3hatch'&&i===7||id==='broncosport'||id==='bronco2'&&(i===16||i>=22&&i<=25||i===86||i===93||i===150||i===151)
  // Skip discarded donor meshes before copying or transforming their buffers.
  if(!split&&!whole)return
  const g=mesh.geometry.clone().applyMatrix4(new Matrix4().multiplyMatrices(transform,mesh.matrixWorld))
  cleanFordDonor(id,i,g)
  if(!split){
   output.push([whole,new Mesh(g,mat)])
   return
  }
  const p=g.attributes.position,idx=g.index,groups=new Map()
  if(lampSplit||cabin||id.startsWith('bronco'))islands(g,({lo,hi,indices})=>{
   const x=(lo[0]+hi[0])/2,y=(lo[1]+hi[1])/2,z=(lo[2]+hi[2])/2
   const key=cabinPart(id,i,role(id,i,x,y,z,lo,hi),x,y,z,lo,hi)
   if(!key)return
   if(!groups.has(key))groups.set(key,[])
   const bucket=groups.get(key)
   for(const index of indices)bucket.push(index)
  },!(id==='bronco2'&&i===47))
  else for(let n=0;n<(idx?.count??p.count);n+=3){
   const a=idx?idx.getX(n):n,b=idx?idx.getX(n+1):n+1,c=idx?idx.getX(n+2):n+2
   const key=role(id,i,(p.getX(a)+p.getX(b)+p.getX(c))/3,(p.getY(a)+p.getY(b)+p.getY(c))/3,(p.getZ(a)+p.getZ(b)+p.getZ(c))/3)
   if(!key)continue
   if(!groups.has(key))groups.set(key,[])
   groups.get(key).push(a,b,c)
  }
  if(!groups.size){g.dispose();return}
  partition(g,groups,(key,sub)=>{
   if(key==='lampCase'){
    const casing=new MeshStandardMaterial({color:0x191c1f,roughness:.69,side:DoubleSide})
    materials.add(casing)
    output.push(['lamps',new Mesh(sub,casing)])
   }else output.push([key,new Mesh(sub,mat)])
  })
 })
 if(id==='edge'||id.startsWith('bronco'))fordDetails(id,output,materials)
 // Close the bulkhead below the cowl and seal the footwells.
 const [firewall,deck,top,end,width]={
  edge:[-1.03,.36,1.01,1.66,1.46],mazda3hatch:[-.99,.265,.82,1.6,1.36],
  bronco2:[-.72,.51,1.18,1.54,1.54],broncosport:[-.84,.49,1.11,1.87,1.51]
 }[id]
 hoodLiner(id,output,materials)
 if(id.startsWith('bronco'))broncoCabin(id,output,materials)
 if(id.startsWith('bronco'))splitRoof(output,id==='broncosport')
 broncoLiftglass(id,output,materials)
 reinforce(id,output,materials,firewall,deck)
 const liner=new MeshStandardMaterial({color:0x202328,roughness:.94})
 materials.add(liner)
 const panel=(x,y,l,h,w,key='floor',z=0)=>{
  const mesh=new Mesh(new BoxGeometry(l,h,w),liner)
  mesh.geometry.translate(x,y,z)
  output.push([key,mesh])
 }
 if(id==='mazda3hatch')panel(firewall,(deck+top)/2,.028,top-deck,width,'firewall')
 if(id.startsWith('bronco')){
  // Keep the raised cargo deck above the M220, including the riser behind the footwell.
  const step=half*ratio-.28
  const sill=.741,halfWidth=.294,run=.153-firewall,flat=width/2-halfWidth
  // Seal the forward floor around the sloped gearbox and transfer housing.
  for(const s of [-1,1]){
   const z=s*(halfWidth+flat/2)
   panel(firewall,(deck+top)/2,.028,top-deck,flat,'firewall',z)
   panel(firewall+run/2,deck,run,.035,flat,'floor',z)
   panel(firewall+run/2,(deck+sill)/2,run,sill-deck,.016,'floor',s*halfWidth)
  }
  panel(firewall,(top+sill)/2,.028,top-sill,2*halfWidth,'firewall')
  panel(firewall+run/2,sill,run,.019,halfWidth*2+.016)
  const tunnel=.568,span=step-.153
  panel(.153,(sill+tunnel)/2,.018,sill-tunnel,2*halfWidth)
  panel(.153+span/2,tunnel,span,.018,halfWidth*2)
  for(const s of [-1,1]){
   panel(.153+span/2,deck,span,.035,flat,'floor',s*(halfWidth+flat/2))
   panel(.153+span/2,(deck+tunnel)/2,span,tunnel-deck,.016,'floor',s*halfWidth)
  }
  panel(step,(deck+.618)/2,.028,.618-deck,width)
  panel((step+end)/2,.618,end-step,.035,width)
 }else if(id==='edge'){
  const tunnel=.49,hw=.177,flat=width/2-hw
  for(const s of [-1,1]){
   const z=s*(hw+flat/2)
   panel(firewall,(deck+top)/2,.028,top-deck,flat,'firewall',z)
   panel((firewall+end)/2,deck,end-firewall,.035,flat,'floor',z)
   panel((firewall+end)/2,(deck+tunnel)/2,end-firewall,tunnel-deck,.017,'floor',s*hw)
  }
  panel(firewall,(top+tunnel)/2,.028,top-tunnel,2*hw,'firewall')
  panel((firewall+end)/2,tunnel,end-firewall,.019,2*hw)
 }else panel((firewall+end)/2,deck,end-firewall,.035,width)
 if(id.startsWith('bronco')){
  const well=new MeshStandardMaterial({color:0x14171b,roughness:.97,side:DoubleSide})
  materials.add(well)
  for(const axle of [-1,1])for(const side of [-1,1]){
   const x=axle*(id==='bronco2'?1.27508:1.47447)
   // Roll the liner past horizontal. The old arc had open ends above
   // the hub, leaving a line of sight into the engine bay from below.
   const lip=.549
   const backing=new CircleGeometry(lip,64,0,Math.PI)
   backing.translate(x,.407,side*.615)
   const arch=new CylinderGeometry(.467,.467,.292,64,1,true,Math.PI/2,Math.PI)
   arch.rotateX(Math.PI/2)
   arch.translate(x,.407,side*.759)
   const flange=new RingGeometry(.467,lip,64,1,0,Math.PI)
   // The donor front fender arches higher than the rear one at the crown.
   if(axle<0){
    const p=flange.attributes.position
    for(let i=0;i<p.count;i++){
     if(Math.hypot(p.getX(i),p.getY(i))>.5)p.setY(i,p.getY(i)+.076*(p.getY(i)/.549)**3)
    }
   }
   flange.translate(x,.407,side*.786)
   // Molded splash returns meet the rocker and the inside of each
   // bumper. Stop short of the wishbones, trailing links and tire.
   for(const d of [-1,1]){
    const height=axle<0&&d<0?.087:.103
    const y=.407-height/2
    const end=new BoxGeometry(.012,height,.29)
    end.translate(x+d*.473,y,side*.76)
    const cheek=new BoxGeometry(.191,height,.014)
    cheek.translate(x+d*.452,y,side*.615)
    const tab=new BoxGeometry(lip-.467,height,.012)
    tab.translate(x+d*(lip+.467)/2,y,side*.786)
    for(const g of [end,cheek,tab])output.push(['shell',new Mesh(g,well)])
   }
   for(const geometry of [backing,arch,flange])output.push(['shell',new Mesh(geometry,well)])
  }
 }
 // Keep both lamp assemblies independently selectable and separable.
 // The donor can store mirrored lights in one primitive. Split index
 // streams by side while preserving every triangle, UV and normal.
 for(let i=output.length-1;i>=0;i--){
  const [key,mesh]=output[i]
  if(key!=='lamps'&&key!=='tails')continue
  const g=mesh.geometry,p=g.attributes.position,idx=g.index
  const sides=[[],[]]
  for(let k=0;k<(idx?.count??p.count);k+=3){
   const a=idx?idx.getX(k):k,b=idx?idx.getX(k+1):k+1,c=idx?idx.getX(k+2):k+2
   sides[p.getZ(a)+p.getZ(b)+p.getZ(c)>=0?0:1].push(a,b,c)
  }
  if(!sides[0].length||!sides[1].length){
   output[i][0]=key+(sides[0].length?'L':'R')
   continue
  }
  const split=[]
  partition(g,new Map(sides.entries()),(side,copy)=>{
   const part=mesh.clone()
   part.geometry=copy
   split.push([key+(side?'R':'L'),part])
  })
  output.splice(i,1,...split)
  g.dispose()
 }
 const renderInstalled=shareTrim(output,sources,materials)
 sources.clear()
 function dispose(){
  for(const t of textures){t.source?.data?.close?.();t.dispose()}
  for(const m of materials)m.dispose()
  for(const [,mesh] of output)mesh.geometry.dispose()
 }
 if(signal?.aborted){dispose();signal.throwIfAborted()}
 return {includesCabin:true,renderInstalled,dispose,install(part){
  const groups=new Map()
  for(const [key,mesh] of output){
   if(!groups.has(key)){
    const s=key.endsWith('L')?1:-1,front=key.startsWith('f')
    const [name,offset,system='body']=labels[key]??[(s>0?'Driver ':'Passenger ')+(front?'front':'rear')+' door',[front?-.26:.28,.05,s*1.53]]
    const group=part(name,system,offset)
    if(key==='gate'&&id.startsWith('bronco'))Object.assign(group.userData,{sideHinge:new Vector3(id==='bronco2'?1.88:2.17,.91,-.64),swingAngle:1.31})
    if(['roof','topLeft','topRight','middleRoof'].includes(key))group.userData.cabinCover='roof'
    if(!labels[key]){
     const hinge={edge:[-.92,.15,.91],mazda3hatch:[-.85,.2,.85],bronco2:[-.59,0,.89],broncosport:[-.79,.28,.87]}[id]
     Object.assign(group.userData,{door:front?'front':'rear',doorSide:s,cabinCover:s>0?'left':'right',doorHinge:new Vector3(hinge[front?0:1],.6,s*hinge[2])})
    }
    groups.set(key,group)
   }
   const owner=groups.get(key)
   mesh.name=owner.name
   owner.add(mesh)
  }
 }}
}
