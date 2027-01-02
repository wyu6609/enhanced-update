import {BufferGeometry,Float32BufferAttribute,MeshStandardMaterial,DoubleSide} from 'three'
import {Casting,Y,Z,rot} from './castings.js'
import {moveIslands} from './fleetFit.js'
import {panelStay} from './u9Stay.js'

// Luggage well and forward service bay fitted to the production U9 donor.
// The lid, stay mounts and tapered well follow the open-tail photo at
// https://www.gneenev.com/d/images2/9.1/1_13(48).jpg
// Sections and fittings are visual estimates in metres.
const black=0x111418,seal=0x1b1e22,carbon=0x282c32,trim=0x393f46,
  felt=0x26292e,steel=0x96a1ae,silver=0xc8cdd1,sides=[-1,1]

// Join matching cross sections. Separate strips create sharp edges at folds.
function skin(c,color,rows){
  const n=rows[0].length,indices=[]
  for(let j=1;j<rows.length;j++)for(let i=1;i<n;i++){
    const a=(j-1)*n+i-1
    indices.push(a,a+1,a+n,a+n,a+1,a+n+1)
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(rows.flat(2),3))
  g.setIndex(indices)
  g.computeVertexNormals()
  c.put(g,color)
}

function rearDeck(c,low){
  // The central service cover bridges the gap from the bulkhead to the
  // luggage tub. Roll its shoulders down into the fixed quarter panels.
  const sections=[[.736,1.14,.63],[.849,1.13,.668],[1.04,1.074,.679],
    [1.24,1.026,.682],[1.46,.974,.684],[1.596,.925,.665],[1.646,.896,.659]]
  skin(c,carbon,sections.map(([x,y,w])=>[
    [x,y-.083,-w],[x,y-.054,-.565],[x,y-.048,-.493],[x,y-.01,-.416],[x,y,-.37],
    [x,y,.37],[x,y-.01,.416],[x,y-.048,.493],[x,y-.054,.565],[x,y-.083,w]]))
  for(const s of sides){
    skin(c,black,sections.map(([x,y,w])=>[[x,y-.083,s*w],[x,.732,s*(w-.018)]]))
    c.path(seal,sections.map(([x,y])=>[x,y-.043,s*.483]),.011)
    c.path(trim,sections.map(([x,y])=>[x,y-.007,s*.404]),.005)
    // Inner faces of the painted flying buttresses and hinge pads.
    skin(c,seal,[[.775,1.147,.599],[.91,1.121,.626],[1.12,1.055,.649],
      [1.385,1,.662],[1.575,.979,.654],[1.743,.946,.606],[1.925,.9,.63]]
      .map(([x,y,w])=>[[x,y,s*w],[x,y-.022,s*(w-.014)],[x,.797,s*(w-.023)]]))
    c.box(black,[.798,1.133,s*.386],[.1,.132,.081],.012)
    c.disk(steel,[.776,1.19,s*.386],Z,.018,.096)
    c.box(black,[1.229,1.023,s*.291],[.53,.018,.166],.008,rot(Z,-.24))
    const n=low?6:11
    for(let i=0;i<n;i++){
      const dx=.427*(i/(n-1)-.5)
      c.box(trim,[1.229+dx,1.035-.245*dx,s*.291],[.015,.012,.137],.004,rot(Z,-.35))
    }
    for(const [x,y] of [[.938,1.1],[1.452,.979]]){
      c.disk(steel,[x,y,s*.389],Y,.01,.009,8)
      c.disk(black,[x,y+.005,s*.389],Y,.004,.002,6)
    }
  }
  c.box(trim,[1.224,1.03,0],[.535,.021,.331],.01,rot(Z,-.244))
  c.box(carbon,[1.224,1.041,0],[.491,.014,.3],.006,rot(Z,-.244))
}

// Rounded, narrowing boot outline. All rings have the same corner stations,
// so the carpet, upper lip and painted surround have no slits between faces.
function rim(x0,x1,w0,w1,y0,y1,r){
  const points=[]
  for(let i=0;i<4;i++){
    const near=i===1||i===2,s=i<2?1:-1
    for(let j=0;j<=5;j++){
      const a=(i+j/5)*Math.PI/2
      const x=(near?x0+r:x1-r)+r*Math.cos(a)
      points.push([x,y0+(y1-y0)*(x-x0)/(x1-x0),s*((near?w0:w1)-r)+r*Math.sin(a)])
    }
  }
  return [...points,points[0]]
}

function luggage(c){
  const floor=rim(1.717,2.19,.411,.314,.656,.656,.071)
  const lip=rim(1.654,2.258,.497,.364,.898,.851,.089)
  const bead=rim(1.64,2.271,.511,.378,.91,.863,.098)
  const outer=rim(1.577,2.33,.671,.445,.884,.837,.085)
  skin(c,black,[outer,bead])
  skin(c,trim,[bead,lip])
  skin(c,felt,[lip,rim(1.675,2.24,.476,.349,.79,.769,.084),floor])
  const center=[1.963,.656,0]
  const carpet=new BufferGeometry()
  carpet.setAttribute('position',new Float32BufferAttribute(floor.slice(1).flatMap((p,i)=>[...center,...floor[i],...p]),3))
  carpet.computeVertexNormals()
  c.put(carpet,0x363940)
  for(let i=1;i<bead.length;i++)c.rod(seal,bead[i-1],bead[i],.008,.008,7)
  // Warning triangle case, carpet pull tab, recessed lights and sill latch.
  c.box(black,[1.691,.835,0],[.049,.084,.478],.012)
  c.box(0xbf2132,[1.716,.835,0],[.012,.061,.424],.005)
  for(const s of sides){
    // Close the taper out to the stationary lamp housings. A rectangular
    // apron leaves two triangular sight lines down to the diffuser.
    const shoulders=[[1.792,.861,.552,.638],[1.922,.857,.506,.657],
      [2.067,.845,.461,.714],[2.144,.838,.44,.724],[2.218,.825,.409,.598]]
    skin(c,carbon,shoulders.map(([x,y,a,b])=>[[x,y,s*a],[x,y+.007,s*(a+.027)],
      [x,y+.014,s*(b-.025)],[x,y-.034,s*b]]))
    c.path(seal,shoulders.map(([x,y,a])=>[x,y+.012,s*(a+.033)]),.008)
    c.disk(black,[2.065,.861,.581*s],Y,.024,.012)
    c.disk(steel,[2.065,.868,.581*s],Y,.008,.004,6)
    c.box(seal,[1.722,.835,.147*s],[.014,.076,.022],.003)
    c.box(black,[1.884,.774,.424*s],[.106,.044,.032],.008,rot(Y,s*.214))
    c.box(0xf8f2db,[1.881,.774,.406*s],[.086,.018,.009],.004,rot(Y,s*.214))
    c.box(0x50565d,[2.276,.855,.219*s],[.036,.006,.242],.002)
    c.disk(steel,[2.294,.85,.063*s],Y,.008,.008,6)
  }
  c.box(seal,[2.126,.665,0],[.036,.018,.143],.008)
  c.box(steel,[2.291,.854,0],[.034,.014,.103],.005)
  c.path(silver,[[2.291,.855,-.021],[2.291,.886,-.019],[2.291,.89,0],
    [2.291,.886,.019],[2.291,.855,.021]],.005)
}

function lining(c){
  const sections=[[.795,1.164,.493],[1.05,1.102,.575],[1.32,1.044,.582],
    [1.55,.985,.568],[1.74,.937,.548],[1.96,.894,.562],[2.19,.878,.544],[2.294,.879,.337]]
  skin(c,seal,sections.map(([x,y,w])=>[[x,y+.015,-w],[x,y,-w+.036],
    [x,y,-.18],[x,y+.006,0],[x,y,.18],[x,y,w-.036],[x,y+.015,w]]))
  for(const s of sides){
    skin(c,black,sections.map(([x,y,w])=>[[x,y+.015,w*s],[x,y+.036,(w-.014)*s]]))
    c.path(carbon,sections.map(([x,y,w])=>[x,y,(w-.054)*s]),.009)
    c.bar(carbon,[.803,1.157,s*.37],[1.956,.894,s*.246],.034,.027)
    c.box(trim,[2.122,.871,s*.279],[.094,.024,.195],.01)
    c.box(black,[2.119,.858,s*.279],[.067,.015,.158],.006)
    c.disk(steel,[2.193,.873,s*.465],Y,.011,.015)
  }
  c.box(trim,[2.251,.875,0],[.088,.038,.126],.011)
  c.box(black,[2.26,.857,0],[.036,.007,.074],.003)
}

function supports(group,lid,base,liner,finish){
  const stays=sides.map(s=>{
    const a=[1.086,1.036,s*.538],b=[1.726,.932,s*.517]
    base.box(black,[a[0],a[1]-.019,a[2]],[.078,.056,.046],.01)
    liner.box(black,[b[0],b[1]+.011,b[2]],[.084,.043,.043],.009)
    base.disk(steel,a,Z,.016,.056)
    liner.disk(steel,b,Z,.016,.055)
    const tube=new Casting(),shaft=new Casting()
    tube.rod(black,[0,0,0],[0,.49,0],.016)
    tube.disk(trim,[0,.472,0],Y,.018,.022)
    tube.disk(steel,[0,.49,0],Y,.015,.007)
    shaft.rod(silver,[0,0,0],Y,.008)
    const barrel=tube.bake(group,finish),piston=shaft.bake(group,finish)
    barrel.name='Lid support cylinder'
    piston.name='Lid support rod'
    return panelStay(barrel,piston,a,b,.49)
  })
  lid.userData.poseSupports=matrix=>{for(const seek of stays)seek(matrix)}
  lid.userData.poseSupports(lid.matrix)
}

function plenum(c,inner,low){
  // Leave the two front inverters below the scuttle. Only the radiator
  // air guide and access to the two suspension towers occupy the nose.
  const stations=[[-2.345,.555,.34],[-2.17,.606,.412],[-1.974,.661,.457],
    [-1.866,.697,.495],[-1.78,.713,.639],[-1.615,.75,.656],[-1.428,.77,.637]]
  skin(c,carbon,stations.slice(0,4).map(([x,y,w])=>[[x,y-.024,-w],[x,y,-.3],[x,y,.3],[x,y-.024,w]]))
  skin(c,seal,[[-1.866,.697,.383],[-1.835,.652,.383],[-1.835,.553,.383]]
    .map(([x,y,w])=>[[x,y,-w],[x,y,w]]))
  skin(c,black,[[-1.43,.77],[-1.455,.69],[-1.455,.59]].map(([x,y])=>[[x,y,-.637],[x,y,.637]]))
  skin(inner,seal,[[-2.301,.58,.307],[-2.048,.681,.388],[-1.843,.742,.41],
    [-1.699,.785,.49],[-1.598,.811,.484]].map(([x,y,w])=>[
    [x,y+.007,-w],[x,y,-w+.029],[x,y,w-.029],[x,y+.007,w]]))
  const tilt=rot(Z,.298)
  for(const s of sides){
    skin(c,black,[[-2.203,.582,.414],[-2.139,.624,.474],[-1.982,.638,.538],
      [-1.892,.661,.53]].map(([x,y,w])=>[[x,y-.023,.365*s],[x,y,w*s]]))
    const edge=stations.slice(3)
    skin(c,carbon,edge.map(([x,y,w])=>[[x,y-.133,s*.375],[x,y-.026,s*.383],
      [x,y,s*.421],[x,y-.005,s*(w-.021)],[x,y-.034,s*w]]))
    skin(c,black,stations.map(([x,y,w])=>[[x,y-.018,s*(w-.003)],[x,y-.127,s*w]]))
    c.path(seal,stations.map(([x,y,w])=>[x,y-.011,s*(w-.028)]),.01)
    c.box(black,[-2.08,.641,s*.188],[.262,.014,.295],.006,tilt)
    const count=low?7:12
    for(let i=0;i<count;i++){
      const dx=.223*(i/(count-1)-.5)
      c.box(trim,[-2.08+dx,.652+.307*dx,s*.188],[.012,.012,.271],0,tilt)
    }
    c.disk(black,[-1.575,.751,s*.525],Y,.073,.034,16)
    c.disk(trim,[-1.575,.77,s*.525],Y,.053,.009,16)
    c.disk(steel,[-1.575,.776,s*.525],Y,.022,.011,6)
    for(const x of [-1.75,-1.492])c.disk(steel,[x,x< -1.6?.722:.767,s*.426],Y,.009,.01,6)
    inner.bar(black,[-2.29,.578,s*.249],[-1.604,.811,s*.367],.018,.026)
    inner.bar(carbon,[-1.891,.717,s*.313],[-1.644,.794,0],.014,.019)
    inner.disk(steel,[-1.644,.796,s*.379],Y,.01,.022)
    // Concentric fixed hinge ears and a rotating tongue under the nose.
    const pin=[-2.35,.574,s*.234]
    for(const offset of [-.025,.025]){
      c.bar(black,[-2.278,.555,s*.234+offset],[-2.35,.574,s*.234+offset],.021,.014)
    }
    c.disk(steel,pin,Z,.009,.067)
    inner.disk(black,pin,Z,.014,.032)
    inner.bar(black,pin,[-2.287,.582,s*.249],.012,.028)
  }
  c.box(seal,[-1.428,.757,0],[.04,.045,.259],.008)
  c.path(steel,[[-1.439,.766,-.029],[-1.439,.8,-.026],[-1.439,.8,.026],[-1.439,.766,.029]],.005)
}

export function fitU9Bays(parts,profile,part){
  const get=name=>parts.find(p=>p.name===name)?.group
  const hood=get('Hood'),lid=get('Rear clamshell')
  if(!hood||!lid)return
  const low=profile?.low||profile?.tier==='Low'
  const finish=new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.69,metalness:.18})
  const boot=part('Rear luggage tub and service cover','body',[.97,.54,0])
  const intake=part('Front cooling duct and service surround','body',[-.96,.52,0])
  const base=new Casting(),liner=new Casting(),nose=new Casting(),inner=new Casting()
  // The triangular mesh screens sit in the fixed fender outlets. Their
  // supporting ducts should not travel with the painted bonnet.
  moveIslands(hood,intake,null,({min,max})=>
    min.x>-2.16&&max.x< -1.97&&min.y>.64&&max.y<.66)
  rearDeck(base,low)
  luggage(base)
  lining(liner)
  supports(boot,lid,base,liner,finish)
  plenum(nose,inner,low)
  base.bake(boot,finish)
  liner.bake(lid,finish)
  nose.bake(intake,finish)
  inner.bake(hood,finish)
}
