import * as T from 'three'
import {Casting,Z,tau} from './castings.js'

// Join parallel contour rings. Keep the same outward normals on both doors.
function loft(rings,reverse){
  const n=rings[0].length,index=[],end=n*(rings.length-1)
  for(let i=0;i<end;i++){
    const j=i%n===n-1?i+1-n:i+1
    index.push(i,j,i+n,j,j+n,i+n)
  }
  for(let j=1;j<n-1;j++)index.push(0,j+1,j,end,end+j,end+j+1)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(rings.flat(2),3))
  geometry.setIndex(reverse?index.reverse():index)
  geometry.computeVertexNormals()
  return geometry
}

// Cross sections measured on the coupe skin, from sill to beltline.
// The outer return sits just behind the skin. The inner edge rolls
// over at the top to meet the weatherstrip along the moving glass.
function panel(s,rows){
  return loft(rows.map(([y,a,b,u,v,slope=0])=>{
    const r=Math.min(.016,(v-u)*.3,(b-a)*.22)
    return [[a+r,u],[b-r,u],[b,u+r],[b,v-r],[b-r,v],[a+r,v],[a,v-r],[a,u+r]]
      .map(([x,z])=>[x,y+slope*x,s*z])
  }),s>0)
}

function mirror(door,s,c,paint,lens){
  const p=(x,y,z)=>[x,y,s*z]
  c.put(panel(s,[
    [.867,-.693,-.491,.733,.774],[.892,-.715,-.49,.72,.765],
    [.924,-.654,-.492,.704,.746],[.974,-.565,-.495,.683,.719],
    [.996,-.52,-.499,.681,.709]
  ]),0x151820)
  c.disk(0x11141a,p(-.546,.925,.698),Z,.025,.021,24)
  c.disk(0x35373a,p(-.546,.925,.686),Z,.018,.006,24)
  c.rod(0x12161a,p(-.57,.917,.718),p(-.55,.919,.789),.037,.03,16)
  const shell=new Casting()
  shell.rod(0xffffff,p(-.55,.919,.784),p(-.517,.94,.832),.029,.035,16)
  // Swept body-coloured pod, recessed gasket and slightly convex glass.
  function pod(rows){
    return loft(rows.map(([x,k])=>Array.from({length:32},(_,i)=>{
      const theta=tau*i/32,round=v=>Math.sign(v)*Math.abs(v)**.72
      const z=.101*k*round(Math.sin(theta))
      return p(x+.4*z,.965+.063*k*round(Math.cos(theta))+.06*z,.897+z)
    })),s<0)
  }
  shell.put(pod([[-.576,.15],[-.569,.47],[-.55,.77],[-.52,.94],
    [-.49,1],[-.46,1],[-.452,.972],[-.454,.90]]),0xffffff)
  shell.bake(door,paint).name='Folding mirror housing and pedestal'
  c.put(pod([[-.456,.936],[-.45,.938],[-.448,.875],[-.452,.85]]),0x10141a)
  const glass=new T.Mesh(pod([[-.45,.844],[-.447,.837],[-.445,.63],[-.444,.25]]),lens)
  glass.name='Outside rear-view mirror glass'
  door.add(glass)
}

export function r34Doors(part,groups){
  const finish=new T.MeshStandardMaterial({vertexColors:true,roughness:.64,metalness:.06})
  const lens=new T.MeshStandardMaterial({color:0xa9c3d1,roughness:.13,metalness:.76})
  const seals=new Casting()
  for(const s of [1,-1]){
    const door=groups.get(s>0?'doorL':'doorR')
    if(!door)continue
    const paint=door.children.find(o=>o.material?.userData?.bodyPaint)?.material
      ??new T.MeshStandardMaterial({color:0x153ca6,metalness:.46,roughness:.21})
    const p=(x,y,z)=>[x,y,s*z],c=new Casting()
    const vinyl=0x292c33,black=0x11141a,fabric=0x59616a,edge=0x595f68
    const frame=new Casting()
    frame.put(panel(s,[
      [.31,-.62,.29,.78,.844],[.319,-.668,.34,.759,.85],
      [.358,-.697,.411,.759,.849],[.435,-.72,.493,.759,.841],
      [.542,-.731,.552,.759,.834],[.663,-.725,.59,.759,.83],
      [.77,-.706,.59,.759,.782],[.826,-.688,.578,.759,.771,.023],
      [.879,-.669,.558,.741,.759,.042],[.89,-.659,.551,.744,.754,.044]
    ]),0xffffff)
    frame.bake(door,paint).name='Painted door return and latch flange'
    c.put(panel(s,[
      [.334,-.589,.248,.752,.789],[.345,-.638,.305,.733,.784],
      [.399,-.671,.381,.726,.782],[.463,-.684,.436,.726,.78],
      [.551,-.696,.501,.726,.778],[.663,-.686,.532,.726,.773],
      [.77,-.667,.531,.725,.766],[.826,-.646,.521,.721,.764,.023],
      [.873,-.633,.518,.718,.755,.042],[.889,-.621,.512,.731,.75,.044]
    ]),vinyl)
    c.path(black,[p(-.646,.344,.757),p(-.584,.327,.757),p(-.401,.325,.757),p(-.122,.325,.757),p(.118,.325,.757),
      p(.281,.327,.757),p(.395,.385,.757),p(.528,.551,.757),
      p(.557,.685,.757),p(.543,.832,.753),p(.523,.903,.74)],.009,42)
    c.box(black,p(.568,.62,.772),[.045,.022,.045],.005)
    for(const [x,y] of [[.342,.352],[.533,.513],[.571,.668],[.554,.794]])
      c.disk(edge,p(x,y,.758),Z,.007,.005,10)
    c.box(black,p(.271,.405,.724),[.084,.046,.011],.005)
    c.box(0xce1011,p(.271,.405,.717),[.074,.039,.009],.004)
    c.box(0xf33425,p(.271,.415,.712),[.064,.007,.002])
    c.path(black,[p(-.657,.863,.75),p(-.36,.877,.75),p(.16,.901,.75),p(.55,.918,.75)],.009)
    // Cloth insert, stitched piping and moulded armrest.
    c.put(panel(s,[
      [.553,-.445,.282,.72,.737],[.58,-.482,.364,.713,.736],
      [.681,-.522,.46,.711,.735],[.753,-.469,.496,.712,.736,.036],
      [.79,-.363,.474,.718,.735,.045],[.795,-.311,.436,.724,.736,.045]
    ]),fabric)
    c.path(edge,[p(-.475,.726,.711),p(-.367,.769,.714),p(.29,.8,.714),p(.462,.811,.717)],.002)
    c.put(panel(s,[
      [.482,-.114,.224,.713,.736],[.516,-.197,.291,.678,.737],
      [.57,-.318,.347,.645,.736],[.599,-.304,.339,.641,.738],
      [.607,-.287,.317,.651,.734]
    ]),vinyl)
    c.box(black,p(.126,.611,.683),[.365,.027,.081],.012)
    c.box(black,p(-.204,.609,.679),[.181,.014,.073],.006)
    for(const z of s<0?[.664,.694]:[.679]){
      c.box(edge,p(-.205,.618,z),[.046,.01,.024],.004)
      c.box(0xb3bcc7,p(-.219,.624,z),[.004,.002,.012])
    }
    if(s<0)c.box(fabric,p(-.259,.619,.678),[.024,.013,.047],.004)
    c.path(vinyl,[p(-.22,.59,.667),p(-.303,.637,.663),p(-.415,.75,.681),p(-.449,.772,.715)],.019)
    c.box(black,p(-.396,.775,.706),[.161,.057,.032],.015)
    c.box(0x979fa8,p(-.398,.779,.687),[.098,.016,.015],.006)
    c.box(0x9a2323,p(-.337,.781,.688),[.012,.01,.012],.003)
    // Map bin and low-mounted speaker with grille bars.
    c.put(panel(s,[
      [.348,-.286,.085,.714,.739],[.376,-.345,.116,.68,.738],
      [.448,-.364,.145,.672,.74],[.456,-.352,.141,.681,.74]
    ]),vinyl)
    c.box(black,p(-.102,.455,.703),[.448,.009,.034],.004)
    for(const [r,z,color] of [[.106,.723,black],[.098,.715,edge],[.095,.709,black]])
      c.disk(color,p(-.508,.477,z),Z,r,.013,32)
    for(let i=-8;i<=8;i++){
      const y=i*.01
      c.box(vinyl,p(-.508,.477+y,.702),[2*Math.sqrt(.09**2-y*y),.004,.004])
    }
    mirror(door,s,c,paint,lens)
    c.bake(door,finish).name='Front door trim, release, switches and speaker'
    seals.path(black,[p(-.693,.847,.714),p(-.711,.572,.714),p(-.665,.341,.715),
      p(-.553,.303,.721),p(-.204,.303,.721),p(.119,.303,.721),p(.269,.303,.721),p(.39,.353,.718),p(.553,.56,.714),p(.564,.919,.714)],.011,42)
    seals.box(vinyl,p(-.117,.293,.701),[.864,.03,.075],.014)
    seals.box(0x737982,p(-.117,.308,.697),[.646,.006,.04],.003)
  }
  if(groups.has('roof')&&seals.parts.length)
    seals.bake(groups.get('roof'),finish).name='Coupe sill finishers and aperture seals'
}
