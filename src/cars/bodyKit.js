import * as T from 'three'
import { bevelBox } from './bevelBox.js'

// Metres in the chassis frame. The nose is -X and positive Z is the driver's side.
// Each service part owns its geometry. Batch the small details by finish within
// that part so a grille cell or a stitch never costs a draw call.
function builder(part) {
  const groups = []
  let batch,node,doors
  function begin(name,offset,system='body') {
    node=part(name,system,offset)
    batch = new Map()
    doors=undefined
    groups.push([node,batch])
    return node
  }
  // Keep one selectable service part and one exploded offset. A movable
  // window and its seals batch by finish independently of the fixed posts.
  function onDoor(row,draw,side) {
    if(!row)return draw()
    const anchor=batch
    const key=side?row+side:row
    doors??={}
    if(!doors[key]){
      doors[key]=new Map()
      groups.push([node,doors[key],row,side])
    }
    batch=doors[key]
    draw()
    batch=anchor
  }
  function append(mat, points, faces, normals) {
    if (!batch.has(mat)) batch.set(mat, {points:[],indices:[],smooth:[]})
    const dst = batch.get(mat)
    const base = dst.points.length / 3
    if(normals)dst.smooth.push([base*3,normals])
    for (const p of points) dst.points.push(...p)
    for (const i of faces) dst.indices.push(base+i)
  }
  // Save a partial draw range on the current part without splitting its
  // materials into extra draw calls. Offsets are in indices, not vertices.
  function markRange(name) {
    for(const data of batch.values())(data.ranges??={})[name]=data.indices.length
  }
  function finish() {
    for (const [node, materials, door, side] of groups) {
      for (const [mat, {points,indices,smooth,ranges}] of materials) {
        const g = new T.BufferGeometry()
        g.setAttribute('position', new T.Float32BufferAttribute(points,3))
        g.setIndex(indices)
        if(ranges)g.userData.ranges=ranges
        g.computeVertexNormals()
        // Preserve the analytic bevel normals and match the flank normals across door cuts.
        for(const [start,normals] of smooth)g.attributes.normal.array.set(normals,start)
        const m = new T.Mesh(g,mat)
        if(door)m.userData.door=door
        if(side)m.userData.doorSide=side
        m.name = node.name
        node.add(m)
      }
    }
  }
  function skin(mat, rows, normalAt) {
    const cols = rows[0].length, triangles = []
    for (let r=1; r<rows.length; r++) {
      for (let c=1; c<cols; c++) {
        const i=(r-1)*cols+c-1
        triangles.push(i,i+1,i+cols, i+1,i+cols+1,i+cols)
      }
    }
    const points=rows.flat()
    append(mat,points,triangles,normalAt&&points.flatMap(normalAt))
  }
  // Sweep a polygon, with optional cutouts, along an arbitrary local depth.
  function panel(mat, path, at, depth=0, holes=[]) {
    const loops = [path,...holes]
    const [outer,...inner] = loops.map(p=>p.map(v=>new T.Vector2(...v)))
    const triangles = T.ShapeUtils.triangulateShape(outer,inner).flat()
    const cap = d=>loops.flatMap(loop=>loop.map(([a,b])=>at(a,b,d)))
    append(mat,cap(0),triangles)
    if (!depth) return
    append(mat,cap(depth),triangles)
    for (const loop of loops) for (let i=0;i<loop.length;i++) {
      const p=loop[i], q=loop[(i+1)%loop.length]
      skin(mat,[[at(...p,0),at(...q,0)],[at(...p,depth),at(...q,depth)]])
    }
  }
  function box(mat,x,y,z,w,h,d,r=0) {
    if (!r) {
      const a=w/2, b=h/2
      panel(mat,[[-a,-b],[a,-b],[a,b],[-a,b]],(u,v,t)=>[x+u,y+v,z-d/2+t],d)
      return
    }
    const geom=bevelBox(w,h,d,r)
    const p=geom.attributes.position,points=[]
    for(let i=0;i<p.count;i++)points.push([p.getX(i)+x,p.getY(i)+y,p.getZ(i)+z])
    append(mat,points,geom.index.array,geom.attributes.normal.array)
    geom.dispose()
  }
  function rod(mat,a,b,r,n=10) {
    const z=new T.Vector3().subVectors(new T.Vector3(...b),new T.Vector3(...a)).normalize()
    const x=new T.Vector3(Math.abs(z.y)>.8?1:0,Math.abs(z.y)>.8?0:1,0).cross(z).normalize()
    const y=new T.Vector3().crossVectors(z,x)
    const ring=seq(n,i=>[Math.cos(2*Math.PI*i)*r,Math.sin(2*Math.PI*i)*r])
    const loop=p=>ring.map(([u,v])=>p.map((c,j)=>c+u*x.getComponent(j)+v*y.getComponent(j)))
    const rows=[loop(a),loop(b)]
    skin(mat,rows)
    const fan=[]
    for(let i=2;i<n;i++)fan.push(0,i-1,i)
    for(const row of rows)append(mat,row.slice(0,n),fan)
  }
  function bead(mat,path,r,n=6) {
    for(let i=1;i<path.length;i++) rod(mat,path[i-1],path[i],r,n)
  }
  return {begin,finish,skin,panel,box,rod,bead,markRange,onDoor}
}

const seq=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n))
// Closed boundary of a row-major skin, suitable for a matching return wall.
export const perimeter=rows=>[...rows[0],...rows.slice(1).map(row=>row.at(-1)),
  ...rows.at(-1).slice(0,-1).reverse(),...rows.slice(0,-1).reverse().map(row=>row[0])]
const mix=(a,b,t)=>a+(b-a)*t
const sides=[-1,1]
const label=s=>s>0?'Driver':'Passenger'
const clamp=n=>Math.min(1,Math.max(0,n))
const curve=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
function material(name,color,metalness=.23,roughness=.42,emissive=0,opacity=1) {
  const m=new T.MeshStandardMaterial({name,color,metalness,roughness,emissive,
    side:T.DoubleSide,transparent:opacity<1,opacity,depthWrite:opacity===1})
  m.forceSinglePass=true
  return m
}

// Smooth body sections through the specified stations without overshooting
// the high point of the roof or dipping below either wheel arch.
export function spline(stations){
  const slopes=stations.slice(1).map(([x,y],i)=>(y-stations[i][1])/(x-stations[i][0]))
  const d=stations.map((_,i)=>{
    if(!i)return slopes[0]
    if(i===slopes.length)return slopes.at(-1)
    const a=slopes[i-1],b=slopes[i]
    return a*b<=0 ? 0 : 2*a*b/(a+b)
  })
  return x=>{
    let i=0
    while(i<stations.length-2 && x>stations[i+1][0])i++
    const [x0,y0]=stations[i],[x1,y1]=stations[i+1],span=x1-x0
    const t=clamp((x-x0)/span)
    return mix(y0,y1,t*t*(3-2*t))+span*t*(1-t)*((1-t)*d[i]-t*d[i+1])
  }
}

export {builder,material,seq,mix,curve,clamp}

export function bodyKit({part},spec){
  const {suv,xle,front,rear,axis,tire,arch,roof,floor,base,deck,roofFront,roofEnd,
    belt,glassLine,windows,roofCurve,roofWidth,windowWidth,color,doorSection,hoodCrown}=spec
  const {begin,box,rod,bead,skin,panel,finish,onDoor}=builder(part)
  const paint=material(suv?'Platinum White Pearl':'Wind Chill Pearl',color,.348,.198)
  const black=material('Gloss black',0x101319,.32,.19)
  const dark=material('Mesh backing',0x090a0d,.13,.62)
  const trim=material('Satin black',0x23272e,.16,.54)
  const gun=material('Graphite',0x434951,.51,.34)
  const satin=material('Satin nickel',0x959fa5,.64,.28)
  const alloy=material('Chrome',0xe2e6eb,.74,.15)
  const pane=material('Laminated glass',0x7493a2,.21,.085,0,.224)
  const privacy=material('Rear privacy glass',0x203442,.28,.1,0,.61)
  const sunroof=material('Solar glass',0x132633,.38,.08,0,.79)
  const lens=material('Reflector',0x648396,.72,.16)
  const red=material('Brake lens',0xa40517,.3,.17,0x450107)
  const led=material('Red LED',0xfd1125,.16,.13,0xb60509)
  const amber=material('Amber',0xfa8b17,.22,.18,0xc24308)
  const white=material('Daytime running lights',0xf3fbff,.29,.17,0x95c8ff)
  const accent=xle?material('Silver piping',0x90969b,.25,.34):material(suv?'Orange piping':'TRD red',suv?0xd1672c:0xe21828,.25,.34,0x230000)
  const roofMat=suv?paint:black
  const fx=front+.248, rx=rear-.232
  const halfBody=suv ? .9215:.9165
  const width=x=>halfBody-(halfBody-.856)*Math.max(clamp((-1.74-x)/(-1.74-fx)),clamp((x-1.78)/(rx-1.78)))**2
  const corner=spec.corner??((x,dir,range)=>(z,y,d=0)=>[x+dir*(.036+(range-.036)*Math.abs(z/.856)**(suv ? 3.5:3)-d),y,z])
  const nose=corner(front,1,.248), tail=corner(rear,-1,.232)
  function wrap(mat,path,at,d=0,back=.009,n=8){
    const ring=[]
    for(let i=0;i<path.length;i++){
      const a=path[i],b=path[(i+1)%path.length]
      for(let j=0;j<n;j++)ring.push([mix(a[0],b[0],j/n),mix(a[1],b[1],j/n)])
    }
    const center=path.reduce((p,q)=>[p[0]+q[0]/path.length,p[1]+q[1]/path.length],[0,0])
    ring.push(ring[0])
    skin(mat,seq(n,t=>ring.map(([u,v])=>at(mix(center[0],u,t),mix(center[1],v,t),d))))
    if(back)skin(mat,[d,d-back].map(q=>ring.map(([u,v])=>at(u,v,q))))
  }
  const line=(m,path,at,d,r=.006)=>bead(m,path.flatMap(([z,y],i)=>{
    if(!i)return [at(z,y,d)]
    const [a,b]=path[i-1], count=Math.max(1,Math.ceil(Math.abs(z-a)*14))
    return seq(count,t=>at(mix(a,z,t),mix(b,y,t),d)).slice(1)
  }),r)
  const honey=(xmap,y0,y1,w0,w1,d,pitch)=>{
    const step=pitch*.74
    for(let i=0;y0+i*step<=y1;i++){
      const y=y0+i*step,w=mix(w0,w1,(y-y0)/(y1-y0))
      for(let j=-Math.ceil(w/pitch);j<=w/pitch;j++){
        const z=(j+(i%2)*.5)*pitch
        if(Math.abs(z)>w)continue
        const hex=[[-.5,-.21],[-.5,.21],[0,.51],[.5,.21],[.5,-.21],[0,-.51],[-.5,-.21]]
        skin(trim,[[1,d-.009],[1,d],[.78,d],[.78,d-.009]].map(([k,h])=>
          hex.map(([u,v])=>xmap(z+u*k*pitch,y+v*k*pitch,h))))
      }
    }
  }
  const loop=(m,at,x,y,a,b,r,exponent=1)=>bead(m,seq(28,t=>{
    const f=q=>Math.sign(q)*Math.abs(q)**exponent
    return at(x+a*f(Math.cos(t*Math.PI*2)),y+b*f(Math.sin(t*Math.PI*2)))
  }),r)
  // The flanks are cut up into separate doors and wheel arches. The crown,
  // longitudinal crease and rocker setback vary with longitudinal station.
  const sidePoint=(s,x,y,d=0)=>[x,y,s*(width(x)+d)]
  const sideGlass=(s,x,y,d=0)=>[x,y,s*(windowWidth(x,y)+d)]
  for(const s of sides){
    const side=label(s)
    for(const sign of sides){
      const cx=axis*sign
      const start=sign<0?fx:cx-arch-.009,end=sign<0?cx+arch+.009:rx
      const edge=(t,k)=>{
        const a=(t-.5)*Math.PI,r=arch+k
        return [cx+r*Math.sin(a),tire+r*Math.cos(a)]
      }
      const cut=seq(28,t=>edge(t,.007))
      const low=suv ? .293:.171
      const path=[[start,sign<0?low+.035:low],[cx-arch-.008,low],...cut,[cx+arch+.008,low],[end,low]]
      begin(side+(sign<0?' front fender':' rear quarter panel'),[sign*.39,.33,s*1.03])
      const shoulder=(x,y,f,d)=>{
        const a=sign<0?curve(fx,fx+.22,x):curve(rx,rx-.22,x)
        const h=mix(y,belt(x),f)
        // Roll the bumper corners into the ends of the belt line.
        return sidePoint(s,x,h,a*d-(spec.endInset??.029)*(1-a)*Math.sin(Math.PI*f)**2)
      }
      skin(paint,[[0,0],[.19,.002],[.46,-.003],[.68,-.011],[.78,-.006],[.86,.003],[.905,.006],[.96,-.012],[1,-.047]]
        .map(([f,d])=>path.map(([x,y])=>shoulder(x,y,f,d))))
      const lip=(t,f,h)=>{
        const [x,y]=edge(t,f)
        return sidePoint(s,x,y,h)
      }
      const band=rows=>rows.map(([f,h])=>seq(36,t=>lip(t,f,h)))
      skin(trim,band([[.006,-.188],[0,-.012],[0,.002]]))
      skin(dark,band([[.006,-.188],[.017,-.226],[.076,-.308]]))
      // Close the inner return behind the tyre without masking the hub.
      skin(dark,band([[-.109,-.244],[-.046,-.235],[.017,-.226]]))
      skin(suv?trim:paint,band([[0,.002],[.003,.01],[.017,.012],[suv ? .057:.043,.006],[suv ? .063:.052,-.011]]))
      for(const t of [0,1]){
        const x=cx+(t?arch:-arch)
        const lip=seq(5,f=>sidePoint(s,x+(t?f:-f)*(suv ? .059:.045),tire,.011-.015*f**5))
        skin(suv?trim:paint,[lip,lip.map(([x,,z])=>[x,low-.014,z])])
        skin(trim,[[[x,tire,.73*s],lip[0]],[[x,low,.73*s],[x,low,lip[0][2]]]])
      }
      if(sign<0&&suv)skin(amber,[.016,.038].map(f=>seq(7,t=>lip(.119+.094*t,f,.013))))
      if(sign>0&&s===1){
        const at=(x,y)=>sidePoint(s,x,y,.003)
        const x=axis+.206,y=belt(x)-.139
        loop(trim,at,x,y,.093,.069,.003,suv ? .73:.42)
      }
    }
    const split=suv ? .167:.181
    const left=-axis+arch+.01, right=axis-arch-.01
    const lower=suv ? .296:.185
    const postIndex=windows[1].length-(suv?5:3)
    // Mount the waist seals with their glazing. Only the quarter light
    // behind the division bar and the short B-pillar bridge stay fixed.
    const beltTrim=outline=>{
      const bases=outline.map(([x])=>sideGlass(s,x,glassLine(x)))
      skin(black,[bases,outline.map(([x])=>sidePoint(s,x,belt(x),-.047))])
      bead(suv?black:gun,bases,.014)
    }
    const paneWithTrim=(outline,aft)=>{
      const glass=outline.map(([x,y])=>sideGlass(s,x,y))
      // Side glass bows outward between the lower seal and the roof rail.
      skin(suv&&aft?privacy:pane,glass.map(([x,y])=>seq(6,t=>
        sideGlass(s,x,mix(glassLine(x),y,t),.009*Math.sin(Math.PI*t)))))
      bead(black,glass,.019,9)
      bead(black,outline.map(([x])=>sideGlass(s,x,glassLine(x))),.012)
      beltTrim(outline)
    }
    for(const aft of [false,true]){
      const lo=aft?split+.003:left,hi=aft?right:split-.003
      begin(side+(aft?' rear door':' front door'),[aft ? .354:-.337,.079,1.56*s])
      // Sample both doors in the same longitudinal coordinates so the
      // model-specific pressed lines continue through the B-pillar gap.
      const profile=x=>doorSection(x,belt(x),lower).map(([v,d])=>sidePoint(s,x,v,d))
      skin(paint,seq(22,t=>profile(mix(lo,hi,t))))
      for(const x of [lo,hi]){
        const seam=profile(x)
        if(aft&&x===hi){
          const cut=seq(12,t=>{
            const angle=(suv ? 1.17:1.04)*t
            return sidePoint(s,axis-arch*Math.cos(angle),tire+arch*Math.sin(angle),.013)
          })
          const end=suv ? 1.219:1.198
          bead(trim,[...cut,sidePoint(s,end-.056,belt(end)-.167,.004),
            sidePoint(s,end,belt(end)-.087,.002),sidePoint(s,end,belt(end),-.039)],.0036)
        }else bead(trim,seam.map(([x,y,z])=>[x,y,z+.002*s]),.0039)
        skin(paint,[seam,seam.map(([x,y])=>[x,y,.807*s])])
      }
      // The rear handle sits in the door shoulder above the wheel opening.
      const x=hi+(aft ? (suv ? .09:.018):-.127),y=belt(x)-.113
      box(black,x,y,.918*s,.172,.043,.016,.008)
      box(paint,x,y+.006,.932*s,.196,.037,.044,.017)
      box(gun,x-.064,y+.007,.956*s,.021,.007,.003)
      box(trim,(lo+hi)/2,(lower+belt(hi))/2,.831*s,hi-lo-.021,belt(lo)-lower-.034,.072,.033)
      box(black,(lo+hi)/2,belt(lo)-.166,.797*s,hi-lo-.042,.127,.063,.021)
      box(trim,(lo+hi)/2-.052,belt(lo)-.339,.786*s,hi-lo-.18,.094,.139,.035)
      box(satin,lo+.23,belt(lo)-.158,.759*s,.117,.023,.029,.011)
      bead(accent,[[lo+.076,belt(lo)-.241,.789*s],[hi-.095,belt(lo)-.214,.789*s]],.003)
      paneWithTrim(aft?windows[1].slice(0,postIndex+1):windows[0],aft)
    }
    begin(side+' rocker and roof pillars',[.03,.609,s*.807])
    const trimEdge=suv?trim:black
    box(trimEdge,0,lower,.854*s,right-left+.06,suv ? .118:.078,.158,.025)
    box(suv?gun:accent,0,lower-(suv ? .03:.019),.934*s,right-left+.068,.012,.014,.005)
    const window=(x,y,d=0)=>sideGlass(s,x,y,d)
    const post=(a,b,h)=>skin(black,[a,b].map(x=>seq(6,t=>
      window(x,mix(glassLine(x)-.03,h,t),.004+.009*Math.sin(Math.PI*t)))))
    post(split-.051,split+.052,roofCurve(split))
    const rails=windows.flat().map(([x,y])=>window(x,y))
    paneWithTrim(windows[1].slice(postIndex),true)
    beltTrim([windows[0].at(-1),windows[1][0]])
    const pillar=seq(36,t=>{
      const x=mix(base,deck,t)
      return window(x,roofCurve(x))
    })
    skin(roofMat,[rails,windows.flat().map(([x])=>window(x,roofCurve(x)))])
    bead(roofMat,pillar,.033,10)
    const last=windows[1].at(-1)
    // Close the trailing edge of the quarter light and terminate its gasket.
    bead(black,seq(6,t=>window(last[0],mix(glassLine(last[0]),last[1],t),.009*Math.sin(Math.PI*t))),.012)
    const end=seq(12,t=>{
      const x=mix(last[0],deck,t)
      return [window(x,roofCurve(x)),sidePoint(s,x,belt(x),-.047)]
    })
    skin(paint,end)
    const [postX,postY]=windows[1][postIndex]
    post(postX-.015,postX+.018,postY)
    begin(side+' power mirror',[-.451,.42,1.68*s])
    const x=base+.202,y=belt(x)
    bead(black,[[x-.03,y-.056,s*.88],[x,y+.035,s*.956],[x+.035,y+.071,s*1.014]],.03,10)
    box(black,x,y+.096,1.006*s,.161,.141,.221,.052)
    box(lens,x+.079,y+.096,s*1.007,.014,.103,.18,.007)
    box(white,x-.078,y+.087,s*1.021,.009,.013,.138,.004)
  }

  // Skin an end in transverse stations. Every row has the same crown as
  // the adjoining hood or deck lid and turns into the quarter on each side.
  for(const sign of sides){
    const ahead=sign<0,at=ahead?nose:tail
    const end=ahead?fx:rx, height=belt(end), low=suv ? .293:.171
    begin(ahead?'Front bumper cover':'Rear bumper cover',[sign*1.15,-.101,0])
    const lineAt=(t,q,bulge=0)=>{
      const z=(t*2-1)*.856
      return at(z,mix(low,height,q),bulge*(1-(z/.856)**4))
    }
    if(spec.cover)spec.cover({ahead,at,skin,paint,low,height,onDoor})
    else skin(paint,[[.032,-.035],[.084,-.004],[.205,.006],[.39,.006],[.45,.002],[.62,-.007],[.911,-.003],[1,-.014]]
      .map(([q,d])=>seq(42,t=>lineAt(t,q,d))))
    skin(suv?trim:black,[[-.06,-.003],[-.049,.023],[.021,.018],[.12,.013],[.124,.001]]
      .map(([q,d])=>seq(42,t=>lineAt(t,q,d))))
    for(const s of sides){
      const a=sign*(axis+arch+.004)
      skin(suv?trim:black,[[low-.034,-.128],[low-.034,-.015],[low-.021,.009],[low+.054,.009],[low+.073,-.004]]
        .map(([y,d])=>seq(7,t=>sidePoint(s,mix(a,end,t),y,d))))
    }
    begin(ahead?'Sculpted hood':suv?'Power tailgate':'Deck lid',[ahead?-.317:.643,ahead?1.18:1.017,0])
    const edge=ahead?base:deck
    const sheet=(u,v)=>{
      const x=mix(end,edge,u)
      const a=Math.abs(v), z=v*mix(.856,width(x)-.047,curve(0,.222,u))
      const form=ahead ? hoodCrown(a,u):.021*(1-a*a)+.006*Math.exp(-(((a-.731)/.111)**2))
      const y=belt(x)+(1-a*a)*.023+form*Math.sin(u*Math.PI)
      return [x+(at(.856*v,0,-.014)[0]-end)*(1-u),y,z]
    }
    skin(paint,seq(21,u=>seq(52,t=>sheet(u,t*2-1))))
    for(const s of sides){
      const edgePts=seq(21,u=>sheet(u,s))
      skin(paint,[edgePts,seq(21,t=>{
        const x=mix(end,edge,t)
        return sidePoint(s,x,belt(x),-.047)
      })])
      if(ahead)bead(trim,seq(18,t=>sheet(t,.823*s)),.003)
    }
    const rim=seq(52,t=>sheet(0,t*2-1))
    skin(paint,[rim,rim.map(([x,y,z])=>[x+sign*.013,y-.015,z]),rim.map(([x,y,z])=>[x+sign*.014,y-.042,z])])
    if(ahead)bead(black,rim.map(([x,y,z])=>[x+.001,y-.029,z]),.005)
  }

  begin(suv?'Roof rails and power moonroof':'Gloss black roof',[0,1.34,0])
  const roofAt=(x,v)=>[x,roofCurve(x)+.047*(1-v*v),v*roofWidth(x)]
  const patch=(m,x0,x1,a,b)=>skin(m,seq(14,t=>seq(22,f=>roofAt(mix(x0,x1,t),mix(a,b,f)))))
  if(suv){
    patch(paint,roofFront,-.207,-1,1)
    patch(paint,.464,roofEnd,-1,1)
    patch(sunroof,-.207,.464,-.728,.728)
    for(const x of [-.207,.464])bead(black,seq(22,t=>roofAt(x,.728*(2*t-1))),.013)
    for(const v of [-.46,-.23,0,.23,.46]){
      skin(paint,seq(18,t=>[-1,-.63,.63,1].map(k=>{
        const [x,y,z]=roofAt(.55+1.048*t,v+k*.026)
        return [x,y+(Math.abs(k)<1?.009:0)*Math.sin(Math.PI*t)**.4,z]
      })))
    }
    for(const s of sides){
      patch(paint,-.207,.464,.728*s,s)
      bead(black,seq(12,t=>roofAt(mix(-.207,.464,t),.728*s)),.012)
      const rail=seq(18,t=>{
        const [x,y,z]=roofAt(mix(roofFront+.045,roofEnd-.045,t),s*.867)
        return [x,y+.014+.023*Math.sin(Math.PI*t),z]
      })
      bead(black,rail,.021,10)
      for (const i of [1,9,17]){
        const [x,y,z]=rail[i]
        box(trim,x,y-.024,z,.149,.052,.065,.021)
      }
    }
  }else patch(black,roofFront,roofEnd,-1,1)
  for(const s of sides)bead(trim,seq(30,t=>roofAt(mix(roofFront,roofEnd,t),.94*s)),.006)
  const fin=roofAt(roofEnd-.135,0),height=spec.height-fin[1]+.006
  panel(roofMat,[[-.08,0],[.04,height-.002],[.079,height],[.081,0]],(x,y,d)=>[fin[0]+x,fin[1]+y-.006,-.016+d],.032)
  for(const sign of sides){
    const ahead=sign<0, from=ahead?base:deck,to=ahead?roofFront:roofEnd
    begin(ahead?'Windscreen and wipers':'Heated rear window',[.62*sign,1.033,0])
    const point=(u,v)=>{
      const x=mix(from,to,u)
      const y=roofCurve(x)
      const bow=(.088*Math.sin(Math.PI*u))*(1-v*v)
      const z=mix(width(from)-.047,roofWidth(x),curve(0,.163,u))
      return [x+bow*sign,y+mix(.023,.047,u)*(1-v*v),z*v]
    }
    skin(suv&&!ahead?privacy:pane,seq(18,t=>seq(28,v=>point(t,v*2-1))))
    for(const s of sides){
      skin(black,[.942,.99,1].map(q=>seq(18,t=>point(t,q*s))))
      bead(roofMat,seq(18,t=>point(t,s)),.024,9)
    }
    for (const t of [0,1]){
      const surround=seq(24,v=>point(t,v*2-1))
      skin(black,[surround,seq(24,v=>point(t ? .949:.081,v*2-1))])
      bead(trim,surround,.009)
    }
    if(!ahead)for(let i=1;i<=9;i++)bead(gun,seq(15,t=>point(.08+i*.08,1.81*t-.905)),.00095,4)
    if(ahead||suv){
      for(const s of ahead?sides:[1]){
        const wiper=seq(10,t=>{
          const [x,y,z]=point(.075+t*.057,(ahead ? .445*s:0)+.755*t-.373)
          return [x+sign*.014,y+.01,z]
        })
        bead(black,wiper,.009)
        rod(trim,point(.042,(ahead ? .445*s:0)+.36),wiper[5],.013)
      }
    }
  }

  // The seats, controls and pedals are laid out relative to the actual
  // cabin floor, rather than the exterior sill or wheel centre.
  const cab=(name,offset)=>begin(name,offset,'cab')
  const dash=suv?-.731:-.772
  const h=floor+(suv ? .661:.665)
  const leather=material('Charcoal leather',0x27292e,.09,.63)
  const insert=material(suv?'Perforated leather':'Sport fabric',0x3a3e46,.04,.78)
  const screen=material('Display',0x0a1729,.28,.15,0x061225)
  const carpet=material('Floor carpet',0x222226,.02,.87)
  const boot=suv ? .811:xle ? .518:.708
  cab(suv?'Passenger floor and battery compartment cover':'Cabin floor and trunk',[0,-.581,0])
  box(carpet,.02,floor-.019,0,1.858,.04,1.573,.012)
  box(trim,.982,(floor+boot)/2,0,.09,boot-floor,xle?1.446:.991,.023)
  if(xle){
    box(carpet,1.687,boot,0,1.45,.04,1.326,.014)
    box(trim,2.366,.571,0,.076,.261,1.29,.024)
    box(carpet,1.408,.694,0,.877,.35,1.29,.04)
    for(const s of sides){
      box(carpet,2.048,.688,.581*s,.546,.325,.115,.048)
      box(carpet,2.026,.882,.574*s,.426,.182,.099,.042)
    }
  }else box(carpet,(rx+.932)/2,boot,0,rx-.884,.038,1.568,.015)
  box(trim,base+.026,(floor+h)/2,0,.047,h-floor,xle?1.455:.99,.02)
  if(!suv)box(trim,1.378,belt(deck)-.04,0,.716,.046,1.505,.019)
  for(const s of sides){
    box(carpet,-.462,floor+.008,.381*s,.647,.019,.555,.009)
    box(trim,1.537,(boot+belt(deck))*.5,.758*s,1.237,belt(deck)-boot,.083,.039)
  }
  // The imported door skins pivot at their own hinges. Keep the upholstery
  // in the matching panel group so it opens with the glass and handles.
  if(xle)for(const s of sides)for(const aft of [false,true]){
    const lo=aft?.282:-.922,hi=aft?.978:.205,x=(lo+hi)/2
    cab(label(s)+(aft?' rear':' front')+' door card',[x,.31,1.42*s])
    box(trim,x,.604,.795*s,hi-lo,.594,.047,.021)
    box(black,x,.791,.772*s,hi-lo-.04,.12,.041,.018)
    box(leather,x,.608,.743*s,hi-lo-.255,.072,.112,.029)
    box(satin,lo+.206,.792,.744*s,.121,.023,.026,.01)
    bead(accent,[[lo+.076,.705,.767*s],[hi-.095,.717,.767*s]],.003)
  }
  for(const aft of [false,true]){
    for(const s of aft?[-1,0,1]:sides){
      const x=aft ? .754:-.12,z=aft ? .484*s:.389*s
      const seat=floor+(aft ? .219:.192),w=aft ? .478:.53
      const center=s===0
      const top=roof-(aft ? .217:.171)
      const recline=aft ? .131:.105
      cab(aft?(center?'Centre':'Rear '+(s>0?'left':'right'))+' second-row seat':label(s)+(xle?' front seat':' sport seat'),
        [aft ? .365:-.105,.382,s*(aft ? .624:.811)])
      box(trim,x,seat-.103,z,.419,.139,w-.082,.046)
      box(leather,x-.035,seat,z,.526,.144,w,.06)
      box(trim,x-.063,seat+.065,z,.411,.039,w-.152,.018)
      const back=(u,v)=>[x+.141+recline*u,mix(seat+.052,top-.227,u),z+v]
      const padded=(m,d,w,thick)=>{
        const profile=[[0,-.013],[.14,0],[.46,.011],[.71,0],[.943,-.039],[1,-.066]]
        skin(m,profile.map(([t,shrink])=>[[-.5,-.72],[-.419,-1],[.413,-1],[.5,-.68],[.5,.53],[.39,.86],[-.36,.86],[-.5,.54],[-.5,-.72]].map(([v,dx])=>{
          const p=back(t,v*(w+shrink))
          p[0]+=d+thick*dx
          return p
        })))
      }
      padded(leather,.042,w,.086)
      padded(insert,-.034,w*.676,.024)
      if(!center){
        const shoulder=top-.144
        const anchor=z+s*(aft ? .243:.334)
        const beltPoint=(t,q)=>[x+.212-.253*t,shoulder-(shoulder-seat+.026)*t,anchor+.024*q-.019*s*t]
        skin(suv||xle?trim:accent,seq(9,t=>[beltPoint(t,-1),beltPoint(t,1)]))
        box(black,x+.202,shoulder,anchor,.09,.034,.076,.012)
        box(trim,x-.03,seat+.103,z-s*w*.49,.057,.073,.033,.008)
        box(red,x-.03,seat+.14,z-s*w*.49,.039,.009,.025,.004)
      }
      for(const q of sides){
        const b=back(1,q*.066)
        rod(alloy,b,[b[0],top-.105,b[2]],.009)
        if(!aft)box(black,x,seat-.165,z+q*.173,.49,.039,.038,.01)
        if(!center){
          const seam=seq(9,t=>{
            const p=back(t,q*(w*.34-.014*t));p[0]-=.067;return p
          })
          bead(accent,seam,.0034)
          box(leather,x-.047,seat+.056,z+q*(w*.5-.043),.418,.092,.091,.041)
        }
      }
      box(leather,x+.141+recline,top-.112,z,.148,center ? .166:.216,center ? .218:.286,.056)
      if(!suv&&!xle&&!aft){
        const pad=x+.141+recline-.076
        for(const path of [[[-6,1.3],[-2.5,1.3]],[[-4.2,1.3],[-4.2,-1.3]],
          [[-1.8,-1.3],[-1.8,1.3],[1.2,1.3],[1.2,0],[-1.8,0]],[[0,0],[1.4,-1.3]],
          [[2.3,-1.3],[2.3,1.3],[4.8,1.3],[6,.5],[6,-.5],[4.8,-1.3],[2.3,-1.3]]])
          bead(accent,path.map(([u,v])=>[pad,top-.113+v*.009,z+(u+.22*v)*.009]),.0021)
      }
      for(let i=1;i<6;i++){
        const p=back(i/7,0)
        box(leather,p[0]-.058,p[1],z,.012,.01,.243,.005)
      }
    }
  }

  cab('Dashboard and digital gauges',[-.382,.516,0])
  box(leather,dash,h-.12,0,.381,.281,1.632,.077)
  box(black,dash+.173,h-.098,0,.094,.123,1.548,.041)
  const fascia=(z,y,d=0)=>[dash+.255+d,h+y,z]
  const edging=(m,path,r,d=0)=>bead(m,path.map(([z,y])=>fascia(z,y,d)),r)
  if(suv){
    // Full-width mesh vent strip punctuated by four upright controls.
    box(dark,dash+.217,h-.097,0,.045,.088,1.548,.01)
    for(const v of [-.142,-.052])box(satin,dash+.239,h+v,0,.011,.007,1.546)
    for(let i=0;i<4;i++)for(let j=-38;j<=37;j++){
      const z=(j+(i%2)*.5)*.02,y=-.125+.018*i
      if(z>.197&&z<.563)continue
      const hex=[[-1,-.52],[-1,.52],[0,1.2],[1,.52],[1,-.52],[0,-1.2],[-1,-.52]]
      skin(gun,[1,.76].map(k=>hex.map(([u,v])=>fascia(z+u*k*.01,y+v*k*.01,-.013))))
    }
    for(const z of [-.693,-.108,.108,.695]){
      box(trim,dash+.253,h-.097,z,.046,.078,.03,.012)
      box(alloy,dash+.277,h-.092,z,.011,.032,.011,.004)
    }
    box(black,...fascia(0,-.098),.036,.079,.053,.007)
    edging(red,[[-.014,-.109],[0,-.083],[.014,-.109],[-.014,-.109]],.002,.02)
  }else{
    panel(black,[[-.255,-.034],[.212,-.034],[.148,-.26],[-.103,-.342],[-.179,-.147]],fascia,.012)
    const arc=[[.273,.078],[.204,.026],[.156,-.172],[.092,-.237],[-.097,-.295],[-.123,-.336]]
    edging(satin,arc,.009,.021)
    edging(satin,[[-.76,-.053],[-.388,-.038],[-.269,-.063],[-.19,-.143],[-.117,-.31]],.009,.018)
    edging(accent,[[-.75,-.167],[-.425,-.129],[-.239,-.16]],.002,.011)
    for(const z of [-.673,-.082,.082,.702]){
      const y=Math.abs(z)>.3?-.099:-.148
      box(gun,...fascia(z,y,.011),.025,.065,.143,.01)
      for(let i=0;i<4;i++)box(dark,...fascia(z,y-.023+i*.015,.026),.01,.012,.138)
    }
  }
  box(trim,dash+.107,h+.011,.384,.181,.168,.393,.064)
  box(screen,dash+.207,h+.01,.384,.025,.132,.334,.011)
  for(const z of [.289,.47]){
    const dial=(a,r)=>[dash+.232,h+.01+Math.sin(a)*r,z+Math.cos(a)*r]
    rod(black,[dash+.219,h+.01,z],[dash+.227,h+.01,z],.058,32)
    loop(suv?lens:satin,(x,y)=>[dash+.228,h+.01+y,z+x],0,0,.055,.055,.003)
    for(let k=0;k<27;k++){
      const a=-.77+k*.18
      rod(k>22?red:alloy,dial(a,.05),dial(a,k%3?.046:.041),.0014,4)
    }
    rod(accent,dial(0,0),dial(z>.4?.48:1.85,.041),.0022)
  }
  box(lens,dash+.225,h+.01,.38,.007,.067,.055)
  for(let i=0;i<3;i++)box(white,dash+.23,h+.028-.014*i,.38,.003,.003,.031)
  cab('Touchscreen and climate controls',[-.04,.646,0])
  const sy=h+(suv ? .058:-.004)
  box(black,dash+.259,sy,0,.052,.184,.286,.014)
  box(screen,dash+.288,sy,0,.009,.13,.219,.004)
  for(let j=0;j<2;j++)for(let i=0;i<4;i++){
    const z=.076-i*.051,y=sy+.029-j*.056
    box([lens,gun,accent,trim][(i+j)%4],dash+.296,y,z,.005,.041,.043,.002)
    box(alloy,dash+.3,y,z,.002,.005,.02)
  }
  for(const s of sides){
    rod(satin,[dash+.283,sy-.054,s*.126],[dash+.304,sy-.054,s*.126],.012)
    for(let i=0;i<4;i++)box(satin,dash+.286,sy+.058-i*.023,s*.126,.003,.004,.015)
  }
  box(trim,dash+.208,h-.225,0,.123,.095,.34,.032)
  for(const z of [-.109,0,.109]){
    rod(satin,fascia(z,-.222,.013),fascia(z,-.222,.042),.027,20)
    rod(black,fascia(z,-.222,.042),fascia(z,-.222,.045),.022,20)
    box(white,...fascia(z,-.222,.046),.003,.004,.02)
  }
  cab('Gear selector and centre console',[0,.309,0])
  box(trim,-.106,floor+.165,0,.862,.311,.247,.033)
  box(black,-.203,floor+.315,0,.539,.04,.215,.015)
  box(trim,-.509,floor+.301,0,.092,.245,.263,.022)
  for(const s of sides)bead(satin,[[-.469,floor+.402,s*.129],[-.402,floor+.346,s*.121],
    [-.075,floor+.34,s*.111]],.008)
  box(leather,-.391,floor+.356,0,.113,.064,.1,.029)
  for(let i=0;i<4;i++)box(i===0?accent:alloy,-.446+.027*i,floor+.343,.078,.01,.009,.012)
  rod(satin,[-.39,floor+.324,0],[-.417,floor+.447,0],.019)
  box(leather,-.422,floor+.465,0,.097,.077,.071,.03)
  for(const x of [-.209,-.088]){
    rod(satin,[x,floor+.332,0],[x,floor+.341,0],.054,18)
    rod(dark,[x,floor+.339,0],[x,floor+.343,0],.047,18)
  }
  box(leather,.154,floor+.35,0,.347,.144,.249,.05)
  cab('Steering wheel and column',[-.117,.617,.49])
  const pivot=[dash+.397,h-.074,.386]
  const wheel=(x,y,d=0)=>[pivot[0]-.32*y+d,pivot[1]+y,pivot[2]+x]
  const bearing=[dash+.066,floor+.373,.386]
  rod(trim,bearing,pivot,.046)
  rod(gun,bearing,[base-.106,floor+.173,.271],.019)
  loop(leather,wheel,0,0,.175,.166,.021)
  for(const q of sides)rod(gun,wheel(0,0),wheel(.151*q,.017),.027)
  rod(gun,wheel(0,0),wheel(0,-.148),.021)
  box(leather,...pivot,.075,.114,.129,.037)
  for(const q of sides){
    box(trim,...wheel(q*.113,.007,.016),.04,.066,.076,.017)
    for(const y of [-.01,.012])for(const z of [.1,.123])
      box(satin,...wheel(q*z,y,.041),.005,.007,.014,.002)
    bead(satin,[wheel(q*.057,-.026,.029),wheel(q*.037,-.117,.018),wheel(0,-.133,.017)],.007)
    box(gun,...wheel(q*.125,.066,-.062),.027,.102,.029,.011)
    rod(trim,wheel(0,.014,-.079),wheel(q*.168,.054,-.081),.011)
  }
  const logo=(z,y)=>wheel(z,y,.043+.32*y)
  loop(alloy,logo,0,0,.027,.018,.002,suv?.5:1)
  if(suv){
    for(const q of sides)bead(alloy,[logo(q*.013,.015),logo(q*.009,-.001),logo(q*.009,-.014)],.002)
    rod(alloy,logo(-.01,0),logo(.01,0),.002)
  }else{
    loop(alloy,logo,0,.007,.021,.007,.0017)
    loop(alloy,logo,0,0,.007,.016,.0017)
  }
  for(const [name,z,w] of [['Brake pedal',.359,.095],['Accelerator pedal',.231,.056]]){
    cab(name,[-.161,-.161,z+.229])
    const x=base+.214,y=floor+.137
    bead(gun,[[base+.061,floor+.405,z],[x-.066,y+.124,z],[x,y,z]],.012,9)
    box(satin,x,y,z,.034,.107,w,.012)
    for(let i=0;i<5;i++)box(trim,x+.018,y-.041+.02*i,z,.009,.012,w-.011)
  }

  return {begin,finish,onDoor,panel,wrap,honey,box,rod,bead,skin,line,loop,seq,sides,label,
    nose,tail,fx,rx,sidePoint,belt,width,roofAt,paint,metal:satin,trim,black,dark,
    gun,satin,alloy,lens,red,led,amber,white,accent}
}
