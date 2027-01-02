import {BufferGeometry,DoubleSide,Float32BufferAttribute,Group,MeshStandardMaterial} from 'three'
import {Casting} from './castings.js'
import {moveIslands} from './fleetFit.js'

// Measured against the installed seats, rear suspension, wheelhouses and
// glass. Millimetres, +X aft. These are trim fits, not OEM cargo dimensions.
// Back of last row, load lip, floor, belt line, clear half width at the
// wheels, outer lining, half width at sill, split fraction (0 = one board).
const wells={
  altima:[1320,2372,553,922,504,703,573,0],
  brz:[1067,1956,607,858,432,627,418,0],
  m3:[1460,2280,646,992,485,663,494,0],
  is350:[1461,2293,617,909,471,664,493,0],
  is500:[1462,2290,624,909,469,664,493,0],
  mazda3:[1424,2229,625,926,478,684,504,0],
  forte:[1417,2257,616,924,462,663,513,0],
  legacy:[1440,2341,643,921,506,712,561,0],
  k4:[1425,2308,648,929,487,713,541,0],
  versa:[1376,2177,624,954,441,631,486,0],
  forester:[1402,2231,709,1002,533,722,589,.62],
  impreza:[1402,2065,652,936,496,666,546,.59],
  outback:[1439,2345,716,1022,537,746,612,.64],
  kicks:[1374,2038,666,1045,479,687,524,.56],
  murano:[1477,2329,747,1101,531,764,621,.61],
  pathfinder:[1865,2449,779,1138,557,781,662,.49],
  rogue:[1417,2181,710,1031,521,714,583,.53],
  seltos:[1380,2083,696,966,474,689,548,.58],
  sorento:[1819,2358,737,1041,534,752,627,.46],
  soul:[1367,1913,669,919,492,683,534,.54],
  sportage:[1443,2258,703,1018,519,727,592,.56],
  telluride:[1863,2457,767,1094,567,793,655,.44],
  explorer:[1926,2525,703,1049,592,785,644,.49],
  grandhighlander:[1887,2514,752,1092,571,778,645,.48],
}
const fabric=0x343940,edge=0x20252b,lip=0x171b20,alloy=0x909aa2
// Measured upper edge of the stationary bumper below the moving panel.
const aprons={
  altima:500,brz:460,m3:600,forester:460,impreza:360,outback:460,kicks:440,
  murano:460,pathfinder:460,rogue:460,seltos:420,sorento:440,soul:400,
  sportage:440,telluride:480,explorer:600,grandhighlander:740,
}
function strip(c,color,rows){
  const n=rows[0].length,indices=[]
  for(let j=1;j<rows.length;j++)for(let i=1;i<n;i++){
    const a=(j-1)*n+i-1
    indices.push(a,a+1,a+n,a+n,a+1,a+n+1)
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(rows.flat(2),3))
  g.setIndex(indices)
  g.computeVertexNormals()
  c.put(g,color)
}
function well(c,[a,b,h,top,n,w,sill,split],low,bumper){
  const length=b-a,x=t=>a+t*length
  // Ramp over each wheel arch then flare back out before the scuff plate.
  const rows=[[a-16,n+32,w],[x(.12),n,w],[x(.37),n,w],
    [x(.51),n+39,w],[x(.66),w-105,w-9],[x(.84),w-97,w-24],
    [b-67,sill+20,sill+89],[b,sill,sill+46]]
  strip(c,fabric,rows.map(([u,v])=>[[u,h-52,-v],[u,h,-v],[u,h,v],[u,h-52,v]]))
  for(const s of [-1,1]){
    strip(c,edge,rows.map(([u,v,out])=>[[u,h-36,s*(v-9)],[u,h+26,s*(v-9)],
      [u,h+92,s*v],[u,top-36,s*(out-67)],[u,top-13,s*(out-55)],
      [u,top,s*out],[u,h-67,s*out]]))
    c.path(lip,rows.map(([u,v])=>[u,h+5,s*(v-10)]),5,16,6)
    for(const [u,v] of [[x(.15),n-48],[b-111,sill-61]]){
      c.box(lip,[u,h+2,s*v],[48,8,53],3)
      c.rod(alloy,[u,h+9,s*v-14],[u,h+9,s*v+14],4,4,7)
      for(const z of [-14,14])c.rod(alloy,[u,h+9,s*v+z],[u-9,h+3,s*v+z],4,4,7)
    }
    c.box(edge,[x(.31),top-46,s*(w-66)],[109,48,30],6)
    c.box(s<0?0xffefd8:lip,[x(.31),top-46,s*(w-82)],[82,24,5],2)
    if(s>0&&!low)for(let i=-2;i<=2;i++)c.box(fabric,[x(.31)+i*12,top-46,w-85],[6,22,4])
  }
  c.box(edge,[a,h+(top-h-28)*.5,0],[33,top-h+42,2*w-26],10)
  c.box(edge,[b-12,h-33,0],[72,87,sill*2+74],10)
  if(bumper){
    strip(c,edge,[-1,-.86,-.58,0,.58,.86,1].map(t=>{
      const u=b-77*t*t,z=t*(sill+42)
      return [[b-49,h-18,z],[u+13,h-69,z],[u+15,bumper-23,z],
        [u+(b<2000?67:52),bumper-60,z],[u-77,bumper-78,z]]
    }))
    for(const s of [-1,1]){
      c.box(lip,[b-51,(h+bumper)/2,s*(sill-7)],[93,h-bumper+31,66],7)
    }
  }
  c.box(lip,[b-26,h+11,0],[73,11,sill*2-48],4)
  const count=low?9:16
  for(let i=-count;i<=count;i++){
    if(Math.abs(i)<2)continue
    c.box(0x373c43,[b-23,h+17,(sill-47)*i/count],[49,3,7])
  }
  c.box(0x0f1419,[b-23,h+16,0],[51,6,86],3)
  c.rod(alloy,[b-24,h+25,-19],[b-24,h+25,19],4,4,8)
  c.box(lip,[b-131,h+2,0],[57,7,131],3)
  c.box(edge,[b-122,h+6,0],[18,5,106],2)
  if(split)c.box(edge,[x(split),h+1,0],[4,3,2*n])
}

export function finishCargo({parts,id,profile}){
  const fit=wells[id]
  if(!fit)return
  // Keep the liner on the existing stationary floor, including in X-ray
  // and flat lay. The moving panel must never carry the luggage with it.
  const name=id==='altima'?'Parcel shelf and trunk partition':
    id==='brz'?'Stepped floor and transmission tunnel':id==='m3'?'Cabin floor, console and trim':'Cabin carpet and rear shelf'
  const floor=parts.find(p=>p.name===name)?.group
  if(!floor)return
  // The M3 archive combines two coarse wheel tubs and the cabin in a
  // single mesh. Replace just the two isolated tubs inside this lining.
  if(id==='m3'){
    const mesh=floor.getObjectByName('cabin_12'),removed=new Group()
    if(mesh)moveIslands(mesh.parent,removed,mesh.material,({min,max})=>
      min.x>1.24&&min.x<1.27&&max.x>2.27&&max.x<2.31&&min.y>.57&&max.y<1.04&&
      Math.min(Math.abs(min.z),Math.abs(max.z))>.39&&Math.max(Math.abs(min.z),Math.abs(max.z))<.59)
    for(const m of removed.children)m.geometry.dispose()
  }
  const c=new Casting()
  well(c,fit,profile?.tier==='Low',aprons[id])
  const mesh=c.bake(floor,new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.79,metalness:.09}))
  mesh.name='Fitted cargo well and threshold'
  mesh.geometry.scale(.001,.001,.001)
}
