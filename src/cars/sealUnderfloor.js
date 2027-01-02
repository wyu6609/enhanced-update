import {DoubleSide,MeshStandardMaterial} from 'three'
import {Casting,Y} from './castings.js'
import {skin} from './sealSurface.js'

// Section lines in the Seal's local metres. The lips follow the imported
// splitter, rear apron and wheel liners. Concealed shapes are illustrative.
const graphite=0x2a3037,composite=0x363e47,rubber=0x151a20,steel=0x88939c
const sides=[-1,1]

function fixing(c,x,y,z,low){
  c.disk(rubber,[x,y-.001,z],Y,.014,.004,low?6:12)
  if(!low)c.disk(steel,[x,y-.004,z],Y,.007,.003,6)
}

function shield(c,front,low){
  const dir=front?-1:1
  // The middle section tucks inside the tyre envelope. The outer flange
  // widens again past the wheel to meet the lower corner of the bumper.
  // [station, half width, underside, turned edge, sweep of outer corners]
  const sections=front?[
    [1.145,.672,.148,.17,0],[1.19,.653,.152,.18,0],[1.48,.641,.16,.19,0],
    [1.748,.645,.16,.19,0],[1.838,.687,.16,.206,0],[1.866,.86,.16,.198,0],
    [2.015,.862,.16,.19,.12],[2.169,.861,.173,.192,0]
  ]:[
    [1.145,.672,.153,.17,0],[1.19,.653,.155,.18,0],[1.48,.642,.161,.19,0],
    [1.748,.645,.165,.194,0],[1.84,.687,.176,.214,0],[1.884,.861,.183,.248,0],
    [2.084,.855,.213,.254,.159],[2.29,.839,.266,.258,.309],[2.364,.83,.296,.263,0]
  ]
  // Match the step at the front air curtains and the tighter bends where the
  // diffuser rolls up behind the rear wheels. Sample across each half apron.
  const lip=front?
    [2.169,2.168,2.163,2.157,2.151,2.144,2.136,2.126,2.114,2.1,2.089,2.164,2.155,2.112,2.051,1.994,1.912]:
    [2.364,2.364,2.361,2.357,2.351,2.344,2.336,2.327,2.319,2.306,2.291,2.27,2.251,2.228,2.194,2.131,2.014]
  const rows=sections.map(([x,w,y,edge,sweep],j)=>{
    const row=[]
    for(let i=-16;i<=16;i++){
      const t=i/16,u=Math.abs(t)
      const bend=front?u**2:u**2*(.58+.42*u**4)
      const station=j===sections.length-1?lip[Math.abs(i)]:x-sweep*bend
      row.push([dir*station,y+(edge-y)*u**6,w*t])
    }
    return row
  })
  skin(c,composite,rows)
  skin(c,graphite,rows.at(-1).map(([x,y,z])=>[[x,y,z],[x-dir*.005,y+.022,z]]))
  for(const s of sides){
    const rim=rows.map(r=>s<0?r[0]:r.at(-1))
    skin(c,graphite,rim.map(([x,y,z])=>[[x,y,z],[x,y+.027,z-s*.012],[x,y+.029,z-s*.041]]))
    c.path(rubber,rim,.004,rim.length*3,5)
    for(const [x,,y] of sections.slice(1,5))fixing(c,dir*x,y+.001,s*.413,low)
    // Pressed longitudinal channels, fading into the crossmember ends.
    for(const z of [.202,.347,.523]){
      skin(c,graphite,sections.slice(1,5).map(([x,w,y,h],i)=>{
        const depth=i===0||i===3?0:.009
        const at=(u,d)=>[dir*x,y+(h-y)*(u/w)**6+d,s*u]
        return [at(z-.029,.001),at(z-.015,-depth),at(z+.015,-depth),at(z+.029,.001)]
      }))
    }
  }
  if(front){
    // Flush service hatch below the front reduction drive.
    c.box(rubber,[-1.597,.157,0],[.358,.008,.285],.004)
    c.box(graphite,[-1.597,.154,0],[.332,.009,.259],.004)
    for(const s of sides)for(const t of sides)fixing(c,-1.597+s*.14,.152,t*.105,low)
  }else{
    // Run the shallow diffuser strakes up into the upswept rear valance.
    for(const s of sides)for(const z of [.168,.359,.566]){
      skin(c,graphite,rows.slice(4).map((row,i)=>{
        const j=row.findIndex(p=>p[2]>=z),[x,y,v]=row[j-1],[nx,ny,nv]=row[j]
        const t=(z-v)/(nv-v),a=x+t*(nx-x),b=y+t*(ny-y)
        const d=[.002,.013,.034,.037,.006][i]
        return [[a,b+.003,s*(z-.012)],[a,b-d,s*(z-.003)],[a,b-d,s*(z+.003)],[a,b+.003,s*(z+.012)]]
      }))
    }
  }
}

function rocker(c,s,low){
  const stations=[[-1.105,.765],[-1.055,.846],[-.943,.867],[.88,.867],[1.04,.854],[1.105,.765]]
  skin(c,graphite,stations.map(([x,w])=>[
    [x,.176,s*.732],[x,.153,s*.735],[x,.153,s*(.735+(w-.735)*.51)],
    [x,.182,s*w],[x,.217,s*w],[x,.24,s*(w-.024)]
  ]))
  for(const x of [-.918,-.502,0,.502,.918])fixing(c,x,.153,s*.778,low)
  for(const x of [-.854,.854])c.box(rubber,[x,.159,s*.811],[.094,.018,.044],.004)
}

// Recess just the flat bottom skin of the existing pack so that the pressed
// beads and perimeter fasteners sit inside its original ground clearance.
function trayDetail(tray,clearance,low){
  const c=new Casting(),base=tray.geometry,p=base.attributes.position
  for(let i=0;i<p.count;i++)if(Math.abs(p.getY(i)-clearance)<1e-5)p.setY(i,clearance+.006)
  c.parts.push(base)
  for(const s of sides){
    for(const z of [.107,.312,.517,.688]){
      c.box(0x495765,[0,clearance+.004,s*z],[2.165,.008,.035],.004)
    }
    for(let i=-6;i<=6;i++)fixing(c,i*2.29*.076,clearance+.006,s*.64,low)
    c.box(0x394653,[s*1.122,clearance+.004,0],[.031,.008,1.459],.004)
  }
  tray.geometry=c.merge()
  base.dispose()
}

export function fitSealUnderfloor(parts,profile,part,{clearance}){
  const low=profile?.low||profile?.tier==='Low'
  const tray=parts.find(p=>p.name==='Blade battery structural tray and sill mounts')
  trayDetail(tray.group.children[0],clearance,low)
  const finish=new MeshStandardMaterial({vertexColors:true,roughness:.65,metalness:.14,side:DoubleSide})
  for(const s of sides){
    const end=s<0?'Front':'Rear',side=s<0?'Passenger':'Driver'
    const cover=new Casting(),sill=new Casting()
    shield(cover,s<0,low)
    rocker(sill,s,low)
    cover.bake(part(end+' underbody splash shield','body',[s*.61,-1.13,0]),finish)
    sill.bake(part(side+' lower sill fairing','body',[0,-.47,s*.77]),finish)
  }
}
