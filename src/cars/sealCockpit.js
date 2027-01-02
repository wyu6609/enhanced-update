import {BufferGeometry,CanvasTexture,DoubleSide,Float32BufferAttribute,Mesh,MeshBasicMaterial,
  MeshStandardMaterial,PlaneGeometry,ShapeUtils,SRGBColorSpace,Vector2} from 'three'
import {Casting,X,Y,Z,rot} from './castings.js'
import {bydMark} from './sealEnds.js'

// MY24 European Seal Excellence, Ocean interior and light upholstery. The
// dashboard, sport seat, quilting, waterdrop pull and console silhouettes
// follow the product guide (pp. 10-13). Surface dimensions fit the body.bin
// openings in metres and are not factory CAD measurements.
// https://www.bydauto.ie/assets/1/product-guides/my24/my24q2_byd_seal.pdf
const leather=0xa7bcd1,foam=0xbacddd,shade=0x8197af,welt=0x607b99
const navy=0x29384b,slate=0x3b4b60,black=0x141a23,glass=0x0c121c
const chrome=0xbcc8d2,metal=0x67778b,blue=0x52bcf8,ice=0xddebf7
const sides=[-1,1]
const seq=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n))
const mix=(a,b,t)=>a+(b-a)*t

// Indexed strips keep the flowing cross-sections in the same draw as
// rigid fittings. Adjacent strips share a seam but not a crease normal.
function skin(c,color,rows){
  const n=rows[0].length,index=[]
  for(let j=1;j<rows.length;j++)for(let i=1;i<n;i++){
    const u=(j-1)*n+i-1
    index.push(u,u+1,u+n,u+1,u+n+1,u+n)
  }
  surface(c,color,rows.flat(),index)
}

// Close exposed ends using their exact section outlines. The side of the
// dash is visible with the doors open and each seat is removable on its own.
function cap(c,color,points,a,b){
  const shape=points.map(p=>new Vector2(p[a],p[b]))
  const indices=ShapeUtils.triangulateShape(shape,[])
  surface(c,color,points,indices.flat())
}
function surface(c,color,points,index){
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(points.flat(),3))
  g.setIndex(index)
  g.computeVertexNormals()
  c.put(g,color)
}

function emblem(c,at,size){
  bydMark({bead:(t,pts,r)=>{
    for(let i=1;i<pts.length;i++)c.rod(t,pts[i-1],pts[i],r,r,5)
  }},chrome,at,size)
}

// A single three-dimensional seat profile describes both the continuous
// shoulder-to-headrest transition and the mirrored side bolsters.
function seat(c,z,front,low){
  const center=!front&&z===0,x=front?0:.861,w=front?.237:center?.203:.214
  const rim=front?.158:center?.132:.151
  const rows=front?
    [[.43,.105,.218,.236],[.567,.095,.23,.192],[.647,.134,.233,.155],
      [.753,.147,.218,.156],[.856,.141,.206,.178],[.969,.122,.22,.202],
      [1.041,.111,.19,.217],[1.103,.085,.134,.231],[1.218,.086,.119,.243],
      [1.276,.077,.108,.263],[1.295,.055,.091,.276]]:
    [[.45,.1,w,.206],[.598,.125,w,.167],[.735,.124,w,.19],[.885,.119,w,.226],
      [1.002,.095,w-.009,.266],[1.049,.056,w-.019,.289]]
  // [height, thickness, half width, X at the occupant's spine]
  const side=(r,s,u,v)=>[x+r[3]+u,r[0],z+r[2]*s*v]
  const fold=r=>front?(r[0]>1.1?.015:r[0]<.58?.046:.06):center?.004:.024
  const mid=(r,t)=>side(r,t,.009*t*t,rim/w)
  const main=front?rows.slice(0,7):rows
  skin(c,foam,main.map(r=>seq(10,t=>mid(r,2*t-1))))
  if(front)skin(c,leather,rows.slice(6).map(r=>seq(10,t=>mid(r,2*t-1))))
  const wing=(r,s)=>[mid(r,s),side(r,s,-.004,rim/w+.025),
    side(r,s,-fold(r)*.87,.814),side(r,s,-fold(r),.908),
    side(r,s,-fold(r)+.019,.982),side(r,s,.045,1),side(r,s,r[1],.9)]
  for(const s of sides){
    skin(c,leather,rows.map(r=>wing(r,s)))
    c.path(welt,rows.map(r=>side(r,s,-fold(r)-.001,.908)),.0026,low?11:20,5)
    c.path(shade,rows.map(r=>mid(r,s)),.0024,low?10:19,5)
  }
  const back=r=>[side(r,-1,r[1],.9),side(r,-1,r[1]+.012,.6),
    side(r,1,r[1]+.012,.6),side(r,1,r[1],.9)]
  skin(c,front?slate:navy,rows.map(back))
  for(const r of [rows[0],rows.at(-1)])cap(c,leather,[
    ...wing(r,-1).reverse(),...seq(10,t=>mid(r,2*t-1)).slice(1,-1),
    ...wing(r,1),...back(r).slice(1,-1).reverse()],0,2)
  // Quilted insert, with distinct seam paths following the lumbar curve.
  function stitch(sample,n){
    for(const slope of sides)for(let j=-n;j<=n+4;j+=2){
      const a=Math.max(0,(j-4)/n),b=Math.min(1,(j+4)/n)
      if(b-a<.01)continue
      const points=seq(low?3:7,t=>{
        const h=mix(a,b,t)
        return sample(h,slope*(j-h*n)/4)
      })
      for(let i=1;i<points.length;i++)c.rod(shade,points[i-1],points[i],.0012,.0012,3)
    }
  }
  if(!center)stitch((h,t)=>{
    const y=mix(.556,1.002,h),i=main.findIndex(r=>r[0]>=y)
    const p=main[i-1],q=main[i]
    const v=mid(p.map((a,j)=>mix(a,q[j],(y-p[0])/(q[0]-p[0]))),t)
    v[0]-=.0013
    return v
  },6)
  const seatTop=(h,t)=>[x+mix(-.218,.167,h),.562-.035*h+.011*t*t,z+t*rim]
  skin(c,foam,[0,1].map(h=>seq(8,t=>seatTop(h,t*2-1))))
  if(!center)stitch((h,t)=>{
    const v=seatTop(h,t)
    v[1]+=.0006
    return v
  },4)
  c.box(slate,[x-.011,.422,z],[.446,.138,2*w-.011],.034)
  const lip=t=>{
    const a=seatTop(0,t)
    return [a,[x-.243,.532,a[2]],[x-.245,.493,a[2]],[x-.22,.447,a[2]]]
  }
  skin(c,leather,seq(8,t=>lip(2*t-1)))
  for(const s of sides){
    const bolsters=h=>{
      const p=seatTop(h,s),y=p[1]+(center?.002:.026)
      return [p,[p[0],y,z+s*(w-.034)],[p[0],y-.008,z+s*(w-.012)],
        [p[0],y-.043,z+s*w],[p[0],.447,z+s*(w-.015)]]
    }
    skin(c,leather,[0,1].map(bolsters))
    const nose=lip(s)
    const frontEdge=[nose[0],nose[1],[x-.246,.527,z+s*(w-.03)],
      [x-.24,.507,z+s*(w-.012)],[x-.222,.447,z+s*(w-.015)]]
    skin(c,leather,[frontEdge,bolsters(0)])
    cap(c,leather,[...nose,...frontEdge.slice(2).reverse()],1,2)
    const flank=bolsters(1)
    cap(c,leather,[...flank,[flank[0][0],.447,z+s*rim]],1,2)
    c.bar(welt,seatTop(0,s),seatTop(1,s),.003,.003)
    c.box(black,[x-.014,.351,z+s*w*.72],[.448,.042,.028],.005)
  }
  if(front){
    const s=Math.sign(z)
    c.box(navy,[x-.01,.428,z+s*(w-.006)],[.219,.078,.018],.008)
    c.box(chrome,[x-.05,.426,z+s*(w+.005)],[.074,.016,.009],.004)
    c.disk(metal,[x+.058,.429,z+s*(w+.006)],Z,.015,.014)
    emblem(c,(u,v)=>[.241+.1*v,1.204+v,z-u],.0064)
  }else{
    const y=center?1.127:1.168
    c.box(leather,[1.172,y,z],[.129,center?.147:.226,.227],.041)
    for(const s of sides)c.disk(metal,[1.17,1.073,z+s*.056],Y,.008,.106)
    if(!center)emblem(c,(u,v)=>[1.107,y+v,z-u],.005)
  }
  if(!center){
    const side=Math.sign(z)
    c.box(black,[x+.084,.547,z-side*(w-.007)],[.044,.087,.025],.009)
    c.box(0xc92b3c,[x+.084,.591,z-side*(w-.007)],[.036,.009,.02],.003)
  }
}

function cabinFloor(c){
  c.box(black,[.112,.312,0],[2.226,.04,1.283],.011)
  c.box(navy,[1.585,1.022,0],[.727,.044,1.313],.016)
  c.box(black,[1.224,.672,0],[.022,.687,1.283],.012)
  for(const s of sides){
    c.box(black,[-.026,.312,s*.693],[1.946,.04,.118],.008)
    c.box(slate,[-.58,.335,s*.393],[.576,.009,.439],.004)
    c.box(slate,[.477,.335,s*.393],[.311,.009,.44],.004)
    c.disk(slate,[1.503,1.045,s*.467],Y,.071,.005,20)
    c.disk(black,[1.503,1.048,s*.467],Y,.056,.003,20)
    for(let i=-3;i<=3;i++)c.box(slate,[1.503+.011*i,1.05,s*.467],[.005,.003,.077])
  }
}

function doorCard(c,s,rear,low){
  const left=rear?.257:-.915,right=rear?1.17:.196
  const p=(x,y,z)=>[x,y,z*s]
  const x=t=>mix(left,right,t),top=t=>rear?1.005+.009*t:.936+.057*t
  const row=(t,y,z)=>p(x(t)-Math.max(0,t-.7)*(rear?1:0)*Math.max(0,.84-y)*1.48,y,z)
  const shell=t=>[row(t,.318,.757),row(t,.57,.744),row(t,.78,.749),
    row(t,top(t)-.038,.763),row(t,top(t),.78),row(t,top(t),.81),row(t,.318,.81)]
  skin(c,navy,seq(9,t=>[...shell(t),shell(t)[0]]))
  for(const t of [0,1])cap(c,navy,shell(t),1,2)
  const wave=t=>.762+.075*t+.023*Math.cos(4*t)
  const pad=t=>[p(x(t),wave(t)-.082,.749),p(x(t),wave(t)-.062,.731),
    p(x(t),wave(t)+.014,.727),p(x(t),top(t)-.073,.742),p(x(t),top(t)-.063,.765)]
  skin(c,leather,seq(18,pad))
  for(const t of [0,1])cap(c,leather,pad(t),1,2)
  c.path(blue,seq(12,t=>p(x(t),wave(t)-.049,.726)),.0027,18,5)
  const a=x(.4)
  // Teardrop pull flowing into the speaker bezel.
  const edge=[[0,.823],[.021,.861],[.078,.866],[.186,.824],[.174,.813],[.079,.783],[.022,.793],[0,.823]]
  c.path(chrome,edge.map(([u,y])=>p(a+u,y+(rear?.052:0),.719)),.005,23)
  const hub=rear?.881:.829
  c.disk(metal,p(a+.048,hub,.72),Z,.038,.019,20)
  c.disk(chrome,p(a+.048,hub,.71),Z,.033,.004,20)
  const n=low?5:12
  for(let i=0;i<n;i++){
    const h=.026*(2*i/(n-1)-1)
    c.box(slate,p(a+.048,hub+h,.707),[2*Math.sqrt(.029**2-h*h),.0018,.002])
  }
  c.bar(chrome,p(a+.093,hub+.007,.709),p(a+.166,hub-.005,.718),.012,.01)
  c.box(leather,p(x(.58),.633,.705),[.513,.067,.098],.026)
  c.bar(leather,p(x(.23),.772,.72),p(x(.39),.633,.692),.037,.041)
  c.box(black,p(x(.436),.667,.684),[.111,.007,.046],.003)
  for(const u of [-1,1])c.box(metal,p(x(.436)+u*.021,.672,.685),[.029,.008,.027],.003)
  c.box(black,p(x(.49),.451,.719),[.432,.137,.059],.026)
  c.box(slate,p(x(.49),.468,.685),[.443,.098,.018],.009)
}

function display(group,center,width,inches,cluster,low){
  const height=Math.sqrt((inches*.0254)**2-width**2)
  const geo=new PlaneGeometry(width,height).rotateY(Math.PI/2).translate(...center)
  const mat=new MeshBasicMaterial({color:0x112134,toneMapped:false})
  const mesh=new Mesh(geo,mat)
  mesh.name=cluster?'10.25-inch instrument LCD':'15.6-inch DiLink touchscreen'
  group.add(mesh)
  // Static illustrations. Keep the screen readable at cabin scale, even
  // when the camera sees it through tinted glass.
  if(typeof document==='undefined'||!document.createElement)return
  const canvas=document.createElement('canvas')
  canvas.width=low?384:768
  canvas.height=Math.round(canvas.width*height/width)
  const ctx=canvas.getContext?.('2d')
  if(!ctx)return
  const h=canvas.height*768/canvas.width
  ctx.scale(canvas.width/768,canvas.width/768)
  const gradient=ctx.createLinearGradient(0,0,0,h)
  gradient.addColorStop(0,'#102441')
  gradient.addColorStop(1,'#284565')
  ctx.fillStyle=gradient
  ctx.fillRect(0,0,768,h)
  ctx.textAlign='center'
  const label=(str,x,y,size,color='#e7f1fa')=>{
    ctx.font='500 '+size+'px sans-serif'
    ctx.fillStyle=color
    ctx.fillText(str,x,y)
  }
  if(cluster){
    label('0',384,105,86)
    label('km/h',384,143,24)
    label('P',206,106,47,'#91d9ff')
    label('READY',550,98,22,'#79f5bd')
    label('0 kW',128,h-29,20)
    label('80%',660,h-29,20)
    for(const s of sides){
      ctx.strokeStyle='#47c6ff'
      ctx.lineWidth=9
      ctx.beginPath()
      ctx.moveTo(384+s*62,h-15)
      ctx.lineTo(384+s*21,180)
      ctx.lineTo(384+s*303,180)
      ctx.lineTo(384+s*347,62)
      ctx.stroke()
    }
  }else{
    label('BYD',65,42,24)
    label('12:30',690,42,25)
    const names=['Navigation','Media','Vehicle']
    for(let i=0;i<3;i++){
      const x=142+242*i
      ctx.beginPath()
      ctx.arc(x,182,65,0,Math.PI*2)
      ctx.fillStyle=['#419edf','#9466cc','#438b9d'][i]
      ctx.fill()
      label(['➤','♫','EV'][i],x,201,48)
      label(names[i],x,295,27)
    }
    ctx.fillStyle='#142941'
    ctx.fillRect(0,h-70,768,70)
    for(const [i,v] of ['22°','AUTO','A/C','22°'].entries())label(v,90+i*196,h-25,25)
  }
  const texture=new CanvasTexture(canvas)
  texture.colorSpace=SRGBColorSpace
  mat.color.setHex(0xffffff)
  mat.map=texture
  mat.addEventListener('dispose',()=>texture.dispose())
}

function dashboard(c,dash,low){
  const wave=z=>.788+.069*(Math.abs(z)/.738)**1.6
  const lip=z=>-.729+.051*(Math.abs(z)/.738)**3
  const body=t=>{
    const z=(t-.5)*1.46,e=Math.abs(z)/.73,x=lip(z)
    return [[-1.169,.829,z],[-1.163,.902-.064*e*e,z],[-.988,.917-.042*e*e,z],
      [-.841,.931-.022*e*e,z],[x-.054,.927,z],[x-.027,.897,z],
      [x-.029,.86,z],[x-.049,.62,z],[-.979,.566,z],[-1.012,.325,z],[-1.144,.386,z]]
  }
  skin(c,slate,seq(30,t=>[...body(t),body(t)[0]]))
  for(const t of [0,1])cap(c,slate,body(t),0,1)
  const rib=(f,r,color)=>c.path(color,seq(26,t=>{
    const z=(t-.5)*1.44
    return f(lip(z),wave(z),z)
  }),r,low?28:47,5)
  const trim=t=>{
    const z=(t-.5)*1.45,x=lip(z),y=wave(z)
    return [[x-.044,y-.149,z],[x-.013,y-.116,z],[x-.001,y-.044,z],[x,y-.012,z],[x-.014,y,z],[x-.064,y,z],[x-.064,y-.149,z]]
  }
  skin(c,leather,seq(26,trim))
  for(const t of [0,1])cap(c,leather,trim(t),0,1)
  skin(c,glass,seq(26,t=>{
    const z=(t-.5)*1.442,x=lip(z),y=wave(z)
    return [[x-.016,y-.01,z],[x-.015,.893,z],[x-.041,.903,z]]
  }))
  rib((x,y,z)=>[x+.001,y-.011,z],.005,chrome)
  rib((x,y,z)=>[x+.001,y-.024,z],.003,blue)
  for(const s of sides){
    for(let j=0;j<4;j++)c.path(metal,seq(9,t=>{
      const z=s*(.098+.608*t)
      return [lip(z)-.011,mix(wave(z),.885,(j+1)/5),z]
    }),.0025,12,4)
    c.box(black,[-.721,.885,s*.118],[.085,.042,.041],.008)
  }
  c.box(slate,[-.807,.933,.392],[.177,.047,.306],.016)
  c.box(glass,[-.733,.965,.392],[.036,.107,.267],.009)
  c.box(glass,[-.647,.906,0],[.028,.214,.366],.013)
  c.disk(metal,[-.691,.906,0],X,.057,.075,24)
  display(dash,[-.714,.965,.392],.246,10.25,true,low)
  display(dash,[-.632,.906,0],.345,15.6,false,low)
  for(const [z,w,h,angle] of [[.573,.079,.181,.32],[.411,.113,.067,.16],[.275,.051,.158,.21]]){
    const brake=w>.1,x=brake?-.82:-.894,y=brake?.511:.419
    if(brake)c.bar(black,[-.938,.688,z],[x,y,z],.022,.027)
    c.box(black,[x,y,z],[.025,h,w],.008,rot(Z,angle))
    for(let j=-2;j<=2;j++)c.box(metal,[x+.014,y,z+w*.184*j],[.005,h*.82,w*.086],0,rot(Z,angle))
  }
}

function steering(c,low){
  const pt=(u,v,d=0)=>[-.494-.268*v+d,.828+v,.392+u]
  const direction=[.966,.259,0]
  c.rod(navy,[-.843,.72,.392],pt(0,0,-.039),.053,.036,18)
  c.disk(slate,pt(0,0),direction,.083,.071,28)
  c.disk(chrome,pt(0,0,.036),direction,.061,.008,28)
  c.disk(black,pt(0,0,.041),direction,.057,.01,28)
  emblem(c,(u,v)=>pt(-u,v,.052),.0067)
  const rim=a=>pt(.174*Math.cos(a),Math.max(-.151,.174*Math.sin(a)))
  c.path(slate,seq(52,t=>rim(t*2*Math.PI)),.017,low?40:72,low?6:9)
  for(const s of sides){
    c.bar(navy,pt(.057*s,-.016),pt(.16*s,.023),.04,.044)
    c.bar(black,pt(.036*s,-.031),pt(.149*s,.006),.045,.054)
    c.box(black,pt(.115*s,.005,.023),[.022,.047,.074],.009)
    c.disk(metal,pt(.105*s,.01,.037),Z,.011,.019)
    for(let i=-1;i<=1;i++)c.box(ice,pt(.131*s,.009+i*.011,.035),[.004,.002,.012])
    c.path(chrome,[pt(.072*s,-.034,.022),pt(.116*s,-.023,.025),pt(.152*s,-.007,.023)],.003,8,5)
    c.path(black,[pt(.073*s,-.024),pt(.034*s,-.075),pt(.047*s,-.139)],.014,8,6)
    c.path(metal,[pt(.067*s,-.034,.016),pt(.029*s,-.084,.016),pt(.037*s,-.14,.016)],.003,8,5)
    c.rod(navy,pt(0,-.004,-.147),pt(.159*s,.009,-.123),.009)
    c.rod(black,pt(.101*s,.009,-.123),pt(.159*s,.009,-.123),.015)
  }
  c.box(black,pt(0,-.141),[.037,.022,.101],.008)
  c.box(metal,pt(0,-.143,.021),[.006,.005,.078])
}

function consoleBridge(c){
  const profile=[[-.818,.681,.166],[-.646,.65,.155],[-.561,.623,.148],
    [-.447,.613,.133],[-.282,.608,.123],[-.099,.61,.137],[.111,.6,.14]]
  skin(c,navy,profile.map(([x,y,w])=>[[x,y-.065,-w],[x,y,-w+.012],
    [x,y,w-.012],[x,y-.065,w],[x,y-.066,-w]]))
  for(const s of sides){
    const edge=([x,y,w])=>[[x,y-.008,s*w],[x,y-.026,s*(w+.004)],
      [x,y-.063,s*w],[x,y-.096,s*(w-.014)],[x,y-.062,s*(w-.031)]]
    skin(c,leather,profile.map(edge))
    for(const section of [profile[0],profile.at(-1)])cap(c,leather,edge(section),1,2)
    c.path(chrome,profile.map(([x,y,w])=>[x,y-.008,s*w]),.0048,14)
    // Two wireless charging pads below the display.
    c.box(black,[-.673,.662,.069*s],[.187,.012,.121],.005,rot(Z,-.205))
    for(let j=-2;j<=2;j++)c.box(metal,[-.673,.668,.069*s+j*.009],[.028,.003,.003],0,rot(Z,-.205))
  }
  c.box(black,[-.411,.614,0],[.269,.024,.226],.011)
  c.disk(metal,[-.438,.631,0],Y,.073,.012,23)
  c.disk(glass,[-.438,.638,0],Y,.065,.01,23)
  // The selector has a faceted clear-blue cap and a luminous base.
  c.disk(blue,[-.438,.645,0],Y,.041,.009)
  c.rod(0x4c7e98,[-.44,.644,0],[-.43,.675,0],.03,.024,8)
  c.rod(0x92cde8,[-.43,.675,0],[-.402,.704,0],.024,.043,8)
  c.rod(0xc4e1eb,[-.402,.704,0],[-.395,.714,0],.043,.033,8)
  c.box(metal,[-.395,.721,0],[.041,.01,.045],.004,rot(Z,-.51))
  for(const s of sides){
    for(let i=0;i<4;i++){
      c.box(navy,[-.512+.043*i,.633,s*.09],[.037,.013,.028],.005)
      c.box(i===1?blue:ice,[-.512+.043*i,.641,s*.09],[.012,.002,.005])
    }
    const top=[-.239,.626,s*.059]
    c.disk(chrome,top,Y,.046,.012,20)
    c.disk(black,[-.239,.632,s*.059],Y,.042,.007,20)
    c.box(slate,[-.027,.477,s*.112],[.268,.182,.031],.013)
  }
  c.disk(chrome,[-.317,.634,0],Y,.023,.021,16)
  c.disk(black,[-.317,.646,0],Y,.021,.009,16)
  c.box(black,[-.315,.363,0],[.851,.061,.228],.024)
  c.box(leather,[-.017,.648,0],[.32,.097,.267],.038)
  c.box(slate,[.101,.509,0],[.047,.225,.242],.015)
  c.box(black,[.126,.548,0],[.013,.079,.211],.006)
  for(let j=0;j<4;j++)c.box(metal,[.135,.523+j*.017,0],[.007,.004,.193])
  for(const s of sides)c.box(black,[.125,.454,s*.036],[.008,.012,.039])
}

export function fitSealCockpit(parts,profile){
  const trim=new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.51,metalness:.16})
  const low=profile?.low||profile?.tier==='Low'
  // Preserve the existing selectable groups, panel bindings and spread
  // offsets. Retire only their old generic geometry before registration.
  const old=new Set()
  function fit(name,label,build){
    const group=parts.find(p=>p.name===name)?.group
    if(!group)return
    for(const mesh of group.children){
      old.add(mesh.material)
      mesh.geometry.dispose()
    }
    group.clear()
    const c=new Casting()
    build(c,group)
    c.bake(group,trim).name=label
  }
  fit('Cabin carpet and rear shelf','Seal floor mats and parcel shelf',cabinFloor)
  fit('Dashboard and climate controls','Ocean fascia and pedals',(c,g)=>dashboard(c,g,low))
  fit('Steering wheel and tilt column','Seal steering pad and column',c=>steering(c,low))
  fit('Console and shift lever','Seal crystal selector and dual chargers',consoleBridge)
  for(const [side,s] of [['Passenger',-1],['Driver',1]]){
    for(const row of ['front','rear'])fit(side+' '+row+' door card','Waterdrop pull and speaker',
      c=>doorCard(c,s,row==='rear',low))
    fit('Row 1 seat '+(s>0?2:1),'Seal sport seat',c=>seat(c,.394*s,true,low))
  }
  for(let i=0;i<3;i++)fit('Row 2 seat '+(i+1),'Seal rear bench',c=>seat(c,(i-1)*.425,false,low))
  for(const p of parts)p.group.traverse(m=>{if(m.isMesh)old.delete(m.material)})
  for(const material of old)material.dispose()
}
