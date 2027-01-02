import {Box3,Vector3} from 'three'
import {frontPath,frontLayer} from './frontSpread.js'

// Local axes in metres: -X nose, +Y roof, +Z left. Compile the motion
// once from the actual service parts. The slider or a reverse seek then
// evaluates the same pose without accumulating transforms.
const sides=/^(driver|passenger|left|right) /
const sideOf=name=>/^(driver|left) /.test(name)?1:/^(passenger|right) /.test(name)?-1:0
const track=(phase,x,y,z)=>({phase,to:new Vector3(x,y,z)})
const glass=(rear,s)=>track('glass',rear?.56:-.48,1.73,2.12*s)

function motion(part){
  const {offset,system}=part
  if(system==='wheels'&&/^(front|rear|driver|passenger) .*?(wheel|tire)/i.test(part.name)){
    const {min,max}=part.bounds
    const tireOnly=/^(front|rear) (left|right) tire$/i.test(part.name)
    return track('lower',Math.sign(min.x+max.x)*.34,-.59,Math.sign(min.z+max.z)*(tireOnly?1.95:1.5))
  }
  if(system!=='body'&&system!=='cab')return
  const full=part.name.toLowerCase(),n=full.replace(sides,''),s=sideOf(full)
  const rear=/rear|falcon/.test(n)
  if(s&&/^(front |rear |falcon wing rear )?(frameless )?door$/.test(n))
    return track('door',rear?.47:-.42,.68,s*2.1)
  if(s&&/^(front |rear |falcon wing rear )?(interior )?door (trim|card|liner|panel|intrusion)/.test(n))
    return track('door',rear?.33:-.27,.61,s*1.53)
  if(system==='cab')return

  // Lift clear of the beltline before spreading the glazing. Keep the
  // surrounding structure well inside the two rows of side doors.
  if(s&&/^(front |rear )?(door |frameless |angular side |side |falcon wing )?(glass|window)$/.test(n))
    return glass(rear,s)
  if(s&&/vent glass|door fixed (pane|glass)/.test(n))return track('glass',.77,1.5,2.07*s)
  if(s&&/quarter (glass|light|window)/.test(n))
    return track('glass',.91,1.22,1.46*s)
  if(s&&/^(front |rear )?(door )?handle/.test(n))return track('door',rear?.57:-.47,.62,2.43*s)
  if(s&&/^(side |power |door )?mirror/.test(n))return track('door',-.84,1.05,2.48*s)
  if(/charge door|charging flap|fuel (filler )?(flap|door)/.test(n))return track('trim',.89,1.09,(s||Math.sign(offset.z))*1.82)
  if(/falcon wing roof/.test(n))return track('roof',.52,2.05,s*1.28)
  if(/panoramic windshield/.test(n))return track('roof',-.51,2.68,0)
  if(/^roof glass$|panoramic roof glass|moonroof|sunroof|panoramic roof glazing/.test(n))return track('roof',.08,2.98,0)
  if(n==='liftback and rear glass')return track('lid',1.57,1.3,0)
  if(/rear (windshield|glass|window|cab glass|cab window)|backlight|hatch glass|liftgate glass/.test(n)&&!/wiper|arm|trim|emblem/.test(n))
    return track('glass',1.05,2.04,0)
  if(/^(laminated )?wind(shield|screen)( and |$)/.test(n))return track('glass',-.83,2.06,0)
  if(/windshield frit|windscreen wiper|scuttle|cowl|wiper/.test(n)&&!/rear|backlight|hatch/.test(n))
    return track('glass',-.77,1.34,0)
  if(/\b(hood|bonnet)\b/.test(n)&&!/hinge|emblem|roundel|scoop|extractor/.test(n))
    return track('lid',-1.6,1.57,0)
  if(/hood (roundel|scoop|emblem|heat extractor)|bonnet roundel/.test(n))return track('trim',-1.72,1.81,0)

  const front=!rear&&frontPath(n,s)
  if(front)return front
  if(s&&/side turn signal|fender repeater/.test(n))return track('lamp',-1.08,1.18,1.6*s)
  if(/high.*(stop|brake|rear light)|centre stop|roof extension and stop light/.test(n))return track('lamp',1.89,1.87,0)
  if(s&&/liftgate (led )?tail light|rear combination lamp return/.test(n))
    return track('lamp',2.48,1.45,.27*s)
  if(n==='center rear light')return track('lamp',2.27,.17,0)
  if(n==='rear plate lamp')return track('lamp',1.96,.98,0)
  if(s&&/side reflector/.test(n))return track('lamp',rear?1.7:-1.7,.43,1.61*s)
  if(/rear reflector|bumper reflector|rear bumper (tail light|lamp)/.test(n))return track('lamp',2.03,.36,1.21*s)
  if(/tail (lamp|light)|rear (lamp|light|combination lamp)|liftgate (led )?(lamp|combination)|trunk lamp/.test(n))
    return s?track('lamp',2.68,.94,.64*s):track('lamp',2.45,.74,0)
  if(/^(liftgate|tailgate|trunk) (liner|trim|garnish|applique|return|pull|release|emblem|plaid badge|lower garnish)/.test(n))
    return track('trim',n.includes('liner')?1.13:1.93,1.2,.35*s)
  if(/trunk (lid|outer)|decklid|rear clamshell|liftback|liftgate|tailgate|hatch and/.test(n)&&!/hinge|surround|spoiler|header|extension|lamp/.test(n))
    return track('lid',1.57,1.3,0)
  if(/spoiler|rear wing|tonneau|trd wing/.test(n)&&!/chin|under|rocker|front/.test(n))
    return track('roof',1.53,2.16,.62*s)
  if(/antenna|shark fin/.test(n))return track('roof',.22,2.78,0)
  if(!s&&/\broof\b|soft top/.test(n)&&!/bow|header|reinforcement/.test(n))
    return track('roof',.06,2.48,0)
  if(/body shell/.test(n))return track('structure',0,1.02,0)
  if(s&&/arch (lip|trim|molding)|wheel arch|wheel flare|fender (insert|accent|blade)|protective cladding/.test(n))
    return track('trim',rear?1.04:-1.04,.58,s*1.65)
  if(s&&/fender|quarter panel|pickup box side/.test(n))
    return track('trim',rear||n.includes('quarter')?.93:-.94,.74,s*1.32)
  if(s&&/pillar|door frames?|side windows|roof rail|window surround|window reveal|roof side|roof cant/.test(n))
    return track('structure',offset.x*.65,1.19,1.04*s)
  if(/rear (lower |step )?bumper/.test(n))return track('cover',1.78,-.04,s*.64)
  if(/rear fascia/.test(n))return track('cover',1.78,.38,0)
  if(/sill|rocker|side skirt/.test(n)&&s)return track('lower',0,-.34,s*1.83)
}

// Motion overlaps, but the glass and lights lead the stamped parts and
// the hinges and structure follow. The main slider already eases time.
const lead={lamp:.76,grille:.56,glass:.56,cover:.42,roof:.31,door:.04,mechanical:0,lid:.12,trim:-.14,lower:-.32,structure:-.52}
function travel(position,path,t,sign=1){
  // Reach the collision-free packed layout at three quarters of the travel.
  // From there, every part fans radially from its packed centre. Disjoint
  // axis-aligned envelopes stay disjoint because their centres move apart.
  const packed=Math.min(1,t/.75)
  const release=1-Math.max(0,1-packed)**2.5
  const progress=release+lead[path.phase]*release*(1-release)
  position.addScaledVector(path.to,sign*progress)
  const f=Math.max(0,(t-.75)/.25)
  if(path.fan)position.addScaledVector(path.fan,sign*f*f*(3-2*f))
}

export function prepareExterior(parts,plaid){
  const moving=[]
  const delta=new Vector3()
  for(const p of parts){
    if(p.bounds.isEmpty())continue
    const path=motion(p)
    if(!path)continue
    // The Plaids have a one-piece cage that lifts above the entire
    // seating module. Give the lids and central panes extra clearance.
    if(plaid&&!path.to.z){
      if(path.phase==='structure')path.to.y=2.07
      else if(['lid','glass','roof'].includes(path.phase))path.to.y+=.77
      if(path.phase==='lid'&&path.to.x<0){
        path.to.x-=.7
        path.to.y+=.52
      }
    }
    p.spread=path
    const inDoor=/\bdoor$/i.test(p.name)&&path.phase==='door'
    const liftback=p.name==='Liftback and rear glass'
    const sideFrame=/side glass and pillars|side windows/i.test(p.name)
    const fascia=(path.front==='cover'||path.front==='grille')&&p.group.children.length>1
    if(!fascia&&!inDoor&&!liftback&&!sideFrame&&!/roof panel and side frames/i.test(p.name))continue
    // Split only the pose. Keep finishes, picking IDs and hinges intact.
    const layers=[]
    for(const mesh of p.group.children){
      if(fascia){
        const bounds=new Box3().setFromObject(mesh)
        const path=frontLayer(p,mesh,bounds)
        if(path)layers.push({mesh,rest:mesh.position.clone(),bounds,path})
        continue
      }
      const {doorSide}=mesh.userData
      let {door}=mesh.userData
      if(inDoor||liftback){
        if(!mesh.material?.transparent||mesh.material.opacity>=.95)continue
        const box=mesh.geometry.boundingBox
        if(!box||box.max.y-box.min.y<.2)continue
        door=/rear/i.test(p.name)?'rear':'front'
      }
      const side=doorSide||sideOf(p.name.toLowerCase())
      let path
      if(liftback)path=track('glass',1.05,2.04,0)
      else if(side&&(door==='front'||door==='rear'))path=glass(door==='rear',side)
      else if(side&&sideFrame&&mesh.material?.transparent&&mesh.material.opacity<.95)
        path=track('glass',.91,1.22,1.46*side)
      else continue
      layers.push({mesh,rest:mesh.position.clone(),bounds:new Box3().setFromObject(mesh),path})
    }
    if(layers.length){
      p.layers=layers
      p.solidBounds=new Box3()
      const detached=new Set(layers.map(layer=>layer.mesh))
      for(const child of p.group.children){
        if(!detached.has(child))p.solidBounds.expandByObject(child)
      }
      p.spreadBounds=new Box3()
      moving.push(p)
    }
  }
  let active=false
  return amount=>{
    if(!amount&&!active)return
    active=!!amount
    for(const p of moving){
      p.spreadBounds.copy(active?p.solidBounds:p.bounds)
      for(const {mesh,rest,path,bounds} of p.layers){
        mesh.position.copy(rest)
        if(!active)continue
        travel(mesh.position,path,amount)
        travel(mesh.position,p.spread,amount,-1)
        p.spreadBounds.expandByPoint(delta.copy(bounds.min).add(mesh.position).sub(rest))
        p.spreadBounds.expandByPoint(delta.copy(bounds.max).add(mesh.position).sub(rest))
      }
    }
  }
}

export function placeExterior(part,amount){
  travel(part.group.position.set(0,0,0),part.spread,amount)
}
