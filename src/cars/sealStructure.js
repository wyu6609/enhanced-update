import {DoubleSide,MeshStandardMaterial,Vector3} from 'three'
import {Casting,X,Z} from './castings.js'
import {skin} from './sealSurface.js'
import {moveIslands,splitPanel} from './fleetFit.js'

// SEAL Excellence. The donor's glass and trim share welded islands with the
// adjacent doors. Reassign complete islands first, before binding the pivots.
const sides=[['Driver',1],['Passenger',-1]]
const rubber=0x181b20,navy=0x2e3845,carpet=0x30353b,edge=0x414953,
  steel=0x838e98,black=0x0b1015
function rehang(get){
  const body=get('Body shell and wheel arches'),lid=get('Trunk lid')
  const paint=lid.children.find(m=>m.material.userData.bodyPaint).material
  // Trace the deck gap at the outboard edge of the centre light bar.
  // A cut through one continuous stamping needs shared vertices, not a
  // triangle-centre test. Leave the outer lamp shoulders on the quarters.
  splitPanel(lid,body,paint,(x,y,z)=>Math.abs(z)-(.626+Math.max(0,y-.982)*.093))
  splitPanel(lid,body,paint,x=>1.89-x)
  lid.userData.doorHinge=new Vector3(1.966,1.093,0)
  lid.userData.doorAngle=1.48
  for(const [side,s] of sides){
    const front=get(side+' front door'),rear=get(side+' rear door')
    const glass=get(side+' front door glass'),mirror=get(side+' mirror')
    const pillar=({min,max})=>min.x<-.95&&max.x<-.31&&max.y>1.27
    moveIslands(front,body,null,pillar)
    moveIslands(glass,get('Windshield'),null,pillar)
    moveIslands(rear,body,null,({min,max})=>min.x>1.14&&min.y>1.09&&max.y>1.28)
    moveIslands(get(side+' rear door glass'),get(side+' quarter glass'),null,b=>b.min.x>1.14)
    // The archive cuts the windows through the glass instead of following
    // the door seals. Put each pane's upper strip back on the moving glass.
    const roof=get('Roof panel and side frames')
    for(const [row,left,right] of [['front',-.06,.25],['rear',.38,1.08]]){
      const pane=get(side+' '+row+' door glass')
      moveIslands(roof,pane,pane.children[0].material,b=>
        b.min.x>left&&b.max.x<right&&s*b.min.z>.64&&s*b.max.z>.64)
    }
    // The outer skin continues around the wheel arch. Cut on the crease
    // that runs up to the flush handle, leaving the wheel lip on the car.
    const cut=(x,y)=>x-rearLine(y)
    splitPanel(rear,body,paint,cut)
    const shadow=rear.children.find(m=>m.material.color.getHex()===0x82a8c1)
    if(shadow)splitPanel(rear,body,shadow.material,(x,y)=>cut(x,y)-.003)
    const molding=rear.children.find(m=>m.material.color.getHex()===0x1e1e1e)
    if(molding){
      splitPanel(rear,front,molding.material,(x,y)=>.249+.2*(y-1.009)-x)
      splitPanel(rear,body,molding.material,(x,y)=>x-(1.206-.405*(y-1.06)))
    }
    // The lamp backing crosses the same joint. It must come away with
    // the deck, otherwise a dark spike remains on the outer lamp.
    const lamp=get(side+' rear lamp')
    const backing=lamp.children.find(m=>m.material.color.getHex()===0x232323)
    if(backing)splitPanel(lamp,lid,backing.material,(x,y,z)=>.615-Math.abs(z))
    for(const panel of [front,rear]){
      moveIslands(panel,body,null,({min,max})=>min.y<.202&&max.y<.29)
    }
    for(const panel of [front,glass]){
      moveIslands(panel,mirror,null,({min,max})=>min.y>.943&&max.x<-.51&&
        Math.min(Math.abs(min.z),Math.abs(max.z))>.79)
    }
    front.userData.doorHinge=new Vector3(-.982,0,s*.862)
    rear.userData.doorHinge=new Vector3(.239,0,s*.861)
  }
}

// Sections along the trailing seam, in metres from the model centre.
// One profile drives the paint cut, wheelhouse return and door hem.
const seam=[[.202,.606,.87],[.25,.65,.889],[.269,.753,.906],[.295,.817,.914],
  [.345,.868,.925],[.4,.91,.928],[.509,.995,.932],[.571,1.039,.936],
  [.627,1.081,.937],[.676,1.116,.937],[.75,1.171,.935],[.818,1.212,.927],
  [.89,1.222,.91],[.94,1.219,.89],[.982,1.216,.866],[1.025,1.212,.82],[1.06,1.206,.782]]
function rearLine(y){
  for(let i=1;i<seam.length;i++){
    const [h,x]=seam[i],[a,b]=seam[i-1]
    if(y<=h)return b+(x-b)*Math.max(0,y-a)/(h-a)
  }
  return seam.at(-1)[1]
}

function thresholds(c,s){
  const sill=[[-1.046,.719,.856],[-.945,.74,.879],[-.41,.742,.886],
    [.23,.742,.886],[.888,.742,.874],[1.012,.633,.86]]
  // Wrap the high side rail. The scuff plates sit on top of its moulding.
  skin(c,navy,sill.map(([x,a,b])=>[[x,.245,s*a],[x,.402,s*a],[x,.424,s*(a+.02)],
    [x,.424,s*(b-.018)],[x,.413,s*b],[x,.223,s*b],[x,.209,s*(a-.012)]]))
  c.path(rubber,sill.map(([x,,b])=>[x,.419,s*(b-.015)]),.007)
  for(const [x,w] of [[-.335,.607],[.588,.328]]){
    c.box(steel,[x,.425,s*.798],[w,.006,.056],.003)
    c.box(edge,[x,.429,s*.798],[w-.036,.002,.025])
  }
  // Continuous inner jambs and weatherseal, following the tumblehome of
  // the greenhouse from the sill to the edge of the panoramic roof.
  const jambs=[
    [[-.985,.305,.826,.089],[-.999,.691,.833,.087],[-1.012,.934,.788,.08],
      [-.844,1.041,.752,.071],[-.606,1.18,.697,.069],[-.35,1.287,.65,.064]],
    [[.234,.316,.837,.13],[.244,.688,.852,.102],[.251,.968,.813,.092],
      [.265,1.082,.766,.091],[.283,1.218,.714,.086],[.301,1.345,.65,.083]],
    [[1.25,1.047,.751,.115],[1.217,1.142,.714,.088],[1.166,1.25,.676,.079],
      [1.139,1.296,.651,.069]]
  ]
  for(const rows of jambs){
    skin(c,navy,rows.map(([x,y,z,w])=>[[x-w/2,y,s*(z-.076)],[x-w/2,y,s*z],
      [x+w/2,y,s*z],[x+w/2,y,s*(z-.076)],[x-w/2,y,s*(z-.076)]]))
    c.path(rubber,rows.map(([x,y,z,w])=>[x-w/2,y,s*z]),.01)
    c.path(rubber,rows.map(([x,y,z,w])=>[x+w/2,y,s*z]),.009)
  }
  c.path(rubber,[[-.351,1.282,s*.661],[-.09,1.34,s*.66],[.303,1.353,s*.646],
    [.874,1.333,s*.648],[1.21,1.285,s*.658],[1.453,1.238,s*.622]],.021)
  c.box(rubber,[.266,1.115,s*.672],[.063,.085,.034],.008)
  c.disk(steel,[.269,1.124,s*.651],Z,.014,.013)
  c.bar(edge,[.268,1.102,s*.652],[.228,.36,s*.756],.043,.009)
  for(const x of [-.975,.247])for(const y of [.447,.823]){
    c.box(steel,[x,y,s*.849],[.069,.065,.039],.006)
    c.rod(edge,[x+.015,y-.041,s*.869],[x+.015,y+.041,s*.869],.009)
  }
  // Close the quarter to the interior side trim along the arched step.
  const jamb=seam.slice(2)
  skin(c,navy,jamb.map(([y,x,z])=>[[x,y,s*(z-.004)],[x+.018,y,s*(z-.029)],
    [x+.019,y,s*Math.min(.822,z-.042)],[x-.018,y,s*Math.min(.756,z-.06)],
    [x-.025,y,s*.665],[x+.138,y,s*.65]]))
  c.path(rubber,jamb.map(([y,x,z])=>[x+.01,y,s*Math.min(.847,z-.027)]),.009)
  c.path(rubber,jamb.map(([y,x])=>[x-.016,y,s*.754]),.008)
  for(const x of [.203,rearLine(.694)+.012]){
    c.box(steel,[x,.694,s*.83],[.026,.061,.058],.005)
    c.bar(black,[x-.019,.681,s*.845],[x-.019,.707,s*.845],.012,.009)
  }
}

const doorJoint=[[.286,.215,.89],[.324,.211,.923],[.357,.208,.932],[.419,.21,.917],
  [.482,.212,.905],[.576,.207,.918],[.697,.201,.924],[.82,.205,.912],
  [.876,.21,.905],[.94,.225,.879],[.979,.238,.849],[1.009,.249,.823]]
function returns(c,s,rear){
  const hem=(rows,dir)=>{
    skin(c,navy,rows.map(([y,x,z])=>[[x,y,s*(z-.002)],[x+dir*.008,y,s*(z-.011)],
      [x+dir*.014,y,s*Math.min(.817,z-.021)],[x+dir*.036,y,s*.794],
      [x+dir*.087,y,s*.794]]))
    c.path(rubber,rows.map(([y,x,z])=>[x+dir*.01,y,s*Math.min(.828,z-.021)]),.006)
  }
  hem(doorJoint,rear?1:-1)
  if(rear){
    hem(seam.slice(1),-1)
    // Fold the bottom of the stamping under both ends of the door card.
    skin(c,navy,[[.215,.286,.89],[.42,.272,.89],[.612,.256,.882],[.65,.251,.888],
      [.753,.269,.906],[.817,.295,.914]].map(([x,y,z])=>[
      [x,y,s*(z-.004)],[x,y+.008,s*.801],[x,.328,s*.771],[x,.34,s*.809]]))
    skin(c,rubber,[[.249,1.009,.823],[.476,1.019,.82],[.75,1.03,.81],
      [1.029,1.044,.796],[1.206,1.06,.782]].map(([x,y,z])=>[
      [x,y,s*z],[x,y-.003,s*.774],[x,1.001,s*.762]]))
    // End caps where the two black guides meet the raised glass.
    skin(c,rubber,[[.305,1.282,.704],[.39,1.284,.699]].map(([x,y,z])=>[
      [x,y,s*z],[x+.014,1.363,s*.656]]))
    skin(c,rubber,[[1.07,1.258,.696],[1.125,1.253,.705]].map(([x,y,z])=>[
      [x,y,s*z],[x-.027,1.317,s*.668]]))
  }else{
    hem([[.25,-.98,.894],[.41,-.987,.916],[.78,-.973,.915],[.927,-.914,.853],[.968,-.865,.815]],1)
    skin(c,navy,[[-.98,.239],[-.49,.256],[.082,.281],[.215,.286]].map(([x,y])=>[
      [x,y,s*.886],[x,y+.011,s*.798],[x,.328,s*.771],[x,.34,s*.81]]))
    skin(c,rubber,[[.225,1.278,.702],[.306,1.282,.708]].map(([x,y,z])=>[
      [x,y,s*z],[x+.024,1.362,s*.657]]))
  }
  const x=rear?rearLine(.694)-.012:.193
  c.box(edge,[x,.694,s*.857],[.008,.068,.054],.004)
  c.disk(steel,[x,.694,s*.857],X,.016,.011,12)
  c.box(black,[x+.006,.694,s*.857],[.007,.013,.019],.003)
}

// The donor extrudes the rear lamp housings all the way to the parcel shelf.
// Keep their outer lenses intact and fit the moving backs inside the lid.
function fitLampBacks(get){
  for(const name of ['Trunk lid','Full width rear LED tail light']){
    for(const {geometry:g,material} of get(name).children){
      if(material.color.getHex()!==0x232323)continue
      const p=g.attributes.position
      for(let i=0;i<p.count;i++){
        const z=p.getZ(i)
        p.setX(i,Math.max(p.getX(i),2.348-.40*z*z))
      }
      g.computeVertexNormals()
      g.computeBoundingBox()
      g.computeBoundingSphere()
    }
  }
}

// Follow the upper edge of the fixed bumper across the car. Each station
// pairs the outer flange with its inboard seal, in closed-car coordinates.
const lip=[[0,2.415,.727],[.06,2.414,.727],[.119,2.411,.727],[.181,2.406,.726],
  [.243,2.398,.725],[.305,2.388,.724],[.367,2.374,.722],[.428,2.358,.72],
  [.483,2.341,.719],[.547,2.317,.719],[.58,2.304,.719],[.621,2.287,.723]]
const sill=lip.map(([z,x,y])=>[[x,y,z],[x-.055,.717,z*.9]])
const surround=[sill.at(-1),
  [[2.284,.723,.626],[2.226,.73,.57]],[[2.268,.764,.626],[2.211,.758,.581]],
  [[2.241,.828,.626],[2.185,.819,.584]],[[2.236,.84,.626],[2.18,.846,.584]],
  [[2.24,.964,.626],[2.178,.934,.584]],[[2.245,.994,.627],[2.173,.966,.584]],
  [[2.239,1.021,.63],[2.161,.987,.584]],[[2.17,1.04,.632],[2.124,1.012,.584]],
  [[2.113,1.053,.633],[2.078,1.028,.584]],[[2.033,1.073,.635],[2.01,1.045,.58]],
  [[1.967,1.091,.636],[1.963,1.056,.579]]]
function aperture(c,s){
  const side=([x,y,z])=>[x,y,s*z]
  const edgeRows=sill.concat(surround.slice(1))
  // Short downturned return under the bumper seam. It also closes the
  // opening when looking up from below the loading sill.
  skin(c,edge,edgeRows.map(([outer,inner])=>{
    const [x,y,z]=outer
    return [[x-.009,y-.018,s*z*1.004],side(outer),side(inner)]
  }))
  skin(c,carpet,sill.map(([[,,z],inner])=>[
    [2.18,.707,s*z*.602/.621],[inner[0]-.012,.707,s*inner[2]],side(inner)
  ]))
  skin(c,carpet,surround.map(([,inner])=>{
    const [x,y,z]=inner
    return [side(inner),[Math.min(x-.014,2.18),y,s*(z+.023)],
      [Math.min(x-.028,2.15),y,s*(z+.058)]]
  }))
  c.path(rubber,edgeRows.map(([,inner])=>side(inner)),.009,54)
}

function luggage(c){
  // Under the fixed 400 L sedan deck, above the aft electric drive unit.
  const rows=[[1.198,.575,1.008,.664],[1.44,.535,1.025,.652],
    [1.696,.559,1.034,.676],[1.809,.6,1.038,.702],[1.909,.636,1.041,.724],[2.075,.658,1.035,.729],
    [2.18,.602,.996,.664]]
  // Clear the rear strut mounts and charger fins, then meet the loading sill.
  skin(c,carpet,rows.map(([x,w])=>{
    const y=x<=1.809 ? .743 : .707
    return [[x,.67,-w],[x,y,-w],[x,y,w],[x,.67,w]]
  }))
  for(const s of [-1,1]){
    skin(c,carpet,rows.map(([x,w,h,z])=>[[x,.675,s*w],[x,.721,s*(w-.022)],
      [x,h-.081,s*(w-.044)],[x,h-.025,s*(w-.039)],[x,h,s*z],[x,.711,s*z]]))
    // Taper each wheelhouse into the seat bolster. A constant-height
    // return would put a vertical panel across the open rear doorway.
    skin(c,navy,[[.319,.81,.733,.868],[.415,.887,.657,.854],[.536,.958,.628,.84],
      [.674,1.016,.633,.819],[.828,1.058,.635,.79],[.98,1.108,.623,.774],
      [1.053,1.141,.608,.729]].map(([y,x,a,b])=>[
      [1.484,y,s*Math.min(.64,a)],[Math.max(1.012,x+.055),y,s*Math.min(.64,a)],
      [x+.041,y,s*a],[x,y,s*(a+.02)],[x+.022,y,s*(a+.047)],
      [rearLine(y),y,s*Math.min(b,.72)],[rearLine(y)+.039,y,s*b]]))
    aperture(c,s)
    c.box(edge,[2.016,.861,s*.605],[.149,.065,.021],.008)
    c.box(0xffefcc,[2.016,.865,s*.59],[.119,.033,.011],.005)
    c.box(black,[1.951,.713,s*.469],[.056,.012,.06],.004)
    c.rod(steel,[1.95,.721,s*.451],[1.95,.721,s*.487],.005)
    c.box(edge,[1.928,1.019,s*.478],[.142,.09,.095],.009)
  }
  c.box(carpet,[1.229,.831,0],[.042,.367,1.222],.015)
  c.box(navy,[1.967,1.037,0],[.109,.079,1.226],.017)
  c.path(black,[ [1.988,1.039,-.611],[2.008,1.072,-.36],[2.011,1.085,0],
    [2.008,1.072,.36],[1.988,1.039,.611]],.014)
  // Scuff trim stays inside the curved weatherstrip, including at both ends.
  const scuff=z=>2.294-.48*z*z
  skin(c,rubber,Array.from({length:31},(_,i)=>{
    const z=(i-15)*.029,x=scuff(z)
    return [[x-.038,.705,z],[x-.034,.716,z],[x+.033,.716,z],[x+.036,.705,z]]
  }))
  for(let i=-14;i<=14;i++)if(Math.abs(i)>2){
    const z=i*.029
    c.box(edge,[scuff(z),.718,z],[.054,.005,.009])
  }
  c.box(black,[2.297,.723,0],[.062,.013,.109],.004)
  c.rod(steel,[2.30,.733,-.024],[2.30,.733,.024],.006)
  c.box(rubber,[2.109,.709,0],[.056,.005,.126])
  c.box(steel,[2.123,.712,0],[.014,.003,.089])
}

function innerLid(c){
  // Centre and edge of the outer stamping, then the depth of the liner.
  // Turn the inner skin back onto the lid on all four edges. These seams
  // move with the deck, independently of the bumper and its weatherstrip.
  const rows=[
    [2.03,1.117,1.901,1.108,.635,0,.024],
    [2.107,1.111,1.968,1.09,.635,0,.032],
    [2.169,1.091,2.033,1.073,.632,0,.036],
    [2.238,1.072,2.113,1.053,.63,.005,.037],
    [2.305,1.057,2.17,1.04,.629,.025,.042],
    [2.39,1.05,2.239,1.021,.628,.059,.049],
    [2.389,1.003,2.245,.994,.626,.067,.031],
    [2.38,.955,2.24,.964,.624,.068,.012],
    [2.366,.896,2.237,.895,.623,.055,0],
    [2.379,.828,2.236,.84,.623,.054,0],
    [2.396,.787,2.268,.764,.625,.051,.002],
    [2.415,.727,2.284,.723,.626,.061,-.021]
  ]
  const contour=([x,y,ex,ey,w,dx,dy],u,inset)=>[
    x+(ex-x)*u*u-dx*inset,y+(ey-y)*u*u-dy*inset,u*(w-.068*inset)]
  const across=Array.from({length:17},(_,i)=>(i-8)/8)
  skin(c,carpet,rows.map(row=>across.map(u=>contour(row,u,1))))
  for(const row of [rows[0],rows.at(-1)]){
    skin(c,edge,across.map(u=>[contour(row,u,0),contour(row,u,1)]))
  }
  for(const s of [-1,1]){
    skin(c,edge,rows.map(row=>[contour(row,s,0),contour(row,s,1)]))
    c.path(rubber,rows.map(row=>contour(row,s,1)),.006)
    c.path(edge,[[1.966,1.093,s*.478],[1.913,.978,s*.478],[1.944,.921,s*.478],
      [2.038,.928,s*.478],[2.105,1.049,s*.478]],.019)
    c.disk(steel,[1.966,1.093,s*.478],Z,.021,.046)
    c.box(rubber,[2.241,1.015,s*.319],[.094,.033,.072],.009)
    c.box(black,[2.273,.799,s*.339],[.021,.05,.127],.007)
  }
  c.box(black,[2.327,.773,0],[.068,.066,.111],.013)
  c.box(steel,[2.299,.749,0],[.019,.036,.048],.004)
  c.box(black,[2.289,.743,0],[.005,.024,.018])
}

export function fitSealStructure(parts){
  const get=name=>parts.find(p=>p.name===name).group
  rehang(get)
  fitLampBacks(get)
  const lining=new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.65,metalness:.09})
  function add(group,label,build){
    const c=new Casting()
    build(c)
    c.bake(group,lining).name=label
  }
  const bay=get('Rear luggage floor and cargo trim')
  for(const m of bay.children)m.geometry.dispose()
  bay.clear()
  add(bay,'Seal sculpted luggage well and scuff plate',luggage)
  add(get('Trunk lid'),'Seal deck liner and hinge arms',innerLid)
  add(get('Body shell and wheel arches'),'Seal fixed pillars and thresholds',c=>{
    for(const [,s] of sides)thresholds(c,s)
  })
  for(const [side,s] of sides)for(const row of ['front','rear']){
    add(get(side+' '+row+' door'),'Seal door return and latch',c=>returns(c,s,row==='rear'))
  }
}
