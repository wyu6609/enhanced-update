import {X,Y,Z} from './castings.js'

// Sixth-generation hybrid. The service points follow Honda drawing 3D416601.
// The high-temperature and inverter circuits have separate fill points and pumps.
const nylon=0x202328, hose=0x181d20, web=0x383d44, tin=0xa4afb8, cast=0x86919a
const pearl=0xdde3dd, blue=0x6eafd3, orange=0xf57917, brass=0xc99850
export function crvService({item}){
  const service=(name,key,offset)=>item(name,key,offset)
  const hv=service('High-voltage system coolant tank and bleed return','hybrid',[.24,.66,.48])
  hv.box(blue,[-1.422,.831,.45],[.163,.085,.089],.02)
  hv.box(pearl,[-1.422,.886,.45],[.163,.052,.089],.016)
  hv.box(pearl,[-1.422,.864,.45],[.173,.008,.097],.003)
  hv.disk(nylon,[-1.388,.924,.45],Y,.032,.027,20)
  hv.disk(0xbfa434,[-1.388,.939,.45],Y,.019,.004,18)
  for(const y of [.841,.853])hv.box(pearl,[-1.504,y,.45],[.004,.003,.052])
  hv.path(hose,[[-1.398,.799,.449],[-1.414,.706,.467],[-1.477,.634,.457],[-1.515,.634,.435]],.011,13)
  hv.path(hose,[[-1.308,.757,.374],[-1.289,.79,.407],[-1.311,.88,.45],[-1.347,.885,.45]],.006,15)
  const pump=service('Electric PCU coolant pump and three-phase drive cooling circuit','hybrid',[-.14,.16,.77])
  pump.disk(web,[-1.501,.634,.45],X,.041,.091,24)
  pump.disk(cast,[-1.55,.634,.45],X,.047,.026,24)
  pump.box(nylon,[-1.483,.668,.461],[.047,.038,.035],.004)
  pump.path(hose,[[-1.56,.635,.45],[-1.579,.665,.401],[-1.571,.713,.394],[-1.557,.733,.376]],.012,15)
  pump.path(hose,[[-1.358,.692,.343],[-1.35,.664,.378],[-1.352,.586,.397]],.012,11)
  pump.path(hose,[[-1.575,.549,.346],[-1.589,.591,.369],[-1.61,.62,.37],[-1.619,.613,.323],[-1.611,.528,.319]],.01)
  const feed=service('Power electronics low-temperature heat exchanger and feed hoses','cooling',[-.68,-.07,.21])
  feed.box(cast,[-2.1,.493,0],[.022,.153,.69],.004)
  for(let i=-6;i<=6;i++)feed.box(web,[-2.112,.493+.011*i,0],[.004,.004,.669])
  for(const side of [-1,1]){
    const z=.35*side
    feed.box(nylon,[-2.097,.493,z],[.032,.162,.032],.006)
    feed.path(hose,[[-2.099,.43,z],[-2.091,.299,z],[-2.024,.268,z],[-1.871,.273,z],[-1.813,.364,z],
      [-1.794,.404,.363*side],[-1.745,.426,.376*side]],.011,24)
  }
  feed.path(hose,[[-1.745,.426,-.376],[-1.741,.439,-.436],[-1.72,.475,-.482],[-1.72,.494,-.505],
    [-1.718,.495,-.149],[-1.719,.485,.394],[-1.65,.47,.407],[-1.593,.49,.403]],.011,36)
  feed.path(hose,[[-1.745,.426,.376],[-1.683,.461,.387],[-1.645,.548,.39],[-1.619,.595,.396],[-1.554,.604,.444]],.011,17)

  const fill=service('Radiator filler neck, pressure cap and overflow hose','cooling',[-.62,.55,-.19])
  fill.disk(cast,[-1.997,.799,-.285],Y,.024,.078)
  fill.disk(tin,[-1.997,.84,-.285],Y,.034,.012,20)
  fill.box(tin,[-1.997,.84,-.285],[.03,.009,.086],.004)
  fill.disk(nylon,[-1.997,.847,-.285],Y,.024,.005,18)
  fill.box(0xf3bb2f,[-1.997,.851,-.285],[.023,.003,.014])
  fill.path(hose,[[-1.991,.82,-.301],[-1.96,.823,-.346],[-1.923,.824,-.42],[-1.875,.826,-.437]],.006)
  const washer=service('Washer filler neck, hinged cap and washer pump','frame',[-.38,.49,-.79])
  washer.box(pearl,[-1.659,.657,-.55],[.121,.212,.111],.031)
  washer.path(pearl,[[-1.671,.738,-.547],[-1.653,.801,-.543],[-1.633,.861,-.572],[-1.633,.898,-.572]],.022,14,14)
  washer.disk(0x2066d2,[-1.633,.905,-.572],Y,.034,.017,24)
  washer.box(0x2371d8,[-1.666,.906,-.572],[.027,.012,.022],.003)
  washer.disk(web,[-1.681,.602,-.49],Y,.015,.063)
  const stick=service('Orange dipstick and oil level guide tube','engine',[-.34,.49,-.39])
  stick.path(tin,[[-1.609,.402,-.389],[-1.682,.436,-.412],[-1.733,.689,-.409],[-1.727,.79,-.355],[-1.718,.829,-.32]],.005,18)
  stick.disk(orange,[-1.718,.831,-.32],Y,.012,.023)
  stick.path(orange,Array.from({length:13},(_,i)=>[-1.718,.857+.016*Math.cos(i*Math.PI/6),-.32+.013*Math.sin(i*Math.PI/6)]),.005,20)

  const bjb=service('Fuse and relay box, fusible links and positive supply','battery',[.04,.55,.82])
  bjb.box(nylon,[-1.266,.799,.453],[.141,.139,.113],.012)
  bjb.box(web,[-1.266,.871,.453],[.15,.025,.123],.006)
  for(const x of [-1.31,-1.22])bjb.box(nylon,[x,.853,.515],[.027,.039,.009],.003)
  bjb.path(hose,[[-1.775,.756,.551],[-1.755,.743,.607],[-1.593,.731,.602],[-1.54,.732,.486],[-1.334,.745,.468]],.009,21)
  bjb.box(0xc93129,[-1.769,.764,.569],[.057,.033,.052],.006)
  const loom=service('Engine harness, injector connectors and coil feed','engine',[.31,.65,-.14])
  loom.path(hose,[[-1.275,.838,.405],[-1.209,.829,.359],[-1.205,.817,.122],[-1.278,.786,.017],[-1.436,.805,.007],[-1.435,.804,-.36]],.011,25)
  for(let i=0;i<4;i++){
    const z=-.328+.097*i
    loom.box(web,[-1.454,.806,z],[.028,.027,.031],.004)
    loom.path(hose,[[-1.436,.804,z],[-1.476,.817,z],[-1.522,.821,z]],.005,8)
    loom.box(brass,[-1.45,.821,z],[.009,.003,.012])
  }
  const ac=service('Electric scroll compressor and orange interlock','hybrid',[-.58,-.31,-.54])
  ac.disk(cast,[-1.781,.416,-.195],Z,.069,.211,26)
  for(let i=-4;i<=4;i++)ac.disk(tin,[-1.781,.416,-.195+i*.021],Z,.072,.004,24)
  ac.box(web,[-1.781,.48,-.197],[.097,.038,.129],.012)
  ac.box(orange,[-1.781,.514,-.197],[.046,.036,.053],.009)
  ac.path(orange,[[-1.782,.527,-.197],[-1.79,.592,-.234],[-1.772,.656,-.354]],.01,13)
  const pipes=service('Refrigerant pipes, service valves and firewall couplers','cooling',[.15,.26,-.87])
  pipes.path(tin,[[-1.78,.456,-.296],[-1.839,.465,-.34],[-1.853,.533,-.443],[-1.873,.61,-.56],[-2.058,.628,-.555]],.009,16)
  pipes.path(tin,[[-1.826,.428,-.295],[-1.833,.468,-.41],[-1.807,.646,-.531],[-1.763,.822,-.514],[-1.62,.841,-.499],[-1.427,.833,-.484],[-1.164,.871,-.46],[-1.05,.855,-.363]],.011,32)
  for(const [x,y,z] of [[-1.759,.82,-.514],[-1.513,.835,-.494]]){
    pipes.disk(cast,[x,y+.014,z],Y,.012,.034)
    pipes.disk(web,[x,y+.034,z],Y,.014,.016,8)
  }
  const snorkel=service('Fresh air inlet resonator and filter snorkel','intake',[-.53,.41,.21])
  snorkel.box(nylon,[-1.962,.818,.194],[.2,.062,.217],.012)
  snorkel.box(hose,[-2.064,.819,.194],[.01,.043,.191],.004)
  snorkel.path(web,[[-1.898,.821,.182],[-1.801,.822,.182],[-1.718,.848,.184],[-1.628,.889,.186]],.044,14,16)
  for(let i=0;i<7;i++)snorkel.disk(nylon,[-1.81+i*.01,.825+i*.002,.182],X,.047,.005,22)
  const cover=service('Lower engine and transaxle splash shield','frame',[-.3,-.59,.11])
  cover.box(nylon,[-1.536,.22278,0],[1.068,.016,1.154],.006)
  for(const s of [-1,1]){
    cover.box(web,[-1.529,.26178,s*.568],[1.054,.067,.015],.005)
    for(let n=0;n<5;n++)cover.disk(cast,[-1.97+n*.219,.21178,s*.503],Y,.011,.007,6)
  }
  const lock=service('Upper radiator tie bar and latch','frame',[-.75,.22,-.09])
  lock.box(web,[-2.058,.797,0],[.049,.043,.712],.008)
  lock.box(nylon,[-2.112,.838,0],[.084,.021,.719],.008)
  lock.box(tin,[-2.113,.855,0],[.047,.014,.081],.005)
  lock.box(hose,[-2.115,.863,0],[.03,.006,.039])
  for(const s of [-1,1])for(let i=1;i<=4;i++)lock.disk(web,[-2.11,.853,i*.081*s],Y,.009,.009,8)
}
