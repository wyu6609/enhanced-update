import * as T from 'three'
import {material} from './bodyKit.js'

// Outlines in drawing coordinates, Y down. Pairs are straight endpoints,
// four or six numbers specify a quadratic or cubic segment respectively.
function outline([x,y],...segments){
  const path=new T.Shape()
  path.moveTo(x,y)
  for(const points of segments){
    if(points.length===2)path.lineTo(...points)
    else if(points.length===4)path.quadraticCurveTo(...points)
    else path.bezierCurveTo(...points)
  }
  path.closePath()
  return path
}

// Keep the raised profiles even when X-ray replaces the finish. Each badge
// uses one mesh, baked into the same chassis coordinates as the imported body.
function mount(panel,shapes,finish,depth,bevel,place,segments=4){
  const g=new T.ExtrudeGeometry(shapes,{depth,curveSegments:segments,
    bevelSegments:1,bevelSize:bevel,bevelThickness:bevel})
  const {position,uv}=g.attributes
  // Reverse depth to preserve face winding when mapping downward drawing Y.
  for(let i=0;i<position.count;i++){
    const u=position.getX(i),v=position.getY(i),d=depth-position.getZ(i)
    position.setXYZ(i,...place(u,v,d))
    if(finish.map)uv.setXY(i,u/336,1-v/448)
  }
  if(!finish.map)g.deleteAttribute('uv')
  g.computeVertexNormals()
  const mesh=new T.Mesh(g,finish)
  mesh.name=panel.name
  panel.add(mesh)
}

function hoodCrest(hood){
  const enamel=material('Porsche hood crest',0xd79d43,.19,.34)
  if(typeof document!=='undefined'){
    const canvas=document.createElement('canvas')
    canvas.width=384
    canvas.height=512
    drawPorscheCrest(canvas.getContext('2d'),canvas.width,canvas.height)
    const map=new T.CanvasTexture(canvas)
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=4
    enamel.map=map
    enamel.color.set(0xffffff)
    enamel.addEventListener('dispose',()=>map.dispose())
  }
  // A 54 x 72 mm shield, pitched with the hood. The crown faces the cowl.
  const shield=outline([3,33],[168,-27,333,33],[333,200],[333,313,263,405,168,445],
    [73,405,3,313,3,200])
  mount(hood,shield,enamel,13,1.6,(u,v,d)=>{
    const k=.072/448,z=(u-168)*k,along=(224-v)*k,lift=d*k-.0008
    return [-2.2267+.894*along-.448*lift,.65896+.448*along+.894*lift,z]
  },12)
}

function glassLetters(){
  const bowl=()=>outline([5,4],[37,4],[39,4,39,6],[39,8],[39,10,37,10],[5,10])
  const p=outline([0,23],[0,0],[38,0],[44,0,44,6],[44,8],[44,14,38,14],[5,14],[5,23])
  const o=outline([6,0],[38,0],[44,0,44,6],[44,17],[44,23,38,23],[6,23],[0,23,0,17],[0,6],[0,0,6,0])
  const r=outline([0,23],[0,0],[38,0],[44,0,44,6],[44,8],[44,14,38,14],[35,14],[44,23],
    [37,23],[28,14],[5,14],[5,23])
  p.holes.push(bowl())
  r.holes.push(bowl())
  o.holes.push(outline([7,4],[37,4],[39,4,39,6],[39,17],[39,19,37,19],
    [7,19],[5,19,5,17],[5,6],[5,4,7,4]))
  const s=outline([44,0],[44,4],[7,4],[5,4,5,6],[5,7.5],[5,9.5,7,9.5],[38,9.5],
    [44,9.5,44,15.5],[44,17],[44,23,38,23],[0,23],[0,19],[37,19],[39,19,39,17],
    [39,15.5],[39,13.5,37,13.5],[6,13.5],[0,13.5,0,7.5],[0,6],[0,0,6,0])
  const c=outline([44,0],[44,4],[7,4],[5,4,5,6],[5,17],[5,19,7,19],[44,19],[44,23],
    [6,23],[0,23,0,17],[0,6],[0,0,6,0])
  const h=outline([0,0],[5,0],[5,9.5],[39,9.5],[39,0],[44,0],[44,23],[39,23],
    [39,13.5],[5,13.5],[5,23],[0,23])
  const e=outline([0,0],[44,0],[44,4],[5,4],[5,9.5],[44,9.5],[44,13.5],
    [5,13.5],[5,19],[44,19],[44,23],[0,23])
  return [p,o,r,s,c,h,e].map((letter,i)=>{
    // Translate the contours including the counters, preserving the spacing.
    const shifted=new T.Shape(letter.getPoints(4).map(pt=>pt.setX(pt.x+82*i)))
    shifted.holes=letter.holes.map(hole=>new T.Path(hole.getPoints(4).map(pt=>pt.setX(pt.x+82*i))))
    return shifted
  })
}

function modelScript(){
  const taycan=outline([5,11],[10,6],[44,2,74,1],[69,7,64,8],[38,9],[19,31],
    [34,27],[45,20,71,19],[64,28],[61,34,75,28],[83,20],[93,19],[83,31],[90,30,99,25],
    [105,19],[115,18],[91,41],[101,36,112,32],[114,24,135,19,151,19],[149,23],
    [135,24,119,30,124,32],[129,35,156,31],[167,21,195,19],[188,28],[185,34,200,28],
    [208,19],[216,19],[211,25],[231,17,235,20],[237,22,234,25],[227,33],[231,33,238,31],
    [239,34],[231,37,216,37],[214,37,216,34],[224,25],[207,30],[203,32,199,37],
    [191,37],[195,33],[179,40,178,32],[168,37,154,39,153,35],[122,40,114,35],
    [94,41,79,51],[73,52],[91,34],[82,37,72,37],[70,37,72,33],[56,40,54,32],
    [31,42,29,34],[19,35,10,37],[4,37],[27,10])
  taycan.holes.push(outline([38,32],[48,25,61,24],[53,31,38,32]))
  taycan.holes.push(outline([162,32],[172,25,185,24],[177,31,162,32]))
  const turbo=outline([246,14],[252,8],[263,8],[268,2],[277,2],[272,8],[299,8],
    [294,14],[266,14],[258,23],[247,35,289,29],[299,18],[308,18],[299,28],
    [295,34,307,30],[319,18],[328,18],[317,30],[325,34,332,27],[342,18],[350,18],
    [348,21],[359,15,365,21],[383,3],[391,3],[378,17],[393,12,405,20,396,30],
    [401,29],[404,20,420,13,433,16],[454,21,432,42,405,35],[402,33],[393,36,383,34],
    [369,39,356,35],[352,33,361,25],[358,21,346,26],[334,36],[325,36],[327,34],
    [313,39,307,35],[296,39,289,34],[269,38,230,40,251,19],[256,14])
  turbo.holes.push(outline([365,30],[375,21,388,18,388,24],[387,28,376,32,365,30]))
  turbo.holes.push(outline([412,28],[414,22,436,17,433,24],[430,31,409,34,412,28]))
  const s=outline([449,35],[454,30],[472,31,491,30,489,26],[489,23,466,22,470,13],
    [476,-1,508,3],[505,9],[493,7,482,9,482,12],[482,16,507,17,501,27],[494,39,449,35])
  return [taycan,turbo,s]
}

// The hatch has two different rakes. Fits to the central sections of
// body.bin, with Z across the car and +X toward the rear.
export function installTaycanBadges(hood,gate){
  hoodCrest(hood)
  const glass=material('PORSCHE glass lettering',0xbdcedc,.38,.24,0x192329)
  // Between the dark carrier and the clear lens, below the red light bar.
  mount(gate,glassLetters(),glass,8,.34,(u,v,d)=>{
    const z=(268-u)*.001,y=.866+(11.5-v)*.00094-.023*z*z
    return [2.3432-.50*(y-.866)-.28*z*z+d*.001,y,z]
  })
  const gloss=material('Taycan turbo S script',0x090b0e,.32,.25)
  mount(gate,modelScript(),gloss,4,.22,(u,v,d)=>{
    const z=(256-u)*.00072,y=.806+(20-v)*.00049
    return [2.4039-1.088*(y-.806)-.284*z*z+d*.001,y,z]
  })
}

// 2022 enamel crest. The design occupies a 3:4 rectangle with clear corners.
function drawPorscheCrest(ctx,w,h){
  ctx.save()
  ctx.scale(w/336,h/448)
  const gold=ctx.createLinearGradient(15,350,315,60)
  ;['#92551a','#efc471','#ffe89e','#bb8135','#f1c061','#fff0ab','#ca9237'].forEach((c,i)=>gold.addColorStop(i/6,c))
  const black='#141218',light='#fff0b6'
  const paint=(d,color,edge,width=1)=>{
    const path=new Path2D(d)
    ctx.fillStyle=color
    ctx.fill(path)
    if(edge){ctx.strokeStyle=edge;ctx.lineWidth=width;ctx.stroke(path)}
    return path
  }
  ctx.lineJoin='round'
  const shield=paint('M3 33Q168 -27 333 33V200C333 313 263 405 168 445C73 405 3 313 3 200Z',gold,'#2b1f14',4)
  ctx.clip(shield)
  ctx.strokeStyle=light
  ctx.lineWidth=2
  ctx.stroke(new Path2D('M7 36Q168 -22 329 36V200C329 310 261 401 168 440C75 401 7 310 7 200Z'))

  // Staggered dimples in the stamped metal show through the red enamel.
  if(w>168){
    ctx.save()
    const dots=new Path2D()
    for(let x=0;x<336;x+=3){
      const y=x%2?6:11
      dots.moveTo(x+1.7,y)
      dots.arc(x,y,1.7,0,Math.PI*2)
    }
    for(let y=0;y<448;y+=10){
      ctx.fillStyle='#70370041'
      ctx.fill(dots)
      ctx.translate(-.7,-1)
      ctx.fillStyle='#fff7c349'
      ctx.fill(dots)
      ctx.translate(.7,11)
    }
    ctx.restore()
  }

  ctx.save()
  ctx.clip(new Path2D('M10 86Q168 30 326 86V200C326 304 260 398 168 436C76 398 10 304 10 200Z'))
  for(let i=0;i<4;i++){
    ctx.fillStyle=i%2?'rgba(169,0,22,0.92)':black
    ctx.fillRect(170,58+46*i,159,42)
    ctx.fillRect(7,242+46*i,159,42)
  }
  ctx.restore()

  // Angular PORSCHE wordmark follows the crown's curvature.
  const letters=[
    'M0 28V0H27Q32 0 32 5V11Q32 16 27 16H0',
    'M4 0H28Q32 0 32 4V22Q32 26 28 26H4Q0 26 0 22V4Q0 0 4 0Z',
    'M0 28V0H27Q32 0 32 5V10Q32 15 27 15H0M21 15L32 28',
    'M32 0H4Q0 0 0 4V9Q0 13 4 13H28Q32 13 32 17V22Q32 26 28 26H0',
    'M32 0H4Q0 0 0 4V22Q0 26 4 26H32',
    'M0 -2V28M32 -2V28M0 13H32',
    'M32 0H0V26H32M0 13H32',
  ]
  letters.forEach((d,i)=>{
    ctx.save()
    const offset=(i-3)*44
    ctx.translate(168+offset,17+offset*offset/925)
    ctx.transform(1,offset/462,0,1,-16,-16*offset/462)
    ctx.strokeStyle=black
    ctx.lineWidth=5.3
    ctx.stroke(new Path2D(d))
    ctx.restore()
  })

  const antler='M0 0C-5 -6 -1 -12 6 -9L13 -13C11 -27 16 -39 31 -42C22 -34 18 -20 24 -19L34 -24C35 -39 43 -48 59 -48C47 -42 42 -30 47 -28L56 -30C59 -44 69 -51 84 -49C73 -45 66 -33 72 -31L81 -30C85 -40 96 -43 109 -38C98 -38 88 -30 93 -26Q104 -21 110 -9C82 -26 44 -23 15 -3C18 5 12 10 7 5C0 10 -5 6 0 0Z'
  for(const [x,y,s] of [[25,117,1.1],[24,178,1],[25,226,.91],[189,293,1.06],[187,346,.8],[185,390,.51]]){
    ctx.save()
    ctx.translate(x,y)
    ctx.scale(s,s)
    paint(antler,black,light,1.3)
    ctx.restore()
  }

  paint('M104 148H232V242A64 64 0 0 1 104 242Z',gold,'#88571d',2.5)
  paint('M108 152H228V242A60 60 0 0 1 108 242Z',gold,light,1.8)
  ctx.fillStyle='#573514'
  ctx.font='bold 15px sans-serif'
  ctx.textAlign='center'
  ctx.textBaseline='alphabetic'
  ;[...'STUTTGART'].forEach((c,i)=>ctx.fillText(c,120+12*i,175,11.5))

  // Raised black horse and its narrow gold mane highlight.
  paint(`M143 225Q142 216 151 204L146 203L142 209L139 206L137 207L136 203L145 194L147 189L153 189L161 182L160 188L168 184L165 190Q177 190 179 197L172 196Q184 203 184 210L177 206L185 217L176 214Q180 219 179 225Q170 218 168 224Q166 233 177 233C190 233 198 231 206 237Q213 233 206 226Q200 220 204 213L208 219Q205 209 218 206Q211 215 215 218L220 213Q220 221 215 223L222 222L217 228L223 229L218 233L224 238L215 237Q208 235 208 241Q211 250 206 257Q203 263 211 270L212 274L204 281L203 286L195 290L196 284L201 281L206 275L190 263L188 270L175 279L171 285L164 287L166 280L171 280L183 268L179 256Q167 256 155 251L137 249L139 259L144 264L143 271L137 268L137 264L132 260L130 244L143 240L130 231L125 241L125 247L119 251L119 243L122 241L124 230Q127 222 132 222Z`,black,light,1.2)
  ctx.strokeStyle=gold
  ctx.lineWidth=1.6
  ctx.stroke(new Path2D('M156 191Q169 194 168 215M146 197L150 196'))
  ctx.restore()
}
