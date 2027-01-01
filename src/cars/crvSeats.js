import {curve,material,mix,seq} from './bodyKit.js'

// Sport Touring Hybrid, black interior. Estimated upholstery stations in
// metres from the 2026 Honda seating photos, see docs/references/14-crv.md.
const sides=[-1,1]
const bell=t=>Math.exp(-t*t)
const sample=(n,a,b,fn)=>seq(n,t=>fn(mix(a,b,t)))

// The holes follow the part in exploded view. Fade their contrast when the
// pitch approaches a pixel, without adding geometry or a texture download.
function inserts(short){
  const mat=material('Perforated leather',0x36393f,.035,.69)
  if(short)return mat
  mat.userData.surface='crv-perforation'
  mat.customProgramCacheKey=()=>mat.userData.surface
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 vHide;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vHide=vec2(position.z, position.y+position.x)*245.0;
    `)
    shader.fragmentShader='varying vec2 vHide;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 footprint=fwidth(vHide);
      float fade=1.0-smoothstep(0.2,0.85,max(footprint.x,footprint.y));
      vec2 cell=fract(vHide)-0.5;
      diffuseColor.rgb*=1.0-0.68*fade*(1.0-smoothstep(0.09,0.23,length(cell)));
    `)
  }
  return mat
}

// Local t runs up the backrest or from the knee roll to the seat bight.
// Each insert shares its boundary with the bolsters and the closed return.
function pad(c,front,back,x,z,half){
  const {skin,bead,leather,insert,stitch,seal,short}=c
  const n=short?8:16
  const channels=back?5:4
  const lo=back?.055:.067,hi=back?.796:.967
  const rows=[0,.022,lo]
  for(let i=0;i<channels;i++){
    for(const u of short?[.12,.5,.88,1]:[.07,.2,.5,.8,.93,1])
      rows.push(mix(lo,hi,(i+u)/channels))
  }
  const last=rows.length-1
  rows[last]=hi
  rows.push(...(back?[.83,.88,.926,.97,.992,1]:[.99,1]))
  const base=front?.64:.666
  const width=t=>half*(back?1-(front?.17:.035)*curve(.68,1,t)-.073*curve(.945,1,t)
    :1-.043*(1-curve(0,.14,t)))
  const inset=t=>half*(back?.59-.069*t-.076*curve(.737,hi,t):.584+.038*t)
  const point=(t,d,h)=>{
    const edge=Math.abs(d)/width(t)
    const round=.025*(1-curve(0,.06,t))+.024*curve(.95,1,t)
    if(back)return [x+.14+(front?.12:.109)*t-.026*bell((t-.24)/.19)
      -.011*edge**2+round*(1+12*h)-h,base-.044+t*(front?.664:.595),z+d]
    return [x-.259+.441*t,base+.029*bell((t-.145)/.22)-.018*t-round*(1+12*h)+h,z+d]
  }
  const face=(t,v,h=0)=>{
    const rib=Math.sin(Math.PI*channels*(t-lo)/(hi-lo))
    const puff=t>=lo&&t<=hi?.011*Math.abs(rib)**.65:0
    return point(t,v*inset(t),h+puff*(1-.65*v*v)-.006*v**6)
  }
  const wing=(t,s,u,h=0)=>{
    const rise=back?(front?.085:.043)*(.32+.68*bell((t-.374)/.34)):(front?.049:.03)
    const lift=rise*curve(0,.13,t)*(1-curve(back?.63:.75,1,t))
    return point(t,s*mix(inset(t),width(t),u),h-.006+lift*Math.sin(Math.PI*u)**1.3-.016*curve(.8,1,u))
  }
  const outside=(t,s)=>point(t,s*width(t)*.94,back?-.1:-.115)
  const underside=(t,v)=>point(t,v*width(t)*.94,(back?-.112:-.13)+v*v*(back?.012:.015))
  const middle=t=>sample(n,-1,1,v=>face(t,v))
  const section=rows.map(middle)
  skin(leather,section.slice(0,3))
  skin(insert,section.slice(2,last+1))
  skin(leather,section.slice(last))
  skin(leather,rows.map(t=>sample(n,1,-1,v=>underside(t,v))))
  for(const s of sides){
    const flank=t=>[...seq(short?6:10,u=>wing(t,s,u)),
      point(t,s*width(t)*1.008,-.043),point(t,s*width(t),-.081),outside(t,s)]
    skin(leather,rows.map(flank))
    for(const t of [0,1]){
      const edge=[...sample(n/2,0,1,v=>face(t,s*v)),...flank(t).slice(1),
        ...sample(n/2,1,0,v=>underside(t,s*v)).slice(1)]
      skin(leather,edge.map(p=>[p,point(t,0,-.061)]))
    }
    bead(seal,rows.map(t=>face(t,s,.001)),.002,4)
    bead(stitch,rows.map(t=>wing(t,s,.09,.001)),.00125,4)
  }
  for(let i=1;i<channels;i++){
    const t=mix(lo,hi,i/channels)
    bead(seal,sample(n,-1,1,v=>face(t,v,.001)),.0019,4)
    bead(stitch,sample(n,-.97,.97,v=>face(t+.01,v,.0015)),.00125,4)
  }
}

function headrest(c,x,y,z,front,centre){
  const {rod,skin,bead,leather,stitch,trim}=c
  const h=centre?.102:front?.189:.156,w=centre?.102:front?.129:.118
  const depth=centre?.059:.076
  const soft=a=>Math.sign(a)*Math.abs(a)**.46
  for(const s of sides){
    rod(c.silver,[x,y-.079,z+s*.068],[x,y+.039,z+s*.068],.0065,8)
    rod(trim,[x,y-.048,z+s*.068],[x,y-.028,z+s*.068],.014,10)
  }
  const side=(t,u)=>{
    const r=.96+.07*Math.sin(Math.PI*t)-.077*t
    return [x-.036*t+r*depth*soft(Math.cos(u)),y+h*t,z+w*r*soft(Math.sin(u))]
  }
  const ring=(t,r,dy)=>seq(24,u=>{
    const [a,b,d]=side(t,u*Math.PI*2)
    return [mix(x-.036*t,a,r),b+dy,mix(z,d,r)]
  })
  skin(leather,[ring(0,0,-.013),ring(0,.85,-.009),...seq(6,t=>ring(t,1,0)),
    ring(1,.94,.012),ring(1,.75,.019),ring(1,0,.023)])
  for(const s of sides)bead(stitch,seq(8,t=>side(t,s*2.39)),.0015,4)
}

export function crvSeats(kit,leather){
  const {begin,box,rod,trim,seal,black,bead}=kit
  const stitch=material('Orange stitching',0xe5803c,.025,.54,0x231005)
  const release=material('Belt release',0xaa1c22,.05,.53)
  const c={...kit,leather,stitch,insert:inserts(kit.short)}
  for(const front of [true,false])for(const s of sides){
    const z=front?.39*s:.426*s,x=front?-.233:.761
    const name=front?(s>0?'Driver':'Passenger')+' sport seat':'Rear '+(s>0?'left':'right')+' second-row seat'
    begin(name,[front?-.283:.385,front?.841:1.135,z*1.72],'cab')
    for(const back of [false,true])pad(c,front,back,x,z,front?.249:.234)
    if(front){
      for(const k of sides){
        box(black,x,.417,z+k*.17,.484,.052,.037,.009)
        box(trim,x,.473,z+k*.17,.384,.074,.043,.009)
      }
      box(trim,x,.505,z,.431,.073,.485,.024)
      box(trim,x,.52,z+s*.239,.389,.091,.033,.015)
      box(black,x-.044,.523,z+s*.259,.087,.021,.014,.006)
      box(black,x+.027,.537,z+s*.259,.02,.043,.014,.006)
      // The passenger's map pocket follows the backrest instead of a
      // rigid rectangle projecting into the knee space.
      if(s<0){
        const pocket=(t,v)=>[x+.257+.12*t-.026*bell((t-.24)/.19)-.026*v*v,
          .596+.664*t,z+.175*v]
        c.skin(leather,seq(6,u=>sample(12,-1,1,v=>pocket(.105+u*.331,v))))
        bead(trim,sample(12,-1,1,v=>pocket(.436,v)),.004)
      }
      if(s>0)rod(black,[x+.089,.527,z+.25],[x+.089,.527,z+.264],.018,14)
    }else{
      box(trim,x-.02,.528,z,.413,.065,.457,.02)
    }
    headrest(c,x+.284,front?1.292:1.257,z,front,false)
    const buckle=z-s*(front?.25:.224)
    box(black,x+.09,.665,buckle,.049,.076,.032,.009)
    box(release,x+.09,.702,buckle,.035,.011,.023,.004)
  }
  // Stowed armrest and lower centre restraint, kept with the fifth seat.
  begin('Centre second-row seat',[.385,1.135,0],'cab')
  box(leather,.722,.586,0,.442,.164,.397,.039)
  const centre=(t,z,d=0)=>[.898+.111*t+d,.623+.598*t,z]
  const cross=[[-.196,.04],[-.19,.009],[-.163,0],[.163,0],[.19,.009],[.196,.04],
    [.196,.084],[.182,.103],[-.182,.103],[-.196,.084],[-.196,.04]]
  const rim=t=>cross.map(([z,d])=>centre(t,z,d))
  c.skin(leather,[rim(0),rim(1)])
  for(const t of [0,1])c.panel(leather,cross.slice(0,-1),(z,d)=>centre(t,z,d))
  const outline=[[-.139,.07],[-.139,.715],[-.12,.752],[.12,.752],[.139,.715],[.139,.07]]
  c.panel(trim,outline,(z,t,d)=>centre(t,z,-.012+d),.015)
  bead(seal,outline.map(([z,t])=>centre(t,z,-.012)),.004)
  box(black,.955,1.041,0,.014,.024,.066,.005)
  headrest(c,1.042,1.247,0,false,true)
  box(black,.84,.664,-.154,.049,.078,.032,.008)
  box(release,.84,.702,-.154,.034,.011,.022,.004)
}
