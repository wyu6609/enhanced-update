import {Box3,MathUtils,Quaternion,Vector3} from 'three'

const X=new Vector3(1,0,0), Y=new Vector3(0,1,0), Z=new Vector3(0,0,1)
const ease=MathUtils.smootherstep
const cue=(time,a,b,c,d)=>ease(time,a,b)-ease(time,c,d)
// Chapter one is the only automatic side-door demonstration. Close
// the rear pair first, before the camera moves inside the drivetrain.
const opening=(t,delay)=>cue(t,.38+delay,2.05+delay,5.9-delay,7.68-delay)

const door=/^(driver|passenger|left|right) (?:(front|rear|frameless) )?door$/i
const trim=/^(?:door (?:glass|card|trim(?: and armrest)?|intrusion beams?|divider|fixed (?:glass|pane))|(?:angular )?side glass|frameless glass|vent glass|window|interior door (?:card|panel)|protective cladding|handle)$/i
const trunk=/^(?:trunk lid\b|deck lid$|ducktail decklid$|trunk outer panel$)/i
const deckTrim=/^(?:trunk roundel|m5 trunk roundel|trunk lip and plate|trunk return|trunk applique|camry trunk trim|wedge spoiler|black deck lip spoiler|sonata trunk lettering|trunk air deflector|trunk lamp|rear badge and lettering)/i
const liftgate=/^(?:liftgate(?: lower panel| panel)?|power tailgate|tailgate outer stamping|tailgate and license pocket|hatch and registration recess|liftback and rear glass)$/i
const rearGlass=/^(?:(?:heated )?rear (?:glass|window|windshield)|hatch glass|liftgate glass|backlight)$/i
const gateTrim=/^(?:(?:left |right )?liftgate (?!threshold)|tailgate (?:spoiler|crossbar|release)|rear (?:wiper|window (?:arm|wiper)|hatch garnish|camera and plate|glass emblem)|hatch (?:emblem|wiper)|concealed rear wiper|roof spoiler|high mount stop lamp and spoiler|backlight wiper|circuit edition roof wing)/i

// Bind once in vehicle coordinates. Film time and manual controls share
// hinges but have independent clocks. The roof and pillars stay on the body.
export function createPanelMotion(parts,id,chapters=[]) {
  const poses=[], attachments=new Map(), supported=new Set()
  function attach(nodes,owner,mesh){
    nodes.push(mesh)
    if(!attachments.has(owner))attachments.set(owner,[])
    attachments.get(owner).push({mesh,bounds:new Box3().setFromObject(mesh)})
  }
  const filter=test=>parts.filter(p=>test(p.name,p)).map(p=>p.group)
  function hinge(key,nodes,axis,pivot,angle,delay=0){
    if(!nodes.length)return
    supported.add(key)
    const records=nodes.map(node=>({node,p:node.position.clone(),q:node.quaternion.clone()}))
    const stays=[]
    for(const node of nodes)for(const mesh of node.children){
      const stay=mesh.userData.liftStay
      if(!stay)continue
      const base=new Vector3(...stay.base),tip=new Vector3(...stay.tip)
      stays.push({mesh,base,tip,barrel:stay.barrel,direction:tip.clone().sub(base).normalize()})
    }
    poses.push({key,records,axis,pivot,angle,delay,stays})
  }
  // Bind the stamped outer panel before any independently selectable liner or latch.
  const hoodParts=parts.filter(p=>(p.system??p.group.userData.system)==='body'&&/\b(hood|bonnet)\b/i.test(p.name)&&!/latch|emblem|vent|scoop|extractor|roundel|liner|insulation|hinge|stay|strut/i.test(p.name))
  const hood=hoodParts.find(p=>/^(hood|bonnet)$/i.test(p.name))??hoodParts[0]
  if(hood){
    const {max}=hood.bounds
    const assembly=filter((name,p)=>p===hood||p.group.userData.door==='hood'||
      /(?:hood|bonnet) (?:emblem|vent|scoop|heat extractor|roundel)$/i.test(name))
    // The C7 pivots at the leading lip above the nose, opposite a cowl hinge.
    if(id==='zr1')hinge('hood',assembly,Z,new Vector3(hood.bounds.min.x,.652,0),1.22)
    else hinge('hood',assembly,Z,new Vector3(max.x,max.y,0),hood.group.userData.doorAngle??-.83)
  }

  for(const p of parts){
    const match=p.name.match(door)
    if(!match||p.bounds.isEmpty())continue
    const side=match[1], sign=/driver|left/i.test(side)?1:-1
    const prefixes=sign>0?/^(driver|left) /i:/^(passenger|right) /i
    const rear=/rear/i.test(p.name), key=rear?'rear':'front'
    const nodes=filter((name,item)=>{
      if(item===p)return true
      // Explicit mounts keep model-specific trim independent of its display name.
      const {door,doorSide}=item.group.userData
      if(door)return door===key&&doorSide===sign
      if(!prefixes.test(name))return false
      const label=name.replace(prefixes,'').toLowerCase()
      if(label==='front angular side glass')return false
      if(!rear&&/^(?:(?:power|side|door) )?mirror$/.test(label))return true
      if(label.startsWith('rear ')!==rear)return false
      return trim.test(label.replace(/^(front|rear) /,''))
    })
    // Some cars keep both panes in one selectable glazing assembly. Move
    // just the individual panes, never the fixed quarter glass or A-pillar.
    const glass=parts.find(item=>prefixes.test(item.name)&&/ (side windows|front angular side glass|side glass and pillars)$/i.test(item.name))
    for(const pane of glass?.group.children??[]){
      const which=pane.userData.door??(id==='model3'||id==='cybertruck'?'front':null)
      if(which!==key)continue
      attach(nodes,glass,pane)
    }
    const roof=parts.find(item=>item.name==='Roof panel and side frames')
    for(const pane of roof?.group.children??[]){
      if(pane.userData.door===key&&pane.userData.doorSide===sign)attach(nodes,roof,pane)
    }
    const {min,max}=p.bounds
    const pivot=p.group.userData.doorHinge??new Vector3(min.x+.012,0,(sign>0?max.z:min.z)-sign*.046)
    hinge(key,nodes,Y,pivot,-sign*(rear ? .65 : .78))
  }

  function attachHatch(assembly){
    for(const owner of parts){
      if(assembly.includes(owner.group))continue
      for(const mesh of owner.group.children){
        if(mesh.userData.door==='hatch')attach(assembly,owner,mesh)
      }
    }
  }
  let hatchLabel='Liftgate'
  if(id==='f150'||id==='raptor'||id==='cybertruck'){
    const gate=parts.find(p=>/^(?:stainless tailgate|tailgate and rear camera)$/i.test(p.name))
    if(gate){
      hatchLabel='Tailgate'
      const {min,max}=gate.bounds
      const assembly=filter((name,p)=>p===gate||p.group.userData.door==='hatch')
      attachHatch(assembly)
      const {doorHinge,doorAngle}=gate.group.userData
      hinge('hatch',assembly,Z,doorHinge??new Vector3(max.x,min.y,0),doorAngle??-1.39)
    }
  }else{
    const lid=parts.find(p=>trunk.test(p.name)||liftgate.test(p.name))
    if(lid){
      const deck=trunk.test(lid.name)
      if(deck)hatchLabel='Trunk'
      const glass=deck?null:parts.find(p=>rearGlass.test(p.name))
      const {min,max}=(glass??lid).bounds
      const assembly=filter((name,p)=>p===lid||p.group.userData.door==='hatch'||(deck?deckTrim.test(name):p===glass||gateTrim.test(name)))
      attachHatch(assembly)
      // A sedan pivots at its deck seam. The glass on a liftback is
      // hinged to the roof. Leave both shut in existing narrated shots.
      const sideHinge=lid.group.userData.sideHinge
      if(sideHinge){
        hatchLabel='Tailgate'
        hinge('hatch',assembly,Y,sideHinge,lid.group.userData.swingAngle??-1.31)
        // The spare must swing clear before the top-hinged glass opens.
        // Reverse the same path on close, using the same tailgate control.
        const pane=parts.find(p=>p.name==='Rear liftglass')
        if(pane&&(id==='bronco2'||id==='broncosport')){
          const pivot=id==='bronco2'?new Vector3(1.898,1.804,0):new Vector3(2.113,1.736,0)
          hinge('hatch',[pane.group],Z,pivot,1.52,.43)
        }
      }else{
        const {doorHinge,doorAngle}=lid.group.userData
        hinge('hatch',assembly,Z,doorHinge??new Vector3(min.x,max.y,0),doorAngle??(deck?1.13:1.25))
      }
    }
  }
  const charging=chapters.indexOf('charging')
  const flap=parts.find(p=>/charge door$/i.test(p.name))
  if(flap){
    const {min,max}=flap.bounds,side=Math.sign(min.z+max.z)||1
    const fit=flap.group.userData.chargeHinge
    const axis=fit?new Vector3(...fit.axis).normalize():X
    const pivot=fit?new Vector3(...fit.point):new Vector3(0,max.y,side>0?max.z:min.z)
    hinge('port',[flap.group],axis,pivot,fit?-1.35:-1.35*side)
  }

  const q=new Quaternion(), delta=new Vector3(), moved=new Box3()
  const inverse=new Quaternion(),foot=new Vector3(),direction=new Vector3()
  function restore(){
    if(roof)roof.group.userData.softTop(0)
    for(const pose of poses){
      if(!pose.active)continue
      for(const {node,p,q} of pose.records){
        node.position.copy(p)
        node.quaternion.copy(q)
        node.updateMatrix()
      }
      for(const {mesh} of pose.stays){
        mesh.position.set(0,0,0)
        mesh.quaternion.identity()
        mesh.updateMatrix()
      }
      pose.active=false
    }
  }
  function timeline(time){
    return {front:opening(time,0),rear:opening(time,.46),
      port:charging>=0?cue(time-10*charging,.25,2.2,7.6,9.7):0}
  }
  function posePanels(values){
    restore()
    if(roof)roof.group.userData.softTop(values?.roof??0)
    for(const pose of poses){
      const {key,axis,pivot,angle}=pose
      const value=values?.[key]??0
      const amount=pose.delay?ease(value,pose.delay,1):value
      if(!amount)continue
      q.setFromAxisAngle(axis,amount*angle)
      delta.copy(pivot).applyQuaternion(q).negate().add(pivot)
      pose.active=true
      for(const {node,p,q:rest} of pose.records){
        node.position.copy(p).applyQuaternion(q).add(delta)
        node.quaternion.copy(q).multiply(rest)
        node.updateMatrix()
      }
      // In pane coordinates the body-side joint moves backwards. Aim
      // each stay at that joint, allowing the piston to slide in the tube.
      for(const stay of pose.stays){
        const {mesh,base,tip,barrel}=stay
        foot.copy(base).sub(delta).applyQuaternion(inverse.copy(q).invert())
        direction.subVectors(tip,foot).normalize()
        mesh.quaternion.setFromUnitVectors(stay.direction,direction)
        mesh.position.copy(barrel?tip:base).applyQuaternion(mesh.quaternion).negate().add(barrel?tip:foot)
        mesh.updateMatrix()
      }
    }
  }
  function expandBounds(part,box){
    if(roof&&part===roof)for(const mesh of roof.group.children)box.union(mesh.geometry.boundingBox)
    const children=attachments.get(part)
    if(!children)return
    for(const {mesh,bounds} of children){
      if(mesh.quaternion.w!==1)box.union(moved.copy(bounds).applyMatrix4(mesh.matrix))
    }
  }
  const roof=id==='miata'?parts.find(p=>p.group.userData.softTop):undefined
  if(roof)supported.add('roof')
  const keys=['front','rear','hatch','hood','port','roof'].filter(key=>supported.has(key))
  return {keys,hatchLabel,expandBounds,timeline,apply:time=>posePanels(timeline(time)),set:posePanels,
    restore,framing:time=>1-.17*opening(time,0)}
}
