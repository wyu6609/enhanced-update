import {builder,material,seq,mix,curve} from './bodyKit.js'

// Dimensions in mm measured in the fitted shell, not the procedural donor.
// Lower windshield X/Y at centre, sweep to A-post, half width, upper
// bulkhead X/Y, footwell X, carpet Y, sill half width, tunnel Y, heel board X.
const profiles={
  rs7r:      [-985,1004,134,712,-958,911,-1000,224,820,474,935],
  is350:     [-962,947,106,691,-852,885,-860,292,774,444,939],
  grcorolla: [-1288,935,156,747,-868,882,-912,235,778,390,902],
  bz4x:      [-1172,1074,118,720,-1060,1022,-1002,390,777,390,969],
  '4runner': [-1071,1353,118,744,-854,1184,-897,583,826,748,981],
  amggt3:    [-510,795,242,760,-344,716,-439,161,805,381,965],
  m2:        [-773,951,148,684,-717,848,-750,243,787,466,956],
  gx550:     [-946,1303,123,790,-860,1208,-894,584,831,749,970],
  ls500h:    [-1090,971,118,748,-950,886,-974,331,779,528,1068],
  seal:      [-1214,911,142,679,-1081,837,-1030,341,772,341,1077],
  sienna:    [-1635,1075,121,861,-1262,995,-1161,351,834,402,1190],
  everest:   [-1141,1180,111,794,-912,1121,-924,539,814,735,967],
  civictyper:[-1027,969,163,709,-899,836,-944,221,785,300,929],
  raptor:    [-1481,1447,172,838,-1175,1362,-1166,703,918,790,1060],
  nx350h:    [-1105,1135,99,734,-1040,1058,-981,373,781,383,1029],
  gryaris:   [-1075,1047,154,662,-846,875,-895,233,758,392,832],
  zr1:       [-674,851,174,713,-631,760,-644,198,792,437,841],
  gt3rs:     [-899,891,199,671,-825,765,-846,204,776,287,802],
  captiva:   [-1303,1117,111,715,-887,1044,-932,323,778,384,931],
  fk8:       [-1181,940,172,733,-897,853,-960,228,766,298,942],
  elantran:  [-1041,981,162,739,-918,861,-940,257,778,311,968],
  camry2020: [-1040,985,39,774,-883,914,-959,255,793,321,993],
}

// These generated cockpit groups were sized for the earlier exterior.
// Ease only the high edges inwards, keeping mounting points fixed.
function clearGlass(id,cab){
  const corners={ls500h:51,seal:66,bz4x:42,nx350h:36,m2:29,gx550:49,raptor:65,everest:45}
  for(const {name,group} of cab){
    if(id==='nx350h'&&name==='Interior mirror'){
      for(const m of group.children)m.geometry.translate(.008,-.025,0)
    }
    const lower=id==='everest'&&/seat$/i.test(name)
    const inset=id==='camry2020'&&/seat$/i.test(name)
    const dash=corners[id]&&/dashboard|instrument panel/i.test(name)
    if(!lower&&!inset&&!dash)continue
    for(const mesh of group.children){
      if(!mesh.isMesh)continue
      const g=mesh.geometry,p=g.attributes.position
      for(let i=0;i<p.count;i++){
        const y=p.getY(i),z=p.getZ(i),side=Math.abs(z)
        if(lower)p.setY(i,y-.055*curve(1.29,1.63,y))
        if(inset)p.setZ(i,z-Math.sign(z)*.052*curve(.49,.746,side)*curve(.67,1,y))
        if(dash){
          const scale=(id==='seal'?.46+.54*curve(.15,.5,side):curve(.39,.715,side))*curve(.55,.88,y)
          p.setY(i,y-.001*corners[id]*scale)
          p.setZ(i,z-Math.sign(z)*(id==='raptor'?.083:.032)*scale)
        }
      }
      g.computeBoundingBox()
      g.computeBoundingSphere()
    }
  }
}

// Add the liners to the existing fixed cabin assemblies. They follow the
// floor/dash in cutaways and never move with the hood or an opening door.
export function fitFleetCabin(id,parts){
  const dimensions=profiles[id==='is500'?'is350':id]
  if(!dimensions&&id!=='camry')return
  const cab=parts.filter(p=>p.system==='cab')
  const floor=cab.find(p=>/^(cabin floor|cabin carpet|cab floor|footwells)/i.test(p.name))
  if(!floor)return
  clearGlass(id,cab)
  const {begin,skin,box,finish}=builder(()=>floor.group)
  const liner=material('Moulded bulkhead insulation',0x1c2026,.035,.77)
  const carpet=material('Charcoal tunnel carpet',0x22252b,.012,.91)
  begin('Rear seat pan')
  // Kick-up under the rear bench or behind the buckets. Leave room for
  // the saddle tank, rear drive unit and, on the ZR1, the transaxle.
  const seatPans={
    is350:[455,993,422,580],is500:[455,993,427,580],ls500h:[602,1120,434,585],
    grcorolla:[705,982,367,508],civictyper:[718,1008,357,495],fk8:[695,997,363,495],
    elantran:[633,1008,374,548],camry:[408,956,358,529],camry2020:[408,976,359,522],
    captiva:[417,940,444,485],bz4x:[975,1410,548,526],nx350h:[970,1256,598,524],
    zr1:[389,1021,517,559],amggt3:[535,925,457,438],
  }
  if(seatPans[id]){
    const [start,end,y,w]=seatPans[id].map(v=>v/1000)
    const base=dimensions?dimensions[7]/1000:.273
    skin(carpet,[[start-.045,base-.016],[start,y-.021],[start+.019,y],[end,y],[end+.019,y-.015],
      [end+.036,base-.018]].map(([x,v])=>[[-w,v-.027],[-w+.033,v],[w-.033,v],[w,v-.027]].map(([z,t])=>[x,t,z])))
    for(const side of [-1,1])box(carpet,(start+end)/2,(base+y)/2,side*(w-.012),end-start,y-base,.022)
  }
  if(!dimensions){finish();return}
  const [x,y,sweep,width,dx,dy,fx,fy,w,h,last]=dimensions.map(v=>v/1000)
  begin('Bulkhead and cowl')
  // The cowl lies below the wipers and overlaps the dash pad. Its lower
  // return follows the firewall down to the toe boards on both sides.
  const row=fn=>seq(32,t=>fn(2*t-1))
  const apron=(u,d)=>[x+sweep*u*u+d,y-.074-.027*u*u+Math.min(0,d)*.65,u*width]
  const lip=u=>[dx+.055*u*u,dy-.031*u*u,u*(width+.008)]
  const dash=u=>[dx+.092+.03*u*u,dy-.051-.031*u*u,u*(width+.008)]
  const deep=['amggt3','is350','is500','ls500h','fk8'].includes(id)
  skin(liner,[row(u=>apron(u,deep?-.133:-.067)),row(u=>apron(u,.008)),row(lip),row(dash)])
  skin(liner,[row(lip),row(u=>[dx+.035*u*u,dy-.155,u*w*.94]),
    row(u=>[fx+.021,fy+.162,u*w*.97]),row(u=>[fx+.071,fy-.016,u*w])])
  // Rounded carpeted transmission hump with a wider bellhousing at the
  // firewall, flat EV floor and rolled outer edges under the door trims.
  const high=['4runner','gx550','everest'].includes(id)
  const hump=seq(24,t=>{
    const station=mix(fx,last,t)
    const rise=Math.max(0,h-fy)
    const transfer=high||id==='ls500h'
    const r=rise>0?Math.max(.084,rise*.54)+.055*(1-curve(.08,.39,t)):0
    const casing=transfer ? .229 : id==='rs7r'&&station<-.66 ? .218 : r*.73
    const crown=Math.max(casing,Math.min(r,.215)*.73)
    const side=Math.max(crown+.024,r)
    const sill=w-(w-.566)*(1-curve(.01,.19,t)*curve(.01,.19,1-t))
    const kick=id==='seal'?.051:0
    const top=h+(rise>.10?.086:0)*(1-curve(.06,.285,t))
    const lip=high?.068:.031
    const half=[[0,top],[crown,top-.006],[side,top-.026],[side+.028,fy+lip],
      [.303,fy+lip],[.331,fy+lip],[.36,fy+.003],[sill-.154,fy+.003+kick],
      [sill-.062,fy+.024+kick],[sill-.036,fy+.085],[sill,fy+.102],[sill,fy-.022]]
    if(!rise)half.splice(1,5)
    return [...half.slice(1).reverse().map(([z,v])=>[station,v,-z]),...half.map(([z,v])=>[station,v,z])]
  })
  begin('Carpet and sill returns')
  skin(carpet,hump)
  // The shaft bearing bridge is wider than the shaft itself.
  if(['rs7r','is350','is500','gryaris','grcorolla'].includes(id)){
    const station=id==='rs7r'?.347:id.startsWith('is')?.412:.065
    box(carpet,station,(h+fy)/2,0,.093,h-fy-.012,.53,.025)
  }
  if(id==='sienna'){
    box(carpet,.2,.383,0,.52,.063,.143,.018)
    box(carpet,2.35,.595,0,.35,.051,1.245,.019)
    box(carpet,1.663,.411,0,.32,.035,.48,.012)
  }
  if(id==='bz4x')box(carpet,-.85,.407,.234,.14,.114,.133,.024)
  if(id==='amggt3')for(const s of [-1,1])box(carpet,.008,.213,s*.79,.935,.159,.171,.026)
  if(id==='seal'){
    // Rear charge port and coolant channels run on the far side of trim.
    box(carpet,1.673,.872,-.68,.232,.196,.176,.028)
    box(carpet,1.671,.89,-.801,.267,.218,.084,.019)
    for(const side of [-1,1])box(carpet,.022,.374,side*.682,2.05,.074,.103,.021)
  }
  if(id==='bz4x'){
    box(liner,-1.021,.907,.771,.249,.258,.053,.022)
    for(const side of [-1,1])box(carpet,1.36,.732,side*.502,.236,.096,.108,.028)
  }
  if(id==='everest'||id==='4runner'){
    // The filler neck crosses above the wheel tub. Follow its rise rather
    // than spanning the rear tire with a flat wall.
    skin(carpet,[[.846,.577,.416],[.952,.749,.451],[1.062,.899,.549],
      [1.412,1.115,.70],[1.642,1.176,.735]]
      .map(([x,y,z])=>[[x,y-.116,z-.074],[x,y+.014,z],[x,y+.046,z+.062],[x,y+.049,z+.142]]))
  }
  // Cargo threshold and lower returns behind the backlight. End the trim
  // inside the hatch seal, clear of exterior lenses and their hinge sweep.
  const sills={
    sienna:[2.328,2.562,.623,.665],everest:[2.253,2.435,.682,.52],
    gx550:[2.305,2.45,.842,.501],raptor:[1.084,1.171,.84,.508],
    ls500h:[2.169,2.255,.816,.556],is500:[1.668,1.891,.743,.575],
    grcorolla:[1.845,1.953,.70,.504],fk8:[1.844,1.971,.703,.523],
  }
  if(sills[id]){
    const [a,b,y,w]=sills[id]
    skin(carpet,[[a,y-.081],[a+.021,y],[b,y],[b,y+.073]].map(([x,h])=>
      [[x,h+.022,-w],[x,h,-w+.06],[x,h,w-.06],[x,h+.022,w]]))
  }
  finish()
}
