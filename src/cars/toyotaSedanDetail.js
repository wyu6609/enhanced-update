import * as T from 'three'
import {Casting,X,Y,Z,rot} from './castings.js'

// Model years match the showroom. Toyota US product releases for the 2020
// Camry XLE, 2024 TRD, 2025 hybrid and both SEs document the equipment.
// https://pressroom.toyota.com/toyota-unveils-the-powerful-and-purely-hybrid-next-generation-camry/
// https://pressroom.toyota.com/camry-trd-and-avalon-trd-bring-track-inspired-styling-and-performance-to-the-streets/
// https://pressroom.toyota.com/driving-and-design-highlight-the-all-new-2020-toyota-corolla/
// https://pressroom.toyota.com/vehicle/2024-toyota-corolla-hatchback/
// Local sections were measured on the installed meshes, in mm. Trim,
// castings and harness routes are visual fits, not workshop diagrams.
// Header X, Y at centre followed by change at 540 mm from the centre.
// Backrest X at Y = 600, 650, ... 1000. The V6 cabins use different seats.
const fit={
  camry2020:{
    header:[-320,1358,52,-13],seat:424,back:[-16,-12,3,13,18,32,42,52,62],
    tint:0xbda890,tray:[-1555,805,390],fuse:[-1745,775,500],
    cargo:[1575,2255,538,523],box:[-1597,218,243],can:[1987,351,553],
    pan:[-910,391,175],rim:[229,102],disc:[155,140],pin:[46,46],
  },
  camry:{
    header:[-324,1346,48,-17],seat:405,back:[206,224,243,263,284,303,313,320,333],
    tint:0xc92b35,tray:[-1550,773,388],fuse:[-1742,744,502],
    cargo:[1560,2255,587,500],box:[-1597,218,243],can:[1998,300,553],
    pan:[-912,371,180],rim:[241,108],disc:[164,140],pin:[46,46],
  },
  camryhybrid:{
    header:[-328,1364,52,-18],seat:402,back:[223,243,263,283,303,330,334,347,363],
    tint:0xb1b7bd,tray:[-1821,798,383],cargo:[1590,2240,552,492],
    box:[-1538,294,155],can:[1983,250,463],pan:[-872,418,171],
    rim:[241,100],disc:[155,140],pin:[52,42],
  },
  corolla:{
    header:[-376,1345,60,-22],seat:393.5,back:[-178,-178,-178,-178,-178,-178,-178,-178,-178],
    tint:0x507dbe,tray:[-1745,783,352],fuse:[-1610,737,502],
    cargo:[1460,2106,533,455],box:[-1579,233,226],can:[1798,256,419],
    pan:[-842,392,177],rim:[229,102],disc:[145,140],pin:[51,42],
  },
  corollahatch:{
    header:[-320,1360,0,-35],seat:393.5,back:[-282,-282,-282,-282,-282,-282,-282,-282,-282],
    tint:0xb73739,tray:[-1710,772,353],fuse:[-1578,723,494],
    cargo:[1450,1830,509,477],box:[-1549,230,226],can:[1567,251,421],
    pan:[-807,375,172],rim:[203,89],disc:[145,140],pin:[51,42],
  }
}

const coal=0x14171a,trim=0x282c32,iron=0x525b62,silver=0xb0b5b7,alloy=0x8e969b
const red=0xc82731,smoke=0x353940,ice=0xd6e3ea,sides=[-1,1]
const seq=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))

// No per-frame work. All strips belonging to one component are indexed
// into one casting. Use the owner's transform for wheel and door movement.
class Detail extends Casting {
  sheet(color,rows){
    const data=[],index=[],cols=rows[0].length
    for(const [j,row] of rows.entries())for(const [i,p] of row.entries()){
      data.push(...p)
      if(!i||!j)continue
      const v=j*cols+i
      index.push(v-cols-1,v-1,v,v-cols-1,v,v-cols)
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(data,3))
    geo.setIndex(index)
    geo.computeVertexNormals()
    this.put(geo,color)
  }
  band(color,path,axis,width){
    this.sheet(color,path.map(p=>sides.map(s=>p.map((v,i)=>v+axis[i]*s*width/2))))
  }
  bolt(p,axis=Y,r=5){this.disk(silver,p,axis,r,4,6)}
}

function electrical({find,make,add,f,low,hybrid}){
  const [bx,by,bz]=f.tray
  const body=find(/^(?:12 V battery, tray|Powertrain junction and relay)/)
  if(!body)return
  // XV80 already has an underhood relay carrier. Place its upper bus on
  // that carrier. Petrol cars use a separate unit beside the battery.
  const g=hybrid?add(body):make('Engine room fuse block, relays and feed','engine',[-.19,.42,.47])
  const [x,y,z]=hybrid?[bx,by+14,bz]:f.fuse
  const p=(a,b,d)=>[x+a,y+b,z+d]
  if(!hybrid){
    g.box(coal,p(0,-37,0),[189,73,109],7)
    for(const s of sides){
      g.box(trim,p(s*80,-65,0),[19,60,124])
      g.bolt(p(s*80,-32,-56))
    }
    g.path(coal,[[bx-81,by+16,bz-41],[bx-110,by+7,bz-32],[bx-110,by-12,z-88],p(-68,-19,-53)],6,10,6)
  }
  g.box(iron,p(0,3,0),[185,7,106])
  for(const d of sides)g.box(trim,p(0,9,d*52),[186,12,5])
  for(let i=0;i<4;i++){
    const a=-67+43*i
    g.box(i===1?0x748793:trim,p(a,18,-26),[35,23,31],low?0:3)
    g.box(coal,p(a,30,-26),[25,2,2])
  }
  const colors=[0xba413b,0x467ca5,0xdcb63c,0x81a184,0xa9977e]
  for(let j=0;j<2;j++)for(let i=0;i<10;i++){
    const a=-76+17*i,d=10+23*j
    g.box(colors[(i+3*j)%5],p(a,12,d),[12,11,17])
    if(!low)g.box(silver,p(a,18,d),[2,1,9])
  }
  for(let j=0;j<2;j++){
    const end=[-1110,570,448+18*j]
    g.path(coal,[p(90,-22,10+j*22),p(128,-58,5+j*26),[-1335,660,431+22*j],end],j?5:8,12,6)
    g.box(iron,end,[32,29,17])
  }
  if(!hybrid)return
  // 2025 US Camry owner's manual, 6-3 p.391. The 12 V battery is on
  // the right of the trunk, separate from the under-seat traction pack.
  const a=make('Right trunk 12 V battery and positive lead','frame',[.61,.107,-.52])
  const q=(x,y,z)=>[2000+x,524+y,-634+z]
  a.box(trim,q(0,-7,0),[265,16,173])
  a.box(coal,q(0,83,0),[234,164,142],7)
  a.box(iron,q(0,167,0),[236,13,147],4)
  a.box(ice,q(-64,174,0),[69,2,70])
  a.box(alloy,q(0,178,0),[19,8,166])
  for(const s of sides){
    a.rod(iron,q(0,-6,s*80),q(0,186,s*80),4,4,6)
    a.bolt(q(0,185,s*80))
    a.disk(silver,q(85*s,181,43),Y,9,19)
  }
  a.box(red,q(-85,186,43),[42,17,38],4)
  a.path(coal,[q(85,185,43),q(123,169,73),q(132,147,80)],6,8,6)
  a.path(coal,[q(-85,185,43),q(-145,151,59),[1711,558,-558],[1400,557,-522],[1045,421,-522],
    [727,274,-562],[-665,261,-568],[-907,533,-452],[-1076,653,345],p(81,-22,-38)],6,25,6)
}

function engine({id,find,add,f,v6,hybrid,low}){
  const cover=add(find(/^(V6 acoustic cover|M20A-FKS acoustic|A25A-FXS acoustic)/))
  if(v6){
    // ACIS cover crowns over the intake plenum between the two banks.
    for(const s of sides){
      for(const u of [0,1,2]){
        const path=seq(6,t=>{
          const dx=-79+t*204
          return [-1596+dx,810-43*(dx/222)**2,-163+s*(127+17*u+9*t)]
        })
        cover.band(iron,path,Z,6)
      }
      cover.disk(coal,[-1493,800,-163+143*s],Y,12,7)
      cover.bolt([-1493,805,-163+143*s])
    }
    const duct=add(find(/^Duct and panel air cleaner/))
    for(const s of sides){
      duct.box(silver,[-1799+s*75,683,336],[6,24,24])
      duct.box(iron,[-1799+s*73,690,336],[11,4,26])
    }
  }else{
    const cx=hybrid?-1623:id==='corolla'?-1563:-1532.5
    const h=hybrid?867:id==='corolla'?831.5:829
    const z=hybrid?-162:-140
    for(const [dx,a,b] of [[0,19,31],[7,7,23],[0,18,7]]){
      cover.path(silver,seq(16,t=>[cx-27+dx+a*Math.cos(t*6.2832),h+1,z+b*Math.sin(t*6.2832)]),1.5,16,4)
    }
    // Visible high-voltage harness and inverter cover on the A25A-FXS.
    if(hybrid){
      const pc=add(find(/^Traction inverter and converter/))
      for(const s of sides){
        pc.box(alloy,[-1559+s*141,688,183],[13,14,230])
        for(const d of sides)pc.bolt([-1559+s*141,697,183+d*95])
      }
      pc.box(0xeb9518,[-1568,693,183],[53,4,74])
      for(let j=-1;j<=1;j++)pc.box(coal,[-1568+j*8,696,183],[2,2,42])
    }
  }
  const [x,y,z]=f.box
  if(hybrid){
    const housing=add(find(/^Sectioned hybrid transaxle case/))
    // Annular bosses along the MG1 axis. Leave the stator aperture open.
    for(const [r,depth] of [[86,202],[86,229]]){
      housing.lathe(iron,[-1623,386.5,depth],Z,[[r,-3],[r+4,-3],[r+4,3],[r,3]],low?16:26)
    }
    housing.disk(alloy,[-1623,y+3,221],Y,14,10)
    housing.disk(iron,[-1623,y-4,221],Y,8,7,6)
  }else{
    const pan=add(find(v6?/^ATF strainer/:/^Hydraulic control body/))
    const a=v6?82:71,b=v6?99:78
    for(let i=-3;i<=3;i++)pan.box(iron,[x+i*16,y-2,z],[6,6,2*b-17])
    for(const s of sides)for(const t of [-1,0,1])pan.bolt([x+s*a,y-1,z+b*t])
    pan.disk(alloy,[x+54,y-5,z-43],Y,10,8,6)
  }
}

function runningGear({find,add,make,v6,trd,hybrid,low,f}){
  for(const s of sides)for(const front of [true,false]){
    const corner=(front?'Front ':'Rear ')+(s>0?'left ':'right ')
    const tire=find(new RegExp('^'+corner+'.*wheel and'))
    const pivot=tire?.group.children[0]
    const caliper=find(new RegExp('^'+corner+'.*caliper'))
    if(!pivot||!caliper)continue
    const index=front?0:1,r=f.disc[index],height=f.pin[index]
    const [x,y,z]=pivot.position.toArray().map(v=>v*1000)
    const clamp=add(caliper)
    const face=(a,b,d)=>[x+(front?1:-1)*(r-(v6?22:24)+a),y+b,z+s*(height+d)]
    for(const side of sides){
      clamp.disk(iron,face(-11,side*49,-3),Z,8,9,8)
      clamp.bolt(face(-11,side*49,2),Z)
      clamp.box(trd?0xc8282d:alloy,face(7,side*31,-1),[32,11,7])
    }
    clamp.band(trd?iron:silver,[face(-9,-37,3),face(-4,-20,5),face(-4,20,5),face(-9,37,3)],X,4)
    // These strips live in the local rim coordinates, never on the caliper.
    const rim=add(tire,pivot)
    const [radius,lip]=f.rim
    const n=low?20:36
    rim.lathe(trd?iron:silver,[0,0,0],Z,[[radius-4,lip],[radius-3,lip+3],[radius-1,lip+3]],n)
    for(let j=0;j<(low?2:5);j++){
      const a=.68+.071*j
      rim.box(iron,[(radius-20)*Math.cos(a),(radius-20)*Math.sin(a),-lip+32],[5,14,18],0,rot(Z,a))
    }
    if(v6){
      const valve=[(radius-16)*.707,(radius-16)*.707,lip-9]
      rim.disk(coal,valve,Z,5,29,7)
      rim.disk(alloy,[valve[0],valve[1],lip+3],Z,4,7,6)
    }
  }
  const [a,b,h]=f.pan
  const floor=make((trd?'TRD':v6?'XV70':hybrid?'XV80':'E210')+' sill trays and fasteners','frame',[0,-.43,.085])
  for(const s of sides){
    const p=(x,dy,z)=>[x,h+dy,s*z]
    // Leave the tunnel, exhaust path, rear battery and TRD braces exposed.
    floor.box(trim,p((a+b)*.5,0,438),[b-a,8,328])
    for(const z of [293,334,546,588])floor.box(iron,p((a+b)*.5,-4,z),[b-a-48,5,7])
    for(const z of [314,568])for(const t of [.047,.48,.952]){
      floor.disk(coal,p(a+t*(b-a),-5,z),Y,12,4,10)
      floor.bolt(p(a+t*(b-a),-7,z))
    }
    if(!v6&&s<0)continue
    const can=add(find(v6?new RegExp('^'+(s>0?'Left':'Right')+' (TRD cat-back|rear silencer)'):/^Rear silencer and tailpipe/))
    const [x,y,z]=f.can
    const q=(dx,dy,dz)=>[x+dx,y+dy,s*(z+dz)]
    const d=v6?74:64,w=v6?115:166
    // Pressed silencer shell, seam, welded hangers and the rubber isolator.
    for(const dx of [-80,80])can.box(alloy,q(dx,-d,0),[13,5,w*2-64])
    for(const k of sides){
      can.box(iron,q(0,0,k*w),[277,8,5])
      can.rod(alloy,q(115,28,k*(w-22)),q(118,92,k*(w-8)),6,6,7)
      can.disk(coal,q(118,103,k*(w-8)),X,21,20,10)
      can.rod(iron,q(118,117,k*(w-8)),q(118,161,k*w),6,6,7)
    }
  }
}

function headerAndCargo({id,f,find,add,make,hatch,trd,compact,hybrid,low}){
  const glass=find(/^(Laminated )?[Ww]indshield$/)
  if(glass){
    const rubber=add(glass),[x,y,dx,dy]=f.header
    const front=(a,b)=>seq(low?18:36,t=>{
      const z=(t*2-1)*(compact?529:576),u=(z/540)**2
      return [x+u*dx+a,y+u*dy+b,z]
    })
    // The hatch has its own outer moulding. Only line its cabin return.
    rubber.sheet(coal,[front(-16,-12),front(0,hatch?-5:-1),front(13,hatch?-6:3),
      front(32,-3),front(61,-20),front(56,-32),front(0,-16)])
    if(compact){
      const base=front(32,-5),back=front(165,25)
      rubber.sheet(smoke,[front(12,-18),front(33,-28),front(76,-23),front(126,0),back,base])
      rubber.box(trim,[x+76,y-26,0],[106,21,174],7)
      for(const s of sides){
        rubber.box(0xc8c5b8,[x+68,y-37,50*s],[59,4,48])
        rubber.box(smoke,[x+103,y-43,300*s],[119,15,318],7,rot(Z,.22))
        rubber.rod(coal,[x+64,y-36,s*155],[x+64,y-12,s*155],6,6,7)
      }
      if(hatch){
        rubber.rod(coal,[x-14,y-24,0],[x+16,y-115,0],11)
        rubber.box(trim,[x+16,y-122,0],[31,67,218],14)
        rubber.box(0x8b969c,[x+32,y-121,0],[4,54,199])
      }
    }
  }
  const cargo=make(hatch?'Cargo deck, loading sill and luggage hooks':'Trunk mat, luggage hooks and pull tab','cab',[.44,.435,0])
  const [a,b,y,w]=f.cargo
  if(hatch){
    // The hatch has a shorter rear overhang and needs a raised load deck.
    cargo.box(trim,[(a+b)/2,y-16,0],[b-a,32,w*2],12)
    cargo.box(smoke,[b+17,y-21,0],[42,49,974],9)
    for(const s of sides)cargo.box(coal,[(a+b)/2,y-114,s*(w-64)],[b-a-19,169,40])
    for(let i=-9;i<=9;i++)cargo.box(iron,[b+17,y+4,i*43],[29,5,6])
  }
  cargo.box(coal,[(a+b)/2,y+3,0],[b-a,6,w*2],3)
  cargo.box(trim,[(a+b)/2,y+7,0],[b-a-18,4,w*2-20])
  cargo.box(coal,[b-72,y+11,0],[53,7,123])
  cargo.box(iron,[b-72,y+16,0],[27,4,76])
  for(const s of sides){
    cargo.box(trd?red:smoke,[(a+b)/2,y+10,(w-16)*s],[b-a-30,3,4])
    for(const x of [a+38,b-38]){
      const z=(w-48)*s
      cargo.box(coal,[x,y+13,z],[39,7,25])
      cargo.path(alloy,[[x-13,y+14,z],[x-13,y+27,z],[x+13,y+27,z],[x+13,y+14,z]],3,8,5)
    }
  }
  if(hybrid){
    // Removable carpeted enclosure over the positive terminal and vent.
    cargo.box(trim,[2000,640,-634],[315,221,209],20)
    cargo.box(smoke,[2000,741,-634],[277,24,191],8)
    cargo.box(coal,[1998,754,-558],[51,5,16])
  }
  if(trd){
    // TRD fixed rear seat back reinforcement.
    const brace=make('TRD rear seat back reinforcement','frame',[.32,.108,-.385])
    for(const s of sides){
      brace.bar(iron,[1292,591,s*498],[1382,862,-s*463],19,26)
      brace.box(iron,[1292,591,s*498],[67,35,51])
      brace.bolt([1292,609,s*498])
    }
  }
}

function seatsAndDoors({id,f,find,add,compact,trd,hybrid,hatch,low}){
  const xle=id==='camry2020'
  for(const s of sides){
    const side=s>0?'Driver':'Passenger',loc=s>0?'Left':'Right'
    const label=hybrid||hatch?loc:side
    const seat=add(find(compact?new RegExp('^Row 1 seat '+(s>0?2:1)+'$'):new RegExp('^'+label+' front seat$')))
    const z=f.seat*s
    const centre=compact?108:84
    for(const d of sides){
      const path=f.back.map((x,i)=>[x-4,600+50*i,z+centre*d])
      seat.band(f.tint,path,Z,3.5)
      if(!low)seat.band(trim,path.map(([x,y,u])=>[x-1,y,u+5*d]),Z,2)
    }
    if(trd){
      // Three red stitched letters on the existing head restraint.
      const at=(u,v)=>[290-v*.13,1136+v,z+u]
      for(const points of [[[-54,14],[-22,14]],[[-38,14],[-38,-13]],
        [[-15,-13],[-15,14],[10,14],[12,1],[-15,1]],[[3,1],[14,-13]],
        [[21,-13],[21,14],[47,14],[53,7],[53,-7],[47,-13],[21,-13]]]){
        for(let j=1;j<points.length;j++)seat.bar(red,at(...points[j-1]),at(...points[j]),4,4)
      }
    }
    const x=xle?79:trd?334:hybrid?345:hatch?-216:-118
    const outer=compact?249:282
    // Keep the belt and receptacle with each seat while inspecting the cabin.
    seat.band(trd?red:trim,[[x-46,378,z+outer*s],[x-31,608,z+outer*s],[x+4,883,z+outer*s],
      [x+49,1020,z+(outer-21)*s],[x+96,1000,z+(outer-21)*s]],Z,39)
    seat.box(iron,[x+60,1011,z+(outer-21)*s],[41,24,53],5)
    if(compact){
      const xf=f.back[0],base=hatch?490:495
      for(let i=0;i<6;i++){
        seat.box(smoke,[xf-2,591+i*65,z],[4,3,214])
        seat.box(smoke,[xf-114-i*35,base+1,z],[3,3,249])
      }
      for(const d of sides)seat.box(f.tint,[xf-170,base+1,z+d*121],[265,3,3])
      seat.box(coal,[xf-42,base-14,z-s*246],[35,81,25],6)
      seat.box(red,[xf-42,base+28,z-s*246],[29,7,20])
    }
    for(const rear of [false,true]){
      const host=find(new RegExp('^'+label+(rear?' rear':' front')+' door'+(compact?'':' card')+'$'))
      if(!host)continue
      const card=add(host)
      if(hatch){
        // The hatch shell has no imported inner trim. Stop its leading and
        // trailing edges short of the door split and rear wheel sweep.
        const start=rear?193:-849,end=rear?910:106
        const centre=(start+end)*.5
        card.sheet(trim,[[start,338],[start+132,293],[end-166,293],[end,518]].map(([u,h])=>[
          [u,h,833*s],[u,h+35,758*s],[u,642,740*s],[u,830,767*s],[u,899,818*s],[u,876,852*s]
        ]))
        card.box(iron,[centre,765,760*s],[end-start-52,16,24],6)
        card.box(smoke,[centre,638,722*s],[end-start-153,72,105],25)
        card.box(coal,[centre-107,774,738*s],[115,38,21],8)
        card.box(silver,[centre-107,771,729*s],[87,13,15],5)
        card.disk(coal,[start+188,474,748*s],Z,85,24,18)
        if(!low)for(let i=-4;i<=4;i++)card.box(iron,[start+188,474+i*14,735*s],[128-4*i*i,4,4])
      }
      const shift=rear?(hatch?808:1020):0
      const [x,y,w]=compact?(hatch?[-426,675,708]:[-394,665,688]):
        xle?[-414,663,715]:[-325,683,711]
      const at=(a,b,c)=>[x+a+shift,y+b,(w+c)*s]
      const n=rear||s<0?1:4
      card.box(coal,at(0,0,0),[n===1?69:105,17,46],5)
      for(let j=0;j<n;j++){
        const u=n===1?0:j<2?-21:21,v=n===1?0:j%2?11:-11
        card.box(iron,at(u,9,v),[29,7,15],2)
        card.box(ice,at(u-7,13,v),[3,1,8])
      }
      if(!compact||hatch)card.box(f.tint,at(82,-48,-18),[267,3,5])
    }
  }
}

function cockpit({id,add,find,compact,hatch,hybrid,trd,low}){
  const xle=id==='camry2020'
  const consoleBody=add(find(/^(?:Center console|Gear selector and centre console|Console and selector)/))
  const rear=xle?325:hybrid?232:trd?199:hatch?-92:12
  const h=compact?465:474
  consoleBody.box(trim,[rear,h,0],[34,57,126],8)
  // Recessed sockets on the aft face of the tunnel console.
  for(const s of sides){
    const w=hybrid||hatch?12:17
    consoleBody.box(alloy,[rear+17,h,s*27],[4,9,w],2)
    consoleBody.box(coal,[rear+19,h,s*27],[3,6,w-3])
    consoleBody.box(iron,[rear+21,h,s*27],[2,2,w-5])
  }
  if(xle){
    for(const s of sides){
      consoleBody.box(iron,[326,540,s*52],[16,61,99],5)
      consoleBody.box(coal,[333,540,s*52],[6,52,91])
      for(let i=-2;i<=2;i++)consoleBody.box(smoke,[337,540+i*9,s*52],[5,3,88])
      consoleBody.box(silver,[341,540,s*52],[6,6,24])
    }
  }
  // Preserve the original imported Camry displays and wheel controls.
  if(!(compact||xle))return
  const wheel=add(find(/^Steering wheel/))
  const x=xle?-370:hatch?-622:-518,y=xle?829:hatch?813:800,z=xle?386:391
  const dash=add(find(compact?/^Dashboard and climate/:/^Touchscreen and climate/))
  const panel=xle?-477:x-213,screen=xle?915:y+100
  if(compact){
    for(const [dy,a,b] of [[0,14,22],[4,5,19],[-1,13,5]]){
      wheel.path(silver,seq(20,t=>[x+33,y+dy+a*Math.cos(t*6.2832),z+b*Math.sin(t*6.2832)]),1.2,20,4)
    }
  }
  for(const s of sides){
    if(compact){
      wheel.bar(iron,[x-26,y,z+40*s],[x-47,y+4,z+113*s],18,13)
      wheel.box(alloy,[x-48,y+26,z+113*s],[9,81,28],4,rot(X,s*.14))
      wheel.box(coal,[x-43,y+51,z+117*s],[2,3,13])
      if(s<0)wheel.box(coal,[x-43,y+51,z+117*s],[2,13,3])
      for(let j=-1;j<=1;j++){
        wheel.box(trim,[x+25,y+j*14,z+s*65],[15,13,29],4)
        wheel.box(ice,[x+33,y+j*14,z+s*65],[2,2,j?6:10])
      }
      const tick=(t,r)=>{
        const a=-2.23+t*4.46
        return [x-170,y+71+r*Math.cos(a),382+63*s+r*Math.sin(a)]
      }
      for(let i=0;i<=24;i++){
        if(low&&i%3)continue
        dash.bar(s===1&&i>19?red:ice,tick(i/24,i%3?47:41),tick(i/24,51),2,2)
      }
      dash.disk(iron,[x-208,y-50,s*99],X,22,21,18)
      dash.disk(coal,[x-196,y-50,s*99],X,19,7,18)
      dash.box(ice,[x-192,y-36,s*99],[2,6,2])
    }
    dash.box(s===1?0x5380a9:red,[panel,screen-42,s*101],[3,4,16])
  }
  // A physical screen treatment with a transport key, waveform and scrubber.
  for(let i=0;i<16;i++){
    dash.box(0x6996b4,[panel,screen+2,-51+i*7],[3,9+21*Math.sin(i*.7)**2,3])
  }
  dash.box(iron,[panel,screen-27,0],[3,2,128])
  dash.box(ice,[panel+2,screen-27,38],[2,2,52])
  dash.disk(ice,[panel+4,screen-27,12],X,4,2,8)
}

function cooling({find,add,v6,hybrid,hatch,low}){
  const core=add(find(/^Radiator (?:and pressure cap|core and coolant end tanks)/))
  const x=v6?-2028:hybrid?-2188:hatch?-2025:-2061
  const y=v6?432:hybrid?437:hatch?411:414
  const w=v6?466:435
  for(let j=-8;j<=8;j++)core.box(iron,[x,y+j*22,0],[5,3,w*2])
  if(!low)for(let j=-16;j<=16;j++)core.box(trim,[x-2,y,j*26],[3,355,2])
  for(const s of sides){
    for(const j of [-1,0,1]){
      core.box(coal,[x+26,y+j*135,s*(w+18)],[61,12,38])
      core.bolt([x-6,y+j*135,s*(w+18)],X,6)
    }
  }
}

export function toyotaSedanDetail({id,parts,part,profile}){
  const f=fit[id]
  if(!f)return
  const pending=new Map()
  const find=re=>parts.find(p=>re.test(p.name))
  function add(entry,target=entry?.group){
    if(!target)return new Detail()
    if(!pending.has(target))pending.set(target,{entry,detail:new Detail()})
    return pending.get(target).detail
  }
  function make(name,system,offset){
    const group=part(name,system,offset)
    return add({name,system,group})
  }
  const trd=id==='camry',hybrid=id==='camryhybrid',hatch=id==='corollahatch'
  const options={id,f,find,add,make,trd,hybrid,hatch,compact:hatch||id==='corolla',
    v6:trd||id==='camry2020',low:profile?.tier==='Low'}
  electrical(options)
  engine(options)
  cooling(options)
  runningGear(options)
  headerAndCargo(options)
  seatsAndDoors(options)
  cockpit(options)

  const hardware=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness:.46,roughness:.45})
  const interior=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness:.095,roughness:.73})
  for(const [target,{entry,detail}] of pending){
    if(!detail.parts.length)continue
    const mesh=detail.bake(target,entry.system==='cab'||entry.system==='body'?interior:hardware)
    mesh.scale.setScalar(.001)
    mesh.name=entry.name+' detail'
    entry.bounds=undefined
  }
}
