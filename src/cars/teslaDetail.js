import {packCasting} from './packCasting.js'
import * as T from 'three'
import {Casting,X,Y,Z,rot} from './castings.js'

// Installation stations in mm, sampled separately from each fitted shell.
// Tesla Owner's Manuals, Interior, Front Trunk, Electric Vehicle Components,
// Model X Doors and Cybertruck Cargo Bed Outlets. Section shapes and wiring
// paths are visual fits. The low voltage network uses electronic protection,
// so there is no conventional underhood blade-fuse board to copy from an ICE car.
const vehicles={
  models:{
    glass:[-244,1334,53,575,32], front:[-2030,594,133,303,-2187,649,382],
    seat:[394,[[579,225,214],[658,260,246],[738,302,288],[818,333,320],[898,358,343],[978,372,363]]],
    door:[871,[[-581,748],[-400,761],[-200,759],[0,748],[111,753]]],
    dash:[900,[[-515,264],[-519,360],[-525,460],[-536,560],[-552,660]]],
    screen:[-397,891,385,237,0], battery:[-1236,753,-231], base:[156,1248,775],
    axles:[[-1480,359,910,974],[1480,355,907,988]],
    inverters:[['Front',-1679,640,-74],['Driver rear',1679,636,295],['Passenger rear',1679,636,-295]]
  },
  modelx:{
    glass:[235,1654,32,630,0],front:[-2005,520,154,354,-2203,759,499],
    seat:[436,[[759,2,-29],[839,10,-17],[919,43,15],[999,88,60],[1079,128,104],[1159,149,143]]],
    door:[974,[[-779,738],[-600,755],[-400,774],[-200,777],[0,774],[91,779]]],
    dash:[1030,[[-388,208],[-388,382],[-388,604],[-389,693]]],
    screen:[-268,1010,378,218,0],battery:[-1360,847,-293],base:[196,1251,775],
    axles:[[-1482.5,373,918,975],[1482.5,378,917,993]],
    inverters:[['Front',-1682,654,-74],['Driver rear',1682,659,295],['Passenger rear',1682,659,-295]]
  },
  model3:{
    glass:[-168,1358,44,593,41],front:[-1847,629,148,309,-2047,618,407],
    seat:[382,[[588,208,206],[668,248,245],[748,288,282],[828,318,300],[908,344,332],[988,359,351]]],
    door:[856,[[-640,707],[-600,711],[-400,733],[-200,737],[0,730],[115,737]]],
    dash:[870,[[-652,182],[-651,260],[-650,360],[-648,460],[-646,560],[-615,660]]],
    screen:[-502,875,322,200,.28],battery:[-1274,663,-251],base:[138,1113,722],
    axles:[[-1437.5,334,834,917],[1437.5,334,819,917]],
    inverters:[['Front',-1637,615,-74],['Rear',1637,615,-74]]
  },
  juniper:{
    glass:[-181,1561,42,588,40],front:[-1660,649,121,270,-1814,739,321],
    seat:[374,[[747,91,100],[827,112,122],[907,142,151],[987,168,180],[1067,187,187],[1147,205,203]]],
    door:[923,[[-745,704],[-600,705],[-400,708],[-200,703],[0,695],[83,698]]],
    dash:[980,[[-719,199],[-717,260],[-715,360],[-713,460],[-711,560],[-708,660]]],
    screen:[-660,1026,352,212,.27],battery:[-1150,784,-231],base:[184,1000,705],
    axles:[[-1445,356,864,958],[1445,356,855,958]],
    inverters:[['front_inverter_lid',-1666,527,-197],['rear_inverter_lid',1666,527,-197]]
  },
  cybertruck:{
    glass:[-348,1794,23,771,26],front:[-2370,759,206,511,-2560,899,584],
    seat:[399,[[910,-555,-557],[990,-547,-549],[1070,-536,-539],[1150,-522,-524],[1230,-503,-506],[1310,-481,-487]]],
    door:[1145,[[-986,806],[-800,805],[-600,807],[-400,822],[-200,822]]],
    dash:[1135,[[-1038,223],[-1038,407],[-1038,654],[-1038,817]]],
    screen:[-943,1235,398,240,0],battery:[-1831,914,-323],base:[256,1210,842],
    axles:[[-1817.5,439,956,1051],[1817.5,439,941,1051]],
    inverters:[['Front',-2017,720,-74],['Rear',2017,720,-74]]
  }
}
const rubber=0x171b1f,ink=0x0c1015,trim=0x343940,alu=0x9da6ae,cast=0x657079
const blue=0x6ebedf,white=0xdae1e4,orange=0xd66624,red=0xb53c32
const sides=[-1,1]

// Model Y, 2025 refresh. Keep the exported lower bin, emergency switch
// and tie-downs. Wrap its shoulder under the light bar and over the front
// tower brace with a sloped, removable service panel (dimensions in mm).
function juniperFrunk(g){
  function ring(a,b,width,r,front,rear,tail=width){
    const points=[]
    for(let i=0;i<4;i++)for(let j=0;j<=6;j++){
      const t=(i+j/6)*Math.PI/2
      const near=i===1||i===2
      const x=(near?a+r:b-r)+r*Math.cos(t)
      const z=(i<2?1:-1)*((near?width:tail)-r)+r*Math.sin(t)
      points.push([x,front+(rear-front)*(x-a)/(b-a),z])
    }
    return [...points,points[0]]
  }
  function span(color,...rows){
    const face=new T.BufferGeometry(),index=[],n=rows[0].length
    face.setAttribute('position',new T.Float32BufferAttribute(rows.flat(2),3))
    for(let i=0;i<rows.length-1;i++)for(let j=0;j<n-1;j++){
      const k=i*n+j
      index.push(k,k+1,k+n,k+n,k+1,k+n+1)
    }
    face.setIndex(index)
    face.computeVertexNormals()
    g.put(face,color)
  }
  const lower=ring(-1820,-1495,324,45,778,778)
  const step=ring(-1907,-1464,383,85,793,823)
  const lip=ring(-1985,-1423,424,104,814,906)
  const seal=ring(-2001,-1407,440,118,822,914)
  const skirt=ring(-2012,-1396,451,125,807,901)
  const surround=ring(-2175,-1290,514,69,751,961,591)
  span(rubber,lower,step)
  span(0x262c32,step,lip)
  span(ink,lip,seal,skirt)
  span(0x292f35,skirt,surround)
  span(rubber,surround,ring(-2260,-1143,526,48,721,994,671))
  for(const s of sides){
    g.path(ink,[[-2161,752,490*s],[-1890,823,539*s],[-1580,897,566*s],[-1338,954,570*s]],7,12,6)
    g.disk(rubber,[-2116,768,425*s],Y,35,9,16)
    g.disk(ink,[-2116,774,425*s],Y,17,7,10)
  }
  // Recessed cowl grille, latch pocket and black washer-fluid cap.
  g.box(ink,[-1277,964,0],[137,16,863],8,rot(Z,.17))
  for(let j=-3;j<=3;j++)g.box(trim,[-1277,974,j*112],[94,6,104],3,rot(Z,.17))
  g.box(rubber,[-2117,769,0],[108,19,169],9,rot(Z,.24))
  g.box(ink,[-2117,778,0],[73,12,27],5,rot(Z,.24))
  g.disk(ink,[-2099,781,304],Y,38,13,18)
  g.disk(0x444a51,[-2099,790,304],Y,29,8,18)
}


// The archive, painted shell and powertrain have distinct owners. Bake onto
// the existing owner to preserve separation vectors, picking and moving parts.
function fittings(id,config,low,add){
  const y=id==='juniper',three=id==='model3',x=id==='modelx',truck=id==='cybertruck'
  const plaid=x||id==='models'
  const {glass,front,seat,door,dash,screen,battery,base,axles,inverters}=config
  const n=low?8:14
  const piece=(name,key,draw)=>add(y?key:name,draw)
  const rail=(g,c,points,w,h=w)=>{
    for(let i=1;i<points.length;i++)g.bar(c,points[i-1],points[i],w,h)
  }
  // Opaque inner frit. Follow the crown without extending the glass silhouette
  // or introducing a second roof over the panoramic windshield.
  piece(x?'Panoramic windshield':truck?'Laminated windshield':'Windshield','screenFront',g=>{
    const [a,b,drop,w,sweep]=glass
    const band=[]
    for(let i=-14;i<=14;i++){
      const u=i/14
      band.push([a+sweep*u*u,b-drop*u*u-9,w*u])
    }
    rail(g,ink,band,truck?33:28,11)
    if(!x){
      const z=truck?106:y?101:91
      for(const s of sides)g.box(rubber,[a+21,b-33,s*z],[53,21,15],4)
    }
  })

  piece(three?'Front trunk liner':x?'Moulded front luggage tub':truck?'Front trunk liner':'Front luggage compartment','frunkBin',g=>{
    const [a,h,d,w,lamp,u,wall]=front
    if(y)juniperFrunk(g)
    // The Highland tub has sidewalls but no closed floor above the cooler.
    if(three){
      g.box(trim,[-1841,620,0],[420,15,817],7)
      g.box(rubber,[-1841,610,0],[399,12,795],5)
    }
    const slope=x?-.26:0
    const mat=rot(Z,slope)
    g.box(rubber,[a,h+6,0],[d*2,10,w*2],4,mat)
    for(let i=-4;i<=4;i++)g.box(trim,[a,h+11,i*w/5],[2*d-29,3,5],1,mat)
    for(const s of sides){
      g.box(trim,[a,u,s*(wall-4)],[90,38,14],6)
      g.box(ink,[a,u,s*(wall-12)],[61,23,7],3)
      g.rod(alu,[a-22,u-2,s*(wall-18)],[a+22,u-2,s*(wall-18)],4,4,n)
      for(const d of [-22,22])g.rod(alu,[a+d,u-2,s*(wall-18)],[a+d,u+9,s*(wall-12)],4,4,n)
    }
    const axis=truck?Z:X
    const button=truck?[a+135,u,-wall+6]:[lamp+5,u,0]
    g.disk(trim,button,axis,22,11,n)
    g.disk(white,button.map((v,i)=>v+axis[i]*7),axis,15,4,n)
  })
  // Juniper already has an exported low voltage assembly. Extend its
  // terminals directly. The 48 V truck also carries a separate power feed.
  add(y?'lowVoltage':'lv',g=>{
    const [a,h,z]=battery
    if(!y){
      g.box(ink,[a,h-114,z],[190,13,253],5)
      g.box(rubber,[a,h-58,z],[163,108,219],8)
      g.box(trim,[a,h-8,z],[169,16,224],6)
      for(let j=-3;j<=3;j++)g.box(trim,[a-82,h-60,z+j*27],[6,75,5])
    }
    g.box(white,[a+13,h+1,z],[58,4,88])
    for(const s of sides){
      g.box(s>0?red:ink,[a-48,h+6,z+s*78],[41,21,35],6)
      g.disk(alu,[a-48,h+18,z+s*78],Y,7,5,6)
      g.path(s>0?0x9c362c:ink,[[a-48,h+10,z+s*81],[a-52,h+4,z+s*120],[a-12,h-27,z+s*145],[a+72,h-53,z+s*149]],6,8,6)
    }
    g.box(ink,[a,h-40,z-167],[155,66,67],6)
    for(let j=-2;j<=2;j++){
      g.box(cast,[a+j*25,h-5,z-167],[19,9,35])
      g.box(j===-2?red:rubber,[a+j*25,h+2,z-167],[13,7,29])
    }
    if(truck)g.path(rubber,[[a,h-31,z-168],[-1999,906,-509],[-2062,947,-557],[-2105,953,-582]],9,12,7)
  })
  for(const [key,a,h,z] of inverters){
    add(y?key:key+' traction inverter',g=>{
      const dx=y?134:127,dz=y?96:114
      for(const s of sides){
        g.box(cast,[a,h+1,z+s*dz],[dx*2,4,6])
        g.box(cast,[a+s*dx,h+1,z],[6,4,dz*2])
        for(const t of [-1,0,1])g.disk(alu,[a+t*(dx-8),h+4,z+s*(dz-6)],Y,5,6,6)
      }
      const count=truck?6:plaid?5:4
      for(let i=-count;i<=count;i++)g.box(alu,[a+i*17,h+3,z-11],[4,7,dz*1.35])
      g.box(ink,[a,h+4,z+dz-18],[117,8,17],3)
      for(const d of [-36,0,36])g.box(orange,[a+d,h+9,z+dz-18],[21,6,12])
    })
    if(y)continue
    add(key+' electric motor casing',g=>{
      const center=[a+Math.sign(a)*16,h-246,z],s=z<0?-1:1
      for(const d of [91,124]){
        const p=[center[0],center[1],z+s*d]
        g.lathe(cast,p,Z,[[149,-3],[155,-3],[155,3],[149,3]],low?20:36)
      }
      const total=low?6:12
      for(let i=0;i<total;i++){
        const t=i*Math.PI*2/total,r=142
        g.disk(alu,[center[0]+r*Math.cos(t),center[1]+r*Math.sin(t),z+s*154],Z,6,9,6)
      }
    })
  }
  const tray=y?'undertray':truck?'Lower aerodynamic shield':three?'High voltage battery enclosure':'Structural high voltage battery enclosure'
  add(tray,g=>{
    const [h,length,width]=base
    for(const s of sides){
      g.box(trim,[0,h,s*(width-37)],[2*length-72,6,26],2)
      for(const t of [-.88,-.44,0,.44,.88]){
        const p=length*t
        g.disk(rubber,[p,h-3,s*(width-37)],Y,11,4,n)
        g.disk(alu,[p,h-6,s*(width-37)],Y,5,4,6)
      }
      for(const t of [.35,.55])g.box(cast,[0,h,s*width*t],[2*length-217,4,8])
    }
  })

  // Different centre consoles and glazing heights require separate beltlines.
  const accent=plaid?alu:0x68abbf
  piece(three?'Dashboard and air outlets':x||truck?'Minimal dashboard and concealed air ducts':'Dashboard and instruments','instrumentPanel',g=>{
    const [height,stations]=dash
    for(const s of sides){
      if(plaid&&s>0)continue // leave the instrument binnacle clear
      const edge=stations.map(([a,z])=>[a+2,height,s*z])
      rail(g,rubber,edge,9,13)
      rail(g,accent,edge.map(([a,b,c])=>[a+5,b+4,c]),2,3)
      rail(g,ink,edge.map(([a,b,c])=>[a+5,b-2,c]),2,6)
    }
  })
  piece(three?'Touchscreen display':x||truck?'Landscape touchscreen and centre console':'Center touchscreen display','frontTouch',g=>{
    const [a,h,w,d,k]=screen
    // Millimetre relief behind the tour's moving screen. Model X and
    // Cybertruck already include the map and the route in their cockpit.
    const at=(u,v,offset=0)=>[a-v*d*k+offset,h+v*d,-u*w]
    for(const s of sides){
      g.bar(cast,at(.5*s,-.46),at(.5*s,.46),1.4,2.4)
      g.bar(cast,at(-.5,.5*s),at(.5,.5*s),1.4,2.4)
    }
    if(x||truck)return
    const line=(c,points,width,offset)=>rail(g,c,points.map(([u,v])=>at(u,v,offset)),width)
    for(let i=0;i<6;i++){
      const u=-.15+i*.11,v=-.32+i*.14
      line(0x4a5966,[[u,-.4],[u+.05,.12],[u+.04,.44]],.8,1)
      line(0x4a5966,[[-.15,v],[.12,v-.03],[.47,v+.005]],.8,1)
    }
    line(blue,[[.07,-.08],[.2,-.09],[.21,.2],[.42,.22]],2.3,2)
    line(white,[[.04,-.11],[.07,-.04],[.09,-.11],[.07,-.09],[.04,-.11]],2,2)
    for(const s of sides)line(alu,[[-.32+s*.11,-.31],[-.32+s*.025,.22]],1.4,1.7)
    line(white,[[-.34,.31],[-.34,.41],[-.30,.41],[-.30,.31],[-.34,.31]],2.4,2)
    for(let i=-3;i<=3;i++)g.disk([blue,cast,white,red,alu,0x63aa8a,blue][i+3],at(i*.064,-.45,1.7),X,4,1,n)
  })

  for(const s of sides){
    const who=s>0?'Driver':'Passenger',hand=s>0?'Left':'Right',letter=hand[0]
    const bucket=three?hand+' Front seat':'Front '+(x||truck?who:who.toLowerCase())+' seat'
    piece(bucket,'seatFront'+letter,g=>{
      const [z,rows]=seat
      // Upholstery follows the measured lumbar and shoulder surfaces.
      // Sink the outer half of the welt into the bolster; the smaller
      // parallel line forms a separate row of topstitching.
      for(const t of sides){
        const welt=rows.map(([b,a,e],i)=>[e-1,b,s*z+t*(i===5?135:147)])
        rail(g,rubber,welt,5)
        if(!low)for(let j=1;j<rows.length;j++){
          const pa=new T.Vector3(...welt[j-1]),pb=new T.Vector3(...welt[j])
          const stitch=f=>pa.clone().lerp(pb,f).add(new T.Vector3(-2,0,-5*t)).toArray()
          for(let k=0;k<6;k++)g.bar(cast,stitch(k/6),stitch((k+.62)/6),1.15,1.4)
        }
      }
      for(const i of [1,4]){
        const [b,a,e]=rows[i]
        const points=[-1,-.5,0,.5,1].map(t=>[a+(e-a)*t*t-1,b+7*t*t,s*z+t*144])
        rail(g,trim,points,3)
      }
    })

    const card=three?hand+' Front door trim':who+' front door'+(truck?'':' card')
    piece(card,'frontDoor'+letter,g=>{
      const [h,stations]=door
      const edge=stations.map(([a,z])=>[a,h,s*(z-1)])
      rail(g,rubber,edge,10,12)
      rail(g,accent,edge.map(([a,b,z])=>[a,b+2,z-6*s]),2.5,3)
      // Kick-up and release switch below the rail. Preserve the imported
      // arm rest and top edge of the window seal.
      const [a,z]=stations[1]
      g.box(trim,[a,h-67,s*(z-1)],[82,44,23],7)
      g.box(ink,[a,h-67,s*(z-14)],[57,28,6],3)
      rail(g,white,[[a-7,h-59,s*(z-18)],[a+9,h-59,s*(z-18)],[a+9,h-73,s*(z-18)],[a-10,h-68,s*(z-18)]],1.5)
    })
    if(x)add(who+' falcon wing rear door card',g=>{
      g.box(trim,[599,974,s*751],[94,48,26],7)
      for(const t of sides){
        g.box(ink,[599+t*20,974,s*737],[36,33,6],3)
        rail(g,white,[[592+t*20,974-3*t,s*733],[599+t*20,974+4*t,s*733],[606+t*20,974-3*t,s*733]],2)
      }
    })
    for(const [i,[a,h,z,lip]] of axles.entries()){
      const prefix=(i?'r':'f')+letter.toLowerCase()
      const corner=who+(i?' rear':' front'),axle=i?'Rear ':'Front '
      const wheel=three?axle+hand+' Photon wheel cover':corner+(id==='models'?' 21':' 20')+'-inch wheel and tire'
      piece(wheel,prefix+'_cover',g=>{
        // Retain the original logo, lug pattern and painted aero blades.
        // The valve and witness ring turn about the existing hub pivot.
        const r=truck?235:three?211:y?224:id==='models'?249:236
        const t=.86+s*.17
        const p=[a+r*Math.cos(t),h+r*Math.sin(t),s*(lip-12)]
        g.disk(ink,p,Z,6.5,15,n)
        g.disk(cast,[p[0],p[1],p[2]+s*9],Z,4,6,8)
        if(!low)g.lathe(cast,[a,h,s*(lip-4)],Z,[[28,-2],[30,-2],[30,1],[28,1],[28,-2]],32)
      })
      const brake=(three?axle+hand.toLowerCase():corner)+' brake caliper'
      piece(brake,prefix+'_caliper',g=>{
        const center=({models:[-1329,1330],modelx:[-1331,1333],model3:[-1292,1301],
          cybertruck:[-1647,1658],juniper:[-1304,1575]})[id][i]
        const b=y&&i?411:h
        // The Plaid castings already have red cheeks, TESLA script and
        // crossover tubes. Add the inboard bleed port and dust boot only.
        if(plaid){
          const p=[center+(i?-18:16),b+54,s*(z-112)]
          g.disk(alu,p,Y,6,17,6)
          g.disk(ink,[p[0],p[1]+11,p[2]],Y,5,9,8)
          return
        }
        // Formed anti-rattle spring with retaining pins.
        const curve=[[0,-44],[9,-35],[8,-24],[-8,0],[8,24],[9,35],[0,44]]
        g.path(alu,curve.map(([u,v])=>[center+(i?-u:u),b+v,s*(z+1)]),2.2,12,6)
        for(const t of sides){
          g.disk(trim,[center,b+44*t,s*(z-7)],Z,7,18,n)
          g.disk(cast,[center,b+44*t,s*(z+3)],Z,4.5,4,6)
        }
      })
    }
  }
  if(truck)add('Cargo bed and bulkhead',g=>{
    // Left bed wall outlet bank. Two 120 V receptacles next to the 240 V.
    g.box(trim,[2480,1100,666],[304,160,54],11)
    for(const [a,r] of [[2399,25],[2467,25],[2561,46]]){
      g.disk(rubber,[a,1100,635],Z,r+5,16,n)
      g.disk(cast,[a,1100,626],Z,r,4,n)
      g.disk(ink,[a,1087,623],Z,4,4,8)
      for(const s of sides)g.box(ink,[a+s*r*.32,1106,623],[5,16,4])
      if(r>30)g.box(ink,[a,1131,623],[4,9,4])
      g.bar(ink,[a-r,1160,633],[a+r,1160,633],11,12)
    }
  })
}

function build(draw){
  const g=new Casting()
  draw(g)
  return g.merge().scale(.001,.001,.001)
}

function finish(){
  return new T.MeshStandardMaterial({vertexColors:true,roughness:.48,metalness:.22,side:T.DoubleSide})
}

export function teslaDetail({id,parts,part,profile}){
  if(!Object.hasOwn(vehicles,id)||id==='juniper')return
  const byName=new Map(parts.map(p=>[p.name,p]))
  const material=finish()
  let photonCover
  fittings(id,vehicles[id],profile?.tier==='Low',(name,draw)=>{
    const entry=byName.get(name)
    if(!entry&&name!=='lv')return // Procedural fallback may omit the imported panel.
    const group=name==='lv'?part((id==='cybertruck'?'48':'16')+' V battery and power distribution','frame',[-.34,.24,-.16]):entry.group
    if(entry)entry.bounds=null
    const base=group.children[0]
    // All four Highland covers use one geometry and mirrored transforms.
    const photon=id==='model3'&&name.endsWith(' Photon wheel cover')
    if(photon&&photonCover){
      base.geometry=photonCover
      return
    }
    const geometry=build(draw)
    // Bake on the rotating wheel or existing rigid casting, retaining its
    // original instance transform. Never modify shared rim geometry in place.
    if(group.children.length===1&&base.isMesh&&base.material.vertexColors&&
      base.geometry.attributes.color?.itemSize===3&&!base.geometry.attributes.uv&&!base.geometry.groups.length){
      base.updateMatrix()
      geometry.applyMatrix4(base.matrix.clone().invert())
      const combined=new Casting()
      combined.parts.push(base.geometry,geometry)
      base.geometry.dispose()
      base.geometry=combined.merge()
      if(photon)photonCover=base.geometry
    }else{
      const mesh=new T.Mesh(geometry,material)
      mesh.name=group.name
      group.add(mesh)
    }
  })
}

export function juniperDetail(parts,profile,materials){
  const material=materials.fittedTrim=finish()
  fittings('juniper',vehicles.juniper,profile?.tier==='Low',(key,draw)=>{
    const p=parts.get(key),geometry=build(draw)
    packCasting(geometry)
    geometry.computeBoundingBox()
    p.bounds.union(geometry.boundingBox)
    const mesh=new T.Mesh(geometry,material)
    mesh.userData={key,finish:'fittedTrim'}
    p.node.add(mesh)
  })
}
