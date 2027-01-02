import {BufferGeometry,DoubleSide,Float32BufferAttribute,MeshStandardMaterial,Vector3} from 'three'
import {Casting,Y,Z,lerp,vec} from './castings.js'
import {hoodContour} from './hoodContour.js'

// Only triangle-split painted archives need a shading repair. Match split
// normals across UV islands, never across a crease. The indices, original
// paint materials, moving-part boundaries and silhouettes stay untouched.
function finishPaint(parts){
  const n=new Vector3(),m=new Vector3()
  for(const p of parts){
    if(p.system!=='body')continue
    for(const mesh of p.group.children){
      if(!mesh.material?.userData.bodyPaint||mesh.material.transparent)continue
      const {index,attributes:{position,normal}}=mesh.geometry
      if(!normal||!index||position.count<120||position.count<.78*index.count)continue
      const keys=new Map(),next=new Int32Array(position.count)
      const sums=new Float32Array(position.count*3),sheet=new Int32Array(position.count)
      for(let i=0;i<position.count;i++){
        const key=(Math.round(position.getX(i)*1e4)*65536+Math.round(position.getY(i)*1e4))*65536+Math.round(position.getZ(i)*1e4)
        n.fromBufferAttribute(normal,i)
        const start=keys.get(key)??-1
        let k=start
        while(k>=0&&n.dot(m.fromBufferAttribute(normal,k))<.95)k=next[k]
        if(k<0){
          next[i]=start
          keys.set(key,i)
          k=i
        }
        sheet[i]=k*3
        m.fromArray(sums,k*3).add(n).toArray(sums,k*3)
      }
      for(let i=0;i<position.count;i++){
        n.fromArray(sums,sheet[i]).normalize()
        normal.setXYZ(i,n.x,n.y,n.z)
      }
      normal.needsUpdate=true
    }
  }
}

const sides=[-1,1]
const seal=0x13171d,graphite=0x313740,steel=0x949da5
// Leave induction and extractor openings uncovered.
const vented=new Set(['elantran','fk8','civictyper','mustang','gryaris','grcorolla','f150'])
// Leave the detailed donor pressings and existing acoustic pads intact.
// On these models add perimeter fittings only, never a second center pad.
const formed=new Set(['supra','camry','gt63','gt86','gr86','f90','m3','k5','raptor','durango',
  'wrx','grandhighlander','explorer','model3','is500','mazda3hatch','bronco2','broncosport','edge'])
const racing=new Set(['gt3rs','sto','amggt3','zr1','chiron','divo'])
const electric=new Set(['juniper','bz4x','models','modelx','cybertruck','taycanct','ioniq5n'])
// Model S and Model X have independent hinge motion, not the panel stay solver.
const gas=new Set(['model3','f150','raptor','f90','g90','x6','m2','m3','rs3','rs5','rs7r',
  'gt63','supra','taycanct','gx550','ls500h','is350','is500'])

function pressing(c,form,id){
  const {point,dx,dz}=form
  const open=vented.has(id),frunk=electric.has(id)
  const pad=frunk?0x272d35:0x22262a
  const positions=[],faces=[],byCell=new Map()
  const first=6,last=25
  for(let i=first;i<=last;i++){
    // Vary the width continuously between stations to avoid stair-step
    // edges around the turned corners of the insulating pad.
    const t=(i-first)/(last-first)
    const shoulder=frunk?1.7:Math.min(3.5,3*dx/dz)
    const width=10+2*t+shoulder*Math.sqrt(1-(2*t-1)**4)
    for(let j=-14;j<=14;j++){
      const side=Math.abs(j)
      if(open&&side<6)continue
      const rim=side===14||i===first||i===last||open&&side===6
      const bead=side===9||i===first+2||i===last-2
      const w=open?6+(width-6)*(side-6)/8:width*side/14
      const lane=Math.floor(w),s=j<0?-1:1
      const depth=rim ? .012 : bead ? .026 : .02
      const a=point(i,s*lane,depth),b=point(i,s*(lane+1),depth)
      if(!a||!b||Math.abs(a[1]-b[1])>dz)continue
      const p=[a[0],a[1]+(b[1]-a[1])*(w-lane),a[2]+(b[2]-a[2])*(w-lane)]
      const index=positions.length/3
      positions.push(...p)
      const key=i*64+j
      byCell.set(key,index)
      const left=byCell.get(key-1),back=byCell.get(key-64),corner=byCell.get(key-65)
      if(left===undefined||back===undefined||corner===undefined)continue
      // Keep the pressing out of through-slots and steep intake walls.
      if(Math.abs(p[1]-positions[left*3+1])>dz||
         Math.abs(p[1]-positions[back*3+1])>dx||
         Math.abs(p[1]-positions[corner*3+1])>dx+dz)continue
      faces.push(index,back,corner,index,corner,left)
    }
  }
  if(faces.length){
    const panel=new BufferGeometry()
    panel.setAttribute('position',new Float32BufferAttribute(positions,3))
    panel.setIndex(faces)
    panel.computeVertexNormals()
    c.put(panel,pad)
  }

  // Captive two-stage push pins and pressed ribs.
  for(const s of sides){
    for(const [i,j] of [[first+2,9],[15,12],[last-2,9]]){
      const p=point(i,s*j,.023,.014)
      if(!p||!byCell.has(i*64+s*j))continue
      c.disk(seal,p,Y,.016,.009,10)
      c.disk(graphite,[p[0],p[1]-.005,p[2]],Y,.009,.004,8)
    }
    const rib=[]
    for(let i=first+1;i<last;i++){
      const p=point(i,s*9,.027,.007)
      if(!p||rib.length&&Math.abs(p[1]-rib.at(-1)[1])>dx)break
      rib.push(p)
    }
    if(rib.length>2)c.path(graphite,rib,.007,rib.length,6)
  }
}

function fittings(c,{point,dz},id){
  for(const s of sides){
    const stop=point(5,s*8,.02,.021)
    if(stop)c.disk(seal,stop,Y,.021,.029,10)
    // The AMG has a recessed louvre at the usual mounting position.
    const clip=point(23,s*(id==='amggt3'?15:13),.021,.027)
    if(clip){
      c.disk(graphite,clip,Y,.027,.013,10)
      c.disk(steel,[clip[0],clip[1]-.009,clip[2]],Y,.011,.008,6)
    }
  }
  const strip=[]
  for(let j=-12;j<=12;j++){
    const p=point(26,j,.015,.009)
    if(!p||strip.length&&Math.abs(p[1]-strip.at(-1)[1])>dz)break
    strip.push(p)
  }
  if(strip.length>2)c.path(seal,strip,.009,strip.length,6)
  // Existing Ford liners include a striker. The Corvette hinges at the nose.
  if(['bronco2','broncosport','edge'].includes(id))return
  const latch=point(id==='zr1'?25:4,0,.019,.041)
  if(latch){
    const [x,y]=latch
    c.box(graphite,latch,[.054,.011,.107],.004)
    c.path(steel,[[x,y,-.024],[x,y-.032,-.022],[x,y-.032,.022],[x,y,.024]],.004,9,6)
    for(const s of sides)c.disk(steel,[x,y-.006,s*.043],Y,.006,.005,6)
  }
}
// Cylinders ride on the lid. The piston ends stay on the body, using
// the same joint solver as the rear liftglass and Seal bonnet.
function supports(hood,form,c,finish,id){
  const pivot=form.max.clone().setZ(0),axis=vec(Z)
  const angle=hood.userData.doorAngle??-.83
  // Route each X290 support inboard of the raised air spring top mount.
  const lanes=id==='gt63'?[13,12]:[15,14,13,12]
  for(const lane of lanes){
    const joints=[]
    for(const s of sides){
      const tip=form.point(10,lane*s,.024,.021),base=form.point(23,lane*s,.091,.02)
      if(!tip||!base)break
      const span=vec(base).distanceTo(vec(tip))
      const open=vec(tip).sub(pivot).applyAxisAngle(axis,angle).add(pivot)
      if(open.distanceTo(vec(base))>span*1.84)break
      let clear=true
      for(let k=1;k<13;k++){
        const p=form.point(10+k,lane*s)
        if(!p||p[1]-lerp(tip,base,k/13)[1]<.019)clear=false
      }
      if(clear)joints.push({tip,base})
    }
    if(joints.length!==2)continue
    for(const {base,tip} of joints){
      c.disk(graphite,tip,Z,.018,.046)
      c.disk(steel,tip,Z,.009,.051,8)
      for(const barrel of [true,false]){
        const lift=new Casting()
        if(barrel){
          lift.rod(seal,tip,lerp(tip,base,.94),.011)
          lift.rod(graphite,lerp(tip,base,.88),lerp(tip,base,.94),.013)
        }else{
          lift.disk(graphite,base,Z,.016,.044)
          lift.rod(steel,base,lerp(base,tip,.94),.005)
        }
        const mesh=lift.bake(hood,finish)
        mesh.name=barrel?'Bonnet support cylinder':'Bonnet support rod'
        mesh.userData.liftStay={base,tip,barrel}
      }
    }
    return
  }
}

export function hoodFittings(contour,id){
  const c=new Casting()
  if(!formed.has(id)&&!racing.has(id))pressing(c,contour,id)
  fittings(c,contour,id)
  return c
}

export function finishFleetExterior({parts,id}){
  if(id==='u9'||id==='seal')return
  const hood=parts.find(p=>p.system==='body'&&/\b(?:hood|bonnet)\b/i.test(p.name)&&
    !/latch|emblem|vent|scoop|extractor|roundel|liner|insulation|hinge|stay|strut/i.test(p.name))?.group
  // A fitted inner panel replaces the universal pressing, not paint smoothing.
  if(hood?.userData.fittedBonnet){finishPaint(parts);return}
  if(!hood||hood.getObjectByName('Bonnet inner pressing and retainers'))return
  const contour=hoodContour(hood)
  if(!contour)return
  finishPaint(parts)
  const c=hoodFittings(contour,id)
  if(!c.parts.length)return
  const finish=new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.58,metalness:.23})
  if(gas.has(id)&&!hood.children.some(m=>m.userData.liftStay))supports(hood,contour,c,finish,id)
  c.bake(hood,finish).name='Bonnet inner pressing and retainers'
}
