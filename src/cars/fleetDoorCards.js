import {Raycaster} from 'three'
import {builder,material,mix,perimeter,seq} from './bodyKit.js'

// Only the bare imports need linings. Each profile gives the sill and the
// window ledge, then five horizontal sections measured on both sides of
// the fitted shell [forward edge, aft edge, trim face] in millimetres.
// The curved rear cut follows the wheel opening. Never bridge a door seam.
const profiles={
  amggt3:[[410,797,[-305,635,852],[-305,804,851],[-304,851,846],[-299,875,839],[-255,873,824]]],
  rs7r:[
    [295,923,[-891,183,810],[-909,175,807],[-909,179,806],[-895,194,801],[-823,222,760]],
    [323,944,[264,833,805],[245,989,811],[243,1085,809],[254,1165,786],[300,1210,749]],
  ],
  gx550:[
    [559,1190,[-739,239,858],[-755,228,864],[-766,227,862],[-758,228,854],[-745,241,839]],
    [561,1206,[325,819,857],[311,841,863],[302,920,861],[304,1164,853],[329,1243,838]],
  ],
  is350:[
    [311,858,[-765,253,786],[-795,243,787],[-805,239,784],[-803,241,780],[-785,252,770]],
    [330,926,[329,919,774],[311,965,779],[308,1067,775],[311,1220,768],[332,1311,748]],
  ],
  everest:[
    [526,1164,[-677,268,805],[-731,252,809],[-743,246,811],[-744,246,807],[-726,249,787]],
    [531,1205,[342,946,803],[330,996,811],[320,1160,816],[313,1305,810],[323,1320,780]],
  ],
  civictyper:[
    [286,907,[-835,183,791],[-877,171,790],[-877,166,789],[-857,174,781],[-765,193,743]],
    [288,925,[266,920,790],[242,963,799],[238,1024,801],[237,1143,784],[263,1190,745]],
  ],
  raptor:[
    [562,1285,[-1115,-7,880],[-1133,-10,890],[-1148,-13,890],[-1159,-13,889],[-1161,-9,874]],
    [565,1366,[59,968,876],[45,975,890],[43,979,893],[46,978,882],[65,981,858]],
  ],
  gryaris:[[322,952,[-738,199,745],[-783,327,760],[-813,402,762],[-820,433,755],[-807,422,720]]],
  zr1:[[258,812,[-427,530,794],[-430,667,801],[-430,779,804],[-420,811,798],[-410,801,764]]],
  gt3rs:[[310,841,[-673,423,773],[-708,473,778],[-721,525,776],[-715,537,773],[-565,515,715]]],
  captiva:[
    [512,1135,[-872,102,785],[-880,95,791],[-877,95,789],[-846,106,776],[-767,122,741]],
    [534,1171,[191,895,772],[167,940,781],[161,1094,779],[175,1171,760],[204,1197,731]],
  ],
  fk8:[
    [349,928,[-825,155,776],[-879,148,782],[-891,156,782],[-900,169,775],[-845,191,749]],
    [385,976,[256,789,770],[252,914,782],[227,1040,785],[238,1146,779],[266,1220,748]],
  ],
}

export function fitDoorCards(id,groups){
  const rows=profiles[id==='is500'?'is350':id]
  if(!rows)return
  const trim=material('Moulded door lining',0x24262a,.04,.73)
  const isSport=id==='is350'||id==='is500'
  const pad=material('Door armrest leather',isSport?0x9a2029:0x35373c,.05,.62)
  const handle=material('Satin door release',0x8f9399,.77,.33)
  const {begin,finish,skin,box,bead}=builder(key=>groups.get(key))
  for(const [row,[bottom,top,...sections]] of rows.entries())for(const sign of [1,-1]){
    const key=(row?'rear':'front')+(sign>0?'L':'R')
    if(!groups.has(key)||groups.has('card'+key))continue
    begin(key)
    // Keep the liner, return and fittings in the existing door group so
    // they share exactly one hinge, one picking target and one motion.
    const at=(u,v,d=0)=>{
      const k=Math.min(3,Math.floor(4*v)),t=4*v-k
      const [lo,hi,z]=sections[k].map((x,i)=>mix(x,sections[k+1][i],t))
      return [mix(lo,hi,u)/1000,mix(bottom,top,v)/1000,sign*(z/1000-d)]
    }
    const surface=seq(12,v=>seq(10,u=>at(u,v)))
    const edge=perimeter(surface)
    skin(trim,surface)
    if(isSport){
      skin(pad,seq(8,t=>seq(16,u=>at(.036+.928*u,.35+.37*t+.046*u,.005))))
      box(trim,...at(.39,.577,.04),.184,.017,.059,.008)
      for(let k=0;k<(row?1:4);k++)box(handle,...at(.35+k*.032,.599,.043),.019,.005,.014,.002)
    }
    // Reach the actual inner sheet around the border without exposing a
    // flat slab above the window line or extending past the outer finish.
    const ray=new Raycaster()
    ray.ray.direction.set(0,0,sign)
    const sheet=groups.get(key).children.filter(m=>m.material.userData.bodyPaint)
    const rim=edge.map(([x,y,z])=>{
      ray.ray.origin.set(x,y,z)
      const hit=ray.intersectObjects(sheet,false)[0]
      return [x,y,z+sign*Math.max(0,(hit?.distance??.043)-.009)]
    })
    skin(trim,[edge,rim])
    if(id==='amggt3'){
      // The race shell has a simple pull loop in place of an armrest.
      bead(pad,[at(.27,.72),at(.31,.58,.033),at(.37,.72)],.012)
      continue
    }
    // Keep original moulded grabs, release levers and switch pods where
    // they were present on the otherwise bare door.
    if(!['raptor','captiva','zr1','gt3rs'].includes(id)){
      box(pad,...at(.5,.52,.024),row?.395:.489,.069,.079,.025)
      if(!['rs7r','gx550'].includes(id)){
        box(trim,...at(.32,.78,.008),.197,.063,.031,.012)
        box(handle,...at(.32,.78,.025),.133,.018,.019,.008)
      }
    }
    skin(isSport?trim:pad,[.905,.934,.977,.993].map((v,i)=>seq(10,u=>at(.014+.972*u,v,[0,.012,.012,0][i]))))
  }
  finish()
}
