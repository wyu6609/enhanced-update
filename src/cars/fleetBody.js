import {fitCaptivaCabin} from './captivaCabin.js'
import {fitSensorMount} from './fleetGlass.js'
import {fitDoorCards} from './fleetDoorCards.js'
import {fitFleetCabin} from './fleetCabin.js'
import {refinePaint} from '../model/panelNormals.js'
import {fleetSource} from './fleetSource.js'
import {readFleet} from './bodyArchives.js'
import * as T from 'three'
import {sealRoof} from './sealRoof.js'
import {wheelhouses} from './fleetWells.js'
import {alignWinding,hatchLights,moveIslands,splitPanel,transfer} from './fleetFit.js'
import {fitLights} from './fleetLights.js'
import {fitLids} from './fleetLids.js'
import {fitDoors} from './fleetDoors.js'
import {decodeBody} from './importedBody.js'
import {showroomColors} from '../paint.js'

// The original highlights already follow these compound curves. A local
// plane fit would add ripples at the wheel reveals and tailgate crowns.
const keepNormals={
  camry:['rearL','rearR','shell'],
  gryaris:['shell','bumper'],
  gx550:['hood','lid','nose'],
  seal:['lid','rearL','rearR'],
}

function labels(lid){
  const parts={
    sunroof:['Panoramic roof glass',[0,1.88,0]],
    bed:['Ribbed pickup load bed',[.58,.97,0]],
    shell:['Body shell and wheel arches',[0,.47,0]], roof:['Roof panel and side frames',[0,1.45,0]],
    windshield:['Windshield',[-.48,1,0]], backlight:[lid==='deck'?'Rear windshield':'Rear glass',[.55,1,0]],
    hood:['Hood',[-.77,1.04,0]], nose:['Front bumper and grille',[-1.65,.15,0]],
    lid:[{deck:'Trunk lid',lift:'Liftgate lower panel',pickup:'Tailgate and rear camera'}[lid],[1.25,.85,0]],
    bumper:['Rear bumper',[1.62,.12,0]],
  }
  for(const [side,prefix,z] of [['L','Driver ',1],['R','Passenger ',-1]]){
    const sidePart=(key,name,x,y,w)=>{parts[key+side]=[prefix+name,[x,y,w*z]]}
    sidePart('fender','front fender',-.45,.36,1.22)
    sidePart('head','LED headlight',-1.27,.52,.85)
    sidePart('tail','rear lamp',1.31,.54,.84)
    sidePart('mirror','mirror',-.55,.84,1.75)
    sidePart('quarter','quarter glass',.63,1.02,1.25)
    for(const key of ['front','rear']){
      const x=key==='front'?-.35:.48
      sidePart(key,key+' door',x,.32,1.58)
      sidePart('pane'+key,key+' door glass',x,.95,1.55)
    }
  }
  return parts
}

function finish(d,textures,id){
  const m=new T.MeshStandardMaterial({side:T.DoubleSide,forceSinglePass:true})
  if(d.window){
    m.color.setHex(0x203347)
    Object.assign(m,{metalness:.22,roughness:.14,transparent:true,opacity:.46,depthWrite:false})
  }else if(d.paint){
    m.name=id==='grcorolla'?'Pearl white':'Metallic pearl'
    m.userData.bodyPaint=true
    m.color.setHex(showroomColors[id])
    m.metalness=.53
    m.roughness=.24
  }else{
    m.color.fromArray(d.color)
    m.metalness=d.metal
    m.roughness=Math.max(.14,d.rough)
    if(d.emission)m.emissive.fromArray(d.emission)
    if(d.alpha==='MASK')m.alphaTest=d.cutoff??.5
    if(d.alpha==='BLEND')Object.assign(m,{transparent:true,opacity:d.color[3]??1,depthWrite:false})
  }
  if(textures.has(d.map))m.map=textures.get(d.map)
  return m
}

// The section directory is followed by meshopt streams and embedded WebP maps.
// Load the complete set before attaching any objects to the live scene.
export async function loadFleet(id,{signal,profile,archive}={}){
  signal?.throwIfAborted()
  const local=typeof document==='undefined',source=fleetSource(id)
  const bytes=archive??await readFleet(id,signal),size=new DataView(bytes).getUint32(0,true)
  signal?.throwIfAborted()
  const header=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,size)))
  if(header.id!==source)throw Error('Unexpected body '+header.id)
  const {sections,images,finishes,lid,first,division,width}=header
  const names=labels(lid),textures=new Map(),materials=new Map()
  const dispose=()=>textures.forEach(t=>t.dispose())
  try{
    let cursor=sections.reduce((n,s)=>n+s[5]+s[6],4+size)
    const loader=new T.TextureLoader()
    const results=await Promise.allSettled(images.map(async([key,length])=>{
      const data=new Uint8Array(bytes,cursor,length)
      cursor+=length
      if(local)return
      const url=URL.createObjectURL(new Blob([data],{type:'image/webp'}))
      try{
        const t=await loader.loadAsync(url)
        t.colorSpace=T.SRGBColorSpace
        t.flipY=false
        t.wrapS=t.wrapT=T.RepeatWrapping
        t.anisotropy=profile?.tier==='Low'?1:4
        textures.set(key,t)
      }finally{URL.revokeObjectURL(url)}
    }))
    for(const result of results)if(result.status==='rejected')throw result.reason
    signal?.throwIfAborted()
    if(cursor!==bytes.byteLength)throw Error('Bad body length for '+id)
    const groups=await decodeBody(bytes,k=>{
      if(!materials.has(k))materials.set(k,finish(finishes[k],textures,id))
      return materials.get(k)
    },10000,sections)
    // Work on the indexed donor before cutting seams or subdividing
    // the IS 500 hood. Both variants then inherit the same clean skin.
    for(const [key,group] of groups){
      // The 4Runner already has a continuous fit across its atlas cuts.
      // Re-fitting each chunk independently would break those highlights.
      if(id==='4runner'||keepNormals[id]?.includes(key))continue
      const mirrored=id==='gx550'&&(key==='frontR'||key==='rearR')
      const roundArches=['is350','grcorolla'].includes(source)&&
        (key==='shell'||key==='fenderL'||key==='fenderR')
      for(const {geometry,material} of group.children){
        if(mirrored&&material.userData.bodyPaint)alignWinding(geometry)
        refinePaint(geometry,material,roundArches)
      }
    }
    const details=id==='bz4x'?await import('./bz4xDetails.js'):null
    details?.bz4xRoof(groups,materials.get(23))
    const move=(from,to,k,select)=>{
      if(!groups.has(to))groups.set(to,new T.Group())
      moveIslands(groups.get(from),groups.get(to),materials.get(k),select)
    }
    if(id==='camry'){
      names.wing=['Camry trunk trim and TRD wing',[1.12,.93,0]]
      names.dash=['Dashboard and instruments',[-.36,.84,0],'cab']
      names.steering=['Steering wheel and column',[-.15,.62,.52],'cab']
      names.console=['Center console and selector',[.05,.54,0],'cab']
      names.bench=['Rear bench seat',[.71,.62,0],'cab']
      names.cabin=['Cabin floor and trim',[0,-.45,0],'cab']
      for(const [side,label,s] of [['L','Driver',1],['R','Passenger',-1]]){
        names['seat'+side]=[label+' front seat',[.13,.51,.43*s],'cab']
        names['skirt'+side]=[label+' TRD side skirt',[0,-.24,1.22*s]]
        for(const row of ['front','rear']){
          names['card'+row+side]=[label+' '+row+' door card',[row==='front'?-.37:.5,.25,1.11*s],'cab']
        }
        // The inner lights travel with the lid but remain selectable with
        // their stationary counterparts in the taillight view.
        const inner=groups.get('lidLamp'+side)
        for(const mesh of inner.children)mesh.userData.door='hatch'
        groups.get('tail'+side).add(...inner.children)
        groups.delete('lidLamp'+side)
      }
    }
    if(id==='sienna'){
      // The narrow sill strip runs across the seam between the two doors.
      for(const side of ['L','R']){
        move('front'+side,'shell',13,b=>b.max.y<.3)
        move('rear'+side,'shell',13,b=>b.max.y<.5)
        for(const k of [7,13])move('front'+side,'rear'+side,k,b=>b.min.x>.08)
      }
      hatchLights(groups,(x,y,z)=>y>1.42||x>2.49&&y>.59&&Math.abs(z)<.67)
    }
    if(id==='bz4x'){
      // Anchor the door apertures, quarter panels and cargo floor to the body.
      for(const side of ['L','R']){
        for(const k of [9,13])move('front'+side,'shell',k,b=>b.max.x>.6)
        move('rear'+side,'shell',9,b=>b.min.x>.96&&b.max.y<.35)
        for(const k of [1,9,12])move('lid','tail'+side,k,b=>side==='L'?b.min.z>.615:b.max.z<-.615)
      }
      move('lid','bumper',13,b=>b.max.y<1.05&&b.min.x>2&&Math.max(b.max.z,-b.min.z)>.66)
      move('lid','shell',13,b=>b.min.x<1.2)
      move('lid','shell',9,b=>b.max.z>.68||b.min.y<.65||b.max.x<1.75)
      move('lid','shell',29,b=>b.max.x<1.75)
      // The middle LED strip is mounted on the hatch, the outer lenses
      // and the bumper reflectors stay fixed to the rear quarters.
      hatchLights(groups,(x,y,z)=>y>1.03&&x>2.19&&Math.abs(z)<.626,materials.get(17))
    }
    if(id==='grcorolla'){
      // The sill spans both doors. The outer lamp cups follow the quarter panels.
      for(const side of ['L','R']){
        move('front'+side,'shell',2,b=>b.max.x>.6)
        for(const k of [13,15])move('lid','tail'+side,k,b=>side==='L'?b.min.z>.6:b.max.z<-.6)
      }
      move('lid','shell',2,b=>b.min.x<1.5)
      move('lid','shell',21,b=>b.min.y<.9)
      // The same white emitter is also used by the headlamps. Tint only the rear segments.
      const red=materials.get(11).clone()
      red.color.setHex(0x9c0b14)
      red.emissive.setHex(0xc00813)
      for(const side of ['L','R'])for(const m of groups.get('tail'+side).children){
        if(m.material===materials.get(11))m.material=red
      }
      hatchLights(groups,(x,y,z)=>y>1.15||y>.76&&Math.abs(z)<.54)
    }
    if(id==='gryaris'){
      for(const side of ['L','R']){
        move('front'+side,'shell',20,b=>b.max.x>.7)
        move('front'+side,'shell',6,b=>b.max.y<.24)
      }
      // Leave the bumper, parking sensors and parcel shelf on the car.
      for(const k of [6,20])move('lid','bumper',k,b=>b.min.y<.6)
      move('lid','shell',6,b=>b.max.y<1.07&&b.min.y>1.05||Math.max(b.max.z,-b.min.z)>.7)
      materials.get(26).opacity=.78
      hatchLights(groups,(x,y,z)=>y>1.24||y>.85&&Math.abs(z)<.52)
    }
    if(id==='gx550'){
      // The GX roof pane has its own finish, separate from the cabin windows.
      const moonroof=materials.get(18)
      moonroof.color.setHex(0x142234)
      moonroof.opacity=.81
      moonroof.metalness=.22
      moonroof.roughness=.14
      // Both ends of each running board share materials with the door trim.
      for(const side of ['L','R'])for(const k of [7,10]){
        move('front'+side,'shell',k,b=>b.max.x>.6)
        move('rear'+side,'shell',k,b=>b.min.y<.42)
      }
      move('hood','nose',16,b=>b.max.y<1.05)
      const lens=materials.get(0)
      lens.color.setHex(0xa40813)
      lens.opacity=.79
      // The passenger housings were mirrored without reversing their winding.
      const housing=groups.get('tailR').children.find(m=>m.material===materials.get(10))
      alignWinding(housing.geometry)
      const gate=groups.get('lid')
      moveIslands(gate,groups.get('bumper'),materials.get(16),b=>b.min.y<.67)
      moveIslands(gate,groups.get('shell'),materials.get(16),b=>b.min.x<2.4)
      for(const side of [1,-1]){
        transfer(gate,groups.get(side>0?'tailL':'tailR'),(x,y,z)=>z*side>0,materials.get(5))
      }
    }
    if(id==='elantran'){
      // The LED bridge travels with the deck. The high stop lamp sits under the rear glass.
      names.bridge=['Trunk lamp and LED tail light',[1.45,.62,0]]
      names.stop=['High-mounted rear light',[.82,1.15,0]]
      for(const k of [8,16,17])move('lid','bridge',k,b=>b.min.x>2.15)
      move('lid','bridge',13,b=>b.min.x>2.18&&b.max.y<.92&&b.max.z-b.min.z>1.16)
      for(const k of [8,16])move('lid','stop',k,b=>b.min.y>1.12)
      move('lid','shell',13,b=>b.min.x<1.5)
      move('lid','shell',11,b=>b.min.x<1.85&&b.max.z-b.min.z>1.5)
      for(const side of ['L','R']){
        // Bumper trim, tow covers and parking sensors share materials with the lamp surrounds.
        move('head'+side,'nose',13,b=>b.max.y<.53)
        move('head'+side,'nose',18,()=>true)
        move('tail'+side,'bumper',13,b=>b.max.y<.60)
        move('tail'+side,'bumper',8,b=>b.min.y>.61&&b.max.y<.65)
        // The front opening's fixed sill and pillar lining share a seam with the door card.
        move('front'+side,'shell',7,b=>b.max.x>.34||b.min.x<-.8)
        move('front'+side,'shell',13,b=>b.min.x<-.99||b.max.y<.38)
        move('front'+side,'shell',11,b=>b.min.x>0&&b.max.y<.52)
        move('rear'+side,'shell',9,b=>b.max.y<.2)
        move('rear'+side,'shell',7,b=>b.max.x<.32)
        move('rear'+side,'shell',13,b=>b.max.x<.31&&Math.max(Math.abs(b.min.z),Math.abs(b.max.z))<.68)
        for(const k of [9,13])move('rear'+side,'front'+side,k,b=>b.min.y>.96&&b.max.x<.31)
      }
    }
    if(source==='is350'){
      // The donor bundled two instrument lenses with the windshield.
      // The replacement dashboard already supplies its own clock and TFT.
      const lenses=new T.Group()
      moveIslands(groups.get('windshield'),lenses,null,({min,max})=>
        min.x>-.56&&max.x<-.42&&min.y>.83&&max.y<.99&&min.z>-.54&&max.z<.04)
      for(const mesh of lenses.children)mesh.geometry.dispose()

      // The donor's rocker strips and jambs span more than one door.
      for(const side of ['L','R'])for(const row of ['front','rear']){
        for(const k of [3,58])move(row+side,'shell',k,b=>b.min.y<.25)
        move(row+side,'shell',0,b=>b.min.y<.25||(row==='front'?b.max.x>.36:b.min.x<.1))
        move(row+side,'shell',2,b=>b.min.y<.25||b.min.y<.4&&b.max.y>1.3)
      }
      // Lift the hood liner with the outer skin and leave the nose trim in place.
      move('hood','nose',0,b=>b.max.y<.8)
      move('shell','hood',2,b=>b.min.x< -2.1&&b.min.y>.68&&b.max.z>.7)
      move('lid','shell',0,b=>b.max.y>1.15)
      move('lid','shell',2,b=>b.min.x<1.92)
      for(const k of [3,10,14])move('lid','backlight',k,b=>b.min.x<2)
      hatchLights(groups,(x,y,z)=>x>2.22&&Math.abs(z)<.602&&y>.64)
    }
    if(id==='is500'){
      const [{is500Front},{is500Rear},{is500Badges}]=await Promise.all([
        import('./is500Front.js'),import('./is500Rear.js'),import('./is500Badges.js')
      ])
      is500Badges(groups,materials)
      is500Front(groups,materials)
      is500Rear(groups,materials)
    }
    if(id==='ls500h'){
      move('backlight','sunroof',12,()=>true)
      move('lid','backlight',4,b=>b.min.x<2.4)
      move('lid','shell',1,b=>b.max.y>1.15)
      move('lid','tailL',2,b=>b.min.z>.55)
      move('lid','tailR',2,b=>b.max.z<-.55)
      hatchLights(groups,(x,y,z)=>x>2.55&&y>.75&&Math.abs(z)<.576)
    }
    if(id==='nx350h'){
      move('hood','nose',3,b=>b.min.y<.5)
      move('lid','bumper',3,b=>b.min.y<.68)
      for(const side of ['L','R']){
        // The grille and side inlets were batched with the headlight lenses.
        moveIslands(groups.get('head'+side),groups.get('nose'),null,
          b=>b.min.y<.72||Math.max(b.max.z,-b.min.z)<.38)
        move('front'+side,'shell',9,b=>b.max.x>.6&&b.max.y<.34)
        const tail='tail'+side
        move('lid','shell',3,b=>side==='L'?b.min.z>.595:b.max.z<-.595)
        move('lid',tail,14,b=>side==='L'?b.min.z>.595:b.max.z<-.595)
        // The bumper vents, reflectors and cargo trim stay on the car.
        moveIslands(groups.get(tail),groups.get('bumper'),null,b=>b.min.y<.65)
        moveIslands(groups.get(tail),groups.get('shell'),null,b=>b.min.y<.95)
        transfer(groups.get('lid'),groups.get(tail),(x,y,z)=>y<1.14&&(side==='L'?z>0:z<0),materials.get(17))
      }
      const rear=materials.get(16).clone()
      rear.emissive.setHex(0x990410)
      rear.color.setHex(0x990410)
      for(const side of ['L','R'])for(const m of groups.get('tail'+side).children){
        if(m.material===materials.get(16))m.material=rear
      }
      hatchLights(groups,null,null,b=>Math.max(b.max.z,-b.min.z)<.612)
    }
    if(id==='civictyper'){
      for(const side of ['L','R']){
        move('front'+side,'shell',3,b=>b.max.x>.6&&b.max.y<.31)
        move('front'+side,'shell',24,b=>b.max.x>.6)
      }
      // The rear light bar travels with the hatch. Outer crescents stay on the quarters.
      hatchLights(groups,null,null,b=>b.min.x>1.92&&b.min.y>.8)
    }
    if(id==='fk8'){
      move('lid','bumper',17,b=>b.min.y<.5)
      const clear=materials.get(13),red=clear.clone()
      clear.color.setHex(0x304157)
      clear.opacity=.34
      red.color.setHex(0xb20718)
      red.opacity=.74
      materials.get(0).color.setHex(0xa30d1b)
      for(const side of ['L','R']){
        for(const row of ['front','rear'])move(row+side,'shell',7,b=>b.max.y<.41)
        for(const mesh of groups.get('tail'+side).children){
          if(mesh.material===clear)mesh.material=red
        }
      }
    }
    if(id==='everest'){
      move('hood','nose',4,b=>b.min.y<.94)
      move('lid','bumper',4,b=>b.min.y<.67)
      for(const side of ['L','R']){
        move('front'+side,'shell',0,b=>b.max.y<.48)
        move('front'+side,'shell',4,b=>b.max.y<.51&&b.max.x>.6)
      }
      hatchLights(groups,(x,y,z)=>y>.9&&Math.abs(z)<.68)
    }
    if(id==='raptor'){
      move('hood','nose',19,b=>b.min.y<1)
      for(const side of ['L','R']){
        for(const row of ['front','rear'])move(row+side,'shell',36,b=>b.max.y<.55)
      }
    }
    if(id==='zr1'){
      const {fitZr1Hood}=await import('./zr1Hood.js')
      fitZr1Hood(groups,materials)
      for(const side of ['L','R']){
        const left=side==='L'
        move('shell','panefront'+side,5,b=>b.min.x>-.3&&(left?b.min.z>.55:b.max.z<-.55))
        move('backlight','quarter'+side,5,b=>left?b.min.z>0:b.max.z<0)
      }
      // Keep the chassis-mounted ZTK wing, its uprights and tail fascia fixed.
      move('lid','backlight',5,b=>b.max.y>1)
      for(const k of [0,1,2,4,5,9,12]){
        move('lid','bumper',k,b=>b.min.y<.915||b.min.x>1.85||k===4)
      }
    }
    if(id==='captiva'){
      move('backlight','sunroof',32,()=>true)
      move('hood','nose',7,b=>b.min.y<.7)
      move('lid','bumper',7,b=>b.min.y<.7)
      for(const side of ['L','R'])move('front'+side,'shell',2,b=>b.max.y<.29)
      materials.get(41).opacity=.82
      hatchLights(groups,(x,y,z)=>y>1&&x>1.84&&Math.abs(z)<.785)
    }
    if(id==='m2'){
      // The broad black underside belongs to the G87 bonnet. Keep its
      // connected liner on the hinge instead of masking the S58 at rest.
      moveIslands(groups.get('shell'),groups.get('hood'),null,({min:a,max:b})=>
        a.x> -1.81&&b.x< -1.07&&a.y>.75&&b.y<.92&&a.z<-.6&&b.z>.6)
      move('lid','shell',2,b=>b.min.x<1.6)
      move('lid','shell',18,b=>b.min.x<1.65||b.min.z>.52||b.max.z<-.52)
      for(const side of ['L','R']){
        move('hood','fender'+side,18,b=>side==='L'?b.min.z>.48:b.max.z<-.48)
      }
    }
    if(id==='rs7r'){
      move('lid','shell',23,b=>b.min.z>.43||b.max.z<-.43)
      move('lid','shell',3,b=>b.max.y<.74)
      move('lid','backlight',17,b=>b.max.y>1.1)
      for(const side of ['L','R']){
        move('front'+side,'shell',12,b=>b.max.y<.23&&b.max.x>.6)
        move('hood','fender'+side,23,b=>side==='L'?b.min.z>.37:b.max.z<-.37)
      }
      hatchLights(groups,null,null,b=>b.min.x>2.34&&b.min.y>.74&&b.max.z<.6&&b.min.z>-.6)
    }
    if(id==='gt3rs'){
      // The donor's hidden bumper return cuts through the rear drive belt.
      // Shorten the return inboard of the tail skin, keeping its end seams.
      for(const {geometry} of groups.get('bumper').children){
        const p=geometry.attributes.position
        for(let i=0;i<p.count;i++){
          const x=p.getX(i),y=p.getY(i)
          if(x>1.934&&x<2.018&&y>.22&&y<.433&&Math.abs(p.getZ(i))<.445){
            p.setX(i,2.018-(2.018-x)*.24)
          }
        }
        geometry.computeBoundingBox()
        geometry.computeBoundingSphere()
      }
      for(const side of ['L','R']){
        move('hood','fender'+side,13,b=>side==='L'?b.min.z>0:b.max.z<0)
      }
      move('shell','hood',8,b=>b.max.x<0)
      move('bumper','lid',10,b=>b.min.y>1.07)
      materials.get(15).opacity=.76
    }
    if(id==='u9'){
      // Keep each half of the continuous lens with its own lamp when separated.
      transfer(groups.get('tailR'),groups.get('tailL'),(x,y,z)=>z>0)
      transfer(groups.get('tailL'),groups.get('tailR'),(x,y,z)=>z<0)
      names.lid=['Rear clamshell',[.85,.96,0]]
      names.wing=['Carbon rear wing and pylons',[1.13,1.36,0]]
      names.diffuser=['Rear diffuser',[1.65,-.24,0]]
      names.seatL=['Driver carbon bucket seat',[.12,.48,.53],'cab']
      names.seatR=['Passenger carbon bucket seat',[.12,.48,-.53],'cab']
      names.cabin=['Cabin floor and bulkhead',[0,-.42,0],'cab']
      names.steering=['Steering wheel and controls',[-.36,.63,.47],'cab']
      names.dash=['Cockpit dashboard and console',[-.53,.55,0],'cab']
    }
    if(id==='amggt3'){
      const {amgPanels}=await import('./amggt3Panels.js')
      names.wing=['Rear wing and uprights',[1.1,1.37,0]]
      names.diffuser=['Rear diffuser',[1.3,-.24,0]]
      move('lid','wing',25,b=>b.min.y>1)
      move('bumper','wing',25,b=>b.min.y>1)
      move('bumper','wing',32,b=>b.min.y>1)
      move('lid','shell',25,b=>b.min.x<1.4)
      move('lid','shell',17,()=>true)
      move('lid','shell',32,b=>b.min.x<1.75)
      for(const side of ['L','R']){
        move('hood','fender'+side,25,b=>side==='L'?b.min.z>.57:b.max.z<-.57)
        const head='head'+side
        // Keep intake ducts, hood backing and splitter out of the lighting view.
        move(head,'hood',8,b=>b.min.y>.57&&b.max.x<-.5)
        for(const k of [8,16])move(head,'nose',k,()=>true)
        const lamp='tail'+side
        move(lamp,'diffuser',8,b=>b.max.y<.36)
        move(lamp,'wing',16,b=>b.max.y>1)
        // Pylon hardware was batched into the tail lamps, including
        // the small bolts just below the top of the uprights.
        move(lamp,'lid',16,b=>b.min.x>1.76&&b.min.y>.68&&b.max.y>.82&&b.max.z<.56&&b.min.z>-.56)
        move(lamp,'bumper',16,b=>b.min.y<.63)
        move(lamp,'shell',32,()=>true)
      }
      // The imported pylons extend into the chassis. Separate their feet
      // below the deck so the lid and upper wing travel together.
      splitPanel(groups.get('wing'),groups.get('shell'),materials.get(16),(x,y)=>.795-y)
      move('shell','hood',8,b=>b.min.y>.57&&b.max.x<0)
      amgPanels(groups,textures)
      const lens=materials.get(24).clone()
      lens.color.setHex(0x9c0510)
      lens.opacity=.69
      for(const side of ['L','R'])for(const mesh of groups.get('tail'+side).children){
        if(mesh.material===materials.get(24))mesh.material=lens
      }
    }
    if(id==='seal'){
      for(const k of [1,6,11,16])move('lid','backlight',k,b=>b.max.x<2.05)
      for(const side of ['L','R'])move('lid','tail'+side,1,b=>side==='L'?b.min.z>.61:b.max.z<-.61)
      hatchLights(groups,null,null,b=>b.min.y>.84&&b.max.z<.63&&b.min.z>-.63)
    }
    fitDoors(id,groups,materials)
    fitLids(id,groups,materials)
    if(id==='civictyper'||id==='fk8'){
      const {clearTypeRBay}=await import('../directory/hondaTypeR.js')
      clearTypeRBay(id,groups,moveIslands)
    }
    fitLights(id,groups,names,materials,finishes)
    fitDoorCards(id,groups)
    fitSensorMount(id,groups.get('windshield'))
    if(groups.has('hatchTrim')){
      names.lid[0]='Liftgate'
      names.bumper[0]='Rear bumper fascia'
      const trim=groups.get('hatchTrim')
      for(const mesh of trim.children)mesh.userData.door='hatch'
      groups.get('bumper').add(...trim.children)
      groups.delete('hatchTrim')
    }
    for(const key of groups.keys())if(!names[key])throw Error('Unknown assembly '+key)
    return {dispose,includesCabin:[...groups.keys()].some(key=>names[key][2]==='cab'),install(part,parts){
      wheelhouses(id,part)
      if(id==='seal')sealRoof(part)
      details?.bz4xWheelhouses(part)
      for(const [key,group] of groups){
        const [name,offset,system='body']=names[key],target=part(name,system,offset)
        target.add(...group.children)
        // The TRD's gooseneck arms extend into the trunk ahead of the deck seam.
        if(id==='camry'&&key==='lid')target.userData.doorHinge=new T.Vector3(1.957,1.083,0)
        // The 4Runner's roll-down glass stops below the roof spoiler.
        if(id==='4runner'&&key==='lid')target.userData.doorHinge=new T.Vector3(2.204,1.788,0)
        // The Yaris roof seam sits forward of the visible rear glass.
        if(id==='gryaris'&&key==='lid')target.userData.doorHinge=new T.Vector3(1.17,1.35,0)
        // Midpoint of the two bent trunk arms at their pivots underneath the parcel shelf.
        if(id==='elantran'&&key==='lid')target.userData.doorHinge=new T.Vector3(1.764,1.098,0)
        if(source==='is350'&&key==='lid')target.userData.doorHinge=new T.Vector3(1.92,1.058,0)
        if(id==='ls500h'&&key==='lid')target.userData.doorHinge=new T.Vector3(2.155,1.094,0)
        if(id==='nx350h'&&key==='lid')target.userData.doorHinge=new T.Vector3(1.49,1.58,0)
        if(id==='fk8'&&key==='lid')target.userData.doorHinge=new T.Vector3(1.216,1.353,0)
        if(id==='everest'&&key==='lid')target.userData.doorHinge=new T.Vector3(1.998,1.638,0)
        if(id==='zr1'&&key==='lid')target.userData.doorHinge=new T.Vector3(0.91,1.197,0)
        if(id==='m2'&&key==='lid')target.userData.doorHinge=new T.Vector3(1.673,1.078,0)
        if(id==='rs7r'&&key==='lid')target.userData.doorHinge=new T.Vector3(1.255,1.322,0)
        if(id==='gt3rs'&&key==='lid')target.userData.doorHinge=new T.Vector3(1.569,1.004,0)
        if(id==='amggt3'&&key==='wing')target.userData.door='hatch'
        if(id==='amggt3'&&key==='lid')target.userData.doorHinge=new T.Vector3(1.771,0.91,0)
        if(id==='seal'&&key==='lid')target.userData.doorHinge=new T.Vector3(1.941,1.106,0)
        if(key==='lid'&&group.userData.doorHinge)target.userData.doorHinge=group.userData.doorHinge
        if(/^(front|rear)[LR]$/.test(key)){
          const x=key.startsWith('rear')?division:first
          target.userData.doorHinge=new T.Vector3(x,0,(key.endsWith('L')?1:-1)*(width/2-.08))
        }
      }
      if(id==='amggt3'&&parts){
        const shell=parts.find(p=>p.name===names.shell[0]).group
        for(const [side,sign] of [['Left',1],['Right',-1]]){
          const pipe=parts.find(p=>p.name===side+' side silencer and tailpipe')
          if(pipe)moveIslands(shell,pipe.group,materials.get(16),b=>
            b.max.y<.28&&b.min.x>-.3&&b.max.x<.32&&Math.min(sign*b.min.z,sign*b.max.z)>.83)
        }
      }
      if(id==='captiva'&&parts)fitCaptivaCabin(parts)
      if(parts)fitFleetCabin(id,parts)
    }}
  }catch(error){dispose();throw error}
}
