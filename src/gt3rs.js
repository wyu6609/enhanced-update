import {moveIslands} from './cars/fleetFit.js'
import * as T from 'three'
import {builder as gt3Builder, material as gt3Finish, seq as gt3Seq} from './cars/bodyKit.js'
import {pdk} from './cars/performanceTransaxles.js'
import {touringCar} from './cars/touringCar.js'

const config={
  axis:1.2265, front:-2.2645, rear:2.2925, width:1.88, height:1.297,
  tire:.34675, tireRear:.3642, trackFront:.794, trackRear:.7785,
  floor:.203, base:-.862, style:'sedan', drive:'rwd',
  motor:{
    layout:'H6', rearEngine:true, numbering:'bank', bore:102, stroke:81.5, spacing:115,
    origin:[1.71,.355,0], output:[.936,.248,.100], transmission:'dct', gears:7, finalDrive:4.188,
    exhaust:[[1.958,.242,.267],[1.958,.242,-.267]], accent:0x922426,
  },
  running:{
    rim:20, rimRear:21, rimWidth:9.5, rimWidthRear:12.5, width:.265, widthRear:.325,
    lugs:1, lugRadius:0, spokes:7, pattern:'split', wheelOffset:.05, finish:0x22262b, edge:0x41454b,
    rearSteer:true, rearSteerName:'Rear axle steering actuator', spring:0xb72e28,
    rotor:.205, rotorRear:.195, pistons:6, pistonsRear:4, caliper:0xf2c223,
    radiatorX:-1.953, radiatorWidth:.728, radiatorY:.38, tips:2, tip:[2.265,.299,0], groundClearance:.1125,
  },
}

// 2019 US 991.2 GT3 RS. Porsche Technical Data, engine table and PET
// 107-015 / 202-006 establish the layout; castings and duct contours are
// visual fits to this body, not factory CAD. Local +Z faces the PDK.
function plumbing({make,mounts,local,surface,deck,journals,crankEnd,output}){
  const nylon=0x24282d, black=0x13161a, seam=0x41474c, alloy=0xadb4ba
  const inlet=make('intake','Intake plenum and six runners',[0,.412,0],true)
  surface(inlet,({box,disk,tube})=>{
    for(const s of [1,-1]){
      // A pair of moulded plenums, joined by two switchable cross pipes.
      disk(nylon,s*105,207,0,55,336)
      disk(black,s*105,207,0,49,342)
      for(const z of [-159,-60,60,159])disk(seam,s*105,207,z,57,5)
      disk(nylon,0,207,s*99,38,170,'x')
      disk(seam,0,207,s*99,40,35,'x')
      disk(black,0,244,s*99,19,22,0)
      box(seam,19,247,s*99,27,12,17)
      tube(nylon,32,[[s*105,207,-119],[s*87,208,-163],[s*42,211,-181],[0,211,-184]])
      for(const {number,z} of journals){
        if((number<=3?1:-1)!==s)continue
        const x=s*(deck+29)
        tube(nylon,24,[[s*141,207,z],[s*183,198,z],[x,153,z],[x,73,z]])
        disk(seam,x,89,z,30,12,0)
        disk(black,x,108,z,27,7,0)
        disk(alloy,x,116,z,26,4,0)
        for(const d of [-1,1])disk(alloy,x,91,z+d*31,5,13,0,6)
      }
    }
  },true)
  surface(make('intake','Throttle body and air cleaner',[0,.64,-.15],true),({disk,tube,box})=>{
    disk(alloy,0,211,-206,48,54)
    box(seam,49,211,-208,34,58,42)
    tube(black,44,[[0,211,-232],[0,218,-272],[0,274,-272],[0,325,-188],[0,325,-125]])
    for(const z of [-224,-236,-248,-260])disk(z===-224?alloy:nylon,0,212,z,47,5)
    for(const s of [1,-1]){
      box(nylon,s*123,324,-23,260,93,214)
      box(seam,s*123,326,-23,266,6,220)
      for(const x of [37,80,125,170,213])box(black,s*x,370,-23,9,7,196)
      disk(black,s*279,321,-7,42,62,'x')
      for(const x of [265,282,302])disk(x===302?alloy:nylon,s*x,321,-7,46,5,'x')
    }
  },true)
  for(const s of [1,-1]){
    const outlet=local(mounts.exhaust[s>0?0:1])
    const collector=make('exhaust',(s>0?'Left':'Right')+' three-into-one header',[s*.247,-.21,-.08])
    surface(collector,({tube,disk})=>{
      for(const {number,z} of journals)if((number<=3?1:-1)===s){
        // Stagger the primary bends so the three paths meet only at the collector.
        const lane=(number-1)%3,x=s*(deck+29),u=s*(208+lane*48)
        disk(alloy,x,-83,z,28,12,0)
        tube(0xac8058,19,[[x,-78,z],[x,-105,z],[u,-135,z-29],[u,-135,-166],
          [s*(240+lane*27),-117,-211],outlet])
      }
      disk(0x87654c,...outlet,37,28)
      disk(alloy,...outlet,42,7)
    })
  }

  // Keep the structural ribs on the very same pivot as the moving cutaway case.
  const housing=make('gearbox','PDK bellhousing ribs and inspection cover',[.50,.25,-.05],true)
  const [x,y]=output, start=crankEnd+108, middle=start+189
  surface(housing,({sleeve,circle,box,disk})=>{
    for(const z of [crankEnd+8,crankEnd+91]){
      sleeve(alloy,0,0,z,142,125,9)
      circle(0x535c62,0,0,z,136,9,9,17,16)
    }
    circle(0x889197,0,0,crankEnd+49,135,12,6,82,16)
    for(const [u,v,r] of [[0,0,86],[0,-107,91],[x,y,57]]){
      for(const d of [-174,-92,0,92,174])sleeve(0x828c93,u,v,middle+d,r+5,r-2,7)
      circle(0xa1acb3,u,v,middle,r+1,7,5,391,10)
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3
        disk(alloy,u+Math.cos(a)*r*.67,v+Math.sin(a)*r*.67,middle+221,5,13,'z',6)
      }
    }
    box(0x657078,0,-195,middle,145,13,231)
    for(let i=-4;i<=4;i++)box(alloy,i*15,-203,middle,5,5,211)
    for(const s of [-1,1])for(let i=-2;i<=2;i++)disk(0xc0c6ca,s*68,-203,middle+52*i,5,7,0,6)
  })
}

// Static service carrier sits below the hinged rear lid. The two fan
// baskets and wire guards sit over the air cleaner.
function engineCarrier({item,low}){
  const Y=[0,1,0], black=0x17191c, trim=0x32363a, metal=0x989fa6
  const panel=item('Engine compartment fan carrier and service covers','engine',[.25,.78,0],{housing:true})
  panel.box(black,[1.723,.744,0],[.348,.028,.765],.011)
  panel.box(trim,[1.566,.781,0],[.054,.071,.728],.019)
  panel.box(trim,[1.884,.751,0],[.032,.038,.808],.012)
  panel.box(trim,[1.715,.756,0],[.277,.046,.185],.018)
  panel.box(metal,[1.774,.78,0],[.052,.006,.15],.002)
  gt3Mark(panel,'GT3RS',0x161719,(u,v)=>[1.774-v*.005,.7835,-u*.005])
  for(const x of [1.612,1.637,1.662,1.687])panel.box(black,[x,.78,0],[.011,.005,.144],.002)
  for(const s of [1,-1]){
    const z=s*.225, n=low?22:44
    panel.lathe(trim,[1.727,.759,z],Y,[[.126,-.013],[.125,.012],[.116,.026],[.109,.026],[.107,.004]],n)
    panel.disk(0x060709,[1.727,.759,z],Y,.11,.003,n)
    panel.disk(trim,[1.727,.768,z],Y,.035,.018,n)
    panel.disk(black,[1.727,.776,z],Y,.025,.006,n)
    for(let j=0;j<9;j++){
      const a=j*2*Math.PI/9
      const p=(r,t,h)=>[1.727+r*Math.cos(a+t),h,z+r*Math.sin(a+t)]
      panel.bar(0x46494c,p(.024,0,.765),p(.099,s*.37,.769),.024,.008)
      if(j%3===0)panel.rod(black,p(.016,0,.781),p(.113,0,.781),.004)
    }
    for(const r of [.053,.073,.093])panel.lathe(black,[1.727,.781,z],Y,
      [[r,-.002],[r,.002],[r-.003,.002],[r-.003,-.002],[r,-.002]],n)
    panel.box(black,[1.799,.706,s*.443],[.181,.08,.145],.025)
    panel.box(trim,[1.794,.746,s*.44],[.178,.012,.129],.005)
    for(const x of [1.595,1.852])panel.disk(metal,[x,.759,s*.36],Y,.007,.008,6)
  }
  // The oil and coolant reservoirs are supplied by performanceService.
  panel.path(trim,[[1.735,.658,.569],[1.74,.702,.55],[1.794,.74,.461]],.019)
  panel.disk(trim,[1.794,.755,.461],Y,.04,.023,24)
  panel.disk(0xe6b329,[1.794,.767,.461],Y,.016,.005,18)
  panel.bar(black,[1.794,.772,.432],[1.794,.772,.49],.009,.008)
  panel.box(0xf1ede5,[1.792,.754,-.438],[.055,.003,.08])
}

function exhaust(c){
  const {item,motor,running,low}=c
  const X=[1,0,0],Y=[0,1,0],Z=[0,0,1]
  const ti=0x8b8b86, rolled=0xc3c7c9, steel=0xa39b8b, bronze=0x936344, dark=0x424749
  const n=low?14:26
  const muffler=item('Titanium silencer and twin centre outlets','exhaust',[.47,.16,0])
  muffler.box(ti,[2.089,.326,0],[.17,.143,.662],.058)
  for(const s of [1,-1]){
    const pipe=item((s>0?'Left':'Right')+' catalytic converter, exhaust valve and front silencer',
      'exhaust',[.29,-.16,s*.59])
    const p=(x,y,z)=>[x,y,s*z]
    // Header collector turns into the lateral catalyst. The bypass rejoins
    // the return from the side can at the end of the transverse silencer.
    pipe.path(bronze,[motor.exhaust[s>0?0:1],p(1.976,.242,.294),p(1.974,.268,.343),p(1.96,.292,.385)],.031)
    pipe.lathe(steel,p(1.96,.292,.46),[0,0,s],[[.03,-.085],[.037,-.08],[.061,-.058],[.061,.054],[.032,.083]],n)
    for(const z of [.408,.503])pipe.disk(rolled,p(1.96,.292,z),Z,.063,.006,n)
    for(const z of [.382,.543]){
      pipe.disk(dark,p(1.96,.327,z),Y,.012,.024,6)
      pipe.disk(rolled,p(1.96,.347,z),Y,.008,.03)
      pipe.path(0x202124,[p(1.96,.36,z),p(1.954,.4,z),p(1.9,.431,.471)],.004)
    }
    pipe.box(steel,p(1.818,.362,.613),[.273,.152,.175],.06)
    for(const x of [1.72,1.91])pipe.box(ti,p(x,.362,.613),[.02,.156,.178],.009)
    pipe.path(0xac835e,[p(1.96,.292,.536),p(1.976,.291,.59),p(1.967,.335,.652),p(1.927,.342,.657)],.03)
    pipe.path(ti,[p(1.92,.397,.583),p(2.012,.391,.545),p(2.076,.351,.422),p(2.089,.326,.291)],.029)
    pipe.path(steel,[p(1.964,.292,.561),p(2.017,.291,.528),p(2.058,.321,.458),p(2.078,.347,.405)],.029)
    pipe.disk(dark,p(2.033,.282,.501),Y,.019,.035)
    pipe.disk(rolled,p(2.033,.267,.501),Y,.026,.013,18)
    muffler.disk(steel,p(2.089,.326,.31),Z,.071,.012,n)
    for(const z of [.127,.249]){
      muffler.box(steel,p(2.089,.326,z),[.174,.148,.016],.007)
      muffler.box(dark,p(2.087,.406,z),[.106,.021,.029],.006)
      for(const x of [2.054,2.12])muffler.disk(rolled,p(x,.418,z),Y,.008,.008,6)
    }
    const [x,y]=running.tip
    muffler.lathe(rolled,[x,y,s*.061],X,[
      [.044,-.14],[.053,-.083],[.053,-.003],[.051,0],[.048,0],[.046,-.004],[.046,-.08],[.044,-.14],
    ],low?22:44)
    muffler.disk(0x17191b,[x-.06,y,s*.061],X,.046,.003,n)
    muffler.lathe(0x5f6064,[x,y,s*.061],X,[[.045,-.062],[.045,-.008],[.044,-.008],[.044,-.062]],n)
  }
  engineCarrier(c)
  const guard=item('Ribbed rear engine undertray and centre service hatch','frame',[.27,-.53,0])
  guard.box(0x202429,[1.697,.127,0],[.514,.011,.741],.005)
  guard.box(0x2c3034,[1.725,.12,0],[.351,.006,.26],.003)
  for(const s of [-1,1]){
    for(const z of [.045,.094,.16,.225,.313]){
      guard.box(0x3b4044,[1.697,.119,s*z],[z<.13 ? .305 : .464,.009,.014],.004)
    }
    for(const x of [1.487,1.709,1.917])for(const z of [.134,.34]){
      guard.disk(dark,[x,.117,s*z],Y,.018,.006,n)
      guard.disk(rolled,[x,.116,s*z],Y,.006,.004,6)
    }
  }
}

function fuelTank({item}){
  const tank=item('Front fuel tank and pump','frame',[-.183,.33,.161])
  tank.box(0x343a41,[-1.028,.49,0],[.457,.206,.744],.064)
  tank.disk(0xacb4bc,[-1.043,.596,.192],[0,1,0],.064,.018)
}

// Retain a selectable fallback exterior if the imported body is unavailable.
function details({begin,box,nose,tail,black,red,lens,daylight,led}){
  for(const s of [1,-1]){
    const side=s>0?'Driver':'Passenger'
    begin(side+' headlight',[-.72,.41,s*.46])
    const [x,y,z]=nose(.735*s,.872,.036)
    box(lens,x,y,z,.148,.145,.228,.067)
    for(const v of [-1,1])for(const h of [-1,1])box(daylight,x-.071,y+.036*v,z+.05*h,.022,.018,.034,.007)
    begin(side+' tail light',[.638,.313,s*.41])
    box(red,...tail(s*.697,.818,.052),.092,.082,.351,.036)
    box(led,...tail(s*.697,.818,.096),.014,.018,.299,.008)
  }
  begin('Carbon rear wing and uprights',[.37,.825,0])
  box(black,2.011,1.193,0,.252,.034,1.793,.016)
  for(const s of [1,-1]){
    box(black,1.972,.938,s*.389,.084,.503,.02,.01)
    box(black,2.011,1.177,s*.895,.293,.145,.014,.006)
  }
}

// The radiators are in the nose but the flat six is behind the seats.
// Route both lines below the footwells, rising only past the bulkheads.
function coolantPath(start,mount,hot){
  const z=hot?.241:-.241
  return [start,[-1.819,.251,z],[-1.642,.177,z],[-1.42,.171,z],[-1.02,.17,z],
    [.62,.17,z],[.94,.184,z],[1.15,.26,z],mount]
}

// 991 GT3 RS Weissach forged magnesium wheel (Porsche AfterSales 54/19, p. 7).
// Seven forked arms. The back of each spoke arches clear of the PCCB bridge.
function gt3Wheel({wheel,low,B,lip,hub,color,edge,radial,Z}){
  // Rear spoke dish takes the 2 mm ET50 to ET48 offset difference.
  const top=hub+.022-(B>.26 ? .002 : 0), tau=2*Math.PI
  const faces=[[],[],[]]
  for(let i=0;i<7;i++)for(const side of [-1,1]){
    const a=tau*(i+.5)/7
    let prev
    for(const [r,offset,w,h] of [
      [.067,.172,.0116,top-.003],[.102,.117,.0118,top+.011],
      [B*.54,.142,.0087,top+(lip-top)*.60],
      [B*.80,.186,.0078,lip-.001],[B-.021,.199,.009,lip+.003],[B-.008,.203,.013,lip-.001]
    ]){
      const section=[[-.85,-.022],[-1,-.004],[-.57,-.001],[0,0],[.57,-.001],[1,-.004],[.85,-.022]]
        .map(([t,d])=>radial(r,a+side*offset+t*w/r,h+d))
      if(prev)for(const [j,tone] of [0,2,1,1,2,0,0].entries()){
        const k=(j+1)%section.length
        faces[tone].push(...prev[j],...section[j],...prev[k],...prev[k],...section[j],...section[k])
      }
      prev=section
    }
  }
  faces.forEach((points,i)=>{
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
    geo.computeVertexNormals()
    wheel.put(geo,[0x16191d,color,edge][i])
  })
  wheel.lathe(edge,[0,0,lip],Z,[[B-.017,-.009],[B-.013,.001],[B-.009,.003],[B-.004,.001]],low?42:70)
  wheel.lathe(color,[0,0,top],Z,[[.047,-.007],[.077,-.006],[.076,.002],[.058,.007],[.046,.004]],42)
  wheel.disk(0x14171b,[0,0,top+.007],Z,.052,.011,32)
  wheel.disk(0x555960,[0,0,top+.014],Z,.045,.009,12)
  wheel.disk(0x21252b,[0,0,top+.019],Z,.041,.008,12)
  wheel.disk(0x0d0f12,[0,0,top+.024],Z,.031,.003,32)
  wheel.lathe(0x868a8b,[0,0,top+.025],Z,[[.028,0],[.029,.001],[.030,0]],32)
  gt3Mark(wheel,'RS',0xe5e6e4,(u,v)=>[.004*(u+.3*v),.004*v,top+.0259])
}

// Etched lettering, baked into the host mesh with no extra material or texture.
function gt3Mark(part,text,ink,position){
  const strokes={
    P:[[0,0,0,4,3,4,3,2,0,2]],O:[[0,0,0,4,3,4,3,0,0,0]],
    R:[[0,0,0,4,3,4,3,2,0,2],[1.2,2,3,0]],S:[[3,4,0,4,0,2,3,2,3,0,0,0]],
    C:[[3,4,0,4,0,0,3,0]],H:[[0,0,0,4],[0,2,3,2],[3,0,3,4]],
    E:[[3,4,0,4,0,0,3,0],[0,2,2.6,2]],
    W:[[0,4,.5,0,1.5,2,2.5,0,3,4]],I:[[1.5,0,1.5,4]],
    A:[[0,0,1.2,4,1.8,4,3,0],[.6,1.5,2.4,1.5]],G:[[3,4,0,4,0,0,3,0,3,2,1.6,2]],
    T:[[0,4,3,4],[1.5,4,1.5,0]],
    0:[[0,0,0,4,3,4,3,0,0,0]],1:[[.5,3.2,1.6,4,1.6,0]],
    2:[[0,4,3,4,3,2,0,2,0,0,3,0]],3:[[0,4,3,4,3,0,0,0],[.6,2,3,2]],
    4:[[2.4,0,2.4,4,0,1.3,3,1.3]],5:[[3,4,0,4,0,2,3,2,3,0,0,0]],
    6:[[3,4,0,4,0,0,3,0,3,2,0,2]],7:[[0,4,3,4,.8,0]],
    8:[[0,0,0,4,3,4,3,0,0,0],[0,2,3,2]],9:[[3,2,0,2,0,4,3,4,3,0,0,0]]
  }
  const faces=[]
  for(let i=0;i<text.length;i++)for(const path of strokes[text[i]]){
    const at=(x,y)=>position((i-(text.length-1)/2)*4.4+x-1.5,y-2)
    for(let j=2;j<path.length;j+=2){
      const [a,b,c,d]=path.slice(j-2,j+2)
      const f=.34/Math.hypot(c-a,d-b),dx=(d-b)*f,dy=(a-c)*f
      const q=[at(a+dx,b+dy),at(c+dx,d+dy),at(c-dx,d-dy),at(a-dx,b-dy)]
      faces.push(...q[0],...q[1],...q[2],...q[0],...q[2],...q[3])
    }
  }
  if(typeof part==='function'){
    for(let i=0;i<faces.length;i+=18)part(ink,[
      [faces.slice(i,i+3),faces.slice(i+3,i+6)],
      [faces.slice(i+15,i+18),faces.slice(i+6,i+9)]
    ])
    return
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(faces,3))
  geo.computeVertexNormals()
  part.put(geo,ink)
}

// Porsche 2019 Technical Data, optional PCCB: 410 x 36 / 390 x 32 mm.
// Drill layout, bell, ribs and caliper casting are visual approximations.
function gt3Brakes({item,running:r,low},{front,x,z,radius:y,brake:R,pistons,sign:d},s,label){
  const p=(u,v,w)=>[x+u,y+v,s*(z+w)],hub=p(0,0,0),Z=[0,0,1],out=[0,0,s]
  const steel=0xa4a8aa,iron=0x484c50,black=0x131619,yellow=r.caliper
  const disc=item(label+'ventilated rotor','brakes',[d*.176,.013,s*.794],{pivot:hub,dir:Z})
  const half=front ? .018 : .016,inner=R-.081,gap=half*.45
  const n=low?12:24,step=2*Math.PI/n
  // Triangulate one sector once. Perforations continue through both faces.
  const plate=new T.Shape()
  const pt=(r,a)=>[r*Math.cos(a),r*Math.sin(a)]
  plate.moveTo(inner,0)
  plate.lineTo(R,0)
  for(let i=1;i<=3;i++)plate.lineTo(...pt(R,i*step/3))
  for(let i=3;i>=0;i--)plate.lineTo(...pt(inner,i*step/3))
  const rows=low?2:3
  for(let j=0;j<rows;j++){
    const f=j/(rows-1),hole=new T.Path()
    hole.absarc(...pt(inner+.021+f*.048,step*(.5+s*(f-.5)*.48)),.0032,0,2*Math.PI,true)
    plate.holes.push(hole)
  }
  const face=new T.ExtrudeGeometry(plate,{depth:half-gap,bevelEnabled:false,curveSegments:low?2:3})
  for(let i=0;i<n;i++){
    const a=step*i
    const sector=face.clone().rotateZ(a)
    disc.put(sector.clone(),0x898b89,p(0,0,s*gap))
    disc.put(sector,0x898b89,p(0,0,-s*half))
    for(const b of low?[a]:[a,a+step*.5]){
      disc.bar(iron,p(...pt(inner,b),0),p(...pt(R-.002,b+s*.045),0),.0035,2*gap)
    }
  }
  disc.lathe(0x777e82,hub,out,[[.034,.031],[.077,.031],[inner-.023,.002],[inner,-.01],
    [inner+.001,.011],[inner-.017,.015],[.078,.043],[.034,.043],[.034,.031]],low?32:48)
  for(let i=0;i<10;i++){
    const bolt=pt(inner-.008,i*Math.PI/5)
    disc.disk(iron,p(...bolt,.015),Z,.007,.006,10)
    disc.disk(steel,p(...bolt,.019),Z,.005,.004,6)
  }
  const flange=item(label+'hub flange and centre lock','suspension',[d*.085,-.061,.526*s],{pivot:hub,dir:Z})
  flange.disk(iron,p(0,0,-.045),Z,.075,.049,24)
  flange.disk(steel,p(0,0,.009),Z,.034,.072,24)
  flange.disk(iron,p(0,0,.0465),Z,.067,.007,32)
  const pads=item(label+'brake pads and backing plates','brakes',[-d*.211,-.114,s*.663])
  pads.userData.padCentre=hub[2]
  const cal=item(label+pistons+'-piston brake caliper','brakes',[-d*.282,.171,s*.598])
  const at=(rad,h,w)=>p(-d*rad,h,w)
  const H=front ? .108 : .092,mid=R-.033
  for(const f of [-1,1]){
    const pad=new T.Shape()
    pad.absarc(0,0,R-.003,-.40,.40,false)
    pad.absarc(0,0,inner+.017,.40,-.40,true)
    for(const [paint,start,t] of [[0x675347,.0006,.009],[iron,.0096,.004]]){
      const geo=new T.ExtrudeGeometry(pad,{depth:t,curveSegments:5,bevelEnabled:false})
      if(d>0)geo.rotateZ(Math.PI)
      pads.put(geo,paint,p(0,0,f*(half+start+t/2)-s*t/2))
    }
    const n=pistons/2
    for(let i=0;i<n;i++){
      const h=H*1.68*((i+.5)/n-.5)
      const centre=at(mid-h*h/(2*mid),h,f*(half+.023))
      cal.disk(yellow,centre,Z,.029,.018,14)
      cal.disk(iron,at(mid-h*h/(2*mid),h,f*(half+.014)),Z,.021,.002,12)
    }
    // The ends turn in towards the hub, following the swept annulus.
    const shell=new T.Shape()
    for(const [i,[u,v]] of [[-.038,-.48],[-.048,-.88],[-.031,-1],[.007,-.94],[.031,-.52],
      [.039,0],[.031,.52],[.007,.94],[-.031,1],[-.048,.88],[-.038,.48],[-.026,0]].entries()){
      shell[i?'lineTo':'moveTo'](-d*(mid+u),v*H)
    }
    const cast=new T.ExtrudeGeometry(shell,{depth:.019,bevelSegments:1,bevelSize:.004,bevelThickness:.004})
    cal.put(cast,yellow,p(0,0,f*(half+.0345)-s*.0095))
  }
  for(const k of [-1,1]){
    const ang=k*.337
    const bridge=(rad,w)=>at(rad*Math.cos(ang),rad*Math.sin(ang),w)
    const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),-d*ang)
    cal.box(yellow,bridge(R+.012,0),[.02,.041,2*(half+.04)],.004,q)
    cal.disk(steel,bridge(R+.011,0),Z,.004,2*(half+.042),8)
    cal.disk(iron,at(mid-.019,k*H*.79,half+.048),Z,.0055,.003,6)
  }
  gt3Mark(cal,'PORSCHE',black,(u,v)=>at(mid+.004+s*d*v*.0037,u*.004,half+.0485))
  cal.disk(steel,at(mid-.015,H*.65,-half-.05),Z,.007,.022,6)
  cal.path(black,[at(mid-.015,H*.65,-half-.058),at(mid-.022,H*.82,-.112),
    at(.089,.125,-.164),at(.023,.133,-.208)],.0046,low?7:13,6)
}

// MY19 911 GT3 RS brochure, Weissach package and Interior and infotainment.
// 991.2 left-hand drive, optional Black/Lizard Green trim and Chrono clock.
// Sections in metres fitted to this body; upholstery contours are estimates.
function gt3Cabin(c){
  const {part,box,rod,panel,skin,strip,oval,track,black,gun,satin,leather,trim,rubber,screen,detail}=c
  const suede=gt3Finish('Lizard Green Alcantara fabric',0x7cbb39,.015,.88)
  const stitch=gt3Finish('Lizard Green thread',0xa5d84e,.03,.62)
  const carbon=gt3Finish('Carbon bucket shell',0x1a1d20,.39,.26)
  const ink=gt3Finish('Instrument markings',0xe9edf1,.04,.47,0x50545b)
  const orange=gt3Finish('Instrument pointers',0xf5522a,.07,.35,0x6b1700)
  const sides=[-1,1]
  // Seat shells have open shoulder slots, a separate cushion and continuous
  // sweeping outer bolsters. The welt follows the edge of the stitched insert.
  for(const s of sides){
    const z=track*s
    part((s>0?'Driver':'Passenger')+' Weissach carbon bucket seat',[-.091,.369,s*.848])
    for(const d of sides){
      box(gun,-.049,.234,z+d*.155,.489,.05,.032,.008)
      box(black,-.045,.263,z+d*.155,.451,.016,.024)
    }
    box(carbon,-.063,.293,z,.482,.066,.429,.03)
    const pan=(t,v)=>[-.313+.466*t,.395-.042*t+.014*Math.cos(5*t)+.106*v**4,z+.239*v]
    for(const [a,b,m] of [[-1,-.59,leather],[-.59,.59,suede],[.59,1,leather]]){
      skin(m,gt3Seq(9,t=>gt3Seq(8,u=>pan(t,a+(b-a)*u))))
    }
    for(const d of sides){
      const edge=gt3Seq(9,t=>pan(t,d))
      skin(carbon,[edge,edge.map(([x,y,w])=>[x,y-.025,w+d*.006]),
        edge.map(([x,,w])=>[x,.29,w-d*.039])])
      strip(stitch,gt3Seq(10,t=>pan(t,.632*d)),.0018)
    }
    skin(leather,[gt3Seq(24,u=>pan(0,2*u-1)),gt3Seq(24,u=>[-.302,.292,z+.2*(2*u-1)])])
    for(const t of [.24,.52,.8])strip(trim,gt3Seq(9,u=>pan(t,1.17*u-.585)),.0018)
    const back=(u,v,d=0)=>[.097+.213*v-.053*(u/.229)**2+d,.348+v,z+u]
    const edge=[[.19,-.043],[.216,.025],[.217,.143],[.184,.274],[.209,.397],
      [.239,.452],[.237,.493],[.177,.548],[.133,.597],[.123,.726],[.101,.761],[.065,.774]]
    const mirror=points=>points.map(([u,v])=>[-u,v])
    const outline=[...edge,...mirror(edge).reverse()]
    const hole=[[.037,.48],[.045,.467],[.152,.452],[.169,.464],[.157,.503],[.05,.524],[.037,.518]]
    panel(carbon,outline,back,.052,[hole,mirror(hole)])
    for(const path of [hole,mirror(hole)])strip(gun,[...path,path[0]].map(p=>back(...p)),.004)
    const pad=(u,v,h=0)=>back(u*(.127-.018*v),v,-.042-.019*Math.sin(Math.PI*v/.45)+.015*u*u-h)
    for(const [a,b] of [[.008,.132],[.136,.25],[.254,.351],[.355,.435]]){
      const rows=gt3Seq(6,t=>gt3Seq(10,u=>pad(2*u-1,a+(b-a)*t,.008*Math.sin(t*Math.PI))))
      skin(suede,rows)
      for(const row of [rows[0],rows.at(-1)])skin(leather,[row,row.map(([x,y,w])=>[x+.065,y,w])])
    }
    for(const d of sides){
      const profile=[[.005,.207,.047],[.075,.214,.102],[.172,.202,.112],[.254,.178,.083],
        [.323,.185,.081],[.394,.21,.079],[.438,.225,.052]]
      skin(leather,profile.map(([v,w,h])=>[pad(d,v),back(.145*d,v,-h),back(d*(w-.029),v,-h-.013),
        back(d*(w-.008),v,-h+.004),back(w*d,v,-.019),back(w*d,v,.01)]))
      strip(stitch,profile.map(([v,w,h])=>back(d*(w-.029),v,-h-.014)),.0018)
    }
    // Integrated head restraint, narrowing into the shoulders.
    const head=(u,v)=>back(u,.535+v,-.067+.028*(u/.12)**4+.048*(v/.23)**5)
    const crown=[[0,.113],[.035,.127],[.08,.119],[.18,.11],[.211,.097],[.228,.065]]
    const rows=crown.map(([v,w])=>gt3Seq(14,t=>head((2*t-1)*w,v)))
    skin(leather,rows)
    for(const d of [0,14]){
      const line=rows.map(r=>r[d])
      skin(leather,[line,line.map(([x,y,w])=>[x+.059,y,w])])
      strip(stitch,line,.0016)
    }
    for(const row of [rows[0],rows.at(-1)])skin(leather,[row,row.map(([x,y,w])=>[x+.07,y,w])])
    // Stitching follows the curvature of the headrest and stays on the seat.
    gt3Mark(skin,'WEISSACH',stitch,(u,v)=>{
      const [x,y,w]=head(u*.00385,.117+v*.0039)
      return [x-.0017,y,w]
    })
    gt3Mark(skin,'RS',ink,(u,v)=>{
      const [x,y,w]=head((u+.3*v)*.006,.086+v*.0058)
      return [x-.0018,y,w]
    })
    skin(suede,[[.085,.391],[.12,.584],[.201,.798],[.274,.905],[.35,.93],[.54,.883]].map(([x,y])=>
      [[x,y,z+s*.226],[x,y,z+s*.27]]))
    box(black,.536,.874,z+s*.244,.073,.056,.081,.012)
    box(black,.089,.378,z-.246*s,.051,.103,.034,.01)
    box(orange,.089,.429,z-.246*s,.041,.012,.024)
  }

  part('Dashboard and air vents',[-.318,.519,0])
  const cross=(x,y)=>gt3Seq(24,u=>[x+.042*(2*u-1)**2,y-.023*(2*u-1)**2,.701*(2*u-1)])
  skin(leather,[[-.86,.694],[-.791,.782],[-.72,.817],[-.572,.813],[-.521,.791],
    [-.498,.738],[-.498,.624],[-.511,.569],[-.557,.511],[-.833,.507],[-.86,.694]].map(p=>cross(...p)))
  strip(stitch,cross(-.521,.791),.0018)
  skin(carbon,[cross(-.492,.731),cross(-.492,.665)])
  strip(satin,cross(-.489,.664),.003)
  box(gun,-.477,.69,-.369,.014,.036,.118,.005)
  box(satin,-.469,.69,-.369,.004,.022,.08)
  gt3Mark(skin,'WEISSACH',black,(u,v)=>[-.466,.69+v*.003,-.369-u*.0022])
  for(const z of [-.609,-.084,.084,.609]){
    const x=Math.abs(z)>.5?-.463:-.485
    box(satin,x,.717,z,.036,.088,.144,.016)
    box(black,x+.009,.717,z,.027,.08,.135,.013)
    for(let i=-2;i<=2;i++)box(gun,x+.023,.717+.014*i,z,.013,.005,.119)
    box(satin,x+.03,.718,z,.008,.009,.031)
  }
  const dial=(x,y,z,r,value,tach=false)=>{
    const face=(u,v)=>[x,y+v,z+u]
    rod(black,[x-.061,y,z],face(0,0),r+.004,32)
    oval(satin,face,0,0,r,r,.0025)
    const at=(t,f)=>[x+.002,y-r*f*Math.cos(t*5-2.5+Math.PI),z-r*f*Math.sin(t*5-2.5)]
    const n=tach?40:detail===1?10:20
    for(let i=0;i<=n;i++){
      const t=i/n
      strip(tach&&t>=.9?orange:ink,[at(t,i%(n/10)===0?.7:.8),at(t,.91)],.001,4)
    }
    if(tach){
      for(let j=0;j<=10;j++){
        const [,h,w]=at(j/10,.56)
        gt3Mark(skin,String(j),j>=9?orange:ink,(u,v)=>[x+.001,h+v*.0021,w-u*.0019])
      }
      gt3Mark(skin,'GT3RS',ink,(u,v)=>[x+.001,y-.017+v*.0013,z-u*.0015])
    }
    strip(orange,[[x+.004,y,z],at(value,.79)],.0018)
    rod(gun,face(0,0),[x+.007,y,z],r*.112)
  }
  box(black,-.605,.816,0,.148,.107,.121,.049)
  dial(-.531,.824,0,.043,.5)
  part('Five instruments and central tachometer',[-.119,.571,.327])
  skin(trim,gt3Seq(24,t=>{
    const v=2*t-1,h=.895-.111*v*v,w=track+.222*v
    return [[-.694,.774,w],[-.592,h-.025,w],[-.494,h,w],[-.43,h-.004,w],[-.43,h-.019,w],[-.522,h-.023,w]]
  }))
  for(const i of [-2,-1,1,2,0]){
    const a=Math.abs(i),x=-.422-.012*a,y=.793-.014*a,z=track+i*.082
    if(i===-1){
      rod(black,[x-.06,y,z],[x,y,z],.051,28)
      rod(screen,[x,y,z],[x+.002,y,z],.045,28)
      for(let j=-1;j<=1;j++)box(j===1?stitch:ink,x+.003,y+.012*j,z,.002,.003,.037+.008*j)
    }else dial(x,y,z,[.061,.048,.04][a],[.6,.3,.08,.12,.26][i+2],!i)
  }
  part('PCM display and climate controls',[-.076,.706,0])
  box(black,-.464,.588,0,.107,.175,.281,.021)
  box(screen,-.408,.6,0,.009,.106,.177,.004)
  const silhouette=[[-.073,-.008],[-.061,.004],[-.039,.009],[-.011,.022],[.015,.022],[.051,.009],[.069,.005],[.07,-.01]]
  strip(ink,silhouette.map(([u,v])=>[-.402,.6+v,u]),.0011)
  for(const s of sides){
    oval(ink,(u,v)=>[-.402,.6+v,u],.042*s,-.01,.011,.011,.001)
    for(let i=0;i<4;i++)box(gun,-.407,.584+.018*i,s*.111,.015,.013,.031)
    rod(satin,[-.415,.546,s*.11],[-.394,.546,s*.11],.014,16)
  }
  for(let i=-3;i<=3;i++)box(gun,-.407,.525,.026*i,.017,.012,.021)
  part('Centre console and PDK selector',[0,.41,0])
  box(trim,-.108,.333,0,.809,.26,.25,.035)
  box(carbon,-.227,.46,0,.429,.029,.228,.013)
  box(satin,-.275,.477,0,.197,.015,.111,.007)
  box(black,-.275,.485,0,.186,.011,.098,.005)
  for(const s of sides){
    box(stitch,-.275,.491,.037*s,.154,.003,.003)
    for(let i=0;i<7;i++)box(gun,-.37+.041*i,.479,.08*s,.033,.012,.036,.004)
  }
  rod(satin,[-.264,.489,0],[-.29,.585,0],.019,14)
  box(leather,-.289,.589,0,.079,.069,.061,.027)
  box(satin,-.286,.616,0,.056,.012,.034,.005)
  box(leather,.122,.488,0,.316,.093,.237,.034)
  for(const d of sides)strip(stitch,[[-.011,.534,d*.085],[.243,.534,d*.085]],.0013)

  part('Steering wheel and intermediate shaft',[-.193,.634,.53])
  const wheel=(u,v,h=0)=>[-.277-.31*v+h,.709+v,track+u]
  rod(gun,[-.968,.376,.271],[-.642,.565,track],.018,12)
  rod(trim,[-.642,.565,track],wheel(0,0),.042)
  oval(rubber,wheel,0,0,.174,.174,.019)
  strip(suede,[-.011,0,.011].map(u=>wheel(u,.174)),.0205,10)
  for(const s of sides){
    strip(carbon,[wheel(.04*s,.004),wheel(.113*s,.007),wheel(.161*s,.022)],.021)
    strip(satin,[wheel(.04*s,-.012),wheel(.103*s,-.012),wheel(.162*s,.008)],.003)
    strip(carbon,[wheel(.015*s,-.048),wheel(.012*s,-.16)],.01)
    strip(trim,[wheel(.021*s,0,-.094),wheel(.178*s,.021,-.094)],.011)
    panel(carbon,[[.085,-.036],[.113,-.045],[.134,.018],[.092,.105],[.077,.095],[.098,.02]],
      (u,v,d)=>wheel(s*u,v,-.051+d),.008)
    rod(gun,wheel(.113*s,0),wheel(.113*s,0,-.05),.01)
  }
  rod(leather,wheel(0,0,-.027),wheel(0,0,.034),.066,32)
  oval(satin,(u,v)=>wheel(u,v,.035),0,0,.06,.06,.0022)
  const gold=gt3Finish('Enamel shield',0xb7984e,.49,.29)
  const scarlet=gt3Finish('Crest inlay',0x8f1b16,.2,.32)
  panel(gold,[[-.016,.018],[.016,.018],[.013,-.009],[0,-.019],[-.013,-.009]],
    (u,v,d)=>wheel(u,v,.035+d),.002)
  for(const s of sides){
    for(let i=0;i<4;i++){
      const v=(s>0?.002:-.009)+i*.0026
      skin(i%2?scarlet:black,[-.001,.001].map(d=>[wheel(s*.004,v+d,.038),wheel(s*.012,v+d,.038)]))
    }
  }
  panel(black,[[0,-.009],[-.005,-.004],[-.005,.007],[.005,.007],[.005,-.004]],(u,v,d)=>wheel(u,v,.038+d),.001)
  for(const [name,z,w,h] of [['Accelerator',track-.133,.057,.154],['Brake',track-.016,.099,.081]]){
    part(name+' pedal',[-.179,-.146,z+.211])
    strip(gun,[[-.804,.55,z],[-.734,.425,z],[-.692,.337,z]],.012)
    box(satin,-.687,.337,z,.026,h,w,.01)
    for(let i=-2;i<=2;i++)box(rubber,-.672,.337+i*h*.162,z,.006,.008,w-.011)
  }
}

// Keep the existing armrests, speaker surrounds and glass. Attach new
// fabric pulls and switch caps directly to the corresponding hinged door.
function gt3DoorTrim(parts){
  const pull=gt3Finish('Lizard Green pull fabric',0x88c744,.025,.72)
  const trim=gt3Finish('Door switchgear',0x111418,.23,.34)
  const bright=gt3Finish('Switch tips',0xb5b8b9,.42,.41)
  const {begin,finish,box,skin,bead}=gt3Builder(group=>group)
  for(const s of [-1,1]){
    const door=parts.find(p=>p.name===(s>0?'Driver':'Passenger')+' front door')
    if(!door)continue
    begin(door.group)
    box(trim,-.203,.683,.764*s,.101,.045,.031,.012)
    const path=[[-.222,.683,.751],[-.224,.638,.713],[-.216,.604,.688],[-.205,.597,.682],
      [-.193,.601,.684],[-.181,.639,.713],[-.185,.683,.751]]
    skin(pull,path.map(([x,y,z])=>[-.01,.01].map(d=>[x+d,y,z*s])))
    bead(pull,[[-.485,.796,.723*s],[.403,.796,.723*s]],.0019)
    box(trim,-.117,.502,.692*s,.138,.018,.067,.007)
    for(const d of s>0?[-1,1]:[0]){
      box(trim,-.118,.514,s*(.691+.014*d),.042,.011,.021)
      box(bright,-.104,.52,s*(.691+.014*d),.006,.003,.02)
    }
  }
  finish()
}

// Measurements in metres from this 991 shell. The glass ends 35-42 mm
// ahead of the carbon lip. Run a continuous black frit into the returned
// lip at each station, keeping the roof, windshield and headliner separable.
function gt3Glass(parts){
  const glass=parts.find(p=>p.name==='Windshield')?.group
  const roof=parts.find(p=>p.name==='Roof panel and side frames')?.group
  if(!glass||!roof)return
  const {begin,skin,finish,box,rod}=gt3Builder(name=>name==='Windshield'?glass:roof)
  const frit=gt3Finish('Bonded upper windshield frit',0x0c1117,.21,.22)
  const seal=gt3Finish('Rubber glass channel',0x111316,.04,.61)
  const liner=gt3Finish('Anthracite headliner fabric',0x29292a,.02,.91)
  const lens=gt3Finish('Reading lamp diffuser',0xc7c6c0,.14,.4)
  // Half width, glass X/Y, roof X/Y. Sample the curved corners more closely.
  const half=[
    [0,-254,1215,-213,1229],[96,-247,1215,-210,1228],[138,-246,1214,-209,1227],
    [167,-244,1213,-205,1226],[273,-237,1208,-201,1221],[358,-227,1201,-191,1214],
    [411,-220,1196,-182,1208],[453,-212,1189,-175,1203],[517,-201,1178,-162,1193],
    [527,-200,1176,-160,1191],[540,-201,1171,-153,1187],[555,-213,1160,-150,1183],
    [571,-243,1140,-151,1175],[583,-268,1124,-147,1169]
  ]
  const line=[...half.slice(1).reverse().map(([z,...p])=>[-z,...p]),...half]
  const row=(t,dx,dy)=>line.map(([z,x,y,u,v])=>[
    (x+(u-x)*t+dx)/1000,(y+(v-y)*t+dy)/1000,z/1000])
  begin('Windshield')
  skin(frit,[row(0,-12,-11),row(0,0,0),row(.73,0,1),row(1,4,0)])
  skin(seal,[row(.7,0,0),row(.82,0,2),row(1,0,2),row(1,13,1),row(1,23,-18),row(1,14,-36),row(0,-5,-15)])
  begin('Roof')
  skin(liner,[row(1,5,-4),row(1,14,-31),row(1,73,-47)])
  const crown=[[-.166,1.204,.55],[-.095,1.226,.55],[0,1.244,.55],[.16,1.258,.545],
    [.28,1.26,.54],[.43,1.252,.533],[.61,1.232,.52],[.77,1.205,.504],[.882,1.181,.49]]
  skin(liner,crown.map(([x,y,w])=>gt3Seq(30,t=>{
    const a=t*2-1
    return [x,y-.042*a*a-.026*a**8,w*a]
  })))
  for(const s of [-1,1]){
    skin(liner,crown.map(([x,y,w])=>[[x,y-.068,w*s],[x,y-.048,(w+.014)*s],[x,y-.02,(w-.017)*s]]))
    box(liner,-.045,1.20,s*.299,.145,.022,.325,.01)
    box(seal,-.046,1.189,s*.297,.083,.006,.152,.003)
    rod(seal,[-.097,1.21,s*.166],[-.097,1.234,s*.166],.009)
    box(lens,-.072,1.196,s*.048,.05,.006,.037,.003)
  }
  box(seal,-.06,1.216,0,.143,.036,.167,.017)
  box(liner,-.042,1.195,0,.045,.009,.034,.004)
  rod(seal,[-.239,1.182,0],[-.179,1.119,0],.012)
  box(seal,-.179,1.101,0,.039,.066,.237,.017)
  box(gt3Finish('Silvered mirror',0x83929d,.62,.17),-.159,1.101,0,.005,.053,.218,.002)
  finish()
}

// Keep the parcel shelf clear of the service flap, air cleaner and two fans.
function gt3Shelf({box,trim},start){
  box(trim,(start+1.484)/2,.812,0,1.484-start,.024,1.13,.011)
  box(trim,1.482,.732,0,.023,.168,1.09,.009)
}

// The donor grouped the rear script with the wing, even though its
// mounting face is the stationary painted tail below the grille.
function fitRearDeck(parts){
  const find=name=>parts.find(p=>p.name===name)?.group
  const lid=find('Trunk lid'),shell=find('Body shell and wheel arches')
  if(!lid||!shell)return
  // The wing is higher than the deck seam, so the default bounds-based
  // trunk axis would pull the whole leading edge away from the glass.
  lid.userData.doorHinge=new T.Vector3(1.55,.992,0)
  moveIslands(lid,shell,null,b=>b.min.x>2.19&&b.min.y>.74&&b.max.y<.771&&
    b.min.z>-.107&&b.max.z<.107)
  // The two pairs of small outboard screws belong to the moving uprights.
  for(const name of ['Driver rear lamp','Passenger rear lamp']){
    const lamp=find(name)
    if(lamp)moveIslands(lamp,lid,null,b=>b.min.x>2.04&&b.max.x<2.115&&
      b.min.y>.81&&b.max.y<.886&&Math.abs(b.min.z)>.54&&Math.abs(b.max.z)<.56)
  }
  // The imported underside includes a solid dummy airbox that runs
  // through the functional fan shroud and filter. Reform just its lower
  // return, keeping the deck skin, grille, upper inlet and wing untouched.
  for(const {geometry:g} of lid.children){
    if(!g.boundingBox)g.computeBoundingBox()
    if(g.boundingBox.min.y>.65)continue
    const p=g.attributes.position
    for(let i=0;i<p.count;i++){
      const x=p.getX(i)
      if(x<1.69||x>2.16||Math.abs(p.getZ(i))>.364)continue
      const underside=.812-.18*Math.max(0,x-1.86)
      if(p.getY(i)<underside)p.setY(i,underside)
    }
    p.needsUpdate=true
    g.computeVertexNormals()
    g.computeBoundingBox()
    g.computeBoundingSphere()
  }
}

function fitGT3(body){
  if(!body)return body
  return {...body,install(part,parts){
    body.install(part,parts)
    const fascia=parts.find(p=>p.name==='Front bumper and grille')?.group
    const hood=parts.find(p=>p.name==='Hood')?.group
    // Both pieces of the crest were authored as bumper islands.
    if(fascia&&hood)moveIslands(fascia,hood,null,b=>b.min.x> -2&&b.max.x< -1.91&&
      b.min.y>.62&&b.max.y<.667&&b.min.z>-.036&&b.max.z<.036)
    fitRearDeck(parts)
    gt3Ties(parts)
    gt3Aprons(parts)
    gt3Glass(parts)
    gt3DoorTrim(parts)
  }}
}

// The service bay sits below the removable cowl panel behind the luggage
// well. PET 902-006 and 902-000 distinguish the battery distributor from
// the footwell fuse carriers. Fuse colours illustrate the hardware only.
function frontService({item,part,low}){
  const Y=[0,1,0],Z=[0,0,1],black=0x15181b,graphite=0x303439,alloy=0xadb1b5,red=0xb62e24
  const battery=item('70 Ah battery, power distributor and fusible links','frame',[-.275,.67,.21])
  battery.box(black,[-1.194,.695,0],[.171,.151,.278],.009)
  battery.box(graphite,[-1.194,.771,0],[.175,.017,.28],.005)
  battery.box(0x54575a,[-1.194,.618,0],[.198,.012,.316],.004)
  for(let i=-3;i<=3;i++)battery.box(0x272b31,[-1.28,.694,i*.039],[.007,.125,.006])
  battery.box(black,[-1.211,.782,0],[.031,.01,.159],.004)
  battery.box(0xb6babe,[-1.168,.781,0],[.041,.004,.099])
  for(const s of [-1,1]){
    battery.disk(alloy,[-1.146,.786,s*.106],Y,.011,.017,12)
    battery.box(s>0?red:graphite,[-1.145,.794,s*.109],[.038,.014,.046],.005)
    battery.disk(alloy,[-1.19,.631,s*.15],Y,.008,.016,6)
  }
  battery.path(black,[[-1.145,.79,-.107],[-1.141,.774,-.17],[-1.19,.71,-.22],[-1.21,.651,-.293]],.006,10,7)
  battery.path(red,[[-1.145,.79,.107],[-1.14,.779,.174],[-1.168,.757,.191]],.008,9,7)
  battery.box(black,[-1.194,.736,.249],[.12,.048,.149],.009)
  for(let i=0;i<5;i++){
    const z=.19+.029*i
    battery.box(0x9c7650,[-1.195,.762,z],[.081,.004,.014])
    battery.box([red,0xc3a151,0x9a4438,0xc9c7ad,0x498171][i],[-1.195,.768,z],[.027,.012,.019],.003)
    for(const x of [-1.225,-1.162])battery.disk(alloy,[x,.766,z],Y,.006,.006,6)
  }
  const loom=item('Footwell fuse panels and power harness','frame',[-.056,.25,.53])
  for(const s of [-1,1]){
    const p=(x,y,z)=>[x,y,s*z]
    loom.box(black,p(-.689,.356,.648),[.159,.175,.031],.006)
    for(let r=0;r<5;r++)for(let j=0;j<8;j++){
      if((r+2*j)%7===0)continue
      const x=-.75+j*.017,y=.301+.028*r
      loom.box([0xb73932,0x326fb1,0xe6ae34,0x4f9162,0xc89c78][(j+r*3)%5],p(x,y,.627),[.013,.021,.013])
      if(!low)loom.box(alloy,p(x,y,.619),[.007,.004,.003])
    }
    const lead=[[-1.154,.758,.30],[-1.081,.715,.339],[-1.043,.674,s*.45],p(-.87,.615,.525),p(-.76,.475,.636),p(-.702,.425,.641)]
    loom.path(black,lead,.01,16,8)
    for(const q of lead.slice(-3))loom.disk(graphite,q,Y,.014,.017,9)
  }
  // Brake air guides descend outboard of the tapered luggage well.
  for(const s of [-1,1]){
    const guide=item((s>0?'Left':'Right')+' NACA brake cooling guide','cooling',[-.14,.245,.59*s])
    guide.path(black,[[-1.259,.753,.269*s],[-1.29,.71,.391*s],[-1.36,.598,.472*s],
      [-1.354,.465,.49*s],[-1.305,.382,.561*s]],.038,14,12)
    guide.disk(graphite,[-1.305,.382,.562*s],Z,.046,.015,18)
  }
  // Side heat exchangers flank the centre radiator on the 991.2.
  for(const s of [-1,1]){
    const radiator=item((s>0?'Left':'Right')+' side radiator and duct','cooling',[-.32,.067,s*.53])
    const p=(u,v)=>[-1.953+.212*u,.36+v,s*(.425+.308*u)]
    radiator.bar(graphite,p(0,0),p(1,0),.049,.267)
    for(let i=-9;i<=9;i++){
      const fin=u=>[-1.979+.212*u,.36+i*.013,s*(.442+.308*u)]
      radiator.bar(0x697077,fin(0),fin(1),.006,.005)
    }
    for(const t of [0,1])radiator.box(black,p(t,0),[.062,.3,.045],.008)
    for(const h of [-.104,.104])radiator.path(black,[p(.04,h),[-1.914,.36+h,s*.405],[-1.921,.37+h,s*.357]],.014,7,8)
  }
  const {begin,skin,finish,box,rod}=gt3Builder(part)
  const felt=gt3Finish('Graphite luggage fabric',0x303135,.015,.94)
  const lip=gt3Finish('Luggage weather seal',0x151617,.03,.62)
  const trim=gt3Finish('Frunk lining',0x222327,.08,.54)
  const steel=gt3Finish('Latch hardware',0xb2b4b6,.71,.32)
  begin('Front luggage compartment and latch',[-.54,.565,0],'frame')
  // Rounded rectangular sections follow the sloping underside of the bonnet.
  const ring=(x,y,a,b,slope)=>gt3Seq(low?24:48,t=>{
    const f=u=>Math.sign(u)*Math.abs(u)**.39
    const u=f(Math.cos(t*2*Math.PI)),v=f(Math.sin(t*2*Math.PI))
    return [x+a*u,y+slope*u,b*v]
  })
  const base=ring(-1.627,.279,.102,.305,0),top=ring(-1.628,.672,.179,.365,.042)
  skin(felt,[base.map(()=>[-1.558,.277,0]),base,ring(-1.629,.327,.118,.326,0),
    ring(-1.635,.543,.139,.354,.02),top])
  skin(lip,[top,ring(-1.621,.681,.194,.372,.042),ring(-1.621,.681,.204,.38,.042),
    ring(-1.621,.667,.211,.388,.042),ring(-1.621,.652,.206,.38,.042),top])
  skin(trim,[ring(-1.621,.66,.209,.384,.042),ring(-1.609,.643,.24,.409,.042),ring(-1.571,.268,.205,.34,0),base])
  box(trim,-1.806,.589,0,.039,.051,.136,.009)
  box(steel,-1.79,.594,0,.018,.028,.065,.004)
  box(lip,-1.779,.596,0,.008,.015,.04,.003)
  box(trim,-1.476,.623,0,.023,.044,.137,.007)
  box(steel,-1.489,.623,0,.006,.023,.091,.003)
  for(const x of [-1.696,-1.665,-1.634,-1.603,-1.572,-1.541]){
    box(felt,x,.28,0,.009,.005,.487,.002)
  }
  for(const s of [-1,1]){
    box(trim,-1.551,.458,s*.341,.17,.092,.015,.006)
    rod(steel,[-1.608,.47,s*.331],[-1.504,.47,s*.331],.005)
    for(const x of [-1.608,-1.504])rod(steel,[x,.446,s*.337],[x,.47,s*.331],.005)
    for(const x of [-1.697,-1.556])rod(lip,[x,.278,s*.213],[x,.286,s*.213],.011)
  }
  finish()
}

// The naturally aspirated RS feeds its filter from both rear quarters.
// The channel flattens over the liner, then turns in and necks down into
// a round connector. Stations are fitted to the 991.2 outer skin in mm.
function gt3Auxiliaries(c){
  frontService(c)
  const {part,item,low}=c
  const {begin,skin,finish}=gt3Builder(part)
  const intake=gt3Finish('Moulded induction duct',0x282a2d,.045,.49)
  const rib=gt3Finish('Duct flanges',0x42444a,.14,.47)
  for(const s of [-1,1]){
    begin((s>0?'Left':'Right')+' quarter intake and airbox duct',[.11,.353,s*.637],'intake')
    // Centre, horizontal radius, vertical radius, section normal yaw.
    const stations=[
      [745,635,816,65,112,-50],[809,676,753,63,94,-38],
      [886,746,716,65,72,-16],[964,809,709,67,51,0],
      [1080,838,705,69,41,0],[1226,851,707,72,37,0],
      [1365,840,706,70,39,0],[1484,808,688,64,42,-9],
      [1564,749,656,61,42,-35],[1618,729,578,55,36,-63],
      [1647,717,497,49,32,-70],[1680,698,407,41,29,-62],
      [1715,680,349,42,42,-85],[1717,676,308,42,42,-90]
    ]
    const section=([x,y,z,a,b,degrees],dr=0)=>gt3Seq(low?12:24,t=>{
      const h=(a+dr)*Math.cos(t*2*Math.PI),v=(b+dr)*Math.sin(t*2*Math.PI),r=degrees*Math.PI/180
      return [(x-h*Math.sin(r))/1000,(y+v)/1000,s*(z+h*Math.cos(r))/1000]
    })
    skin(intake,stations.map(p=>section(p)))
    for(const i of [1,4,6,9,12]){
      const here=stations[i],next=stations[i+1]
      const end=here.map((n,j)=>n+(next[j]-n)*.105)
      skin(rib,[section(here),section(here,3),section(end,3),section(end)])
    }
  }
  finish()
  const Y=[0,1,0],resin=0x212429,edge=0x3a3d40
  // Separate removable trays. Leave the uprights, oil lines and transverse
  // exhaust visible from below. Lower faces sit just above the splitter.
  for(const [a,b,w] of [[-1.93,-.807,.406],[-.8,.784,.676],[.79,1.43,.345]]){
    const x=(a+b)/2
    const pan=item((a< -1?'Front':a<0?'Centre':'Transmission')+' aero undertray','frame',[x*.16,-.6,0])
    pan.box(resin,[x,.129,0],[b-a,.011,w*2],.005)
    for(const s of [-1,1]){
      for(const z of [.36,.82,.96])pan.box(edge,[x,.122,s*w*z],[b-a-.075,.006,.011],.002)
      for(const t of [.055,.34,.66,.945]){
        const p=[a+(b-a)*t,.121,s*w*.903]
        pan.disk(0x111416,p,Y,.015,.006,12)
        pan.disk(0x7c7d7e,[p[0],.117,p[2]],Y,.005,.004,6)
      }
      if(a>0)for(let j=0;j<6;j++){
        const u=a+.14+j*.064
        pan.bar(edge,[u,.122,s*.154],[u+.034,.122,s*.262],.013,.009)
      }
    }
  }
}
// Lower the forward tie beneath the luggage tub. The generic rail-to-rail
// beam would otherwise run straight through the bag space. Carry the rear
// tie ahead of the six intake runners instead of through the cylinder heads.
function gt3Ties(parts){
  const ties=parts.find(p=>p.name==='Floor braces and crossmembers')?.group
  if(!ties)return
  ties.traverse(({geometry})=>{
    if(!geometry)return
    const p=geometry.attributes.position
    for(let i=0;i<p.count;i++){
      if(p.getX(i)<-1.6)p.setY(i,p.getY(i)-.265)
      if(p.getX(i)>1.6){
        p.setX(i,p.getX(i)-.198)
        p.setY(i,p.getY(i)+.103)
      }
    }
    p.needsUpdate=true
    geometry.computeBoundingBox()
    geometry.computeBoundingSphere()
  })
  const {begin,box,finish}=gt3Builder(()=>ties)
  const rail=gt3Finish('Crossmember mounting legs',0x484d53,.6,.49)
  begin(ties.name)
  for(const s of [-1,1]){
    box(rail,-1.64,.34,s*.436,.064,.285,.05,.006)
    box(rail,1.442,.551,s*.436,.064,.123,.05,.006)
  }
  finish()
}

// The Weissach carbon anti-roll bars run below rather than through the
// front luggage floor and the rear transaxle.
function gt3Stabilizer(bar,{front,x,radius:y,sign:d,z,width}){
  const v=z-width/2-.037,h=front ? .198 : .203,u=x+d*.253
  const carbon=0x232629,alloy=0x93999d,Z=[0,0,1]
  bar.disk(carbon,[u,h,0],Z,.015,.81,18)
  for(const s of [-1,1]){
    const end=[x+d*.076,y+.017,s*v]
    bar.path(carbon,[[u,h,s*.398],[u,h,s*.449],[u,h+.043,s*(v-.073)],
      [x+.195*d,y+.015,s*(v-.035)],end],.015,14,9)
    bar.rod(carbon,end,[x+.033*d,y-.076,s*v],.01)
    bar.disk(alloy,[u,h,.423*s],Z,.022,.034)
    bar.bar(alloy,[u,h,.423*s],[u,y+.117,.436*s],.018,.024)
    bar.disk(alloy,end,Z,.018,.033)
  }
}

function gt3Aprons(parts){
  const body=parts.find(p=>p.name==='Body shell and wheel arches')?.group
  if(!body)return
  const {begin,box,skin,rod,finish}=gt3Builder(()=>body)
  const dark=gt3Finish('Moulded service bay liners',0x191b1d,.09,.58)
  const woven=gt3Finish('A-pillar fabric',0x242527,.025,.89)
  const seal=gt3Finish('Glass perimeter seal',0x0c1012,.08,.5)
  begin(body.name)
  // Rear bulkhead follows the lower backlight. The service seal and
  // hinge barrels remain on the body when the wing and deck are raised.
  for(const s of [-1,1]){
    const rim=[[0,.993],[.21,.99],[.39,.983],[.479,.972],[.543,.951],[.62,.91],[.66,.89]]
    skin(dark,rim.map(([z,h])=>[[1.48,.777,s*z],[1.495,h-.014,s*z],
      [1.521,h,s*z],[1.541,h-.016,s*z],[1.531,.764,s*z]]))
    for(let i=1;i<rim.length;i++){
      const [z,h]=rim[i-1],[w,k]=rim[i]
      rod(seal,[1.526,h-.006,s*z],[1.526,k-.006,s*w],.009,8)
    }
    for(const z of [.055,.162,.269,.456]){
      rod(seal,[1.532,.784,s*z],[1.539,.933,s*z],.006,8)
    }
    box(dark,1.534,.953,s*.34,.031,.075,.063,.008)
    rod(seal,[1.55,.992,s*.306],[1.55,.992,s*.374],.014,12)
    // Close the lateral gaps between the glazing return and the A-post.
    const edge=[[-.725,.871,.598],[-.697,.873,.63],[-.665,.88,.654],[-.636,.892,.662],
      [-.606,.909,.664],[-.568,.932,.661],[-.525,.96,.654],[-.407,1.037,.621],
      [-.291,1.11,.587],[-.243,1.14,.571],[-.201,1.178,.517]]
    skin(seal,edge.map(([x,y,z])=>[[x-.004,y-.009,s*(z-.012)],[x,y-.002,s*z],
      [x+.032,y-.009,s*(z+.043)],[x+.071,y-.032,s*(z+.053)]]))
    skin(woven,edge.map(([x,y,z])=>[[x+.008,y-.012,s*(z-.008)],[x+.049,y-.029,s*(z-.022)],
      [x+.09,y-.052,s*(z+.012)],[x+.104,y-.059,s*(z+.051)]]))
    skin(woven,[[[-.72,.878,.584*s],[-.662,.868,.697*s],[-.526,.867,.735*s]],
      [[-.721,.809,.54*s],[-.673,.788,.684*s],[-.533,.762,.726*s]]])
    // Removable footwell covers stay with the trim when the fuses spread out.
    box(woven,-.684,.356,.615*s,.196,.198,.01,.004)
    box(seal,-.653,.416,.609*s,.041,.009,.004,.002)
    // Wheelhouse returns under the front lid and outer flanks of the fan carrier.
    skin(dark,[[-1.913,.588,.351],[-1.825,.615,.38],[-1.66,.652,.386],[-1.526,.684,.386],
      [-1.452,.706,.368],[-1.383,.721,.327]].map(([x,y,z])=>[[x,y-.109,s*z],
      [x,y-.006,s*z],[x,y,s*(z+.031)],[x,y-.019,s*.495],[x,y-.168,s*.51]]))
    skin(dark,[[1.53,.773,.385,.63],[1.66,.783,.386,.669],[1.78,.719,.516,.674],
      [1.9,.654,.483,.65],[2.03,.62,.44,.62],[2.14,.551,.4,.54]].map(([x,y,z,w])=>
        [[x,y-.165,s*z],[x,y,s*z],[x,y+.005,s*(z+.022)],[x,y+.034,s*w],[x,y-.182,s*w]]))
    for(let i=0;i<4;i++)box(dark,1.775+i*.025,.729-i*.013,s*.555,.009,.017,.069,.004)
    rod(seal,[1.89,.624,s*.49],[2.065,.528,s*.465],.019)
  }
  skin(dark,[[-1.985,.55],[-1.925,.562],[-1.84,.594],[-1.825,.611],[-1.815,.557]].map(([x,y])=>[[x,y,-.424],[x,y,.424]]))
  for(const s of [-1,1]){
    const edge=[[1.902,.743],[1.934,.731],[1.991,.706],[2.032,.663],[2.071,.564],[2.08,.522]]
    skin(dark,edge.map(([x,y])=>[[x,y+.042,0],[x,y+.035,.076*s],[x,y,.098*s],
      [x,y,.116*s],[x,y,.426*s],[x,y-.021,.497*s]]))
    for(const z of [.12,.152,.391,.418]){
      for(let i=1;i<edge.length;i++){
        const [x,y]=edge[i-1],[u,v]=edge[i]
        rod(seal,[x,y,s*z],[u,v,s*z],.006,8)
      }
    }
    for(const z of [.19,.25,.31,.37]){
      rod(seal,[1.911,.742,s*z],[1.991,.709,s*z],.009,8)
    }
  }
  box(dark,2.082,.492,0,.06,.104,.987,.014)
  finish()
}


export function loadCar(studio){
  // Reuse the progressively loaded archive. Direct loads take the same path
  // without forcing every model to import the 991-specific fittings.
  const takeBody=async()=>fitGT3(await (studio.takeBody?studio.takeBody():
    import('./cars/fleetBody.js').then(m=>m.loadFleet('gt3rs',studio))))
  return touringCar({...studio,takeBody},'gt3rs',config,{
    transmission:pdk,coupe:true,plumbing,coolantPath,exhaust,fuelTank,details,darkRoof:true,
    interior:gt3Cabin,stabilizer:gt3Stabilizer,cargoLiner:gt3Shelf,wheel:gt3Wheel,brakes:gt3Brakes,auxiliaries:gt3Auxiliaries,
  },['all','engine','valves','intake','gearbox','drive','suspension','brakes','all'])
}
