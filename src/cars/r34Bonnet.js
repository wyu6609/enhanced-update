import * as T from 'three'

// Station profiles are measured against the two donor shells in metres.
// Build each assembly as one vertex-coloured surface at install time.
// The stay is shown clipped in its factory storage position.
const steel=0x535d65,flange=0x353f49,shadow=0x171e24,seal=0x10151a,bolt=0xadb5bb
const sides=[-1,1]
const add=(a,b,k=1)=>a.map((x,i)=>x+k*b[i])
const mix=(a,b,k)=>a.map((x,i)=>x+(b[i]-x)*k)

function stamp(group,name){
  const positions=[],colors=[],palette=new Map()
  function face(col,a,b,c,d){
    if(!palette.has(col))palette.set(col,new T.Color(col).toArray())
    const rgb=palette.get(col)
    for(const p of [a,b,c,a,c,d]){
      positions.push(...p)
      colors.push(...rgb)
    }
  }
  function sheet(rows,shades){
    for(let i=1;i<rows.length;i++)for(let j=1;j<rows[i].length;j++)
      face(shades[j-1],rows[i-1][j-1],rows[i-1][j],rows[i][j],rows[i][j-1])
  }
  function pin(a,b,r,col,n=6){
    const axis=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize()
    const u=new T.Vector3(0,1,0)
    if(Math.abs(axis.y)>.95)u.set(1,0,0)
    u.cross(axis).normalize()
    const v=new T.Vector3().crossVectors(axis,u)
    const rows=[]
    for(let i=0;i<=n;i++){
      const t=i*2*Math.PI/n
      const d=u.clone().multiplyScalar(r*Math.cos(t)).addScaledVector(v,r*Math.sin(t)).toArray()
      rows.push([a,add(a,d),add(b,d),b])
    }
    for(let i=1;i<=n;i++){
      const [,p,q]=rows[i-1],[,r,s]=rows[i]
      face(col,p,r,s,q)
      // Cap the ends with triangles.
      const rgb=palette.get(col)
      positions.push(...a,...r,...p,...b,...q,...s)
      for(let j=0;j<6;j++)colors.push(...rgb)
    }
  }
  function finish(){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geo.setAttribute('color',new T.BufferAttribute(new Uint8Array(colors.map(c=>Math.round(255*c))),3,true))
    geo.computeVertexNormals()
    const material=new T.MeshStandardMaterial({vertexColors:true,metalness:.42,roughness:.47,side:T.DoubleSide})
    material.name='Pressed steel and trim'
    const mesh=new T.Mesh(geo,material)
    mesh.name=name
    group.add(mesh)
  }
  return {face,sheet,pin,finish}
}

// x, outer edge, flange height, inboard edge, inner wall height.
// The front/rear aprons turn down behind the lamp and toe board, with
// room for the suspension towers. No geometry follows the wheels.
export function fitBay(part,hood,profile){
  const {rails,ribs,crown,pivot,front,back,catchX,catchY,stayY,stayX}=profile
  hood.userData.fittedBonnet=true
  const inner=stamp(hood,'Bonnet inner pressing and retainers')
  const rib=(a,b,width,depth=.018)=>{
    const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)
    const steps=Math.ceil(len/.065)
    const rows=[]
    for(let i=0;i<=steps;i++){
      const [x,z]=mix(a,b,i/steps)
      rows.push([[-1,0],[-.68,1],[.68,1],[1,0]].map(([k,d])=>{
        const X=x-width*k*dz/len,Z=z+width*k*dx/len
        return [X,crown(X,Math.abs(Z))-depth*d,Z]
      }))
    }
    inner.sheet(rows,[flange,steel,flange])
    for(const i of [0,steps])inner.face(flange,...rows[i])
  }
  for(const s of sides){
    for(const [x,z,X,Z,w,d] of ribs)rib([x,s*z],[X,s*Z],w,d)
    const [x,y,z]=pivot
    const end=[x-.204,crown(x-.204,z)-.013,s*z]
    inner.pin([x,y,s*z],end,.011,flange,8)
    inner.pin([x,y,s*z-.012],[x,y,s*z+.012],.013,bolt)
    for(const t of [.68,.89]){
      const p=mix([x,y,s*z],end,t)
      inner.pin(p,add(p,[0,-.014,0]),.009,bolt)
    }
    const endY=crown(catchX,.025)+.004
    inner.pin([catchX,endY,s*.024],[catchX,catchY+.005,s*.024],.0045,bolt)
  }
  inner.pin([catchX,catchY+.005,-.024],[catchX,catchY+.005,.024],.0045,bolt)
  inner.finish()

  for(const s of sides){
    const name='Front '+(s>0?'left':'right')+' inner fender apron and seam'
    const frame=stamp(part(name,'body',[-.49,.41,s*1.14]),name)
    const sections=rails.map(([x,z,y,inset,h])=>[
      [x,y-.047,s*z],[x,y,s*(z-.022)],[x,y,s*(z-.05)],[x,y-.012,s*(z-.06)],
      [x,h,s*inset],[x,h-.05,s*(inset-.014)],[x,.4,s*(inset-.028)],[x,.221,s*.396],
      [x,.198,s*.247]
    ])
    frame.sheet(sections,[shadow,flange,seal,steel,flange,shadow,shadow,seal])
    for(let i=1;i<rails.length-1;i+=2){
      const [x,z,y]=rails[i]
      frame.pin([x,y-.003,s*(z-.038)],[x,y+.004,s*(z-.038)],.007,bolt)
    }
    frame.finish()
  }
  const [nose,ny]=front,[rear,ry]=back
  const name='Radiator support, lock carrier and clipped support rod'
  const frontEnd=stamp(part(name,'body',[-1.24,.36,0]),name)
  const head=profile.header.map(([z,x,y])=>[
    [Math.max(nose,x-.121),.22,z],[Math.max(nose,x-(Math.abs(z)>.31?.047:.11)),ny,z],[x-.027,y,z],[x,y,z],[x+.016,y-.023,z],
    [x+.016,y-.085,z]
  ])
  frontEnd.sheet(head,[shadow,flange,steel,flange,shadow])
  for(const side of [0,head.length-1]){
    frontEnd.face(shadow,head[side][0],head[side][1],head[side][4],head[side][5])
    const sign=side===0?-1:1
    const end=head[side][5]
    frontEnd.sheet([
      [end,[end[0],.264,sign*.398]],
      [[-1.895,.525,sign*.591],[-1.902,.246,sign*.418]],
      [[-1.818,.448,sign*.642],[-1.808,.238,sign*.435]]
    ],[shadow])
  }
  for(const s of sides){
    const q=[catchX,catchY,s*.031]
    frontEnd.pin(q,add(q,[0,-.034,0]),.014,steel)
    frontEnd.pin([stayX,stayY-.008,s*.328],[stayX,stayY+.008,s*.328],.007,seal)
  }
  frontEnd.pin([stayX,stayY,-.36],[stayX,stayY,.359],.004,bolt,8)
  frontEnd.pin([stayX,stayY,.359],[stayX+.017,stayY,.376],.004,bolt)
  frontEnd.pin([stayX,stayY,-.36],[stayX-.023,stayY,-.36],.006,steel)
  // Shallow sump shield with two folded drain channels and a front ramp.
  const tray=[[-.283,.186],[-.221,.147],[-.174,.147],[-.16,.139],[-.105,.139],[-.095,.146],
    [.095,.146],[.105,.139],[.16,.139],[.174,.147],[.221,.147],[.283,.186]]
  frontEnd.sheet(tray.map(([z,y])=>[[nose,.22,z],[nose+.134,y,z],[-.938,y,z],[-.88,y+.012,z]]),[shadow,seal,shadow])
  frontEnd.finish()
  const dash='Cowl drain trough, bulkhead and weatherstrip'
  const cowl=stamp(part(dash,'body',[-.28,.72,0]),dash)
  const lip=profile.lip.map(([z,x,y])=>[
    [rear,.211,z],[x-.014,.432,z],[x,y-.042,z],[x,y,z],[x+.014,y+.005,z],
    [x+.031,y-.014,z],[rear,ry,z]
  ])
  cowl.sheet(lip,[shadow,flange,shadow,seal,seal,shadow])
  for(const s of sides){
    const [x,y,z]=pivot
    cowl.pin([x,y,s*z],[x-.04,y-.077,s*z],.014,steel)
  }
  cowl.finish()
}

// R34 V-spec, aluminium hood. Nissan stay 65771-AA000.
// https://www.nengun.com/oem/nissan/65771-aa000
const heights=[.76,.793,.822,.848,.866,.88,.893,.905,.918,.929,.94,.951,.962]
const profile={
  pivot:[-.814,.894,.606],front:[-2.138,.65],back:[-.762,.827],
  catchX:-2.054,catchY:.701,stayX:-2.08,stayY:.702,
  crown(x,z){
    const u=Math.max(0,Math.min(11.99,10*(x+2.1))),i=Math.floor(u)
    const center=heights[i]+(u-i)*(heights[i+1]-heights[i])
    const corner=Math.max(0,Math.min(1,(-x-1.56)/.44))
    return center-.005-z*z*.107-Math.max(0,z-.297)*corner*.156
  },
  ribs:[
    [-2.056,0,-2.018,.294,.025],[-2.018,.294,-1.812,.568,.024],
    [-1.812,.568,-1.055,.586,.029],[-1.053,.585,-1.028,0,.026],
    [-1.985,.288,-1.51,0,.024],[-1.505,0,-1.057,.47,.023],
    [-1.828,.537,-1.666,.107,.017],[-1.272,.565,-1.419,.083,.016],
  ],
  rails:[
    [-2.052,.406,.687,.365,.664],[-1.937,.568,.69,.39,.652],
    [-1.821,.698,.704,.522,.656],[-1.716,.742,.731,.538,.675],
    [-1.57,.755,.762,.552,.693],[-1.41,.756,.794,.603,.694],
    [-1.244,.752,.818,.608,.695],[-1.102,.749,.838,.565,.708],
    [-.968,.755,.854,.566,.788],[-.843,.75,.862,.556,.797],
    [-.779,.738,.846,.53,.777]
  ],
  header:[[-.561,-1.91,.681],[-.393,-2.014,.692],[-.35,-2.045,.697],[-.29,-2.045,.697],
    [.29,-2.045,.697],[.35,-2.045,.697],[.393,-2.014,.692],[.561,-1.91,.681]],
  lip:[[-.677,-.847,.821],[-.573,-.927,.852],[-.383,-.977,.878],
    [0,-.985,.882],[.383,-.977,.878],[.573,-.927,.852],[.677,-.847,.821]]
}
export function r34Bonnet(part,groups){
  fitBay(part,groups.get('hood'),profile)
}
