import {Box3,Matrix4,MeshStandardMaterial,Vector3} from 'three'
import {Casting,Y,Z,lerp} from './castings.js'
import {moveIslands} from './fleetFit.js'
import {rebatch} from './u9Cockpit.js'
import {panelStay} from './u9Stay.js'

// Installed U9 body.bin coordinates are metres. The scanned centreline is
// 3 mm to the right of the origin. Reflect around it, including both pins.
const sidePoint=(s,x,y,z)=>[x,y,s>0?z:-z-.006]
const black=0x16191e,graphite=0x343940,silver=0xb2b9bf,amber=0xe19b56

function fitTrim(door,dash,floor,shell,s){
  // The black inner door skin was left on the car. Conversely the carbon
  // aperture, from the front wheel arch to the striker, lifted with the
  // skin. Split at authored hard edges: welding here joins the sill to
  // the moving lower aero blade along their entire shut line.
  const carbon=door.children.find(mesh=>new Box3().setFromObject(mesh,true).min.y<.15)
  const paint=door.children.find(mesh=>mesh.material.userData.bodyPaint)
  moveIslands(shell,door,null,({min,max})=>
    min.x < -1.08&&max.x>.5&&(s>0?min.z:-max.z)>.7&&max.y<.95)
  if(carbon)moveIslands(door,shell,carbon.material,({min,max})=>{
    const outer=s>0?max.z:-min.z-.006
    const wheelArch=max.x<-.97&&min.y>.21
    const bladeClip=min.x>-.02&&max.x<.03
    return wheelArch||(outer<.962&&!bladeClip)
  },{weld:false})
  // Keep the painted quarter-panel lip on the jamb, including the thin
  // edge which closes the gap above the side intake.
  if(paint)moveIslands(door,shell,paint.material,({min})=>min.x>.379,{weld:false})

  // Recover complete UV islands. The door pull and its carbon return share
  // the dashboard material, while the vent end cap was moving with the door.
  moveIslands(dash,door,null,({min,max})=>
    (s>0?min.z:-max.z)>.53&&min.x>-.71&&max.x<-.245&&min.y>.595&&max.y<.797)
  moveIslands(door,dash,null,({min,max})=>
    min.x>-.73&&max.x<-.56&&min.y>.72&&max.y<.88&&Math.abs(min.z)<.85)
  // The sill runs up into the B-pillar and meets the fixed cabin lining.
  moveIslands(door,floor,null,({min,max})=>
    min.x<-.74&&max.x>.31&&min.y>.38&&Math.max(Math.abs(min.z),Math.abs(max.z))<.79)
  moveIslands(door,shell,null,({min,max})=>{
    const inner=s>0?min.z:-max.z
    const beltAndStriker=min.x>.26&&max.x<.4&&min.y>.735&&max.y<.83
    const pillar=min.y>.855&&min.x>.31&&inner>.72
    const lowerGuides=min.x>-.97&&max.x<-.73&&inner>.8&&max.y<.495
    return beltAndStriker||pillar||lowerGuides
  })
}

function doorCard(detail,p,low){
  // Follow the frameless pane's actual lower seam. The triangular quarter
  // light forward of the mirror stays with the A-pillar.
  detail.path(black,[p(-.684,.828,.835),p(-.534,.835,.829),p(-.365,.852,.819),
    p(-.136,.878,.798),p(.085,.905,.774),p(.255,.926,.754),p(.334,.936,.743)],.006,20)
  detail.path(amber,[p(-.564,.842,.700),p(-.49,.853,.700),p(-.35,.853,.698),
    p(-.19,.842,.690),p(-.03,.83,.676),p(.135,.817,.661),p(.228,.809,.653)],.002,16,5)

  // Faceted speaker surround fitted to the recess in the donor door card.
  const ring=[p(-.456,.803,.708),p(-.418,.825,.702),p(-.403,.829,.701),p(-.312,.825,.698),
    p(-.207,.819,.691),p(-.195,.811,.692),p(-.19,.799,.693),p(-.193,.788,.696),
    p(-.299,.731,.716),p(-.321,.731,.718),p(-.455,.791,.710),p(-.458,.798,.709)]
  detail.path(silver,[...ring,ring[0]],.0021,low?24:40,6)
  const center=p(-.319,.788,.701)
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length]
    const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/(low?.028:.014))
    for(let j=0;j<n;j++){
      const rim=lerp(a,b,j/n)
      detail.rod(graphite,center,lerp(center,rim,.92),.0006,.0012,5)
    }
  }
  detail.disk(silver,center,Z,.016,.008,18)
  detail.disk(black,p(-.319,.788,.696),Z,.013,.003,18)
  detail.disk(graphite,p(-.319,.788,.694),Z,.008,.003,14)
  detail.disk(silver,p(-.813,.763,.856),Z,.014,.048)
  detail.disk(black,p(-.813,.763,.83),Z,.009,.006,6)
}

// Two rigid leaves keep the door connected across its outward travel. Solve
// their common pin from the two mounting points so the hinge folds down into
// the jamb on close. Arm lengths and the hinge path are illustrative.
function butterflyLink(shell,material,p){
  const axis=new Vector3(),pin=new Vector3(),end=new Vector3(),normal=new Vector3()
  const mount=new Vector3(...p(-1.014,.732,.872))
  const anchor=new Vector3(...p(-.869,.704,.927))
  const length=.176,frame=new Matrix4(),cross=new Vector3()
  const links=[0,1].map(i=>{
    const c=new Casting()
    for(const z of i?[0]:[-.022,.022]){
      c.box(graphite,[0,length/2,z],[.041,length,i?.026:.016],.006)
      c.box(black,[.02,length/2,z],[.004,.107,.01])
    }
    for(const y of i?[length]:[0,length]){
      c.disk(black,[0,y,0],Z,.028,.067,14)
      c.disk(silver,[0,y,0],Z,.014,.07,10)
      c.disk(graphite,[0,y,0],Z,.008,.072,6)
    }
    const mesh=c.bake(shell,material)
    mesh.name=i?'Butterfly hinge outer link':'Butterfly hinge inner link'
    return mesh
  })
  function place(mesh,a,b){
    axis.subVectors(b,a).normalize()
    cross.crossVectors(axis,normal)
    mesh.quaternion.setFromRotationMatrix(frame.makeBasis(cross,axis,normal))
    mesh.position.copy(a)
    mesh.updateMatrix()
  }
  return matrix=>{
    end.copy(anchor).applyMatrix4(matrix)
    axis.subVectors(end,mount)
    const h=Math.sqrt(Math.max(0,length*length-axis.lengthSq()/4))
    normal.set(-axis.z,0,axis.x).normalize()
    pin.crossVectors(normal,axis).normalize().multiplyScalar(-h).add(mount).addScaledVector(axis,.5)
    place(links[0],mount,pin)
    place(links[1],pin,end)
  }
}

function fitSupport(shell,door,material,p){
  // Telescoping support between the original circular mounting bosses.
  // Keep the sleeve rigid and extend just the exposed rod along local Y.
  const fixed=p(-.922,.582,.89),moving=p(-.813,.763,.856)
  const sleeveParts=new Casting(),rodParts=new Casting()
  sleeveParts.disk(black,[0,.09,0],Y,.014,.18)
  sleeveParts.disk(graphite,[0,.026,0],Y,.017,.043)
  sleeveParts.disk(silver,[0,.174,0],Y,.015,.008)
  rodParts.disk(silver,[0,.5,0],Y,.007,1)
  const sleeve=sleeveParts.bake(shell,material),rod=rodParts.bake(shell,material)
  sleeve.name='Butterfly door lift sleeve'
  rod.name='Butterfly door lift piston'
  const lift=panelStay(sleeve,rod,fixed,moving,.18),hinge=butterflyLink(shell,material,p)
  door.userData.poseSupports=matrix=>{
    lift(matrix)
    hinge(matrix)
  }
  door.userData.poseSupports(door.matrix)
}

export function fitU9Doors(parts,profile){
  const find=name=>parts.find(p=>p.name===name)?.group
  const shell=find('Body shell and wheel arches'),dash=find('Cockpit dashboard and console')
  const floor=find('Cabin floor and bulkhead')
  if(!shell||!dash||!floor)return
  const material=new MeshStandardMaterial({vertexColors:true,metalness:.42,roughness:.38})
  const sills=new Casting(),donorMaterials=new Set(shell.children.map(mesh=>mesh.material))
  for(const [name,s] of [['Driver',1],['Passenger',-1]]){
    const door=find(name+' front door')
    const p=(x,y,z)=>sidePoint(s,x,y,z)
    fitTrim(door,dash,floor,shell,s)
    for(const finish of new Set(door.children.map(mesh=>mesh.material)))rebatch(door,finish)
    const trim=new Casting()
    doorCard(trim,p,profile?.low)
    trim.bake(door,material).name='Door waist seal, light strip and speaker grille'
    sills.path(black,[p(-.74,.451,.775),p(-.717,.421,.775),p(-.678,.398,.774),
      p(-.631,.387,.774),p(-.521,.387,.774),p(-.087,.386,.773),p(-.013,.403,.773),
      p(.068,.479,.771),p(.111,.53,.769),p(.173,.618,.756),p(.233,.734,.729),
      p(.286,.854,.705),p(.314,.929,.696)],.007,26)
    sills.box(graphite,p(-.365,.389,.725),[.44,.008,.055],.003)
    sills.box(silver,p(-.365,.393,.725),[.38,.002,.006])
    sills.disk(graphite,p(-.922,.582,.89),Z,.024,.05)
    fitSupport(shell,door,material,p)
  }
  for(const finish of donorMaterials)rebatch(shell,finish)
  sills.bake(shell,material).name='Carbon sill scuff plates and aperture seals'
}
