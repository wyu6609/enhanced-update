import {Mesh,MeshBasicMaterial,MeshStandardMaterial,PlaneGeometry} from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {Casting,Z,rot} from './castings.js'
import {moveIslands} from './fleetFit.js'

// Rebatch moved fragments with their matching donor material so the repair
// retains UVs, normals and the original number of draw calls.
export function rebatch(group,material){
  const pieces=group.children.filter(m=>m.material===material)
  if(pieces.length<2)return
  const combined=mergeGeometries(pieces.map(m=>m.geometry))
  for(const part of pieces){
    part.geometry.dispose()
    if(part!==pieces[0])group.remove(part)
  }
  pieces[0].geometry=combined
}

// The source bucket's headrest, front cushion and switch pack are separate
// islands in three other batches. Rejoin them before the butterfly doors move.
// Bounds measured on public/u9/body.bin, in metres, in the installed pose.
function reuniteSeat(seat,door,dash,floor,s){
  for(const mesh of [...seat.children]){
    if(mesh.material.userData.bodyPaint)continue
    for(const source of [door,dash,floor]){
      moveIslands(source,seat,mesh.material,({min,max})=>{
        const inner=s>0?min.z:-max.z,outer=s>0?max.z:-min.z
        if(inner<.09||outer>.635||min.x<-.363||max.x>.46||min.y<.219)return false
        // Leave the upper belt anchor and the B-pillar garnish on the shell.
        return max.y<.97||(outer<.50&&min.y>1.01&&max.y<1.18)
      })
    }
    rebatch(seat,mesh.material)
  }
}

function reuniteConsole(dash,shell,floor,passenger){
  // The passenger display's arch was in the exterior. The console cap and
  // side strips spanned the floor and seat, leaving gaps when isolated.
  const materials=new Set(passenger.children.map(m=>m.material))
  for(const material of materials){
    if(!floor.children.some(m=>m.material===material))continue
    moveIslands(shell,dash,material,({min,max})=>min.x>-.73&&max.x<-.18&&
      min.z>-.62&&max.z<-.05&&min.y>.54&&max.y<.86)
    for(const source of [floor,passenger]){
      moveIslands(source,dash,material,({min,max})=>min.x>-.18&&max.x<.63&&
        min.z>-.11&&max.z<.11&&min.y>.52&&max.y<.64)
    }
    // The fixed A-pillar linings and footwell seams touch the dashboard
    // at UV boundaries. Keep the original split there when isolating it.
    moveIslands(dash,floor,material,({min,max})=>
      (min.y>.82&&max.y>.92&&(min.z>.62||max.z<-.62))||
      (max.x<-.76&&min.y<.31&&min.z>-.11&&max.z<.11),{weld:false})
    rebatch(dash,material)
    rebatch(floor,material)
  }
}

const graphite=0x24262e,alloy=0xa2a7ab,amber=0xe19b56,black=0x0c0e14
const mid=-.003

function seatHardware(seat,s,material,low){
  const c=new Casting(),z=mid+s*.362
  // Cross-shaft and gearmotor between the two existing slide rails.
  c.disk(alloy,[-.157,.268,z],Z,.006,.397,8)
  c.disk(graphite,[-.157,.268,z],Z,.022,.078)
  c.disk(alloy,[-.157,.268,z-.05*s],Z,.018,.037)
  for(const side of [-1,1]){
    const guide=z+side*.197
    c.box(graphite,[-.157,.267,guide],[.055,.044,.04],.004)
    c.disk(alloy,[-.157,.268,guide+side*.022],Z,.009,.007,8)
    // Follow the two tapered seams around the shoulder and thigh inserts.
    const back=[[.146,.52],[.159,.55],[.179,.589],[.197,.621],[.236,.69],
      [.273,.755],[.289,.79],[.303,.826],[.315,.857],[.325,.89]]
    const pad=[[-.311,.483],[-.277,.480],[-.211,.460],[-.165,.446],[-.11,.428],
      [-.065,.415],[0,.403],[.052,.394],[.09,.422]]
    c.path(amber,back.map(([x,y])=>[x-.001,y,z+side*.128]),.0018,low?11:23,5)
    c.path(amber,pad.map(([x,y])=>[x,y+.001,z+side*.121]),.0017,low?10:18,5)
  }
  c.box(0xbb2431,[.056,.497,z-s*.245],[.035,.01,.021],.003)
  c.bake(seat,material).name='Seat slide drive, release and bolster piping'
}

// The launch U9 uses twin 10.25-inch displays and a 12.3-inch centre screen.
// https://carnewschina.com/2024/02/25/byds-yangwang-u9-launched-for-23600-usd-0-100-km-h-in-2-36s-with-lfp-battery/
// Diagonals are nominal. Fit the bezels to the rake of the imported dashboard.
const tilt=Math.atan2(.409,.913)
const bridge=Math.atan2(.818,.575)
const lcdWidth=.242,lcdHeight=Math.sqrt((.0254*10.25)**2-lcdWidth**2)

function instrumentFaces(dash,atlas){
  // The imported UVs read bottom-to-top on both LCDs. Reuse just their
  // artwork, in upright reading order, leaving the shared trim map intact.
  function face(width,height,rake,center,[left,top,right,bottom]){
    const g=new PlaneGeometry(width,height)
    const uv=g.attributes.uv
    for(let i=0;i<uv.count;i++){
      uv.setXY(i,(uv.getX(i)?right:left)/512,(uv.getY(i)?top:bottom)/512)
    }
    return g.rotateY(Math.PI/2).rotateZ(rake).translate(...center)
  }
  const centerWidth=.094
  const driver=face(lcdWidth,lcdHeight,tilt,[-.6623,.848,.359],[21,233,313,340])
  const control=face(centerWidth,Math.sqrt((.0254*12.3)**2-centerWidth**2),bridge,
    [-.493,.7555,mid],[13,78,65,200])
  const screens=new Mesh(mergeGeometries([driver,control]),
    new MeshBasicMaterial({map:atlas,color:atlas?0xffffff:0x152139,toneMapped:false}))
  screens.name='DiLink instrument cluster and portrait touchscreen'
  dash.add(screens)
}

function consoleHardware(dash,material,low){
  const c=new Casting(),q=rot(Z,tilt),z=mid-.362
  // Match the passenger-side screen to the driver binnacle. The stand
  // extends into the curved dashboard so the panel is supported at both ends.
  const p=(across,up,out)=>[-.664+out*Math.cos(tilt)-up*Math.sin(tilt),
    .8475+out*Math.sin(tilt)+up*Math.cos(tilt),z+across]
  c.box(graphite,[-.68,.798,z],[.048,.043,.162],.005,q)
  c.box(black,p(0,0,-.008),[.016,.109,.264],.007,q)
  c.box(0x101929,p(0,0,.0008),[.002,lcdHeight,lcdWidth],0,q)
  // Passenger media display, with a time indicator and level bars.
  c.box(0x3a5575,p(.075,.008,.002),[.0007,.056,.056],0,q)
  c.disk(0x172536,p(.075,.008,.0026),[.913,.409,0],.021,.0007,18)
  c.disk(amber,p(.075,.008,.0031),[.913,.409,0],.006,.0006)
  for(let i=0;i<29;i++){
    const height=.004+.022*(.5+.5*Math.sin(i*.61))*Math.abs(Math.cos(i*.28))
    c.box(i<17?0x90c8e7:0x415c7f,p(.03-i*.0046,.009,.002),[.0008,height,.0024],0,q)
  }
  c.box(0x536884,p(0,-.031,.002),[.0008,.0015,.208],0,q)
  c.box(amber,p(.049,-.031,.0025),[.0007,.0015,.11],0,q)
  // Machined rim of the physical selector below the bridge display.
  const a=[.575,.818,0],dial=[-.348,.663,mid]
  c.disk(alloy,dial,a,.026,.006,low?20:36)
  c.disk(black,[-.345,.667,mid],a,.023,.004,low?20:36)
  c.box(amber,[-.359,.679,mid],[.002,.006,.002],0,rot(Z,bridge))
  for(const sign of [-1,1]){
    c.path(amber,[[-.604,.832,mid+sign*.049],[-.531,.78,mid+sign*.05],
      [-.463,.732,mid+sign*.05],[-.389,.68,mid+sign*.047]],.0014,10,5)
    c.rod(alloy,[-.152,.546,mid+sign*.052],[.05,.567,mid+sign*.052],.0016,.0016,6)
  }
  // Brake, accelerator and dead pedal have different inclinations.
  for(const [x,y,lateral,angle,width,rows] of [
    [-.896,.44,.291,.24,.111,4],[-.876,.38,.172,.235,.04,8],[-.858,.398,.617,.426,.074,10]
  ]){
    const r=rot(Z,angle)
    c.box(alloy,[x,y,lateral],[.006,rows*.016,width],.002,r)
    for(let i=0;i<rows;i++){
      const d=(i-(rows-1)/2)*.016
      c.box(graphite,[x+.0036-d*Math.sin(angle),y+d*Math.cos(angle),lateral],
        [.003,.007,width-.008],0,r)
    }
  }
  c.bake(dash,material).name='Passenger display, media controls and pedal tread'
}

function wheelHardware(wheel,material){
  const c=new Casting()
  for(const sign of [-1,1]){
    const z=.359+.103*sign
    c.disk(graphite,[-.391,.825,z],Z,.009,.022)
    for(let j=-3;j<=3;j++)c.disk(alloy,[-.391,.825,z+.003*j],Z,.0095,.0013,10)
    c.path(alloy,[[-.369,.748,.359+.065*sign],[-.362,.736,.359+.05*sign],
      [-.356,.731,.359+.04*sign],[-.348,.719,.359+.035*sign],
      [-.337,.705,.359+.03*sign]],.0026,10,6)
  }
  c.bake(wheel,material).name='Steering thumb rollers and lower spoke inlays'
}

export function fitU9Cockpit(parts,profile){
  const find=name=>parts.find(p=>p.name===name)?.group
  const dash=find('Cockpit dashboard and console')
  if(!dash)return // The procedural fallback supplies its own interior.
  const floor=find('Cabin floor and bulkhead')
  const material=new MeshStandardMaterial({vertexColors:true,metalness:.34,roughness:.42})
  for(const [label,s] of [['Driver',1],['Passenger',-1]]){
    const seat=find(label+' carbon bucket seat')
    reuniteSeat(seat,find(label+' front door'),dash,floor,s)
    seatHardware(seat,s,material,profile?.low)
  }
  reuniteConsole(dash,find('Body shell and wheel arches'),floor,find('Passenger carbon bucket seat'))
  const wheel=find('Steering wheel and controls')
  instrumentFaces(dash,wheel.children.find(m=>m.material.map)?.material.map??null)
  consoleHardware(dash,material,profile?.low)
  wheelHardware(wheel,material)
}
