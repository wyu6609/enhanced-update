import * as T from 'three'
import {circle,radial,rot,Z,tau} from './castings.js'
import {models} from './models.js'
import emblems from '../directory/emblems.json' with {type:'json'}

// Base coat, milled face and chamfer. The cross-section has separate
// normals for each facet, so the highlights follow the concavity.
const finishes={
  black:[0x15171b,0x26292e,0x383a40],
  graphite:[0x33363c,0x62666d,0x81848a],
  silver:[0x868c93,0xc5c9cc,0xe3e6e9],
  machined:[0x1c2026,0xc8cdd2,0xe4e8ea],
  darkMachined:[0x1a1c20,0x90959c,0xc8cdd3],
  gold:[0x81572d,0xd9ab5e,0xffda8d],
  diamondBlack:[0x272831,0x555760,0x888e9b],
  bronze:[0x4e3d32,0x937253,0xb59872],
}

export function factoryFinish({finish}){return finishes[finish]}

function cap(wheel,id,depth){
  const mark=emblems[models[id]?.make]
  if(!mark)return
  const points=ring=>ring.map(([x,y])=>new T.Vector2(x*.000019,y*.000019))
  const shapes=mark.map(([outer,...holes])=>{
    const s=new T.Shape(points(outer))
    s.holes=holes.map(h=>new T.Path(points(h)))
    return s
  })
  wheel.put(new T.ShapeGeometry(shapes),0xdadfe2,[0,0,depth])
}

export function spoke(wheel,angle,rows,finish){
  // Each station is [radius, swept angle, half-width, axial depth].
  const [wall,paint,edge]=finish
  const layers=[[],[],[]]
  let last,first
  for(const [r,a,w,z] of rows){
    const point=(t,d)=>radial(r,angle+a+t*w/r,z+d)
    const section=[point(-.85,-.017),point(-1,-.0045),point(-.75,-.001),
      point(.29,0),point(.85,-.0018),point(1,-.005),point(.86,-.017)]
    if(last)for(const [i,layer] of [0,2,1,1,2,0,0].entries()){
      const j=(i+1)%section.length
      layers[layer].push(...last[i],...section[i],...last[j],...last[j],...section[i],...section[j])
    }
    first??=section
    last=section
  }
  for(let i=1;i<first.length-1;i++){
    layers[0].push(...first[0],...first[i],...first[i+1],...last[0],...last[i+1],...last[i])
  }
  for(const [i,positions] of layers.entries()){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geo.computeVertexNormals()
    wheel.put(geo,[wall,paint,edge][i])
  }
}

// Pressed steel behind a separate bright or graphite plastic cover.
// Cut real windows in the supporting disc instead of painting black dots.
function steelDisc(wheel,B,lip,low){
  const shape=new T.Shape()
  shape.absarc(0,0,B-.012,0,tau,false)
  const cut=(x,y,r)=>{
    const p=new T.Path()
    p.absarc(x,y,r,0,tau,true)
    shape.holes.push(p)
  }
  cut(0,0,.071)
  circle(16,a=>cut(B*.725*Math.cos(a),B*.725*Math.sin(a),B*.087))
  const geo=new T.ExtrudeGeometry(shape,{depth:.0025,curveSegments:low?2:4,bevelEnabled:false})
  const pos=geo.attributes.position
  for(let i=0;i<pos.count;i++){
    const t=Math.hypot(pos.getX(i),pos.getY(i))/B
    pos.setZ(i,pos.getZ(i)+lip-.034+.005*Math.sin(t*Math.PI))
  }
  geo.computeVertexNormals()
  wheel.put(geo,0x202227)
}

export function factoryFace({wheel,id,fit,low,B,lip,hub}){
  const {pattern,count,finish,lugs}=fit
  const colors=factoryFinish(fit)
  const [wall,paint,edge]=colors,step=tau/count
  const cover=pattern==='cover',blade=pattern==='blade'||pattern==='aero'
  const z0=hub+.017,z1=lip+.002,span=B-.073
  const z=t=>z0+(z1-z0)*t+Math.sin(t*Math.PI)*.012
  const r=t=>.068+span*t
  const band=(a,stations,material=colors)=>spoke(wheel,a,stations.map(
    ([t,offset,width,d=0])=>[r(t),step*offset,width,z(t)+d]),material)
  if(cover){
    steelDisc(wheel,B,lip,low)
    wheel.lathe(paint,[0,0,0],Z,[[B-.021,lip-.005],[B-.018,lip+.002],[B-.005,lip+.003],[B,lip]],60)
  }
  if(id==='fk8')
    wheel.lathe(0xcc191c,[0,0,0],Z,[[B-.011,lip+.003],[B-.006,lip+.004],[B-.004,lip+.002]],72)
  if(pattern==='rally'){
    wheel.lathe(paint,[0,0,0],Z,[[.072,z0-.011],[B*.543,lip-.009],[B*.56,lip+.003],[.093,z0+.009],[.073,z0+.002]],64)
  }
  if(id==='g700'){
    // W463A option RG4 has a machined lip and a cover over the five bolts.
    wheel.lathe(paint,[0,0,0],Z,[[.034,hub+.037],[.048,hub+.041],[.073,hub+.037],
      [.078,hub+.028],[.094,z0+.012],[.094,z0-.008],[.071,z0-.009]],56)
    wheel.lathe(0xe2e6e9,[0,0,0],Z,[[B-.01,lip+.003],[B-.003,lip+.004],[B,lip+.003]],80)
  }
  circle(count,a=>{
    a+=step/2
    if(id==='g700'){
      for(const s of [-1,1])band(a,[[.075,s*.223,.024,.004],[.196,s*.307,.017],
        [.329,s*.341,.012],[.748,s*.371,.01],[1,s*.375,.011]])
    }else if(pattern==='rally'){
      band(a,[[0,0,.042],[.36,0,.046],[.65,0,.031],[1,0,.041]])
      wheel.box(wall,radial(B-.012,a,lip+.003),[.014,.046,.004],0,rot(Z,a))
    }else if(id==='chiron'){
      // Five deep blue forks with a narrow machined face along each arm.
      const blue=[0x0c1827,0x143667,0x264b76]
      band(a,[[0,0,.034],[.17,0,.029],[.32,0,.012]],blue)
      for(const s of [-1,1]){
        band(a,[[0,s*.11,.022],[.27,s*.093,.019],[.74,s*.208,.016],[1,s*.245,.02]],blue)
        band(a,[[.25,s*.042,.005,.002],[.3,s*.083,.006,.002],[.74,s*.208,.006,.002],
          [1,s*.245,.008,.002]],[blue[0],paint,edge])
      }
    }else if(id==='gt3rs'||id==='zr1'){
      const broad=id==='zr1'
      band(a,[[0,0,.026],[.17,0,.024],[.34,0,.011]])
      for(const s of [-1,1])band(a,[[.1,s*.073,.013],[.38,s*.119,broad ? .014:.01],
        [.8,s*.198,broad ? .013:.009],[1,s*.212,broad ? .018:.012]])
    }else if(id==='k4'){
      // Five swept panels with four narrow transverse ribs.
      band(a,[[0,0,.043],[.48,.06,.067],[1,.163,.076]],finishes.graphite)
      for(let j=0;j<4;j++){
        const t=.315+j*.139
        wheel.bar(0xa7abb2,radial(r(t),a+step*(t*.16-.33),z(t)+.001),
          radial(r(t+.105),a+step*(t*.16+.32),z(t+.105)+.001),.006,.003)
      }
    }else if(id==='versa'){
      for(const s of [-1,1])band(a,[[0,.049*s,.019],[.56,.114*s+.023,.022],[1,.16*s+.04,.029]])
    }else if(pattern==='triplet'){
      for(const s of [-1,0,1])band(a,[[0,s*.112,.01],[.55,s*.167,.009],[1,s*.192,.011]])
    }else if(blade){
      const sweep=id==='legacy' ? .239:.144
      const chunky=pattern==='aero'
      band(a,[[0,-.037,.022],[.39,-.023,.032],[.81,sweep*.79,chunky ? .065:.048],[1,sweep,chunky ? .072:.047]])
      band(a,[[.05,0,.013],[.46,-.129,.011],[1,-.181,.014]],chunky?colors:[wall,wall,paint])
    }else if(cover){
      if(id==='forte'||id==='kicks'){
        const w=id==='kicks' ? .037:.017
        band(a,[[0,0,w*.83],[.45,0,w*.93],[1,.046,w*1.26]])
      }else if(id==='forester'){
        band(a,[[0,0,.034],[.49,0,.043],[1,0,.048]])
        for(const s of [-1,1])band(a,[[0,.006*s,.011],[.59,.205*s,.009],[.94,.221*s,.014]],finishes.graphite)
      }else{
        const narrow=id==='soul'
        for(const s of [-1,1])band(a,[[0,(narrow ? .092:.083)*s,.018],[.48,(narrow ? .094:.155)*s,.019],
          [1,(narrow ? .134:.211)*s,.025]])
      }
    }else if(['twin','y','split'].includes(pattern)){
      const tight=count>6,cut=pattern==='y' ? .43:pattern==='split' ? .21:.08
      const reach=id==='impreza' ? .308:id==='brz' ? .212:pattern==='twin' ? .137:.222
      const w=tight ? .0077:['wrx','sienna','outback','cx9','telluride'].includes(id) ? .017:.0126
      for(const s of [-1,1])band(a,[[0,s*.091,w*1.17],[cut,s*.093,w],
        [.69,s*(reach*.79)+(id==='impreza' ? .066:0),w*.84],[1,s*reach,w*1.19]])
      if(pattern==='y')band(a,[[0,0,.021],[.25,0,.017],[.435,0,.013,-.001]])
    }else{
      const w=count===5 ? .029:count>10 ? .009:.013
      const curve=id==='grcorolla'?0:id==='supra' ? .105:.038
      band(a,[[0,0,w*1.29],[.32,curve*.23,w*.93],[.79,curve,w],[1,curve,w*1.34]])
    }
  })
  // Wheel lip and cap hardware remain with the rim during explosion.
  wheel.lathe(edge,[0,0,0],Z,[[B-.009,lip-.004],[B-.006,lip+.002],[B,lip+.003],[B+.004,lip]],low?48:80)
  if(id==='g700'){
    const face=hub+.042
    wheel.disk(0x1a1d24,[0,0,face-.007],Z,.035,.011,36)
    wheel.lathe(0xe2e6e9,[0,0,face],Z,[[.029,-.002],[.03,.001],[.032,-.001],[.032,-.004]],36)
    circle(3,a=>wheel.bar(0xe2e6e9,[0,0,face],radial(.03,a+Math.PI/2,face),.003,.003))
  }else if(lugs===1){
    wheel.disk(0x181b20,[0,0,hub+.028],Z,.052,.019,36)
    wheel.disk(0x50535c,[0,0,hub+.039],Z,.044,.018,12)
    wheel.disk(0x191b1f,[0,0,hub+.047],Z,.033,.006,30)
    wheel.disk(0xc69d56,[0,0,hub+.051],Z,.017,.002,6)
  }else{
    wheel.disk(edge,[0,0,hub+.028],Z,.035,.006,32)
    wheel.disk(['fk8','civictyper'].includes(id)?0xb3131b:0x202329,[0,0,hub+.031],Z,.032,.004,32)
    cap(wheel,id,hub+.0334)
  }
}
