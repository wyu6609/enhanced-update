import {LatheGeometry,Vector2} from 'three'
import {Casting,X,Y,Z,add,rot,circle} from './castings.js'

const iron=0x465360,steel=0xd2dce5,alloy=0xa3b0ba,shadow=0x141d24,graphite=0x263241
const bronze=0xad7643,clip=0xc64126,sides=[-1,1],center=[0,0,0]

// All edits happen in the current rigid mesh's coordinates. Leave the gas
// volume, spring morphs, pivots, part labels, picking and draw count alone.
function casting(part){
  let mesh
  part?.group.traverse(node=>{
    if(!mesh&&node.isMesh&&node.geometry.attributes.color)mesh=node
  })
  return mesh
}
function bounds(mesh){
  const g=mesh.geometry
  if(!g.boundingBox)g.computeBoundingBox()
  return g.boundingBox
}
function replace(mesh,g){
  mesh.geometry.dispose()
  mesh.geometry=g
}
function append(mesh,finish){
  finish.parts.unshift(mesh.geometry)
  replace(mesh,finish.merge())
}

// MAHLE, Engine components: Damage scenarios (2024), piston section, p. 9.
// Keep the rig's compression height, bore and wrist axis. These are
// illustrative ring grooves and skirts, not manufacturer machining drawings.
function piston(mesh,id,mid,low){
  const ford=id==='f150',diesel=id==='everest',scale=mid?1000:1
  const {max,min}=bounds(mesh),top=max.y*scale,bottom=min.y*scale
  // The old transverse pin projects 1 mm past the liner on motorCore.
  // Its thrust pads reach the actual radius. Mid-engine ring clearance is
  // 0.4 mm. The F-150's 94 mm liners are defined in ford/v8.js.
  const boreRadius=mid?max.z*scale+.4:ford?47:max.x
  const r=boreRadius-.6,pin=mid?9:ford?12:11,n=low?16:32
  const a=new Casting(),land=top-17,base=land-2
  const turn=(c,points)=>a.lathe(c,center,Y,points,n)
  const arc=(c,points,theta,span,count)=>a.put(new LatheGeometry(
    points.map(([r,h])=>new Vector2(r,h)),count,theta,span),c)
  // Raised squish band, recessed bowl and the underside of the crown.
  const dish=diesel?8:2.4
  turn(alloy,[[r-5,base],[r,base],[r,top-1],[r-1,top],[r*.77,top],
    [r*.69,top-.6],[r*.58,top-dish],[0,top-dish],[0,top-12],[r-6,top-12],[r-5,base]])
  // Two split compression rings and two oil rails with staggered gaps.
  for(const [j,h] of [top-6,top-11,land].entries()){
    const w=j===2?1.8:1.15
    turn(shadow,[[r-.3,h-w],[r+.11,h-w],[r+.11,h+w],[r-.3,h+w]])
    for(const y of j===2?[h-1,h+1]:[h]){
      const b=j===2 ? .4:.7
      arc(j===2?steel:iron,[[r,y-b],[r+.36,y-b],[r+.36,y+b],[r,y+b]],
        j*Math.PI*2/3,Math.PI*2-.025,n)
    }
  }
  // Cut away the two pin faces. Only the curved thrust skirts extend
  // below the ring belt, leaving space for the little end of the rod.
  for(const s of sides){
    const at=s*Math.PI/2,dir=[0,0,s]
    arc(alloy,[[r-5,bottom],[r-1,bottom],[r,base],[r-5,base],[r-5,bottom]],at-.84,1.68,n/2)
    arc(graphite,[[r-.6,bottom+2],[r+.08,base-2]],at-.49,.98,n/2)
    for(const t of sides){
      const theta=at+t*.84,radial=[Math.sin(theta),0,Math.cos(theta)]
      a.box(alloy,add([0,(base+bottom)/2,0],radial,r-2.9),[.9,base-bottom,4.1],0,rot(Y,theta))
    }
    const end=r-4
    a.lathe(alloy,center,dir,[[pin,12],[pin+3,12],[pin+3,end-2],
      [pin+1,end],[pin,end],[pin,12]],n)
    a.lathe(iron,center,dir,[[pin-1,end-2],[pin+.3,end-2],[pin+.3,end],[pin-1,end],[pin-1,end-2]],n)
    for(const t of sides)a.bar(alloy,[s*(pin+1),2,t*(end-6)],[s*(r-7),base+1,t*10],4,5)
  }
  const e=r-4.8
  a.lathe(steel,center,Z,[[pin-3,-e],[pin,-e],[pin,e],[pin-3,e],[pin-3,-e]],n)
  const g=a.merge()
  if(ford||mid)g.rotateY(Math.PI/2)
  if(mid)g.scale(.001,.001,.001)
  return g
}

// Fit bearing shells to the original rod's two pivot centres, never to
// world space. A change of crank angle therefore moves the caps too.
function connectingRod(mesh,ford,mid,low){
  const a=new Casting(),length=bounds(mesh).max.y*(mid?1000:1)-(mid?14:ford?17:16)
  const crank=mid?22:ford?24:21,pin=mid?9:ford?12:11
  const width=mid?8:ford?11:9,n=low?16:28
  // A hollow bearing at either end allows the actual pin to show through.
  // Leave annular clearance around both journals when trimming the web.
  for(const [h,bore,r,lining] of [[0,crank,crank+7,steel],[length,pin,pin+5,bronze]]){
    const p=[0,h,0],d=width-.3
    a.lathe(alloy,p,Z,[[bore+1,-d],[r-1,-d],[r,-d+1],[r,d-1],[r-1,d],[bore+1,d],[bore+1,-d]],n)
    a.lathe(lining,p,Z,[[bore+.16,-width],[bore+1.5,-width],[bore+1.5,width],
      [bore+.16,width],[bore+.16,-width]],n)
  }
  const lo=crank+2,hi=length-pin-2
  a.box(iron,[0,(hi+lo)/2,0],[18,hi-lo,5])
  for(const s of sides){
    a.bar(steel,[s*10,lo,0],[s*7,hi,0],4,width*1.55)
    const x=s*(crank+5)
    a.box(alloy,[x,-2,0],[8,21,width*1.65])
    a.box(graphite,[x,0,0],[8.3,1,width*1.68])
    a.disk(iron,[x,-14,0],Y,3.7,5,10)
    a.disk(steel,[x,-18,0],Y,4.4,5,6)
  }
  const g=a.merge()
  if(ford||mid)g.rotateY(Math.PI/2)
  if(mid)g.scale(.001,.001,.001)
  return g
}

// motorCore uses millimetres with the crank along local Z. Follow each
// bank's actual stagger, including opposed cylinders and odd firing orders.
function valveCover(mesh,sliders,low){
  const a=new Casting(),{max,min}=bounds(mesh)
  const y=min.y+40.5,half=max.z-12
  for(const s of sides){
    a.box(shadow,[s*90,y-32,0],[2,2,2*half+22])
    a.box(iron,[s*85,y-4,0],[3,4,2*half+15])
  }
  const cap=[-53,y+21,-half+43]
  a.lathe(iron,cap,Y,[[22,7],[24,7],[24,10],[22,10],[22,7]],low?16:32)
  circle(low?8:16,t=>a.box(graphite,add(cap,[Math.cos(t),0,Math.sin(t)],23),[4,13,4],0,rot(Y,-t)))
  for(const slider of sliders){
    if(Math.abs(slider.rotation.z-mesh.parent.rotation.z)>1e-5)continue
    const z=slider.position.z
    // Potted coil face, retaining screw, plug collar and loom clip.
    a.box(graphite,[0,y+21,z],[30,2,27])
    a.box(iron,[0,y+22,z],[17,1,15])
    a.disk(steel,[-13,y+22,z+11],Y,3.4,2.5,6)
    a.box(clip,[23,y+23,z],[5,2,10])
    a.box(iron,[28,y+16,z+17],[13,12,4])
    if(!low)for(const s of sides)a.box(shadow,[s*11,y+22,z],[2,2,16])
  }
  append(mesh,a)
}

function fordCover(mesh,sliders){
  const a=new Casting(),{min,max}=bounds(mesh)
  const s=Math.sign(min.x+max.x)
  for(const slider of sliders){
    if(Math.sign(slider.rotation.x)!==s)continue
    const x=slider.position.x
    a.box(iron,[x,418,0],[29,2,23])
    a.disk(steel,[x-11,419,8],Y,3,3,6)
    a.box(shadow,[x+48,415,s*35],[7,15,18])
  }
  for(const t of sides)a.box(iron,[(min.x+max.x)/2,356,t*104],[465,2,2])
  append(mesh,a)
}

// collectionMidEngine uses metres and a longitudinal crank. The W16 has
// two narrow-angle staggered rows per head, the V10 one row per head.
function midCover(mesh,pistons,origin,s,w16){
  const a=new Casting(),tilt=s*Math.PI/4,q=rot(X,tilt)
  const up=[0,Math.SQRT1_2,s*Math.SQRT1_2],across=[0,-up[2],up[1]]
  const half=bounds(mesh).max.x-origin.x
  const at=(x,u,h)=>add(add([x,origin.y,origin.z],up,.359+h),across,u)
  for(const side of sides){
    const edge=side*(w16 ? .088:.069)
    a.box(iron,at(origin.x,edge,.001),[2*half-.027,.004,.009],0,q)
    for(let i=-2;i<=2;i++)a.disk(steel,at(origin.x+i*(half-.03)/2,edge,.004),up,.004,.005,6)
  }
  const line=[]
  for(const p of pistons){
    if(Math.sign(p.rotation.x)!==s)continue
    const x=p.position.x,z=Math.tan(p.rotation.x-tilt)*.359
    a.box(shadow,at(x,z,.003),[.042,.009,.036],0,q)
    a.box(iron,at(x,z,.008),[.035,.003,.026],0,q)
    a.box(clip,at(x+.019,z,.008),[.006,.004,.014],0,q)
    const socket=at(x+.024,z,.004)
    a.bar(graphite,socket,at(x+.024,.026,.004),.005,.006)
    line.push(at(x+.024,.026,.004))
  }
  if(line.length>1)a.rod(graphite,line[0],line.at(-1),.004)
  append(mesh,a)
}

// Machine dimensions follow teslaTraction, taycanctDrive, toyotaElectricDrive
// and collectionTraction. Porsche's hairpin layout uses rectangular end
// connections between teeth, with a smaller stack on the front axle.
// https://newsroom.porsche.com/christophorus/en/2021/398/taycan-drivetrain.html
function tractionStack(stator,rotor,id,front,induction,low){
  const taycan=id==='taycanct',toyota=id==='bz4x',hyundai=id==='ioniq5n'
  const outer=taycan?(front ? .12:.139):toyota ? .129:hyundai ? .13:.124
  const half=taycan ? .11:toyota ? .135:hyundai ? .121:.108
  const cage=taycan?outer*.58:hyundai ? .082:.092
  const end=taycan ? .1345:toyota ? .133:hyundai ? .112:induction ? .115:.112
  const shaft=taycan ? .022:toyota ? .016:hyundai ? .02:.021
  const box=bounds(stator),{x,y,z:axis}=rotor.position,z=(box.min.z+box.max.z)/2
  const p=[x,y,z],stack=new Casting(),plate=new Casting()
  const n=low?24:48,count=low?4:10,step=2*half/count
  // Recess the smooth barrel slightly before seating the laminations.
  // The Taycan starts with individually modelled teeth and no outer ring.
  if(!taycan){
    const bore=hyundai||toyota?0:.096
    const pos=stator.geometry.attributes.position
    for(let i=0;i<pos.count;i++){
      const dx=pos.getX(i)-x,dy=pos.getY(i)-y,r=Math.hypot(dx,dy)
      // The inner corners of the Tesla return bars previously projected
      // into the cage. Match the 96 mm inner edge of the slot conductors.
      const target=Math.abs(r-outer)<.00001?outer-.002:Math.max(r,bore)
      if(target!==r){
        pos.setX(i,x+dx*target/r)
        pos.setY(i,y+dy*target/r)
      }
    }
  }
  const at=(a,q,d)=>[x+q*Math.cos(a),y+q*Math.sin(a),z+d]
  if(taycan){
    stack.lathe(iron,p,Z,[[outer-.011,-half],[outer-.002,-half],[outer-.002,half],
      [outer-.011,half],[outer-.011,-half]],n)
    // Terminate the rectangular conductors with staggered U bends.
    circle(24,t=>{
      stack.box(alloy,at(t,outer*.855,0),[outer*.17,.019,half*2],0,rot(Z,t))
      for(const s of sides)stack.box(s<0?0xd07832:0xbb6021,at(t+s*.043,outer*.73,0),[.017,.007,.239],0,rot(Z,t+s*.043))
    })
  }
  for(let i=0;i<count;i++){
    const h=i*step-half
    stack.lathe(i%2?0x7c8e9d:0x91a2b1,p,Z,[
      [outer-.002,h],[outer,h+.001],[outer,h+step-.001],[outer-.002,h+step]
    ],n)
  }
  circle(6,t=>stack.bar(graphite,at(t,outer-.001,-half),at(t,outer-.001,half),.0025,.003))
  for(const s of sides){
    if(!hyundai){
      const turns=taycan?24:30,w=Math.PI/turns
      const row=taycan?outer*.73:toyota ? .108:.106,lip=taycan ? .127:toyota ? .147:.126
      circle(turns,(t,i)=>{
        const cap=at(t+w,row+.003,lip*s)
        const offset=taycan ? .043:0
        stack.bar(i%2?0xc36932:0xe08a46,at(t+offset,row,(lip-.009)*s),cap,.005,.005)
        stack.bar(0xda7935,cap,at(t+2*w-offset,row,(lip-.009)*s),.005,.005)
        if(taycan)stack.bar(0xf39a4b,at(t-offset,row,.118*s),at(t+offset,row,.118*s),.006,.006)
      })
    }
    // The end retainers rotate on the existing shaft pivot. Keep the
    // offset between the shaft origin and the active rotor stack.
    const dir=[0,0,s],seat=[0,0,z-axis+s*end],r=cage-.009
    plate.lathe(induction?bronze:alloy,seat,dir,[[shaft,-.001],[r,-.001],[r,.002],
      [r-.005,.004],[shaft+.008,.004],[shaft+.005,.007],[shaft,.007],[shaft,-.001]],n)
    circle(induction?10:8,t=>{
      const bolt=[(r-.013)*Math.cos(t),(r-.013)*Math.sin(t),seat[2]+.004*s]
      plate.disk(iron,bolt,Z,.005,.0015,low?6:12)
      if(!low)plate.disk(steel,bolt,Z,.003,.0025,6)
    })
  }
  if(taycan)replace(stator,stack.merge())
  else append(stator,stack)
  append(rotor,plate)
}

function finishTraction(parts,id,low){
  for(const p of parts){
    if(p.system!=='hybrid'||!p.name.includes('stator'))continue
    const prefix=p.name.split('stator')[0].replace('eAxle laminated ','')
    const rotor=parts.find(r=>r.system==='hybrid'&&r.name.startsWith(prefix)&&r.name.includes('motor rotor'))
    if(rotor)tractionStack(casting(p),casting(rotor),id,prefix==='Front ',rotor.name.includes('induction'),low)
  }
}

export function finishFleetDrive({parts,id,profile}){
  if(id==='u9'||id==='seal')return
  const low=profile?.tier==='Low'
  const motors=parts.filter(p=>p.system==='engine')
  const pistons=motors.filter(p=>/^Cylinder \d+ (?:forged )?piston\b/.test(p.name)).map(casting)
  if(!pistons.length)return finishTraction(parts,id,low)
  const ford=id==='f150',mid=['sto','chiron','divo'].includes(id)
  // Every cylinder in this car uses the same bore, so build a single
  // immutable profile and reuse it for all independently moving sliders.
  const shape=piston(pistons[0],id,mid,low)
  for(const mesh of pistons)replace(mesh,shape)
  const sliders=pistons.map(mesh=>mesh.parent)
  const crank=mid&&casting(motors.find(p=>p.name.endsWith('crankshaft and counterweights')))
  let rod
  for(const p of motors){
    if(p.name.endsWith(' connecting rod')){
      const mesh=casting(p)
      rod??=connectingRod(mesh,ford,mid,low)
      replace(mesh,rod)
    }
    if(/valve cover and (?:coil packs|injector harness)$/.test(p.name))valveCover(casting(p),sliders,low)
    if(p.name.endsWith('cam cover and ignition coils'))fordCover(casting(p),sliders)
    if(p.name.endsWith('DOHC cylinder head and cam cover'))midCover(casting(p),pistons,crank.position,
      p.name.startsWith('Left')?1:-1,id!=='sto')
  }
}
