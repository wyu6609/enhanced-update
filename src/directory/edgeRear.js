import {material,mix,seq,curve} from '../cars/bodyKit.js'
import {fordOval} from './fordOval.js'

const sides=[-1,1]
export const glyph={
  E:[[[0,0],[10,0],[10,2.1],[3,2.1],[3,4.2],[9,4.2],[9,6],[3,6],[3,7.9],[10,7.9],[10,10],[0,10]]],
  D:[[[0,0],[8.5,0],[10,1.5],[10,8.5],[8.5,10],[0,10]],[[3,2.1],[7,2.1],[7,7.9],[3,7.9]]],
  G:[[[0,1.5],[1.5,0],[10,0],[10,5.8],[5.4,5.8],[5.4,4],[7.2,4],[7.2,2.1],[3,2.1],
    [3,7.9],[7.2,7.9],[7.2,7],[10,7],[10,8.5],[8.5,10],[1.5,10],[0,8.5]]],
  A:[[[0,0],[2.9,0],[3.4,1.8],[6.6,1.8],[7.1,0],[10,0],[6.9,10],[3.1,10]],
    [[4,4],[6,4],[5,7.7]]],
  W:[[[0,10],[1.5,0],[4,0],[5,5],[6,0],[8.5,0],[10,10],[7.8,10],[7,4],[6,10],[4,10],[3,4],[2.2,10]]]
}

// Span each interval independently so hard corners and lamp splits survive
// even at the tightly rolled shoulders of the liftgate.
function spans(stations,fn){
  const row=[]
  for(let i=1;i<stations.length;i++){
    const a=stations[i-1],b=stations[i]
    const n=Math.ceil((b[0]-a[0])/.016)
    for(let j=0;j<n;j++)row.push(fn(...a.map((v,k)=>mix(v,b[k],j/n))))
  }
  row.push(fn(...stations.at(-1)))
  return row
}

export function edgeRear(c){
  const {begin,skin,panel,box,bead,rod,paint,black,seal,liner,trim,tail,side,rx,backlight}=c
  const ruby=material('Cherry lamp border',0x530914,.31,.21)
  const red=material('Red reflector',0xb70813,.33,.19,0x3c0305)
  const light=material('LED light pipe',0xdf0c20,.22,.17,0x990210)
  const clear=material('Prismatic lamp lens',0xc7d3da,.41,.18)
  const silver=material('Bright chrome',0xe4edf3,.64,.17)
  const mirror=material('Faceted reflector',0x81929c,.68,.14)
  // A row gives the lateral station, lower edge and upper edge. Sample
  // the real surface under the lens to retain crown and quarter returns.
  function strip(mat,at,stations,d,thickness=0,n=4){
    const rows=seq(n,t=>spans(stations,(z,l,h)=>at(z,mix(l,h,t),d)))
    skin(mat,rows)
    if(!thickness)return
    const below=(z,l,h)=>at(z,l,d-thickness)
    skin(mat,[rows[0],spans(stations,below)])
    skin(mat,[rows.at(-1),spans(stations,(z,l,h)=>below(z,h))])
    for(const i of [0,-1]){
      const [z,l,h]=stations.at(i)
      skin(mat,[rows.map(r=>r.at(i)),seq(n,t=>at(z,mix(l,h,t),d-thickness))])
    }
  }
  const half=[0,.047,.088,.117,.136,.152,.165,.178,.19,.205,.22,.24,.264,
    ...seq(31,t=>mix(.28,.807,t)),.822,.835,.848,.86,.872,.883,.894,.904,
    .913,.921,.928,.934,.938,.94]
  const grid=[...half.slice(1).reverse().map(z=>-z),...half]
  const row=f=>grid.map(z=>f(z,Math.abs(z)))

  begin('Liftgate lower panel',[1.068,.69,0])
  // Creased triangular flanks around the plate pocket. The actual recess
  // is part of the body chart, so a change of paint leaves its sides intact.
  const gate=(z,y,d=0)=>{
    const a=Math.abs(z),edge=mix(.62,.331,(y-.813)/.279)
    const fold=curve(.78,.845,y)*curve(1.111,1.072,y)
    const shoulder=.007*curve(.086,.009,Math.abs(a-edge))-.006*curve(edge,edge-.067,a)
    const pull=curve(.148,.108,a)*curve(.699,.726,y)*curve(.792,.768,y)
    return tail(z,y,d+fold*shoulder-.016*pull)
  }
  const levels=[.651,.657,.666,.674,.685,.695,.709,.724,.745,.755,.767,.777,.793,.81,.818,
    ...seq(24,t=>mix(.827,1.107,t)),1.125,1.157,1.2,1.246,1.273,1.30]
  skin(paint,levels.map(y=>row(z=>gate(z,y))))
  const seam=seq(54,t=>gate((2*t-1)*.624,.654,.003))
  bead(seal,seam,.0025)
  for(const s of sides){
    const at=(z,y,d)=>gate(s*z,y,d)
    bead(seal,[[.624,.654],[.67,.659],[.704,.677],[.728,.702],[.742,.731],
      [.748,.767],...seq(18,t=>[.749,mix(.789,1.1,t)])]
      .map(([z,y])=>at(z,y,.003)),.0025)
  }
  const plateX=gate(0,.964)[0]
  box(seal,plateX+.006,.964,0,.026,.168,.328,.009)
  box(trim,plateX+.021,.964,0,.006,.1524,.3048,.002)
  for(const s of sides){
    const z=.089*s
    rod(mirror,[plateX+.023,1.022,z],[plateX+.026,1.022,z],.004,8)
  }
  strip(seal,gate,[[-.116,.76,.765],[-.082,.723,.765],[.082,.723,.765],[.116,.76,.765]],.004,.007)
  strip(paint,gate,[[-.132,.766,.774],[-.094,.758,.782],[.094,.758,.782],[.132,.766,.774]],.012,.017)
  // Piano-black applique, liftgate camera and inset strip below the oval.
  const bridge=(z,y,d)=>tail(z,y,d)
  strip(black,bridge,[[-.747,1.093,1.292],[-.662,1.093,1.282],
    [-.60,1.093,1.268],[-.522,1.093,1.26],[.522,1.093,1.26],
    [.60,1.093,1.268],[.662,1.093,1.282],[.747,1.093,1.292]],.019,.023,14)
  strip(trim,bridge,[[-.409,1.097,1.105],[-.345,1.097,1.139],
    [.345,1.097,1.139],[.409,1.097,1.105]],.024,.007)
  rod(black,tail(0,1.088,.008),tail(0,1.088,.04),.012,12)
  rod(mirror,tail(0,1.088,.041),tail(0,1.088,.043),.006,10)
  function badge(word,at,width,height,gap){
    const w=width/(word.length+(word.length-1)*gap)
    for(const [i,ch] of [...word].entries()){
      const [path,...holes]=glyph[ch]
      panel(silver,path,(x,y,d)=>at((i*(1+gap)+x*.1+(y-5)*.022)*w-width/2,(y*.1-.5)*height,d),
        height*.14,holes)
    }
  }
  badge('EDGE',(x,y,d)=>tail(-x,1.118+y,.025+d),.276,.024,.33)
  badge('AWD',(x,y,d)=>gate(-.578-x,.776+y,.002+d),.099,.015,.093)
  fordOval(c,(x,y,d)=>tail(-x,1.196+y,.021+d),.158)

  for(const s of sides){
    begin((s>0?'Left':'Right')+' tail lamp',[.868,.51,s*.831])
    // Walk around the outer quarter panel with the same lens section.
    // Beyond .94 the station measures distance forward along the side.
    const lamp=(z,y,d)=>{
      const depth=d*(1-.63*curve(.77,.936,z))
      const [x,h,w]=z<=.94?tail(s*z,y,depth):side(s,rx-(z-.94),y,depth)
      return [x,h,s*Math.min(.963,Math.abs(w))]
    }
    const inner=[[.412,1.177,1.194],[.488,1.103,1.207],[.516,1.094,1.211],
      [.628,1.094,1.231],[.691,1.094,1.274],[.744,1.095,1.289]]
    const outer=[[.754,1.095,1.292],[.828,1.095,1.292],[.874,1.096,1.278],
      [.917,1.098,1.252],[.94,1.102,1.246],[1.109,1.11,1.238],[1.255,1.217,1.226]]
    for(const path of [inner,outer]){
      strip(seal,lamp,path,.026,.03,9)
      strip(ruby,lamp,path.map(([z,l,h])=>[z,l+.004,h-.004]),.029,.006,8)
    }
    // Twin clear prisms separated by the red swept light guide.
    strip(light,lamp,[[.446,1.18,1.185],[.516,1.111,1.193],[.592,1.11,1.203],
      [.739,1.111,1.211]],.033,.009,7)
    strip(light,lamp,[[.76,1.111,1.213],[.859,1.111,1.225],[.922,1.113,1.218],
      [.94,1.115,1.214],[1.092,1.122,1.202],[1.156,1.17,1.201]],.033,.009,7)
    strip(red,lamp,[[1.109,1.123,1.217],[1.141,1.15,1.219],[1.219,1.213,1.219]],.032,.006)
    const prisms=[
      [[.547,1.167,1.174],[.58,1.15,1.179],[.739,1.155,1.189]],
      [[.76,1.155,1.191],[.859,1.158,1.197],[.94,1.167,1.201],
        [1.034,1.174,1.195],[1.052,1.189,1.196]],
      [[.601,1.212,1.215],[.67,1.216,1.247],[.696,1.218,1.266],[.739,1.221,1.277]],
      [[.76,1.223,1.279],[.832,1.229,1.277],[.87,1.231,1.264],
        [.924,1.229,1.243],[.94,1.229,1.237],[.995,1.23,1.235]]
    ]
    for(const path of prisms){
      strip(mirror,lamp,path,.034,.008)
      strip(clear,lamp,path,.036,.002)
      for(let i=1;i<path.length;i++){
        const [a,l,h]=path[i-1],[b,m,n]=path[i]
        const count=Math.floor((b-a)/.021)
        for(let j=0;j<count;j++){
          const t=(j+.5)/count,z=mix(a,b,t)
          bead(mirror,[lamp(z-.004,mix(l,m,t),.037),lamp(z+.003,mix(h,n,t),.037)],.0016,4)
        }
      }
    }
    bead(seal,seq(13,t=>lamp(.749,mix(1.096,1.3,t),.027)),.0032)
  }

  begin('Rear bumper and diffuser',[1.131,-.286,0])
  // Matte cladding rises over the smooth, recessed SE valance. Wrap the
  // horizontal lip down into the side skirt at the outer corners.
  const seamY=a=>.48+.102*curve(.796,.696,a)
  const sweep=(a,d)=>d*curve(.94,.873,a)
  const at=(z,y,d)=>tail(z,y,sweep(Math.abs(z),d))
  const edge=row((z,a)=>at(z,seamY(a),-.003))
  // Press the corner crease into the cover itself so it fades into the
  // flanks without a second skin cutting through the gate shut line.
  skin(paint,[edge,...seq(14,t=>row((z,a)=>{
    const y=mix(seamY(a)+.007,.651,t)
    const ridge=curve(.746,.791,a)*curve(.902,.862,a)
    const height=.629-.035*curve(.826,.885,a)
    return at(z,y,.008*ridge*curve(.651,.635,y)*curve(.031,0,Math.abs(y-height)))
  }))])
  const valance=a=>.31+.134*curve(.737,.594,a)
  const notch=a=>.283+.047*curve(.569,.481,a)
  const bottom=row(z=>tail(z,.275))
  skin(trim,[edge,row((z,a)=>at(z,seamY(a)-.009,-.007)),
    row((z,a)=>at(z,mix(seamY(a),.53-.104*curve(.68,.81,a),.48),-.001)),
    row((z,a)=>at(z,.53-.104*curve(.68,.81,a),0)),
    row((z,a)=>at(z,valance(a)+.015,-.003)),
    row((z,a)=>at(z,valance(a),-.008))])
  skin(liner,[row((z,a)=>at(z,valance(a),-.008)),
    row((z,a)=>at(z,valance(a)-.009,-.016)),
    row((z,a)=>at(z,mix(valance(a),notch(a),.59),-.014)),
    row((z,a)=>at(z,notch(a),-.013)),row((z,a)=>at(z,notch(a)-.006,-.025)),
    bottom])
  skin(black,[bottom,row(z=>tail(z,.275,-.118))])
  for(const s of sides){
    // The upright reflector follows the cover in height. Narrow it where
    // the chart stretches most, keeping the return slim in profile.
    const marker=(mat,y0,y1,w,d)=>{
      const rows=seq(19,t=>{
        const y=mix(y0,y1,t)
        const center=.881-.003*t-.016*curve(.25,1,t)
        const width=w*(1-.15*t-.63*curve(.85,1,t))
        return [-1,-.64,0,.64,1].map(b=>at(s*(center+width*b),y,d*(1-.33*b*b)))
      })
      skin(mat,rows)
      for(const i of [0,-1]){
        const rim=rows.map(r=>r.at(i))
        skin(mat,[rim,rim.map(([x,y,z])=>[x-.006,y,z-.012*s])])
      }
    }
    marker(seal,.478,.655,.009,.005)
    marker(red,.483,.648,.0066,.009)
  }

  begin('Liftgate roof extension and stop light',[.634,1.079,0])
  const wing=(v,x,h)=>{
    const [a,b,w]=backlight(1,v)
    return [a+x*(1-.29*v*v),b+h-.019*v*v*x,w*(1-.06*x)]
  }
  const lip=(x,h)=>seq(42,t=>wing(2*t-1,x,h))
  const profile=[[0,0],[.071,0],[.21,-.006],[.321,-.018],[.342,-.026],
    [.346,-.036],[.332,-.049],[.271,-.056],[.14,-.064],[.056,-.062],[0,0]]
  const header=profile.map(p=>lip(...p))
  skin(paint,header.slice(0,7))
  skin(black,header.slice(6))
  for(const s of sides){
    panel(paint,profile.slice(0,-1),(x,h)=>wing(s,x,h))
  }
  const stop=(w,x,h)=>seq(22,t=>wing((2*t-1)*w,x,h))
  skin(seal,[stop(.398,.343,-.031),stop(.389,.347,-.043),stop(.372,.332,-.057)])
  skin(red,[stop(.369,.348,-.036),stop(.356,.346,-.052)])
  skin(light,[stop(.352,.35,-.04),stop(.344,.348,-.047)])
  // Seat the shaft in the rake of the glass. Its pivot, blade and arm
  // meet the same surface even from a near-tangent viewing angle.
  rod(seal,backlight(.069,0,-.01),backlight(.078,0,.015),.019,16)
  rod(black,backlight(.078,0,.011),backlight(.081,0,.023),.015,16)
  bead(black,[backlight(.081,0,.021),backlight(.10,-.027,.02),
    backlight(.117,-.187,.019),backlight(.108,-.336,.014)],.01)
  bead(seal,seq(18,t=>backlight(.093+.009*t,mix(.014,-.615,t),.006)),.007)
  rod(trim,backlight(.108,-.314,.016),backlight(.098,-.314,.005),.01)
}
