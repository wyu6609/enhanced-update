import * as T from 'three'
import {Casting,Y,Z,rot,lerp} from './castings.js'
import {moveIslands} from './fleetFit.js'

// The Seal archive stores most panels as disconnected triangles. Reconcile
// their split corner normals on continuous sheets without moving any crease,
// panel gap, UV, or silhouette. Do not average the folded-under edges.
function smoothPaint(parts){
  const n=new T.Vector3()
  for(const {group} of parts)for(const mesh of group.children){
    if(!mesh.material?.userData.bodyPaint)continue
    const {position:p,normal}=mesh.geometry.attributes
    const weld=new Map(),corners=[]
    for(let i=0;i<p.count;i++){
      const key=(Math.round(p.getX(i)*1e4)*32768+Math.round(p.getY(i)*1e4))*32768+Math.round(p.getZ(i)*1e4)
      if(!weld.has(key))weld.set(key,[])
      const local=weld.get(key)
      n.fromBufferAttribute(normal,i)
      let sheet=local.find(s=>s.ref.dot(n)>.92)
      if(!sheet){
        sheet={ref:n.clone(),sum:new T.Vector3()}
        local.push(sheet)
      }
      sheet.sum.add(n)
      corners.push(sheet)
    }
    for(const local of weld.values())for(const s of local)s.sum.normalize()
    for(let i=0;i<p.count;i++){
      const {sum}=corners[i]
      normal.setXYZ(i,sum.x,sum.y,sum.z)
    }
    normal.needsUpdate=true
  }
}

const sides=[-1,1]
const charcoal=0x242932,seal=0x101419,edge=0x3d444c,metal=0x818992
function skin(c,color,rows){
  const g=new T.BufferGeometry(),indices=[],w=rows[0].length
  g.setAttribute('position',new T.Float32BufferAttribute(rows.flat(2),3))
  for(let i=0;i<rows.length-1;i++)for(let j=0;j<w-1;j++){
    const k=i*w+j
    indices.push(k,k+1,k+w,k+w,k+1,k+w+1)
  }
  g.setIndex(indices)
  g.computeVertexNormals()
  c.put(g,color)
}

// Stations on a tapered, rounded rectangle in the sloping service cover.
function rim(a,b,w,y0,y1,r){
  const points=[]
  for(let i=0;i<4;i++)for(let j=0;j<=5;j++){
    const t=(i+j/5)*Math.PI/2
    const x=(i===1||i===2?a+r:b-r)+r*Math.cos(t)
    points.push([x,y0+(y1-y0)*(x-a)/(b-a),(i<2?1:-1)*(w-r)+r*Math.sin(t)])
  }
  return [...points,points[0]]
}

function frontStorage(c,low){
  // The floor steps back from the radiator header and sits above the
  // front inverter. The collar falls with the bonnet toward its latch.
  const bottom=rim(-1.754,-1.386,.252,.624,.624,.07)
  const lip=rim(-1.918,-1.309,.341,.743,.843,.103)
  const bead=rim(-1.931,-1.296,.354,.748,.848,.114)
  const ledge=rim(-1.952,-1.274,.375,.729,.829,.123)
  skin(c,seal,[rim(-2.044,-1.196,.47,.703,.844,.027),ledge])
  skin(c,edge,[ledge,bead])
  skin(c,seal,[bead,lip])
  skin(c,charcoal,[lip,rim(-1.79,-1.355,.273,.708,.752,.075),bottom])
  const mat=new T.BufferGeometry()
  mat.setAttribute('position',new T.Float32BufferAttribute(bottom.slice(1).flatMap((p,i)=>[-1.56,.624,0,...bottom[i],...p]),3))
  mat.computeVertexNormals()
  c.put(mat,seal)
  for(let i=-5;i<=5;i++)c.box(charcoal,[-1.58,.626,i*.043],[.3,.006,.012])
  c.box(seal,[-1.936,.741,0],[.068,.023,.155],.01,rot(Z,.16))
  c.box(edge,[-1.948,.75,0],[.041,.012,.113],.005,rot(Z,.16))
  for(const s of sides){
    c.disk(seal,[-1.299,.853,s*.222],Z,.017,.076,10)
    c.disk(edge,[-1.299,.853,s*.222],Z,.012,.083,10)
  }

  // Tie the tub into both headlamp backs, the wheelhouses and cowl.
  const rail=[[-2.044,.703,.612],[-1.94,.72,.734],[-1.83,.739,.819],[-1.68,.764,.841],
    [-1.49,.795,.843],[-1.31,.825,.835],[-1.196,.844,.808]]
  const nose=[[-2.252,.614,.281],[-2.204,.651,.418],[-2.134,.686,.523],rail[0]]
  skin(c,charcoal,nose.map(([x,y,w])=>[[x,y-.047,-w],[x,y,-.65*w],[x,y,.65*w],[x,y-.047,w]]))
  skin(c,charcoal,[rail.at(-1),[-1.123,.896,.814],[-1.042,.908,.769]].map(([x,y,w])=>
    [[x,y-.054,-w],[x,y-.022,-.61],[x,y,-.46],[x,y,.46],[x,y-.022,.61],[x,y-.054,w]]))
  c.path(seal,[[-1.094,.88,-.73],[-1.146,.893,-.48],[-1.168,.905,0],[-1.146,.893,.48],[-1.094,.88,.73]],.012)
  for(const s of sides){
    skin(c,charcoal,rail.map(([x,y,w])=>[[x,y-.005,s*.419],[x,y+.005,s*.478],
      [x,y-.002,s*.568],[x,y-.013,s*(w-.062)],[x,y-.059,s*w],[x,.54,s*w]]))
    c.path(seal,rail.map(([x,y,w])=>[x,y-.014,s*(w-.055)]),.011)
    c.path(seal,[[-2.014,.704,s*.344],[-1.87,.739,s*.459],[-1.667,.768,s*.47],[-1.418,.813,s*.45],[-1.24,.839,s*.42]],.004,15,5)
    c.path(edge,[[-1.829,.737,s*.502],[-1.718,.758,s*.518],[-1.497,.793,s*.528]],.004,9,5)
    c.box(seal,[-1.236,.848,s*.537],[.175,.017,.183],.008,rot(Z,.175))
    for(let i=0;i<(low?4:8);i++){
      const x=i*(low ? .036 : .018)
      c.box(edge,[-1.301+x,.847+x*.175,s*.537],[.009,.006,.118],0,rot(Z,.175))
    }
    for(const [x,y,z] of [[-1.961,.72,.415],[-1.716,.759,.563],[-1.568,.782,.683],[-1.369,.812,.652],[-1.361,.827,.439]]){
      c.disk(seal,[x,y,s*z],Y,.014,.011,9)
      c.disk(edge,[x,y+.005,s*z],Y,.009,.004,6)
    }
  }
  // Washer cap on vehicle right, steel catch on the centerline.
  c.disk(seal,[-1.784,.747,-.543],Y,.052,.029)
  c.disk(0x1465b8,[-1.784,.766,-.543],Y,.04,.015)
  c.disk(0x2c99ea,[-1.784,.775,-.543],Y,.033,.004)
  c.box(0x2489dc,[-1.822,.772,-.543],[.034,.008,.032],.004)
  c.box(seal,[-2.128,.685,0],[.078,.024,.176],.008,rot(Z,.245))
  c.box(edge,[-2.129,.696,0],[.047,.008,.127],.003,rot(Z,.245))
  c.box(seal,[-2.129,.7,0],[.031,.009,.093],0,rot(Z,.245))
  for(const s of sides)c.disk(metal,[-2.13,.701,s*.062],Y,.008,.006,6)
}
function hoodTrim(hood,cover,finish){
  hood.userData.doorAngle=-1.085
  const c=new Casting()
  // Underside pad inset from the twin creases and the rolled leading edge.
  const stations=[[-2.146,.687,.33],[-2.082,.722,.424],[-1.982,.773,.51],[-1.873,.811,.617],
    [-1.76,.844,.666],[-1.613,.879,.694],[-1.444,.912,.695],[-1.309,.935,.64],[-1.259,.944,.566]]
  skin(c,charcoal,stations.map(([x,y,w])=>[[x,y+.004,-w],[x,y-.008,-.88*w],[x,y-.007,-w*.65],
    [x,y,0],[x,y-.007,w*.65],[x,y-.008,.88*w],[x,y+.004,w]]))
  c.box(seal,[-2.128,.707,0],[.061,.021,.133],.007,rot(Z,.45))
  c.path(metal,[[-2.123,.703,-.026],[-2.13,.675,-.026],[-2.13,.675,.026],[-2.123,.703,.026]],.005)
  for(const s of sides){
    c.path(seal,stations.map(([x,y,w])=>[x,y+.001,s*w]),.008)
    c.path(edge,[[-2.08,.724,s*.178],[-1.924,.78,s*.269],[-1.653,.86,s*.457],[-1.361,.913,s*.55]],.011)
    for(const [x,y,w] of [stations[1],stations[4],stations[7]])c.disk(seal,[x,y-.009,s*(w-.04)],Y,.013,.009)
    for(let i=0;i<3;i++)c.box(seal,[-2.073,.719,s*(.111+.105*i)],[.039,.009,.079],.004,rot(Z,.45))
    // Shared panel motion keeps both telescopic halves attached while seeking.
    const base=[-1.316,.836,s*.618],tip=[-1.778,.839,s*.618]
    cover.box(seal,[-1.316,.819,s*.618],[.061,.039,.044],.008)
    cover.disk(metal,base,Z,.011,.055)
    c.disk(seal,tip,Z,.017,.05)
    c.disk(metal,tip,Z,.009,.058)
    for(const barrel of [true,false]){
      const stay=new Casting()
      if(barrel){
        stay.rod(seal,tip,lerp(tip,base,.93),.012)
        stay.rod(edge,lerp(tip,base,.88),lerp(tip,base,.94),.014)
      }else stay.rod(metal,base,lerp(base,tip,.94),.006)
      const mesh=stay.bake(hood,finish)
      mesh.name=barrel?'Bonnet support cylinder':'Bonnet support rod'
      mesh.userData.liftStay={base,tip,barrel}
    }
  }
  c.bake(hood,finish).name='Bonnet liner and latch'
}
function projectors(lamp,s,trim){
  const c=new Casting()
  for(const [x,y,z,angle] of [[-2.084,.697,.549,.55],[-1.931,.73,.721,.73]]){
    const axis=[-Math.cos(angle),0,s*Math.sin(angle)]
    const center=d=>[x+d*axis[0],y,s*z+d*axis[2]]
    c.disk(seal,center(0),axis,.03,.035,18)
    c.disk(metal,center(.016),axis,.026,.006,18)
    c.disk(0x102437,center(.02),axis,.022,.004,18)
    c.disk(0x7fa5bb,center(.022),axis,.014,.003,14)
    c.disk(0xe6f5ff,center(.024),axis,.01,.002,12)
    c.box(0xc2dbe8,[x-.007,y+.024,s*(z+.005)],[.012,.004,.102],.002,rot(Y,s*angle))
  }
  c.bake(lamp,trim).name='Dual LED projector optics'
}

function grille(nose,trim,low){
  const c=new Casting()
  // A recessed radiator screen behind the open, swept lower grille bars.
  c.box(seal,[-2.14,.26,0],[.016,.128,1.075])
  const count=low?13:22
  for(let i=-count;i<=count;i++){
    const z=i*.5/count
    c.box(0x30383e,[-2.162+.099*z*z,.259,z],[.012,.11,.005])
  }
  for(const s of sides)c.box(charcoal,[-2.144,.255,s*.51],[.116,.131,.023],0,rot(Y,-s*.39))
  c.bake(nose,trim).name='Recessed radiator screen'
}

export function fitSealExterior(parts,profile,part){
  const find=name=>parts.find(p=>p.name===name).group
  smoothPaint(parts)
  const nose=find('Front bumper and grille'),hood=find('Hood')
  const finish=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.61,metalness:.17})
  const bay=part('Front luggage tub and service surround','body',[-.91,.58,0])
  const c=new Casting()
  frontStorage(c,profile?.tier==='Low')
  hoodTrim(hood,c,finish)
  c.bake(bay,finish)
  const windshield=find('Windshield')
  const trim=new T.MeshStandardMaterial({vertexColors:true,roughness:.29,metalness:.52})
  const running=new T.MeshStandardMaterial({color:0xe2f3ff,emissive:0xabdeff,emissiveIntensity:.58,
    metalness:.2,roughness:.27,side:T.DoubleSide})
  for(const sign of [-1,1]){
    const lamp=find(sign>0?'Driver LED headlight':'Passenger LED headlight')
    // Two thin lens islands were stored in windshield glass. Keep them
    // with the matching projector and reflector when the car separates.
    const outboard=box=>sign>0?box.min.z>.38:box.max.z<-.38
    moveIslands(windshield,lamp,null,b=>b.max.x<-1.8&&outboard(b))
    for(const mesh of [...nose.children]){
      const m=mesh.material
      if(!m.userData.bodyPaint)moveIslands(nose,lamp,m,b=>outboard(b)&&(b.min.y>.653||m.color.getHex()===0xfafafa))
    }
    for(const mesh of lamp.children){
      if(mesh.material.color.getHex()===0xfafafa)mesh.material=running
    }
    projectors(lamp,sign,trim)
  }
  grille(nose,trim,profile?.tier==='Low')
}
