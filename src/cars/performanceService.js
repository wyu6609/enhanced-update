import {utility,diesel} from './utilityService.js'
import {accessories} from './accessoryDrive.js'
import {Box3} from 'three'
import {castingKit,X,Y,Z,axis,lerp,circle} from './castings.js'

// Axle centres and body envelopes differ even on cars with the same engine.
// Engine label, cylinder count, service layout and header tank centre in mm.
// Pick up the assembled crank, heads, end tanks and oil ports from the actual
// motor builder. These coordinates describe viewer fits, not workshop dimensions.
const service={
  raptor: ['3.5 HO EcoBoost',6,'twin',null],
  f150: ['5.2 Raptor R',8,'predator',null],
  everest: ['3.0 V6 diesel',6,'diesel',[-1791,891,-452]],
  explorer: ['2.3 EcoBoost',4,'scroll',[-1771,866,435]],
  mustang: ['Gen 4 Coyote',8,'coyote',[-1759,671,28]],
  m2: ['S58',6,'s58',[-1618,622,538]],
  m3: ['S58',6,'s58',[-1673,628,528]],
  f90: ['S63',8,'cross',[-1155,721,530]],
  x6: ['S63',8,'cross',[-1268,845,449]],
  g90: ['S68',8,'phev',[-1294,792,476]],
  rs3: ['2.5 TFSI',5,'five',[-1303,716,-396]],
  rs5: ['2.9 TFSI',6,'ea839',[-1345,659,-306]],
  rs7r: ['ABT 4.0 TFSI',8,'abt',[-1348,655,-318]],
  gt63: ['M177',8,'amg',[-1626,702,432]],
  g700: ['B40-700',8,'amg',[-1782,906,437]],
  amggt3: ['M159',8,'race',[-1583,521,-294]],
  durango: ['6.2 HEMI',8,'hellcat',[-1907,842,452]],
  captiva: ['1.5 Turbo',4,'cvt',[-1747,854,-481]],
  zr1: ['LT5',8,'lt5',[-1446,653,-381]],
  chiron: ['8.0 W16',16,'quad',[985,694,-591]],
  divo: ['8.0 W16',16,'quad',[1010,689,-581]],
  sto: ['5.2 V10',10,'sto',[924,638,-494]],
  gt3rs: ['4.0 flat-six',6,'boxer',[1690,583,-453]],
}
const soft=0x171b20,nylon=0x252c32,iron=0x495461,silver=0xb3bec5,cast=0x88969f
const brass=0xb88846,satin=0x343d48,blue=0x7399a8,steel=0x808990
const both=[-1,1],mm=p=>p.map(n=>n*.001)
const add=(a,b)=>a.map((v,i)=>v+b[i])
function union(a,b){return a.map((v,i)=>(v+b[i])*.5)}
function clipped(g,points,r,material=soft){
  g.path(material,points,r,Math.max(15,4*points.length),9)
  for(const end of [false,true]){
    const p=points.at(end?-1:0),q=points.at(end?-2:1)
    const n=axis(p,q)
    g.disk(nylon,p,n,r*1.31,r*1.92,14)
    g.disk(silver,lerp(p,q,.22),n,r*1.18,r*.47,14)
  }
}

export function installPerformanceService(id,part,parts){
  if(!Object.hasOwn(service,id))return
  const [label,count,family,tank]=service[id]
  const find=pattern=>{
    const entry=parts.find(p=>pattern.test(p.name))
    if(!entry)return
    const box=new Box3().setFromObject(entry.group,true)
    const lo=box.min.toArray(),hi=box.max.toArray()
    return {lo,hi,mid:union(lo,hi)}
  }
  const crank=find(/crankshaft/i),radiator=find(/radiator and pressure cap|engine radiator/i)
  const head=find(/^(left|inline) (cam cover|valve cover|DOHC)/i)
  const transverse=id==='rs3'||id==='captiva'
  const rear=crank.mid[0]>0
  const {item,finish}=castingKit(part)
  const make=(name,key,offset)=>item(label+' '+name,key,offset)
  const c={id,make,count,find,transverse,rear,crank,head,radiator,family}
  closeAprons(c)
  if(tank)headerTank(c,mm(tank))
  if(!['predator','quad','sto','abt','phev'].includes(family))accessories(c)
  if(family!=='s58')electrics(c)
  if(rear||id==='zr1')drySump(c)
  if(['cross','amg','ea839','abt','lt5','hellcat','quad','predator','phev'].includes(family))chargeCooling(c)
  if(['race','coyote','scroll','cvt','five','twin','s58','diesel','predator','sto','boxer'].includes(family))oilCircuit(c)
  if(family==='diesel')diesel(c)
  if(family==='five'||family==='coyote'||family==='twin'||family==='lt5')fuel(c)
  if(['scroll','diesel','cvt'].includes(family))utility(c)
  finish()
}

// Under-engine pans end ahead of the gearbox and include the short
// returns that close the view behind the headlamps and over the tires.
const aprons={
  g90:[-2.205,-.952,.183,.626,.813],
  f90:[-2.163,-.954,.157,.596,.708],
  x6:[-2.173,-1.724,.218,.609,.876],
  m2:[-2.006,-1.757,.134,.594,.627],
  rs5:[-2.115,-1.127,.128,.574,.652],
  captiva:[-2.155,-1.002,.161,.583,.852],
  explorer:[-2.226,-.933,.206,.641,.878],
  everest:[-2.151,-.936,.237,.602,.956],
  durango:[-2.194,-.975,.214,.596,.904],
  gt63:[-2.185,-.983,.143,.624,.718],
}
function closeAprons({id,make,crank,radiator}){
  const fit=aprons[id]
  if(!fit)return
  const [front,back,y,w,top]=fit
  const x=(front+back)/2,len=back-front
  const plate=make('lower engine splash tray and service hatch','frame',[-.24,-.63,.035])
  plate.box(nylon,[x,y,0],[len,.011,w*2],.005)
  const u=Math.min(back-.113,crank.mid[0])
  plate.box(iron,[u,y-.007,0],[.199,.006,.318],.003)
  for(const s of both){
    for(const dx of [-.078,.078])plate.disk(steel,[u+dx,y-.012,s*.134],Y,.008,.006,6)
    for(let j=1;j<=3;j++)plate.box(satin,[x,y-.006,s*(.181+.102*j)],[len*.81,.008,.02],.004)
    const liner=make((s>0?'left':'right')+' inner arch and radiator side baffle','frame',[-.14,.085,.76*s])
    const end=id==='x6'?-1.044:id==='m2'?-.961:back
    // The X290 headlight wraps around the outer edge of the cooling pack.
    // Step both the upper wall and the lower return behind the lamp and
    // intake vanes. The splash tray keeps its full forward reach.
    const linerFront=id==='gt63'?-1.942:front
    const z=s*w,l=end-linerFront,mid=(linerFront+end)/2
    liner.box(soft,[mid,y+.069,z],[l,.133,.012],.005)
    // Side closeouts run around the outside of the damper tower.
    const wheelX=id==='x6'?-1.4875:id==='explorer'?-1.513:id==='captiva'?-1.375:-1.49
    const upper=y+.245
    const pass=id==='captiva'?.611:(id==='g90'||id==='explorer')?.682:.639
    // The lamp pockets project behind the radiator on both S63 bodies.
    const start=id==='x6'?-1.901:id==='f90'?-1.823:linerFront
    const span=end-start,centre=(start+end)/2
    liner.box(nylon,[centre,(upper+top)/2,s*pass],[span-.052,top-upper,.012],.005)
    liner.bar(soft,[mid,y+.13,z],[mid,upper,s*pass],l-.052,.011)
    const edge=(pass+w)/2
    liner.box(satin,[centre,top,s*edge],[span-.08,.015,pass-w+.034],.006)
    for(let i=0;i<6;i++)liner.disk(iron,[start+.115+i*(span-.23)/5,top+.011,s*edge],Y,.012,.009,8)
    for(const d of both)liner.box(satin,[wheelX+d*.238,(top+upper)/2,s*(pass-.009)],[.026,top-upper,.018],.005)
  }
  if(['g90','f90','x6','rs5','gt63','durango'].includes(id)){
    const core=make('cooling stack tie bar and upper seal','frame',[-.74,.35,.035])
    const a=radiator.mid[0]+.017,h=radiator.hi[1]+(id==='f90'?-.036:id==='gt63'?-.006:.027)
    core.box(satin,[a,h,0],[.083,.024,.794],.008)
    core.box(soft,[a+.034,h+.017,0],[.014,.013,.789],.006)
    core.box(steel,[a-.007,h+.015,0],[.03,.015,.074],.003)
    for(const s of both)for(let i=1;i<=4;i++)core.disk(iron,[a,h+.016,s*.081*i],Y,.01,.009,8)
  }
}

function scaleCasting(item,at,k){
  for(const piece of item.parts){
    piece.translate(...at.map(n=>-n))
    piece.scale(k,k,k)
    piece.translate(...at)
  }
}

function headerTank({id,make,family,radiator,crank,rear},at){
  const [x,y,z]=at,s=Math.sign(z)
  const bottle=make('expansion tank, pressure cap and level sensor','cooling',[-.24,.48,s*.66])
  const round=['five','ea839','abt','s58','amg','boxer'].includes(family)
  const fluid=['five','ea839','abt'].includes(family)?0xb76a81:family==='coyote'?0xc48d47:blue
  if(round){
    bottle.lathe(fluid,at,Y,[[0,-.069],[.048,-.061],[.079,-.032],[.083,0],[0,0]],24)
    bottle.lathe(0xcdd4d0,at,Y,[[0,0],[.083,0],[.079,.026],[.052,.047],[0,.05]],24)
    bottle.disk(0xdde2dd,at,Y,.087,.009,26)
  }else{
    bottle.box(fluid,[x,y-.031,z],[.159,.075,.122],.021)
    bottle.box(0xd0d8d6,[x,y+.027,z],[.159,.052,.122],.017)
    bottle.box(0xe4e3dd,at,[.166,.008,.129],.004)
  }
  bottle.disk(soft,[x,y+.059,z],Y,.036,.026,24)
  bottle.disk(0xd1a447,[x,y+.074,z],Y,.021,.004,20)
  circle(12,a=>bottle.disk(nylon,[x+.035*Math.cos(a),y+.061,z+.035*Math.sin(a)],Y,.003,.018,6))
  bottle.box(nylon,[x,y-.067,z],[.063,.022,.085],.006)
  for(const d of both){
    bottle.box(iron,[x+d*.053,y-.053,z+s*.08],[.023,.011,.078],.004)
    bottle.disk(steel,[x+d*.053,y-.042,z+s*.107],Y,.008,.014,6)
  }
  if(['coyote','s58','cross','abt','five','ea839','lt5','race'].includes(family))scaleCasting(bottle,at,.75)
  const lines=make('bleed line, bottom return and spring clamps','cooling',[-.36,.26,s*.43])
  const top=rear?[crank.mid[0],crank.mid[1]+.16,s*.24]:
    [radiator.mid[0]+.014,radiator.hi[1]-.087,(radiator.hi[2]-.028)*s]
  const run=x+(rear?.069:-.086)
  // Run inboard of the suspension towers, routing the tank bleed
  // above the fan shroud and away from the lower radiator return.
  const guide=s*(family==='five'?.307:Math.min(.386,Math.abs(z)))
  const outlet=rear?top:[top[0],top[1]-(id==='f90'?.112:.06),top[2]]
  if(id==='mustang')outlet[1]+=.058
  clipped(lines,[[x,y+.014,z],[run,y+.018,z],[run-.025,y+.015,guide],
    [outlet[0]+.125,outlet[1]+.071,guide],[outlet[0]+.073,outlet[1],outlet[2]],outlet],.007)
  const bottom=[x,y-.055,z]
  const [cx,cy]=crank.mid
  const port=[cx+.063,cy+.069,s*.125]
  const drop=id==='everest'?[[-1.806,.778,-.413],[-1.763,.579,-.415],[-1.609,.524,-.411],[-1.465,.613,-.24]]:
    id==='captiva'?[[-1.69,.742,-.474],[-1.591,.613,-.441],[-1.559,.5,-.369],[-1.44,.492,-.208]]:
    [[x,y-.133,z],[x+.044,cy+.164,guide],[cx+.066,cy+.084,guide*.78]]
  clipped(lines,[bottom,...drop,port],.012)
}

function electrics({make,head,count,transverse,family}){
  const row=transverse||family==='scroll'
  const banks=row?[1]:both
  const total=count/banks.length
  for(const s of banks){
    const harness=make((row?'':s>0?'left ':'right ')+(family==='diesel'?'glow controller and injector loom':'coil connectors and injector loom'),'engine',[.12,.62,s*.37])
    const len=transverse?2:0
    const start=head.lo[len]+.041,step=(head.hi[len]-head.lo[len]-.082)/(total-1)
    const top=head.hi[1]
    const z=row?.064:s*(head.hi[2]-(family==='boxer'?-.004:.016))
    const y=top-(row?.003:family==='boxer'?.07:.041)
    const p=(i,h,d)=>transverse?[head.mid[0]+d,y+h,start+step*i]:[start+step*i,y+h,z+d*s]
    harness.rod(soft,p(0,0,.039),p(total-1,0,.039),.009)
    for(let i=0;i<total;i++){
      const plug=p(i,-.009,0)
      harness.box(nylon,plug,transverse?[.04,.023,.029]:[.029,.023,.04],.005)
      harness.box(0x9a6a38,p(i,.004,-.003),[.013,.004,.012])
      harness.path(soft,[p(i,0,.039),p(i,.012,.021),plug,p(i,-.022,-.028)],.005,10)
      harness.disk(iron,p(i,0,.039),transverse?Z:X,.012,.011,14)
    }
    harness.box(iron,p(total-1,0,.043),[.042,.036,.037],.005)
    harness.path(soft,[p(total-1,0,.043),p(total-.8,-.046,.074),p(total-.8,-.113,.086),p(total-1,-.157,.052)],.011,14)
  }
}

function platePack(g,at,w,h){
  const [x,y,z]=at
  g.box(iron,at,[.037,h,w],.005)
  for(let i=0;i<16;i++)g.box(steel,[x-.021,y+(i-7.5)*h/16,z],[.006,.003,w-.005])
  for(const s of both){
    g.box(nylon,[x,y,z+s*w/2],[.052,h+.012,.029],.006)
    for(const t of both)g.disk(silver,[x-.029,y+t*h*.418,z+s*w/2],X,.006,.009,6)
  }
}

function chargeCooling({id,make,find,crank,radiator,family}){
  const [x,y]=radiator.mid
  const twin=family==='quad',blown=family==='predator'
  const width=twin?.642:family==='hellcat'?.724:.65
  const aux=make((blown?'supercharger':family==='phev'?'turbo after-run':'charge-cooling')+' electric circulation pump and check valve','cooling',[-.53,.084,-.49])
  const cooler=find(/low-temperature .*heat exchanger|low-temperature radiator/i)
  const ex=cooler?.mid??[x-.092,y-.048,0]
  if(!cooler){
    const g=make((family==='abt'?'ABT intercooler':family==='hellcat'?'supercharger':'low-temperature charge circuit')+' heat exchanger','cooling',[-.9,.12,.016])
    platePack(g,ex,width,twin?.168:.138)
  }
  const pump=[x+.108,y-.087,-(radiator.hi[2]-.044)]
  aux.disk(nylon,pump,Y,.042,.094,22)
  aux.disk(cast,add(pump,[0,.051,0]),Y,.048,.031,22)
  aux.box(satin,add(pump,[.031,-.014,0]),[.049,.04,.036],.004)
  circle(6,a=>aux.disk(silver,add(pump,[.038*Math.sin(a),.071,.038*Math.cos(a)]),Y,.005,.012,6))
  const px=cooler?cooler.hi[2]-.03:width/2
  const end=add(ex,[.016,0,-px])
  // Follow the right end tank behind the GT's intake, clear of the
  // condenser and the outer painted return below the headlight.
  const feed=id==='gt63'
    ? [end,[-2.206,.392,-.427],[-2.201,.397,-.516],[-2.187,.411,-.574],
      [-2.109,.408,-.574],[-2.073,.397,-.521],pump]
    : [end,[x-.09,y-.048,pump[2]-.094],[x+.061,y-.083,pump[2]-.095],pump]
  clipped(aux,feed,.012)
  if(blown){
    const vent=make('blower bypass actuator, vacuum hose and return spring','boost',[.12,.53,.44])
    const lid=find(/intercooler lid/i)
    const a=[lid.hi[0]-.066,lid.mid[1]-.067,.169]
    vent.disk(silver,a,X,.034,.066,20)
    vent.disk(soft,add(a,[.029,0,0]),X,.036,.022,20)
    vent.rod(brass,a,add(a,[-.119,-.024,0]),.006)
    for(let i=0;i<8;i++)vent.disk(iron,add(a,[-.044-i*.007,-.009,0]),X,.013,.003,12)
    clipped(vent,[a,add(a,[.059,.011,-.024]),add(a,[.059,-.014,-.099]),add(a,[.052,-.042,-.138])],.005)
    return
  }
  const [cx,cy]=crank.mid
  const ports=find(/left liquid charge cooler|left water-to-air charge cooler|^2 compressor inlet|^2 twin-scroll/i)
  const zOut=family==='hellcat'?.223:family==='quad'?.366:family==='lt5'?.184:family==='cross'||family==='phev'?.241:.254
  for(const s of both){
    const loop=make((s<0?'cold':'warm')+' circuit hard pipe and flexible couplers','cooling',[-.38,.22,s*.58])
    const start=s<0?add(pump,[0,.059,0]):add(ex,[.018,0,px])
    const tx=ports?.lo[0]??(cx-.14)
    const ty=family==='quad'?.59:family==='lt5'?.672:family==='hellcat'?.756:cy+.231
    const mid=[x+.149,y+.031,s*(radiator.hi[2]-.081)]
    if(s>0)clipped(loop,[start,[x-.088,y-.023,s*(radiator.hi[2]+.041)],[x+.064,y+.014,s*(radiator.hi[2]+.048)],mid],.012)
    else clipped(loop,[start,add(start,[.02,.05,0]),mid],.012)
    const finish=[tx+.028,ty,s*zOut]
    if(twin){
      const f=[-1.715,.247,s*.403],r=[.534,.246,s*.403]
      clipped(loop,[mid,[-1.718,.35,s*.411],f],.012)
      loop.rod(silver,f,r,.012)
      for(let i=0;i<6;i++)loop.disk(nylon,lerp(f,r,.05+.175*i),X,.018,.022,16)
      clipped(loop,[r,[.602,.303,s*.434],[.66,.541,s*.414],finish],.014)
    }else{
      const approach=Math.max(mid[0]+.032,tx-.07)
      clipped(loop,[mid,[(mid[0]+approach)*.5,y+.094,s*.43],[approach,ty-.03,s*(zOut+.069)],finish],.013)
    }
  }
}

function oilCircuit({make,crank,radiator,find,family,rear}){
  const s=family==='scroll'||family==='cvt'||family==='diesel'||family==='race'?-1:1
  const [x,y]=crank.mid
  const filter=make('cartridge filter, drain valve and bypass spring','engine',[.12,-.35,.49*s])
  const at=[x+(rear?-.063:.035),y-.021,s*.191]
  if(family==='five'||family==='cvt'){at[0]=x-.167;at[2]=crank.mid[2]+.053}
  const fits={five:[-1738,300,-130],cvt:[-1811,349,-118],race:[-1041,303,-262],sto:[1021,390,225],
    predator:[-1941,811,225],boxer:[1665,253,250],coyote:[-1312,337,188]}
  if(fits[family])at.splice(0,3,...mm(fits[family]))
  const p=(a,b,d)=>add(at,[a,b,d])
  filter.disk(cast,at,Y,.044,.109,24)
  filter.disk(nylon,p(0,.063,0),Y,.047,.027,20)
  filter.disk(iron,p(0,.081,0),Y,.018,.012,6)
  circle(16,a=>filter.disk(steel,p(.044*Math.cos(a),-.007,.044*Math.sin(a)),Y,.002,.079,6))
  for(let i=0;i<6;i++)filter.disk(brass,p(0,-.058-.004*i,0),Y,.012,.002,14)
  const hx=make('stacked-plate oil to coolant exchanger and gallery adapter','cooling',[.05,-.42,s*.34])
  const plate=p(.028,0,s*-.074)
  for(let i=0;i<8;i++)hx.box(i%2?iron:silver,add(plate,[0,.011*i-.039,0]),[.107,.008,.055],.003)
  hx.disk(cast,plate,Z,.023,.098,18)
  const pipes=make('oil cooler hoses and crimped fittings','cooling',[.24,-.13,s*.63])
  const core=find(/flat engine oil cooler/)
  if(core){
    for(const d of both){
      const end=[core.hi[0]-.026,core.hi[1]-.021,.19+.031*d]
      clipped(pipes,[p(.034*d,-.027,0),[x-.176,y-.041,.218+.033*d],[x-.45,y-.066,.22+.033*d],end],.009)
    }
  }else{
    for(const d of both){
      const u=p(.036*d,-.021,s*-.065)
      clipped(pipes,[u,add(u,[.023*d,-.038,-s*.02]),[u[0]+.055*d,y-.082,u[2]-s*.064],[u[0]+.065*d,y-.041,u[2]-s*.089]],.008)
    }
  }
  if(!['race','predator','twin','sto','boxer'].includes(family))return
  const cooler=make((family==='predator'||family==='twin'?'10R80 transmission':'auxiliary engine oil')+' cooler and end tanks','cooling',[-.76,-.22,.53*s])
  const r=radiator.mid
  const aux={twin:[-2345,740,711],race:[-2151,289,-687],sto:[-1829,279,575],boxer:[-1773,309,568]}
  const side=aux[family]?mm(aux[family]):[r[0]+.048,r[1]-.08,(radiator.hi[2]+.109)*s]
  platePack(cooler,side,.158,.166)
  const gear=find(/10R80.*case|10-speed.*case|gearbox case/i)
  const port=gear&&!rear?[gear.lo[0]+.104,gear.mid[1],s*.127]:plate
  for(const d of both){
    const lane=s*(.354+d*.026)
    const a=add(side,[0,.018,d*.077])
    const b=add(port,[d*.03,.004,0])
    const level=rear?.225:y-.134
    clipped(cooler,[a,[a[0]+.128,a[1]-.03,a[2]],[a[0]+.217,level,lane],
      [b[0]-.197,level,lane],[b[0]-.088,level+.026,lane*.81],b],.007,steel)
  }
}

function drySump({make,crank,family,find}){
  const [x]=crank.mid
  const tank=mm({boxer:[1735,556,569],lt5:[-789,341,532],quad:[702,511,563],sto:[767,514,483]}[family])
  const width=tank[2]
  const store=make('external dry-sump tank, deaerator and filler neck','engine',[.28,.31,.78])
  store.lathe(cast,tank,Y,[[0,-.154],[.045,-.146],[.073,-.116],[.074,.093],[.059,.119],[.03,.132],[0,.133]],28)
  for(const h of [-.115,.014,.092])store.disk(iron,add(tank,[0,h,0]),Y,.076,.009,26)
  store.disk(soft,add(tank,[0,.14,0]),Y,.033,.019,22)
  store.disk(0xe4b723,add(tank,[0,.152,0]),Y,.017,.006,16)
  if(family==='boxer'||family==='lt5')scaleCasting(store,tank,.77)
  const stages=make('pressure stage, scavenge returns and braided oil lines','engine',[.32,-.38,.41])
  const pan=find(/scavenge pumps|oil pan/i)
  const pickup=[x,pan.hi[1]-.023,pan.hi[2]-.012]
  for(const s of both){
    const a=add(pickup,[s*.072,0,0]),b=add(tank,[s*.023,s<0?-.091:.064,-.051])
    stages.disk(cast,a,Z,.034,.06,20)
    stages.disk(brass,add(a,[0,0,.034]),Z,.017,.02,6)
    clipped(stages,[a,add(a,[0,0,.083]),[a[0],a[1]+.029,width-.098],[b[0],b[1]-.042,width-.107],b],.011)
  }
}

function fuel({make,count,head,transverse}){
  const banks=transverse?[1]:both
  for(const s of banks){
    const g=make((transverse?'':s>0?'left ':'right ')+'port injection feed, rail mounts and injector sockets','intake',[.08,.5,.55*s])
    const n=count/banks.length
    const point=i=>{
      const d=(i+.5)/n
      const at=lerp(head.lo,head.hi,d)
      return transverse?[head.lo[0]-.058,head.hi[1]-.016,at[2]]:[at[0],head.hi[1]-.04,(head.lo[2]-.026)*s]
    }
    const a=point(-.27),b=point(n-.73)
    g.rod(silver,a,b,.011)
    for(let i=0;i<n;i++){
      const p=point(i)
      g.disk(iron,p,transverse?Z:X,.014,.012,16)
      const q=add(p,transverse?[.05,-.043,0]:[0,-.039,s*.046])
      g.rod(nylon,p,q,.009)
      g.box(soft,union(p,q),[.025,.019,.026],.004)
    }
    clipped(g,[a,add(a,transverse?[-.013,-.035,-.04]:[-.052,-.025,.017*s]),
      add(a,transverse?[-.015,-.136,-.017]:[-.069,-.088,.063*s])],.006)
  }
}
