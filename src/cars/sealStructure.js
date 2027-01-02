import {BufferGeometry,DoubleSide,Float32BufferAttribute,MeshStandardMaterial,Vector3} from 'three'
import {Casting,X,Z} from './castings.js'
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
  lid.userData.doorHinge=new Vector3(1.966,1.116,0)
  for(const [side,s] of sides){
    const front=get(side+' front door'),rear=get(side+' rear door')
    const glass=get(side+' front door glass'),mirror=get(side+' mirror')
    const pillar=({min,max})=>min.x<-.95&&max.x<-.31&&max.y>1.27
    moveIslands(front,body,null,pillar)
    moveIslands(glass,get('Windshield'),null,pillar)
    moveIslands(rear,body,null,({min,max})=>min.x>1.14&&min.y>1.09&&max.y>1.28)
    moveIslands(get(side+' rear door glass'),get(side+' quarter glass'),null,b=>b.min.x>1.14)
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

// Ruled surfaces across measured sections of the donor in metres. The
// concealed returns and fittings are visual estimates, not workshop data.
function skin(c,color,rows){
  const n=rows[0].length,indices=[]
  for(let j=1;j<rows.length;j++)for(let i=1;i<n;i++){
    const a=(j-1)*n+i-1
    indices.push(a,a+1,a+n,a+n,a+1,a+n+1)
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(rows.flat(2),3))
  g.setIndex(indices)
  g.computeVertexNormals()
  c.put(g,color)
}

function thresholds(c,s){
  const sill=[[-1.046,.72,.817],[-.945,.74,.879],[-.41,.742,.887],
    [.23,.742,.888],[.888,.742,.877],[1.032,.633,.833]]
  skin(c,navy,sill.map(([x,a,b])=>[[x,.25,s*a],[x,.336,s*a],[x,.344,s*(a+.04)],
    [x,.336,s*(b-.021)],[x,.303,s*b],[x,.223,s*b],[x,.209,s*(a-.012)]]))
  c.path(rubber,sill.map(([x,,b])=>[x,.329,s*(b-.022)]),.009)
  for(const [x,w] of [[-.335,.607],[.588,.328]]){
    c.box(steel,[x,.344,s*.797],[w,.009,.054],.004)
    c.box(edge,[x,.349,s*.801],[w-.036,.003,.027])
  }
  // Continuous inner jambs and weatherseal, following the tumblehome of
  // the greenhouse from the sill to the edge of the panoramic roof.
  const jambs=[
    [[-.985,.305,.826,.089],[-.999,.691,.833,.087],[-1.012,.934,.788,.08],
      [-.844,1.041,.752,.071],[-.606,1.18,.697,.069],[-.35,1.287,.65,.064]],
    [[.234,.316,.837,.13],[.244,.688,.852,.102],[.251,.968,.813,.092],
      [.265,1.082,.766,.091],[.283,1.218,.714,.086],[.301,1.345,.65,.083]],
    [[.924,.313,.827,.132],[.993,.561,.813,.146],[1.124,.762,.815,.168],
      [1.24,.942,.788,.17],[1.309,1.081,.715,.146],[1.458,1.242,.607,.19]]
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
  for(const x of [.203,1.076]){
    c.box(steel,[x,.694,s*.83],[.026,.061,.058],.005)
    c.bar(black,[x-.019,.681,s*.845],[x-.019,.707,s*.845],.012,.009)
  }
}

function returns(c,s,rear){
  // Roll the door skin in to meet the moving interior card, including the
  // concave cutout behind the rear seat. Don't span the wheel opening.
  const rows=rear?[[.316,.255,.911,.877],[.45,.255,.925,.979],
    [.65,.252,.926,1.052],[.8,.246,.915,1.164],[.931,.25,.864,1.235],
    [.991,.256,.819,1.171]]:[[.31,-.968,.91,.192],[.52,-.988,.923,.207],
    [.779,-.972,.915,.212],[.927,-.914,.853,.224],[.968,-.865,.815,.218]]
  for(const i of [1,3]){
    const dir=i===1?1:-1
    skin(c,navy,rows.map(r=>[[r[i],r[0],s*(r[2]-.04)],[r[i],r[0],s*.812],
      [r[i]+dir*.071,r[0],s*.787]]))
    c.path(rubber,rows.map(r=>[r[i],r[0],s*.812]),.006)
  }
  const [y,a,z,b]=rows[0]
  skin(c,rubber,[[a,y-.045,s*(z-.05)],[b,y-.045,s*(z-.05)]].map(([x,y,z])=>[[x,y,z],[x,y+.055,s*.782]]))
  c.disk(steel,[rear?1.088:.214,.689,s*.84],X,.023,.008,12)
}

function luggage(c){
  // Under the fixed 400 L sedan deck, above the aft electric drive unit.
  const rows=[[1.198,.575,1.008,.664],[1.44,.535,1.025,.652],
    [1.696,.559,1.034,.676],[1.809,.6,1.038,.702],[1.909,.636,1.041,.724],[2.075,.658,1.035,.729],
    [2.18,.602,.996,.664],[2.216,.553,.933,.611],[2.255,.451,.832,.519],[2.321,.362,.718,.401]]
  // Clear the rear strut mounts and charger fins, then meet the loading sill.
  skin(c,carpet,rows.map(([x,w])=>{
    const y=x<=1.809 ? .743 : .707
    return [[x,.67,-w],[x,y,-w],[x,y,w],[x,.67,w]]
  }))
  for(const s of [-1,1]){
    skin(c,carpet,rows.map(([x,w,h,z])=>[[x,.675,s*w],[x,.721,s*(w-.022)],
      [x,h-.081,s*(w-.044)],[x,h-.025,s*(w-.039)],[x,h,s*z],[x,.711,s*z]]))
    // Close the leading faces around the rear wheel housings.
    skin(c,navy,[[.954,.326,.751,.835],[1.02,.518,.706,.842],[1.136,.742,.643,.849],
      [1.232,.803,.605,.846],[1.481,.813,.602,.751]]
      .map(([x,y,a,b])=>[[x,y-.08,s*a],[x,y,s*a],[x,y,s*b],[x,.984,s*(b-.076)],[x,.984,s*a]]))
    c.path(black,rows.filter(([x])=>x>=1.909).map(([x,w,h])=>[x,h-.013,s*(w-.024)]),.012)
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
  c.box(edge,[2.278,.669,0],[.105,.088,.947],.011)
  c.box(rubber,[2.288,.711,0],[.075,.014,.846],.006)
  for(let i=-12;i<=12;i++)c.box(edge,[2.288,.719,i*.029],[.059,.004,.009])
  c.box(black,[2.289,.723,0],[.062,.011,.109],.004)
  c.rod(steel,[2.292,.733,-.024],[2.292,.733,.024],.006)
  c.box(rubber,[2.109,.709,0],[.056,.005,.126])
  c.box(steel,[2.123,.712,0],[.014,.003,.089])
}

function innerLid(c){
  const rows=[[1.977,1.101,.557],[2.081,1.085,.579],[2.192,1.046,.58],
    [2.301,1.009,.562],[2.324,.962,.564],[2.333,.885,.555],[2.321,.798,.518],[2.321,.735,.47]]
  // The lid curves away in plan as it wraps round the rear lights.
  skin(c,carpet,rows.map(([x,y,w])=>[-1,-.78,-.52,0,.52,.78,1].map(u=>{
    const d=Math.max(0,Math.min(1,(x-2.08)/.24))
    return [x-.133*d*u*u,y-(.048-.027*d)*u*u,u*w]
  })))
  for(const s of [-1,1]){
    c.path(rubber,rows.map(([x,y,w])=>[x-.135*Math.min(1,Math.max(0,(x-2.08)/.24)),y-.032,s*w]),.008)
    c.path(edge,[[1.966,1.063,s*.478],[1.913,.978,s*.478],[1.944,.921,s*.478],
      [2.038,.928,s*.478],[2.105,1.049,s*.478]],.019)
    c.disk(steel,[1.963,1.063,s*.478],Z,.024,.053)
    c.box(rubber,[2.241,1.015,s*.319],[.094,.033,.072],.009)
    c.box(black,[2.273,.799,s*.339],[.021,.05,.127],.007)
  }
  c.box(black,[2.311,.765,0],[.069,.07,.111],.013)
  c.box(steel,[2.286,.748,0],[.012,.04,.048],.004)
  c.box(black,[2.279,.741,0],[.005,.026,.018])
}

export function fitSealStructure(parts){
  const get=name=>parts.find(p=>p.name===name).group
  rehang(get)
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
