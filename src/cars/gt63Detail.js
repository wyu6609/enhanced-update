import {BufferGeometry,Float32BufferAttribute,Group,MeshStandardMaterial} from 'three'
import {Casting,Y} from './castings.js'
import {gt63Badges} from './gt63Badges.js'
import {gt63Cabin} from './gt63Cabin.js'
import {gt63Tunnel} from './gt63Tunnel.js'

export function fitGT63(groups){
  gt63Badges(groups)
  gt63Cabin(groups)
  gt63Tunnel(groups)
  groups.set('engineCover',engineCover())
  groups.set('engineBay',baySurround())
}

// The X290 cover sits on the engine. Keep its own inspection pivot so
// opening the hood leaves it in place and exposing the valvetrain lifts it.
const graphite=0x272c32,black=0x101419,alloy=0xabb1b8,bright=0xe1e5e9

// Sweep a radiused rectangular duct along the measured space between
// the M177 plumbing and the inner hood skin. Cross sections in metres:
// [longitudinal position, top, centre across car, half width, depth].
function duct(c,color,sections){
  const points=[],faces=[],caps=[]
  for(const [x,y,z,w,d] of sections){
    const r=Math.min(.017,w*.29,d*.32)
    const edge=[[r,0],[.33*r,.23*r],[0,r],[0,d-r],[.33*r,d-.23*r],[r,d]]
    const ring=[...edge.map(([a,b])=>[w-a,b]),...edge.reverse().map(([a,b])=>[a-w,b])]
    const base=points.length/3,n=ring.length
    for(const [u,v] of ring)points.push(x,y-v,z+u)
    if(base)for(let i=0;i<n;i++){
      const a=base+i,b=base+(i+1)%n
      faces.push(a-n,b-n,a,a,b-n,b)
    }
    if(!base||base+n===sections.length*n){
      // Give the end caps separate normals to keep their shut lines sharp.
      const start=sections.length*n+caps.length/3
      for(const [u,v] of ring)caps.push(x,y-v,z+u)
      for(let i=1;i<n-1;i++){
        if(base)faces.push(start,start+i,start+i+1)
        else faces.push(start,start+i+1,start+i)
      }
    }
  }
  const shape=new BufferGeometry()
  shape.setAttribute('position',new Float32BufferAttribute([...points,...caps],3))
  shape.setIndex(faces)
  shape.computeVertexNormals()
  c.put(shape,color)
}

function engineCover(){
  const c=new Casting()
  for(const s of [-1,1]){
    // Shallow bellows rise from the tie bar into the twin filter housings.
    duct(c,black,[[-2.087,.707,s*.259,.105,.038],[-1.974,.733,s*.248,.105,.065],
      [-1.847,.762,s*.239,.099,.071],[-1.748,.792,s*.232,.095,.068]])
    for(let i=0;i<8;i++){
      const x=-1.965+.024*i,h=.741+.0059*i,z=s*(.248-.0017*i)
      duct(c,graphite,[[x,h,z,.106-.001*i,.065],[x+.012,h+.003,z,.106-.001*i,.065]])
    }
    duct(c,graphite,[[-1.77,.794,s*.235,.099,.087],[-1.697,.808,s*.231,.11,.098],
      [-1.56,.823,s*.233,.105,.103],[-1.5,.823,s*.236,.101,.101],
      [-1.27,.823,s*.226,.105,.102],[-1.178,.804,s*.21,.098,.083],
      [-1.135,.763,s*.188,.069,.053]])
    for(const x of [-1.518,-1.275])c.disk(black,[x,.709,s*.234],Y,.022,.042)
    for(let j=0;j<10;j++)c.bar(0x41464d,[-1.754,.797,s*(.158+.016*j)],
      [-1.702,.808,s*(.158+.016*j)],.005,.005)
    for(const z of [.151,.311])c.disk(alloy,[-1.702,.81,s*z],Y,.005,.008,6)

    // Tapered runners leave the turbo crossover visible in the centre.
    duct(c,alloy,[[-1.517,.85,s*.131,.013,.023],[-1.42,.862,s*.111,.014,.032],
      [-1.375,.864,s*.108,.017,.041],[-1.215,.831,s*.102,.018,.031]])
  }
  duct(c,0x838994,[[-1.388,.864,0,.107,.035],[-1.303,.856,0,.115,.038],
    [-1.215,.831,0,.109,.045],[-1.173,.801,0,.091,.042]])
  for(const s of [-1,1])c.rod(alloy,[-1.37,.864,s*.04],[-1.237,.841,s*.018],.002,.009,6)
  duct(c,0x20252b,[[-1.853,.769,0,.139,.052],[-1.779,.806,0,.141,.076],
    [-1.733,.818,0,.111,.058],[-1.651,.845,0,.111,.023],[-1.589,.85,0,.146,.019],
    [-1.511,.85,0,.145,.019]])
  coverTrim(c)
  const root=new Group()
  c.bake(root,new MeshStandardMaterial({vertexColors:true,roughness:.43,metalness:.36}))
  return root
}

function coverTrim(c){
  // Ribbed aluminium inset with perimeter fasteners opposite the filler.
  c.box(black,[-1.4,.823,-.233],[.185,.005,.137],.002)
  c.box(0x89929d,[-1.4,.826,-.233],[.177,.005,.129],.002)
  for(let j=0;j<10;j++)c.box(alloy,[-1.4,.83,-.287+j*.012],[.16,.004,.005])
  for(const x of [-1.46,-1.34])for(const z of [-.274,-.19]){
    c.disk(bright,[x,.832,z],Y,.006,.004)
    c.disk(graphite,[x,.834,z],Y,.003,.002,6)
  }
  c.disk(black,[-1.54,.824,.219],Y,.046,.005,24)
  c.disk(0x373d43,[-1.54,.828,.219],Y,.035,.008,24)
  c.box(black,[-1.54,.835,.219],[.018,.01,.065],.004)

  // Builder plate with a crest and engraving lines, no invented signature.
  c.box(black,[-1.397,.825,.236],[.093,.007,.076],.003)
  c.box(bright,[-1.397,.83,.236],[.086,.004,.069],.001)
  c.disk(graphite,[-1.379,.833,.236],Y,.014,.002,18)
  c.disk(alloy,[-1.379,.834,.236],Y,.011,.002,18)
  for(let i=0;i<3;i++)c.box(graphite,[-1.403-i*.009,.8325,.236],[.002,.001,.041-i*.006])

  // Ring and three tapered arms on the sloping front spine.
  const top=x=>.846+(x+1.651)*.083
  const at=(x,z)=>[x,top(x),z]
  const p=a=>at(-1.62+.038*Math.cos(a),.038*Math.sin(a))
  c.path(bright,Array.from({length:25},(_,i)=>p(i*Math.PI/12)),.002,24,5)
  for(let i=0;i<3;i++)c.rod(bright,at(-1.62,0),p(i*Math.PI*2/3),.005,.001,5)

  // Raised lettering is batched with the shroud, including the speed lines.
  const stroke=(z,x,u,v,w=.005)=>c.bar(bright,[-1.562+x*.001,.851,z*.001],
    [-1.562+v*.001,.851,u*.001],w,.002)
  for(let i=0;i<5;i++)stroke(-99+i*11,0,-83+i*11,22,.009-.001*i)
  for(const [z,x,u,v] of [
    [-44,0,-28,22],[-28,22,-2,22],[-2,22,-2,0],[-37,8,-2,8],
    [8,0,8,22],[8,22,28,8],[28,8,48,22],[48,22,48,0],
    [99,22,58,22],[58,22,58,0],[58,0,99,0],[99,0,99,10],[99,10,79,10]
  ])stroke(z,x,u,v)
}

// Fixed side shelves support the body ends of the two telescoping stays.
// The cowl heat shield arches over the transmission and leaves the brake
// reservoir and the upper damper mounts accessible from above.
function baySurround(){
  const c=new Casting()
  for(const s of [-1,1]){
    duct(c,graphite,[[-1.85,.714,s*.546,.073,.026],[-1.738,.735,s*.578,.064,.031],
      [-1.578,.748,s*.581,.068,.036],[-1.453,.754,s*.572,.079,.038],
      [-1.24,.761,s*.563,.086,.054],[-1.082,.795,s*.548,.098,.087],
      [-.975,.808,s*.54,.101,.092]])
    c.lathe(0x343a42,[-1.443,.745,s*.613],Y,[
      [.101,0],[.098,.012],[.082,.035],[.079,.039],[.068,.039],[.066,.013]
    ],24)
    for(const x of [-1.723,-1.31,-1.055]){
      c.disk(black,[x,x< -1.5?.736:x< -1.15?.76:.798,s*.589],Y,.012,.01)
      c.disk(0x80898f,[x,x< -1.5?.742:x< -1.15?.766:.804,s*.589],Y,.006,.005,6)
    }
    c.box(black,[-1.154,.803,s*.541],[.072,.063,.072],.008)
    c.box(0x454b53,[-1.154,.835,s*.554],[.046,.061,.008],.003)
    c.disk(alloy,[-1.154,.854,s*.561],[0,0,1],.009,.01,8)
  }
  duct(c,0x272a30,[[-1.141,.736,0,.251,.146],[-1.104,.813,0,.273,.204],
    [-1.035,.863,0,.282,.25],[-.903,.88,0,.286,.28]])
  duct(c,0x777e85,[[-1.147,.746,0,.228,.018],[-1.113,.818,0,.248,.018],
    [-1.046,.87,0,.253,.023],[-.998,.877,0,.245,.023]])
  for(let j=-7;j<=7;j++){
    const z=j*.031
    c.bar(0x92979b,[-1.113,.818,z],[-1.049,.868,z],.006,.006)
  }
  for(const z of [-.203,0,.203]){
    c.disk(black,[-1.04,.873,z],Y,.016,.008)
    c.disk(alloy,[-1.04,.879,z],Y,.008,.005,6)
  }
  const root=new Group()
  c.bake(root,new MeshStandardMaterial({vertexColors:true,roughness:.57,metalness:.28}))
  return root
}
