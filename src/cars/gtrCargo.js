import {builder,material} from './bodyKit.js'

// The three outlines share stations from the lower edge of the rear window,
// around the left lamp and back to the striker. Mirror for the other side.
const mirror=half=>[...half,...half.slice(0,-1).reverse().map(([x,y,z])=>[x,y,-z])]
const sides=[-1,1]
export function cargo(part,groups,spec,storage){
  const {edge,lip,base,pivot:[px,py,pz],floor,lining,fold,end}=spec
  const lid=groups.get('lid')
  const kit=builder((name,system,offset)=>name==='Trunk lid'?lid:part(name,system,offset))
  const {begin,skin,panel,box,rod,bead}=kit
  const seal=material('EPDM weatherstrip',0x101215,.02,.66)
  const felt=material('Trunk felt',0x3c4047,.01,.97)
  const mat=material('Needle-punch floor carpet',0x50545a,.015,.92)
  const trim=material('Moulded threshold trim',0x23272c,.05,.56)
  const steel=material('Zinc plated steel',0x9ca1a5,.62,.32)
  const paint=lid.children.find(m=>m.material?.userData.bodyPaint).material
  const outline=mirror(lip)
  const [sx,sy]=lip.at(-1)
  const [fx,fy]=lip[0]

  if(storage)storage(kit,{steel,trim,seal})
  begin('Luggage compartment, wheelhouse finishers and weatherstrip',[.792,.52,.08])
  const wall=mirror(base.map(([x,z])=>[x,floor,z]))
  skin(felt,[wall,outline.map(([x,y,z])=>[x,y-.034,z]),outline])
  const foot=wall.slice(0,-1).map(([x,,z])=>[x,z])
  panel(mat,foot,(x,z,d)=>[x,floor-d,z],.018)
  bead(trim,wall.map(([x,y,z])=>[x,y+.002,z]),.005)
  // Form a continuous return around both lamp boxes and the base of the glass.
  const gutter=mirror(edge)
  skin(trim,[gutter.map(([x,y,z])=>[x,y-.022,z]),gutter])
  skin(paint,[gutter,outline.map(([x,y,z])=>[x,y-.009,z])])
  skin(seal,[outline.map(([x,y,z])=>[x,y-.014,z]),outline])
  bead(seal,outline,.011,10)
  const shelf=edge.slice(0,4)
  for(const s of sides){
    const border=shelf.map(([x,y,z])=>[x,y-.014,z*s])
    skin(trim,[border.map(([,,z])=>[1.515,.86,z*.88]),border])
    bead(seal,border,.008)
  }
  skin(trim,[[-1,1].map(s=>[1.486,.861,s*.62]),[-1,1].map(s=>[1.52,.874,s*.619]),
    [-1,1].map(s=>[fx-.018,fy-.042,s*.558])])
  skin(felt,[[-1,1].map(s=>[1.514,.861,s*.608]),[-1,1].map(s=>[1.514,floor-.042,s*.608])])
  // Removable bulkhead, carpet pull strap and recessed lock escutcheon.
  const front=base[0][0]+.017
  box(trim,front-.014,(floor+.833)/2,0,.036,.84-floor,.933,.015)
  box(felt,front+.009,(floor+.827)/2,0,.013,.805-floor,.878,.005)
  box(trim,front+.018,.779,0,.017,.033,.154,.007)
  box(steel,front+.028,.779,0,.005,.017,.092,.002)
  for(const s of sides){
    box(trim,front+.02,.671,s*.312,.012,.068,.137,.006)
    for(let i=-2;i<=2;i++)box(seal,front+.027,.671+.011*i,s*.312,.004,.005,.112)
    for(const h of [floor+.041,.765])rod(seal,[front+.015,h,s*.397],[front+.021,h,s*.397],.009)
    box(trim,sx-.036,sy-.021,.182*s,.096,.029,.272,.011)
    for(let i=0;i<9;i++)box(seal,sx-.038,sy-.005,(.074+.027*i)*s,.062,.003,.006,.001)
    const z=s*.125
    box(trim,front+.033,floor+.004,.427*s,.038,.009,.058,.003)
    bead(steel,[[front+.033,floor+.008,.412*s],[front+.047,floor+.019,.412*s],
      [front+.047,floor+.019,.442*s],[front+.033,floor+.008,.442*s]],.0025,8)
    bead(trim,[[sx-.221,floor,z],[sx-.221,floor+.011,z],[sx-.156,floor+.012,z],[sx-.145,floor,z]],.006)
  }
  box(trim,sx-.026,sy-.016,0,.096,.031,.115,.01)
  box(seal,sx-.029,sy,0,.055,.003,.069)
  const lock=sx-.028
  bead(steel,[[lock,sy,-.014],[lock,sy+.018,-.014],[lock,sy+.018,.014],[lock,sy,.014]],.0035,8)

  // Locate the body-side pin independently from the lid-side bolt pattern.
  const pin=lid.userData.doorHinge
  // These brackets stay on the shell. Only the arms and trim below move.
  for(const s of sides){
    const z=s*pz
    box(trim,pin.x-.009,pin.y-.038,z,.094,.105,.061,.014)
    rod(steel,[pin.x,pin.y,z-.036],[pin.x,pin.y,z+.036],.012)
  }
  begin('Trunk lid',[0,0,0])
  const span=row=>[...row.slice(1).reverse().map(([x,y,z])=>[x,y,-z]),...row]
  const underside=span(lining)
  const lidBack=span(fold)
  const hem=span(end)
  skin(paint,[underside,lidBack,hem])
  // Return the hem to the outer skin so the back of the badges is concealed.
  skin(paint,[hem,hem.map(([x,y,z])=>[x+.014,y+.004,z])])
  for(const i of [0,underside.length-1]){
    const rail=[underside[i],lidBack[i],hem[i]]
    skin(paint,[rail,rail.map(([x,y,z])=>[x,y+.021,z])])
  }
  const inset=row=>row.map(([x,y,z])=>[x,y-.009,z*.91])
  skin(felt,[inset(underside),inset(lidBack),hem.map(([x,y,z])=>[x-.009,y+.036,z*.86])])
  bead(trim,inset(underside),.005)
  for(const s of sides){
    const z=s*.245
    const hx=end[1][0]-.022
    box(trim,hx,sy+.103,z,.04,.047,.083,.01)
    box(seal,hx-.019,sy+.105,z,.015,.024,.059,.007)
  }
  bead(trim,hem.map(([x,y,z])=>[x-.009,y+.036,z*.86]),.005)
  for(const row of [inset(underside),inset(lidBack)]){
    for(const [x,y,z] of row)rod(seal,[x,y+.002,z],[x,y-.006,z],.009)
  }
  box(trim,lock,sy+.043,0,.058,.05,.077,.008)
  box(steel,lock,sy+.023,0,.031,.019,.024,.003)
  for(const s of sides){
    const z=pz*s
    const neck=[[pin.x,pin.y],[pin.x+.019,py-.037],[px+.05,py-.109],[px+.128,py-.122],
      [px+.188,py-.093],[px+.23,py+.006],[px+.264,py+.031],[px+.33,py+.031]]
    const arm=[...neck,...neck.slice().reverse().map(([x,y])=>[x,y+.023])]
    panel(paint,arm,(x,y,d)=>[x,y,z-.013+d],.026)
    box(paint,px+.296,py+.058,z,.125,.024,.048,.006)
    for(const dx of [.264,.33])rod(steel,[px+dx,py+.035,z],[px+dx,py+.05,z],.009,6)
    rod(seal,[sx,sy+.018,.263*s],[sx,sy+.046,.263*s],.012)
  }
  kit.finish()
}
