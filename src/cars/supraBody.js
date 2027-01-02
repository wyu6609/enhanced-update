import {panelValues} from '../model/panelValues.js'
import {refinePaint} from '../model/panelNormals.js'
import * as T from 'three'
import {importedLiner} from './cockpitLiners.js'
import {moveIslands} from './fleetFit.js'

// Each assembly uses vehicle-space coordinates. The door, mirror, card
// and glass share a hinge in the tour but separate independently in Explode.
const offsets={
  'Body shell and bumpers':[0,1.45,0],
  'Windshield and quarter glass':[-.13,2.14,0],
  'Clamshell hood':[-1.04,2.05,0],
  'Liftback and rear glass':[1.35,1.82,0],
  'Dashboard and instruments':[-.28,.68,0],
  'Steering wheel and controls':[-.04,.64,.52],
  'Center console and selector':[0,.57,0],
  'Cabin lining and luggage compartment':[0,.26,0],
  'Seat belt':[.21,.69,1.02],
  'sport seat':[.18,.77,.49],
  'headlight':[-.73,1.06,.53],
  'tail light':[.81,1.12,.54],
  'door':[.01,1.14,1.36],
  'door card':[.01,1.14,1.06],
  'mirror':[-.32,1.35,1.81],
  'frameless glass':[.01,1.73,1.36],
}

function finish(mat,map,normal,metal){
  const solid=(color,roughness=.47,metalness=.13)=>new T.MeshStandardMaterial({
    color,roughness,metalness,side:T.DoubleSide})
  function glass(color,opacity){
    const m=solid(color,.115,.17)
    return Object.assign(m,{transparent:true,opacity,depthWrite:false,forceSinglePass:true})
  }
  if(mat===0)return glass(0x172737,.57)
  if(mat===2)return glass(0xa50912,.78)
  if(mat===3)return solid(0xf68d22,.25)
  if(mat===4)return glass(0x73849a,.14)
  if(mat===5){
    const m=solid(0xc81522,.225,.35)
    m.name='Metallic pearl'
    m.userData.bodyPaint=true
    return m
  }
  if(mat===9){
    const m=solid(0x851e26,.58,0)
    m.name='Sport leather'
    return m
  }
  if(mat===21)return solid(0x15171a,.203,.4)
  if(!map)return solid(mat===1?0x25292e:0x171a1d)
  const optics=mat===6||mat===10
  const m=solid(0xffffff,optics?.28:.66,optics?.42:.04)
  if(mat===10){
    m.normalMap=normal
    m.roughnessMap=m.metalnessMap=metal
    m.roughness=.85
    m.metalness=.92
    m.addEventListener('dispose',()=>{normal.dispose();metal.dispose()})
  }
  if(![6,7,23].includes(mat))m.alphaTest=.38
  m.map=map
  m.addEventListener('dispose',()=>map.dispose())
  return m
}

// The supplied LCD is a dark, unlit quad. Fit a lit sport display just
// inside its bezel, using the inclination measured from the source panel.
function sportDisplay(panel){
  const canvas=document.createElement('canvas')
  canvas.width=600
  canvas.height=240
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#11151e'
  ctx.fillRect(0,0,600,240)
  ctx.fillStyle='#eeeeee'
  ctx.font='bold 21px sans-serif'
  ctx.fillText('SUPRA',16,30)
  ctx.fillStyle='#cc1b32'
  ctx.fillRect(16,39,568,3)
  ctx.textAlign='center'
  for(const [x,unit] of [[150,'hp'],[450,'lb-ft']]){
    for(let i=0;i<=30;i++){
      const a=Math.PI*(1+i/30)
      ctx.beginPath()
      ctx.arc(x,179,107,a,a+.073)
      ctx.lineWidth=i%5?7:14
      ctx.strokeStyle=i>23?'#f32846':'#b9c7db'
      ctx.stroke()
    }
    ctx.fillStyle='#fff'
    ctx.font='bold 58px sans-serif'
    ctx.fillText('0',x,167)
    ctx.font='24px sans-serif'
    ctx.fillText(unit,x,208)
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  const m=new T.MeshBasicMaterial({map,toneMapped:false})
  m.addEventListener('dispose',()=>map.dispose())
  const mesh=new T.Mesh(new T.PlaneGeometry(.223,.089),m)
  mesh.position.set(-.1905,.897,0)
  mesh.rotation.set(-.258,Math.PI/2,0,'YXZ')
  panel.add(mesh)
}

export async function supraBody({part}){
  const res=typeof document==='undefined'
    ? new Response(process.getBuiltinModule('fs').readFileSync('public/supra/body.bin'))
    : await fetch('./supra/body.bin')
  if(!res.ok)throw Error('Unable to load the GR Supra body ('+res.status+')')
  const buffer=await res.arrayBuffer(),size=new DataView(buffer).getUint32(0,true)
  const {meshes,images,normal,metal}=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,size)))
  const start=4+Math.ceil(size/4)*4
  const read=(Type,[offset,count])=>new Type(buffer,start+offset,count)
  const textures={},loader=new T.TextureLoader()
  if(typeof document!=='undefined')await Promise.all(Object.entries(images).map(async ([i,{data,mime}])=>{
    const url=URL.createObjectURL(new Blob([read(Uint8Array,data)],{type:mime}))
    try{
      const t=await loader.loadAsync(url)
      if(Number(i)!==normal&&Number(i)!==metal)t.colorSpace=T.SRGBColorSpace
      t.flipY=false
      t.wrapS=t.wrapT=T.RepeatWrapping
      textures[i]=t
    }finally{URL.revokeObjectURL(url)}
  }))
  const groups={},materials={}
  for(const {name,mat,map,pos,nor,uv,index} of meshes){
    if(!groups[name]){
      const key=name.replace(/^(Left|Right) /,'')
      const [x,y,z]=offsets[key]
      const system=/seat|dashboard|console|steering|cabin/i.test(name)?'cab':'body'
      const sign=name.startsWith('Right ')?-1:1
      const label=name==='Windshield and quarter glass'?'Windshield':name
      groups[name]=part(label,system,[x,y,sign*z])
      // The mirror base is part of the skin mesh. Place the hinge inside
      // the front seam rather than deriving its width from the mirror.
      if(key==='door')groups[name].userData.doorHinge=new T.Vector3(-.49,0,sign*.886)
    }
    const geo=new T.BufferGeometry()
    const positions=panelValues(read(Int16Array,pos))
    geo.setAttribute('position',new T.BufferAttribute(positions,3))
    geo.setAttribute('normal',new T.BufferAttribute(read(Int8Array,nor),3,true))
    if(uv)geo.setAttribute('uv',new T.BufferAttribute(read(Float32Array,uv),2))
    geo.setIndex(new T.BufferAttribute(read(Uint16Array,index),1))
    materials[mat]??=finish(mat,textures[map],textures[normal],textures[metal])
    refinePaint(geo,materials[mat])
    groups[name].add(new T.Mesh(geo,materials[mat]))
  }
  // The archive combines the windshield with both fixed quarter panes.
  // Move the disconnected side panes intact, leaving the screen on centre.
  const screen=groups['Windshield and quarter glass']
  for(const [side,s] of [['Left',1],['Right',-1]]){
    const pane=part(side+' quarter glass','body',[.49,1.68,1.21*s])
    moveIslands(screen,pane,materials[0],({min,max})=>s>0?min.z>0:max.z<0)
  }
  // The nose cover, lip and cooling inserts are separate islands in the
  // packed shell. Keep the wheel wells and underfloor on the stationary body.
  const shell=groups['Body shell and bumpers']
  const nose=name=>part(name,'body',offsets['Body shell and bumpers'])
  const bumper=nose('Front bumper')
  moveIslands(shell,bumper,null,({min,max})=>min.x< -1.6&&max.x< -1.3&&max.y<.7)
  moveIslands(bumper,nose('Front fascia emblem'),null,({min,max})=>
    min.x< -2.075&&min.y>.56&&min.z>-.08&&max.z<.08)
  moveIslands(bumper,nose('Front splitter'),materials[1],({min})=>min.y<.12)
  moveIslands(bumper,nose('Front grille'),null,({min,max})=>
    min.x> -2.12&&min.z>-.74&&max.z<.74&&min.z<.69&&max.z>-.69)
  // The centre reverse lamp has its housing in the bumper and its LEDs
  // split down the middle between the left and right tail light batches.
  const reverse=part('Rear bumper lamp','body',[1.13,.39,0])
  const plate=part('Rear plate lamp','body',[1.09,.86,0])
  moveIslands(shell,reverse,materials[1],
    ({min,max})=>min.x>2.13&&max.y<.44&&min.z>-.11&&max.z<.11)
  for(const [side,s] of [['Left',1],['Right',-1]]){
    const head=groups[side+' headlight'],tail=groups[side+' tail light']
    moveIslands(tail,reverse,null,({min,max})=>min.z>-.07&&max.z<.07)
    moveIslands(tail,plate,null,({min,max})=>min.z>-.17&&max.z<.17)
    const frontMarker=part(side+' front side reflector','body',[-.72,.84,1.09*s])
    const rearMarker=part(side+' rear side reflector','body',[.78,.81,1.09*s])
    const reflector=part(side+' rear reflector','body',[1.12,.52,.61*s])
    const outboard=({min,max})=>min.z>.86||max.z<-.86
    moveIslands(head,frontMarker,null,outboard)
    moveIslands(tail,rearMarker,null,outboard)
    moveIslands(tail,reflector,null,({max})=>max.y<.45)
  }
  importedLiner(groups['Cabin lining and luggage compartment'],'supra')
  if(typeof document!=='undefined')sportDisplay(groups['Dashboard and instruments'])
}
