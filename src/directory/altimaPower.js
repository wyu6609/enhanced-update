import {splashShield} from './altimaTrim.js'
import {X,Y,Z,add,circle} from '../cars/castings.js'

// US 2024 Altima S, PR25DD. Nissan's 2.5 L specifications, owner manual
// drawing LDI3652 and SAE 2019-01-1199. Mounts, hose paths, chain pitch
// and component sections are illustrative. Local engine coordinates in mm.
// https://usa.nissannews.com/en-US/releases/2024-nissan-altima-press-kit
// https://doi.org/10.4271/2019-01-1199
const black=0x15191e,poly=0x292d33,rubber=0x373c42,iron=0x525963
const cast=0x929ca0,alloy=0xc3cbce,brass=0xc79a52,yellow=0xffc626
const pair=[-1,1]

export function altimaPower(config){
  const {motor,running,design}=config
  Object.assign(motor,{
    engine:'PR25DD',electricIntakeVTC:true,compression:12,chamberHeight:100/11,
    // Connect to the two CVT8 warmer stubs in variableDrive, in crank coordinates.
    warmerPort:s=>[-169,34,440+s*24],
    coolant:[[-1.715,.6122,-.26],[-1.72,.3772,-.206]],
    firing:[1,3,4,2],airbox:[-182,305,480],exhaust:[[-1.309,.248,-.084]]
  })
  Object.assign(running,{radiatorX:-2.111,radiatorY:.469,radiatorWidth:.808})
  Object.assign(design,{
    timing:{dual:true,chain:true,covers,drive:chainDrive,
      phasers:{intake:'electric CVTCS actuator',exhaust:'hydraulic CVTCS phaser'},
      crank:({gear,crankEnd})=>gear(iron,-crankEnd-23,15,15),
      sprocket:({gear,crankEnd})=>gear(brass,-crankEnd-23,30,30)},
    plumbing,accessoryDrive,auxiliaries:service,coolantPath
  })
  return config
}

function covers({surface,head,deck,row,crankEnd}){
  const top=deck+124
  surface(head('PR25DD valve cover and coil packs',.22,.39,true),({box,disk,tube})=>{
    box(black,0,top-35,0,185,10,2*crankEnd+16)
    box(poly,0,top-18,0,163,33,2*crankEnd+9)
    for(const side of pair){
      box(black,side*54,top,0,42,14,2*crankEnd)
      for(let i=-2;i<=2;i++){
        const z=i*94
        disk(rubber,side*79,top-10,z,11,24,0)
        disk(alloy,side*79,top+4,z,6,6,0,6)
      }
    }
    for(const {z} of row){
      disk(rubber,0,top-23,z,12,71,0)
      disk(iron,0,top+6,z,17,12,0)
      box(black,0,top+16,z,34,22,39)
      box(poly,24,top+16,z,23,17,22)
      box(cast,29,top+24,z,8,3,15)
      disk(alloy,-21,top+9,z,5,10,0,6)
      tube(poly,4,[[29,top+17,z],[40,top+23,z],[46,top+14,z+16]])
    }
    const x=-51,z=-114
    disk(black,x,top+10,z,27,21,0)
    disk(iron,x,top+21,z,21,3,0)
    box(black,x,top+25,z,43,9,11)
    for(const dx of [-9,0,9])box(cast,x+dx,top+30,z,3,1,6)
    tube(black,8,[[57,top,134],[58,top+53,145],[-55,top+55,162],[-154,top+11,198]])
  },true)
}

function chainDrive({surface,unit,deck,crankEnd}){
  const y=deck+81,z=-crankEnd-23
  surface(unit('Primary timing chain, guides and hydraulic tensioner',[-.07,.06,-.25]),({beam,disk,circle})=>{
    for(const s of pair){
      beam(iron,z,[s*16,0],[s*64,y],7,12)
      beam(brass,z,[s*25,47],[s*58,y-42],5,16)
      for(let j=1;j<33;j++){
        const f=j/33
        disk(alloy,s*(16+48*f),y*f,z-7,2.7,3,'z',6)
      }
      circle(iron,s*33,y,z,31,5,8,12,20)
    }
    for(let i=0;i<9;i++){
      const a=Math.PI*i/8
      disk(alloy,16*Math.cos(a),-16*Math.sin(a),z-7,3,3,'z',6)
    }
    beam(iron,z,[-33,y+31],[33,y+31],7,13)
    beam(cast,z,[84,125],[40,128],17,16)
    disk(alloy,77,125,z,11,17)
  })
  surface(unit('Intake valve timing motor and reduction housing',[-.23,.25,-.45]),({disk,box})=>{
    disk(cast,-33,y,z-31,35,26)
    disk(rubber,-33,y,z-56,29,30)
    disk(iron,-33,y,z-73,25,6)
    box(black,-31,y+31,z-58,25,21,24)
  })
  surface(unit('Variable displacement oil pump and pickup strainer',[.04,-.27,-.15]),({tube,disk,box})=>{
    disk(cast,0,0,z+16,43,17)
    disk(iron,36,-17,z+16,15,19)
    box(cast,4,-36,z+18,36,45,16)
    tube(cast,9,[[4,-52,z+18],[4,-87,z+48],[25,-103,-75]])
    disk(iron,25,-106,-75,28,11,0)
  })
}

function plumbing({surface,make,mounts,local,spec,deck,journals}){
  const intake=make.bind(null,'intake'),engine=make.bind(null,'engine')
  surface(intake('Intake plenum and individual runners',[-.35,.39,-.04],true),({tube,disk,box})=>{
    disk(poly,-165,deck-28,0,46,373)
    for(const {z} of journals){
      tube(black,25,[[-71,deck+39,z],[-137,deck+51,z],[-197,deck+31,z],[-205,deck-20,z],[-166,deck-30,z]])
      disk(poly,-102,deck+44,z,30,10,'x')
      box(poly,-205,deck+5,z,10,60,48)
      for(const dz of [-14,0,14])
        tube(rubber,2,[[-101,deck+68,z+dz],[-157,deck+76,z+dz],[-211,deck+54,z+dz],[-229,deck-14,z+dz]])
    }
    for(const z of [-190,-97,0,97,190])disk(rubber,-166,deck-28,z,49,5)
  },true)

  const [x,y,z]=spec.airbox
  surface(intake('Air cleaner and electronic throttle',[-.44,.29,.42],true),({disk,tube,box,sleeve})=>{
    box(black,x,y-11,z,144,94,177)
    box(rubber,x,y+31,z,154,9,185)
    box(poly,x,y+45,z,149,23,178)
    for(let i=-4;i<=4;i++)box(rubber,x,y+59,z+i*18,119,5,5)
    disk(cast,-165,deck-28,214,40,51)
    sleeve(alloy,-165,deck-28,246,42,34,12)
    box(iron,-124,deck-21,221,45,42,52)
    box(black,-103,deck-18,223,17,31,44)
    tube(black,34,[[-165,deck-28,244],[-169,y-27,287],[x,y,339],[x,y,404]])
    for(let i=0;i<7;i++)disk(poly,x,y,328+i*9,38,5)
    for(const at of [322,390])disk(alloy,x,y,at,37,7)
  },true)
  surface(intake('Panel-filter element and pleats',[-.31,.55,.45]),({box})=>{
    box(0xe5a646,x,y+33,z,144,7,172)
    for(let j=-8;j<=8;j++)box(0xdccca7,x,y+35,z+9*j,136,14,5)
  })

  // The exhaust ports merge inside the water-cooled alloy cylinder head.
  surface(engine('Exhaust collector and close-coupled catalyst',[.47,-.13,-.11]),({tube,disk,box})=>{
    for(const {z} of journals)tube(cast,18,[[57,deck+34,z],[89,deck+32,z*.76],[111,deck+24,0]])
    box(cast,86,deck+30,0,43,66,327)
    disk(iron,118,deck+25,0,47,27,'x')
    tube(iron,31,[[125,deck+25,0],[183,deck+23,0],[208,210,0]])
    disk(cast,208,142,0,58,151,0)
    for(const h of [71,207])disk(iron,208,h,0,61,9,0)
    for(let i=-2;i<=2;i++)box(alloy,266,145,i*16,4,115,5)
    tube(iron,28,[[208,80,0],[248,24,21],[300,-22,47],local(mounts.exhaust[0])])
    disk(alloy,184,deck+46,0,11,54,0,6)
    tube(poly,4,[[184,deck+70,0],[180,deck+127,-57],[78,deck+122,-156]])
  })
  surface(engine('Cooled EGR heat exchanger and metering valve',[.27,.38,.25]),({tube,disk,box})=>{
    tube(iron,13,[[122,deck+25,0],[156,deck+53,36],[154,deck+66,113]])
    box(cast,154,deck+65,154,55,49,137)
    for(let i=-4;i<=4;i++)box(iron,154,deck+90,154+i*14,57,4,6)
    disk(cast,145,deck+77,236,26,54,0)
    disk(black,145,deck+120,236,23,38,0)
    tube(alloy,13,[[145,deck+85,236],[123,deck+145,241],[33,deck+170,248],
      [-83,deck+148,246],[-165,deck+12,221]])
    for(const side of pair)tube(black,7,[[158,deck+62,154+42*side],[117,deck+91,118*side],[84,deck+43,118*side]])
  })
}

function accessoryDrive({item,local,end,low,rx,ry,w}){
  const face=(x,y,d=0)=>local(x,y,d-end-.058)
  const belt=item('Crank accessory belt, spring arm and idler','engine',[-.16,-.13,-.62])
  const pulleys=[[0,0,.062],[-.161,-.03,.047],[-.168,.104,.029],[-.033,.166,.033]]
  const route=pulleys.map(([u,v,r],i)=>{
    const [x,y,s]=pulleys[(i+1)%4]
    const a=Math.atan2(y-v,x-u)+Math.acos((r-s)/Math.hypot(x-u,y-v))
    return [[u+r*Math.cos(a),v+r*Math.sin(a)],[x+s*Math.cos(a),y+s*Math.sin(a)]]
  })
  pulleys.forEach(([u,v,r],i)=>{
    const [p,q]=route[i]
    const edge=route.at(i-1)[1]
    const start=Math.atan2(edge[1]-v,edge[0]-u)
    let sweep=Math.atan2(p[1]-v,p[0]-u)-start
    if(sweep>0)sweep-=2*Math.PI
    const n=low?5:10
    for(const d of [-.006,0,.006]){
      const strip=Array.from({length:n+1},(_,j)=>{
        const t=start+sweep*j/n
        return face(u+r*Math.cos(t),v+r*Math.sin(t),d)
      })
      belt.path(black,strip,.0035,n,5)
      belt.rod(black,face(...p,d),face(...q,d),.0035,.0035,5)
    }
    if(i){
      belt.disk(iron,face(u,v),Z,r,.022,24)
      belt.disk(cast,face(u,v,-.013),Z,r-.005,.006,18)
      belt.disk(black,face(u,v,-.017),Z,r*.61,.004,16)
      belt.disk(alloy,face(u,v,-.021),Z,.009,.008,6)
    }
  })
  belt.rod(cast,face(-.033,.166,.023),face(.056,.111,.023),.015)
  const gen=item('Alternator and rectifier assembly','engine',[-.29,.19,-.54])
  const g=(d)=>face(-.168,.104,d)
  gen.disk(cast,g(.024),Z,.022,.033)
  gen.disk(0xb57243,g(.089),Z,.052,.093,24)
  for(const d of [.041,.093,.136])gen.disk(alloy,g(d),Z,.061,.011,24)
  circle(low?10:18,a=>{
    const p=d=>face(-.168+.056*Math.cos(a),.104+.056*Math.sin(a),d)
    gen.rod(alloy,p(.041),p(.136),.004,.004,6)
  })
  gen.rod(cast,g(.129),face(-.071,.104,.131),.015)
  gen.path(black,[g(.135),face(-.122,.167,.161),face(-.072,.196,.142)],.008)
  const ac=item('A/C compressor, clutch and discharge hose','cooling',[-.38,-.12,-.51])
  const p=d=>face(-.161,-.03,d)
  ac.disk(iron,p(.021),Z,.026,.026)
  ac.disk(cast,p(.088),Z,.055,.113,20)
  for(const d of [.036,.111,.142])ac.disk(iron,p(d),Z,.057,.009,20)
  ac.rod(cast,p(.115),face(-.072,-.022,.116),.016)
  ac.path(alloy,[p(.126),face(-.227,.015,.128),[rx+.065,ry+.062,-w*.51],[rx-.043,ry+.08,-w*.474]],.008,24)
}

function coolantPath(start,mount,hot){
  // Clear the lateral intake plenum above and the A/C pulley below.
  const bends=hot?[[-1.869,.682,-.401],[-1.748,.658,-.35]]
    :[[-1.941,.328,-.32],[-1.913,.351,-.213],[-1.821,.377,-.19]]
  return [start,add(start,X,.065),...bends,mount]
}

function service({motor,item,running,axis,trackFront}){
  const [x,y,z]=motor.origin
  const dip=item('Oil level dipstick, tube and pull ring','engine',[-.1,.61,-.17])
  dip.path(iron,[[x-.067,y-.073,z-.055],[x-.117,y+.079,z-.055],
    [x-.116,y+.245,z-.099],[x-.113,y+.388,z-.099]],.0045,24)
  dip.disk(yellow,[x-.113,y+.405,z-.099],Y,.009,.036)
  dip.lathe(yellow,[x-.113,y+.435,z-.099],X,[[.01,-.004],[.018,-.004],[.018,.004],[.01,.004],[.01,-.004]],20)
  const pipe=item('Crankcase ventilation and vapor purge plumbing','intake',[.11,.48,.17])
  pipe.disk(poly,[x+.053,y+.38,z-.145],Y,.013,.042)
  pipe.path(black,[[x+.053,y+.391,z-.145],[x+.05,y+.419,z-.215],
    [x-.067,y+.422,z-.218],[x-.169,y+.326,z-.181],[x-.169,y+.213,z-.18]],.009,26)
  pipe.disk(iron,[x-.121,y+.336,z+.119],Z,.015,.072,16)
  pipe.path(rubber,[[x-.121,y+.336,z+.15],[x-.109,y+.35,z+.211],
    [x+.133,y+.385,z+.276],[x+.372,y+.301,z+.29],[-1.057,.583,.136]],.005,24)
  const mount=item('PR25DD upper engine mount and torque reaction bracket','engine',[.041,.39,-.57])
  const pin=[x+.028,.611,-.491]
  mount.box(cast,pin,[.109,.037,.128],.008)
  mount.disk(rubber,add(pin,Y,.018),Y,.047,.058,24)
  mount.disk(iron,add(pin,Y,.051),Y,.03,.012,16)
  mount.disk(alloy,add(pin,Y,.066),Y,.012,.018,6)
  for(const side of pair){
    const point=[x+.047+side*.039,.623,-.371]
    mount.rod(cast,add(pin,Y,.042),point,.021)
    mount.disk(iron,point,Y,.011,.033,6)
  }

  splashShield(item('Engine splash shield and oil service flap','frame',[-.23,-.643,0]))
  const tops=item('Front strut tower insulators, caps and flange nuts','frame',[.02,.47,0])
  for(const s of pair){
    const p=[-axis+.045,running.tower,s*(trackFront-running.width/2-.083)]
    tops.disk(iron,p,Y,.081,.017,24)
    tops.disk(rubber,add(p,Y,.016),Y,.048,.021,24)
    tops.disk(black,add(p,Y,.03),Y,.036,.011,24)
    circle(3,a=>{
      const bolt=[p[0]+.064*Math.cos(a),p[1]+.013,p[2]+.064*Math.sin(a)]
      tops.disk(cast,bolt,Y,.011,.007,12)
      tops.disk(alloy,add(bolt,Y,.007),Y,.008,.011,6)
      tops.disk(iron,add(bolt,Y,.014),Y,.004,.006,8)
    })
  }
  const ac=item('A/C suction and liquid lines with service ports','cooling',[.19,.44,-.64])
  for(const s of pair){
    const z=-.384+s*.02
    const port=[-1.22,.718,z]
    const connection=s>0?[-1.794,.36,-.281]:[-2.163,.569,-.35]
    ac.path(alloy,[connection,[-1.89,.548,-.441+s*.016],[-1.681,.666,-.456+s*.016],
      [-1.525,.713,z-.092],port,[-1.116,.732,z],[-1.041,.726,z]],s>0?.009:.006,38)
    ac.disk(cast,port,Y,.011,.036,12)
    ac.disk(black,add(port,Y,.022),Y,.012,.016,12)
    ac.disk(iron,[-1.045,.726,z],X,.016,.027,6)
  }

  const guard=item('Dash-side catalyst heat shield and mounting clips','exhaust',[.244,.167,-.16])
  guard.box(iron,[-1.165,.509,-.03],[.238,.005,.282],.002)
  for(let i=-5;i<=5;i++)
    guard.box(cast,[-1.165,.513,-.03+i*.024],[.182,.005,.008],.002)
  for(const s of pair){
    guard.box(iron,[-1.165,.487,-.03+s*.139],[.238,.043,.005])
    for(const x of [-1.255,-1.064])guard.disk(alloy,[x,.516,-.03+s*.112],Y,.008,.006,6)
  }
  const harness=item('Transmission range switch and cowl harness','gearbox',[.215,.467,.273])
  harness.path(poly,[[-1.486,.551,.231],[-1.362,.55,.232],[-1.294,.631,.185],
    [-1.201,.678,.16],[-1.093,.698,.197],[-1.035,.69,.221]],.012,24)
  harness.box(black,[-1.395,.551,.233],[.033,.062,.043],.004)
  harness.box(cast,[-1.376,.556,.233],[.005,.012,.036])
  harness.path(black,[[-1.056,.716,.266],[-1.065,.734,.075],[-1.069,.727,-.203],[-1.088,.687,-.358]],.014,24)
  for(const z of [-.214,-.066,.077,.2]){
    harness.box(iron,[-1.048,.722,z],[.044,.029,.016],.005)
    harness.disk(black,[-1.065,.73,z],Z,.018,.02,12)
  }
}
