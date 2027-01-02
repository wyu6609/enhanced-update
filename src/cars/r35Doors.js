import * as T from 'three'
import {Casting,Z,rot} from './castings.js'

// Each station gives height, front and rear edges, then inboard and
// outboard depths. The shoulder rolls inward to meet the sloping glass.
function pressing(side,rows){
  const xyz=[],indices=[]
  for(const [height,a,b,inner,front,rear=front,slope=0] of rows){
    const r=Math.min(.012,(front-inner)*.32,(rear-inner)*.32)
    const ring=[[a+r,inner],[b-r,inner],[b,inner+r],[b,rear-r],
      [b-r,rear],[a+r,front],[a,front-r],[a,inner+r]]
    const base=xyz.length/3
    for(let i=0;i<8;i++){
      const [x,z]=ring[i]
      xyz.push(x,height+slope*x,side*z)
      if(base){
        const k=base+i,j=base+(i+1)%8
        indices.push(k-8,k,j-8,j-8,k,j)
      }
    }
  }
  const last=xyz.length/3-8
  for(let i=1;i<7;i++)indices.push(0,i,i+1,last,last+i+1,last+i)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setIndex(side>0?indices:indices.reverse())
  g.computeVertexNormals()
  return g
}

const shell=[
  [.19,-.592,.38,.839,.874,.875],[.21,-.596,.39,.805,.874,.875],
  [.262,-.599,.408,.781,.87,.874],[.345,-.601,.45,.746,.857,.859],
  [.461,-.616,.504,.737,.851,.864],[.607,-.636,.569,.737,.846,.869],
  [.71,-.644,.611,.736,.838,.87],[.799,-.633,.644,.73,.817,.861],
  [.852,-.601,.642,.718,.797,.839,.018],[.886,-.568,.619,.719,.79,.816,.025],
  [.915,-.526,.597,.728,.759,.767,.033]
]
const lining=[
  [.283,-.512,.295,.755,.81],[.301,-.534,.336,.731,.806],
  [.344,-.556,.365,.712,.798],[.453,-.573,.416,.71,.762],
  [.614,-.584,.482,.71,.762],[.738,-.58,.532,.71,.758],
  [.822,-.548,.563,.705,.755,.755,.023],[.893,-.519,.568,.699,.753,.743,.032],
  [.919,-.483,.563,.72,.752,.741,.033]
]
const hide=0x22252b,soft=0x343942,black=0x0e1216,alloy=0x919aa4,welt=0x8a2529
function trim(c,s,p){
  c.put(pressing(s,lining),hide)
  c.put(pressing(s,[
    [.591,-.177,.29,.702,.728],[.617,-.208,.348,.695,.733],
    [.795,-.261,.502,.695,.728,.728,.029],[.846,-.23,.528,.7,.73,.73,.033]
  ]),soft)
  c.path(welt,[p(-.5,.834,.701),p(-.224,.851,.698),p(.221,.866,.698),p(.53,.875,.703)],.0023)
  // The pull slopes down into the armrest, with the release and switches
  // inside its triangular surround. The driver has two window switches.
  c.put(pressing(s,[
    [.576,-.309,-.15,.684,.726],[.623,-.392,-.161,.683,.727],
    [.77,-.48,-.232,.68,.724],[.801,-.432,-.245,.688,.722]
  ]),black)
  c.path(alloy,[p(-.453,.769,.683),p(-.396,.784,.675),p(-.306,.787,.672),p(-.278,.769,.665)],.012)
  c.box(welt,p(-.407,.745,.674),[.029,.009,.008],.003)
  c.path(black,[p(-.284,.788,.69),p(-.25,.764,.636),p(-.188,.606,.623),p(-.151,.58,.646)],.029)
  c.path(soft,[p(-.275,.778,.655),p(-.249,.752,.627),p(-.193,.606,.616)],.022)
  c.path(alloy,[p(-.268,.779,.64),p(-.238,.752,.607),p(-.187,.61,.598)],.004)
  c.box(soft,p(-.34,.649,.674),[.096,.108,.015],.006,rot(Z,.46))
  for(const x of s>0?[-.359,-.321]:[-.34]){
    c.box(black,p(x,.652,.662),[.026,.046,.014],.006,rot(Z,.46))
    c.box(alloy,p(x-.006,.664,.653),[.018,.004,.004],.001,rot(Z,.46))
  }
  c.put(pressing(s,[
    [.495,-.106,.303,.691,.721],[.53,-.212,.342,.63,.729],
    [.575,-.206,.361,.614,.729],[.593,-.185,.359,.635,.726]
  ]),hide)
  c.box(soft,p(.082,.592,.667),[.517,.037,.094],.016)
  c.path(welt,[p(-.153,.593,.62),p(.178,.593,.62),p(.327,.594,.623)],.0018)
  // Moulded map pocket, speaker grille, and the rear courtesy lamp.
  c.put(pressing(s,[
    [.32,-.264,.099,.722,.765],[.343,-.323,.15,.679,.751],
    [.412,-.34,.187,.666,.731],[.455,-.337,.19,.673,.728]
  ]),hide)
  c.box(black,p(-.076,.453,.695),[.468,.013,.031],.006)
  c.path(soft,[p(-.291,.445,.667),p(.11,.445,.667),p(.181,.461,.689)],.008)
  for(const [z,r,col] of [[.708,.115,soft],[.7,.107,alloy],[.696,.103,black]])
    c.disk(col,p(-.43,.44,z),Z,r,.012,32)
  for(let i=-9;i<=9;i++){
    const y=.01*i
    c.box(hide,p(-.43,.44+y,.688),[2*Math.sqrt(.0096-y*y),.004,.005])
  }
  c.box(black,p(.316,.444,.707),[.098,.054,.02],.008)
  c.box(0xb82627,p(.316,.444,.695),[.089,.044,.01],.004)
  c.box(0xffeadb,p(.316,.444,.689),[.064,.029,.005],.002)
}

export function r35Doors(part,groups){
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.61,metalness:.09})
  const seals=new Casting()
  for(const s of [1,-1]){
    const door=groups.get(s>0?'doorL':'doorR')
    const paint=door.children.find(m=>m.material.userData.bodyPaint).material
    const core=new T.Mesh(pressing(s,shell),paint)
    core.name='Door inner stamping and folded perimeter'
    door.add(core)
    const p=(x,y,z)=>[x,y,s*z],c=new Casting()
    trim(c,s,p)
    // Twin belt seals follow the real pane base. The glass indexes into
    // this channel without detaching from the moving door.
    for(const z of [.749,.767]){
      c.path(black,[-.404,-.19,.18,.402,.598].map(x=>p(x,.922+.033*x,z-.016*x)),.007)
    }
    c.path(black,[p(-.546,.917,.766),p(-.467,.972,.742),p(-.369,1.023,.719)],.008)
    c.path(black,[p(-.397,.913,.758),p(-.384,.966,.738),p(-.369,1.023,.719)],.007)
    c.path(black,[p(-.591,.853,.757),p(-.614,.666,.759),p(-.576,.367,.775),
      p(-.496,.265,.811),p(.276,.266,.807),p(.385,.314,.784),
      p(.525,.631,.755),p(.598,.849,.751),p(.583,.927,.751)],.007,52)
    c.box(black,p(.537,.663,.741),[.053,.088,.021],.008,rot(Z,-.369))
    for(const y of [.643,.686])c.disk(alloy,p(.537+.39*(y-.663),y,.729),Z,.005,.004)
    for(const y of [.42,.745])c.disk(black,p(.411+(y-.42)*.438,y,.736),Z,.012,.012)
    c.bake(door,material).name='Door trim, grab handle, switches and speaker'
    // The striker, sill finisher and inner weatherstrip stay in the opening.
    seals.path(black,[p(-.585,.86,.703),p(-.594,.586,.717),p(-.555,.358,.73),
      p(-.492,.293,.73),p(.31,.293,.73),p(.426,.396,.721),
      p(.574,.712,.711),p(.611,.921,.701)],.014,44)
    seals.box(hide,p(-.089,.258,.757),[1.01,.06,.174],.021)
    seals.box(alloy,p(-.1,.289,.756),[.75,.008,.076],.003)
    for(const z of [.733,.778])seals.box(soft,p(-.104,.294,z),[.695,.003,.004])
    seals.box(black,p(.619,.661,.787),[.025,.076,.07],.009,rot(Z,-.39))
    seals.path(alloy,[p(.61,.645,.789),p(.584,.649,.789),p(.586,.67,.789),p(.62,.678,.789)],.006)
  }
  seals.bake(groups.get('roof'),material).name='Door aperture seals, strikers and scuff plates'
}
