import {MeshStandardMaterial} from 'three'
import {Casting,X,Y,Z} from './castings.js'
import {toyotaCorners} from './toyotaCorners.js'

// US brochures and Toyota product guides establish trim and equipment.
// Mounts, profiles and harness routes are visual fits in metres, not CAD.
// Sienna XSE and Grand Highlander XLE are 2+2+3. Highlander LE is 2+3+3.
// Keep the 4Runner's ladder frame and the bZ4X's two eAxles independent.
const fits={
  sienna:{floor:.32,roof:1.697,lights:[-.348,.632,1.397],port:[-1.89,.917,.531],
    doors:[[-.512,.893,.673],[.58,.912,.674]],stitch:0xae4843,chairs:true},
  grandhighlander:{floor:.328,roof:1.7,lights:[-.076,.834,1.59],port:[-1.404,.908,.505],
    doors:[[-.319,1.019,.805],[.684,1.045,.802]],stitch:0xc1b4a2,chairs:true},
  highlander:{floor:.328,roof:1.655,lights:[-.135,.754,1.402],port:[-1.478,.89,.493],
    doors:[[-.387,.925,.668],[.564,.939,.669]],stitch:0x898b8d},
  bz4x:{floor:.363,roof:1.584,lights:[-.255,.748],port:[-1.434,.696,-.386],
    doors:[[-.387,.89,.67],[.596,.932,.67]],stitch:0x9faeba},
  '4runner':{roof:1.795,lights:[-.163,.853],port:[-1.279,1.001,-.488],
    doors:[[-.287,1.068,.724],[.712,1.094,.738]],stitch:0xc84b3d},
}
const ink=0x13161a,trim=0x30343b,metal=0x98a3ab,bright=0xc8cfd4,wire=0x242729,ivory=0xe6e1cf
const sides=[-1,1]

// Fuse colours distinguish the illustrative circuits, not service ratings.
function junction({id,c,get}){
  const [x,y,z]=c.port
  const g=get(id==='4runner'?/^Engine bay fuse box/:id==='sienna'?/^Powertrain junction/:
    id==='highlander'?/^Battery and fuse/:/^12 V/)
  if(!g)return
  const h=id==='4runner'?.004:.048
  g.box(ink,[x,y-h/2,z],[.205,h,.13],.002)
  for(const s of sides){
    g.box(trim,[x,y+.009,z+s*.063],[.204,.018,.004])
    g.box(trim,[x+s*.1,y+.009,z],[.005,.018,.123])
    g.box(metal,[x+s*.08,y+.006,z+.066],[.017,.01,.005])
  }
  for(let i=0;i<3;i++){
    g.box(i===1?0x696e76:trim,[x-.067+i*.036,y+.014,z+.029],[.031,.028,.042],.003)
    for(let j=0;j<5;j++)g.box([0xb1352d,0x365a93,0xc6ad40,0x476e6c,ivory][(j+i)%5],
      [x-.077+j*.021,y+.007,z-.044+i*.017],[.014,.013,.011])
  }
  for(const s of sides){
    g.box(0xa78345,[x+.057,y+.008,z+s*.032],[.061,.009,.018])
    g.disk(bright,[x+.079,y+.015,z+s*.032],Y,.007,.01,6)
  }
  const stop={sienna:[-1.826,.844,.33],highlander:[-1.688,.936,.412],
    grandhighlander:[-1.565,.94,.443],bz4x:[-1.19,.674,.176],'4runner':[-1.071,.89,-.379]}[id]
  g.path(wire,[[x+.096,y-.01,z],[x+.135,y-.048,z],[x+.142,y-.065,(z+stop[2])/2],stop],.012,12,7)
}

function powertrain({id,get,low}){
  const electric=id==='bz4x',truck=id==='4runner',van=id==='sienna'
  // The twin 80 kW drives have their own top covers, flange fasteners
  // and phase cable glands. A25A's P810 carries one front power unit.
  if(electric||van)for(const s of electric?sides:[-1]){
    const inverter=get(van?/^Traction inverter/:s<0?/^Front eAxle traction inverter/:/^Rear eAxle traction inverter/)
    if(!inverter)continue
    const [x,y,z]=van?[-1.679,.736,.183]:[s*1.6565,.645,-.042]
    const w=van?.143:.105
    inverter.box(metal,[x,y+.003,z],[w*2,.008,.211],.003)
    for(let i=-3;i<=3;i++)inverter.box(bright,[x+i*w*.24,y+.009,z],[.009,.007,.177],.003)
    for(const k of sides)for(const j of [-1,0,1])inverter.disk(trim,[x+k*(w-.009),y+.009,z+j*.088],Y,.006,.009,6)
    for(let i=-1;i<=1;i++){
      const p=x+.027*i
      inverter.disk(0xd86120,[p,y-.037,z+.128],Z,.012,.029,10)
      inverter.disk(trim,[p,y-.037,z+.144],Z,.01,.006,10)
    }
    inverter.box(0xdfa143,[x,y+.014,z],[.062,.003,.04])
    inverter.bar(ink,[x-.014,y+.016,z-.01],[x+.008,y+.016,z+.009],.005,.004)
  }
  if(electric){
    const tray=get(/^Underfloor battery enclosure/)
    if(tray)for(const s of sides){
      tray.box(trim,[0,.217,s*.686],[2.255,.009,.07],.004)
      for(let i=-5;i<=5;i++)tray.disk(metal,[i*.212,.21,s*.685],Y,.011,.009,6)
      for(let i=-3;i<=3;i++)tray.box(0x676e73,[i*.294,.216,s*.338],[.026,.008,.61],.003)
    }
    return
  }
  const filter=get(/^Air cleaner and electronic/)
  if(filter){
    const [x,y,z]=truck?[-1.6,.942,.306]:van?[-1.936,.776,-.362]:
      id==='highlander'?[-1.831,.773,-.306]:[-1.88,.786,-.306]
    const width=truck?.265:van?.168:.123
    filter.box(trim,[x,y+.002,z],[.121,.008,width],.004)
    for(let i=-3;i<=3;i++)filter.box(wire,[x+.015*i,y+.008,z],[.006,.008,width-.018],.002)
    for(const s of sides)filter.box(metal,[x+s*.06,y+.006,z],[.009,.01,.026])
  }
  const trans=get(truck?/^8-speed automatic case/:van?/^Sectioned hybrid transaxle/:/^Eight-speed automatic case/)
  if(trans&&truck){
    for(const x of [-1.162,-1.061,-.948,-.65]){
      trans.lathe(metal,[x,.628,0],X,[[.123,-.005],[.146,-.004],[.146,.004],[.123,.005]],low?16:28)
      for(const s of sides)trans.disk(trim,[x+.008,.628,s*.137],X,.007,.011,6)
    }
    const skid=get(/^Front suspension cradle/)
    if(skid){
      skid.box(0x565c60,[-1.47,.263,0],[.581,.012,.643],.005)
      for(let j=-2;j<=2;j++)skid.box(metal,[-1.487,.254,.107*j],[.431,.009,.035],.004)
      for(const s of sides)for(const x of [-1.718,-1.223])skid.disk(bright,[x,.253,s*.286],Y,.012,.011,6)
    }
  }else if(trans){
    const [x,y,z]=van?[-1.661,.326,.156]:id==='highlander'?[-1.57,.286,.287]:[-1.619,.299,.287]
    const w=van?.158:.239
    trans.box(0x606970,[x,y,z],[.248,.019,w],.009)
    for(let i=-3;i<=3;i++)trans.box(metal,[x+.029*i,y-.011,z],[.009,.008,w-.035],.003)
    for(const s of sides)for(let i=-2;i<=2;i++)trans.disk(bright,[x+.05*i,y-.013,z+s*(w/2-.01)],Y,.006,.009,6)
    trans.disk(trim,[x+.109,y-.016,z],Y,.013,.012,6)
    const heat=get(/^Downpipe and catalytic/)
    if(heat){
      const x0=van?-1.085:-.966,base=van?.313:.337
      heat.box(metal,[x0,base,0],[.362,.008,.245],.003)
      for(let j=-3;j<=3;j++)heat.box(bright,[x0+j*.044,base-.006,0],[.012,.008,.232],.003)
    }
  }
}

function seats({id,c,get,low}){
  if(id==='4runner'){
    // Follow the shaped back of the two existing front buckets.
    for(const s of sides){
      const g=get(s===1?'Driver seat':'Passenger seat')
      if(!g)continue
      for(const k of sides){
        g.rod(metal,[.129,1.357,s*.414+k*.064],[.129,1.414,s*.414+k*.064],.012)
        g.box(trim,[-.082,.602,s*.414+k*.16],[.55,.017,.041],.007)
      }
      for(let i=1;i<=5;i++){
        const t=i*.14
        const x=.077+.122*t-.024*Math.sin(Math.PI*t)-.006
        g.box(c.stitch,[x,.835+.56*t,.414*s],[.002,.003,.272])
      }
    }
    return
  }
  for(let row=1;row<=(id==='bz4x'?2:3);row++)for(let i=1;i<=3;i++){
    const g=get('Row '+row+' seat '+i)
    if(!g)continue
    const [x,base,z,width]=g.seat
    const y=base+.221+(row>1?.018:0)
    const captain=row===2&&c.chairs
    const w=width+.012
    for(const s of sides){
      const b=z+s*.299*w
      g.bar(c.stitch,[x-.177,y+.043,b],[x+.082,y+.043,b],.003,.003)
      g.bar(c.stitch,[x+.095,y+.062,b],[x+.095,y+.52,b],.003,.003)
      if(captain){
        const length=id==='sienna'?1.021:.578
        g.box(ink,[x-.019,c.floor+.032,z+s*.153],[length,.018,.042],.006)
        g.box(metal,[x-.019,c.floor+.042,z+s*.153],[length-.014,.004,.014])
      }
    }
    if(captain){
      const b=z-Math.sign(z)*.265
      g.box(trim,[x-.014,y+.191,b],[.326,.055,.061],.026)
      g.disk(metal,[x+.116,y+.19,b],Z,.022,.066,10)
      g.box(ink,[x+.044,c.floor+.097,z+Math.sign(z)*.206],[.101,.028,.035],.009)
    }
    if(row===1||captain){
      const b=z-Math.sign(z)*.236
      g.rod(ink,[x+.04,y-.105,b],[x+.066,y+.078,b],.016)
      g.box(ink,[x+.066,y+.082,b],[.053,.063,.038],.012)
      g.box(0xb52326,[x+.066,y+.115,b],[.029,.007,.029])
    }
    if(row===1||!low)for(let j=0;j<4;j++){
      g.box(row===1?0x4b5056:0x3a4046,[x+.096,y+.135+j*.079,z],[.002,.004,w*.52])
    }
  }
}


// Close the gap between each dashboard, toe board and carpet. The
// Highlander LE already supplies the structural cowl in its body model.
function footwells({id,c,get}){
  const g=get('Cabin carpet and rear shelf')
  if(!g)return
  const grand=id==='grandhighlander',van=id==='sienna',ev=id==='bz4x'
  const [x,h,w]=grand?[-.967,1.158,.739]:van?[-1.16,.852,.771]:
    ev?[-.972,.836,.7]:[-1.043,.971,.711]
  const y=c.floor+.036
  g.box(wire,[x,(h+y)/2,0],[.039,h-y,2*w],.018)
  g.box(wire,[x+.198,y,0],[.432,.034,2*w],.016)
  for(const s of sides){
    g.box(ink,[x+.235,y+.021,s*.401],[.374,.011,.452],.005)
    for(let i=-3;i<=3;i++)g.box(trim,[x+.213+i*.032,y+.028,s*.403],[.01,.004,.332])
    g.box(wire,[x+.106,y+.158,s*(w-.016)],[.251,.318,.037],.017)
  }
  for(const [z,b] of [[.418,.114],[.257,.051]]){
    g.rod(trim,[x+.019,y+.292,z],[x+.127,y+.123,z],.009)
    g.box(ink,[x+.135,y+.121,z],[.019,b<.1?.112:.062,b],.009)
    for(let i=-2;i<=2;i++)g.box(0x515458,[x+.146,y+.121+.009*i,z],[.003,.003,b-.013])
  }
  const face=grand?-.633:van?-.899:ev?-.732:-.781
  if(grand||id==='highlander'){
    const top=h+.006
    g.box(trim,[face-.094,(top+y)/2,0],[.217,top-y,.332],.041)
    g.box(ink,[face+.021,h-.155,0],[.039,.117,.352],.015)
    for(const s of sides){
      g.disk(bright,[face+.045,h-.154,s*.133],X,.031,.024,18)
      g.disk(ink,[face+.059,h-.154,s*.133],X,.026,.007,18)
      g.box(ivory,[face+.063,h-.136,s*.133],[.002,.01,.003])
      g.box(ink,[face+.017,.721,s*.086],[.026,.048,.071],.008)
      g.box(metal,[face+.031,.724,s*.086],[.005,.01,.029])
    }
    for(let i=-3;i<=3;i++){
      g.box(i?trim:0xb83431,[face+.044,h-.153,i*.027],[.011,.024,.024],.004)
      g.box(ivory,[face+.051,h-.15,i*.027],[.003,.003,.011])
    }
  }
  if(grand){
    // Cowl weatherstrip above the firewall and stamped inner wing returns.
    g.box(ink,[-1.053,1.142,0],[.202,.064,1.45],.024)
    for(let j=-18;j<=18;j++)g.box(trim,[-1.053,1.175,j*.034],[.091,.004,.013])
    g.rod(wire,[-1.144,1.163,-.709],[-1.144,1.163,.709],.012)
    for(const s of sides){
      g.box(trim,[-1.25,.761,s*.658],[.602,.028,.186],.012)
      g.box(ink,[-1.489,.699,s*.568],[.627,.179,.021],.01)
      g.disk(metal,[-1.344,.783,s*.64],Y,.062,.029,18)
      g.disk(ink,[-1.344,.801,s*.64],Y,.039,.013,16)
    }
  }
}

function cabin(ctx){
  const {id,c,get}=ctx
  seats(ctx)
  if(c.floor)footwells(ctx)
  for(const s of sides)for(const rear of [false,true]){
    const side=id==='grandhighlander'?(s>0?'Left':'Right'):(s>0?'Driver':'Passenger')
    const key=side+(rear?' rear':' front')
    const g=get(key+' door card')||get(key+' interior door panel')||get(key+' door')
    if(!g)continue
    const [x,y,b]=c.doors[+rear],z=b*s,sliding=rear&&id==='sienna'
    const bare=id==='grandhighlander'||id==='4runner'
    if(bare)g.box(ink,[x,y-.131,z+s*.045],[.695,.406,.09],.043)
    g.box(trim,[x,y,z],[.558,.092,.035],.016)
    g.box(c.stitch,[x,y-.034,z-s*.018],[.538,.003,.003])
    g.box(ink,[x,y-.122,z-s*.028],[.412,.049,.103],.023)
    const pull=sliding?[[x-.16,y+.029],[x-.16,y-.108]]:[[x-.169,y+.011],[x-.063,y+.011]]
    g.bar(bright,[...pull[0],z-s*.028],[...pull[1],z-s*.028],.014,.012)
    for(let k=0;k<(s===1&&!rear?4:1);k++)
      g.box(metal,[x-.113+.032*k,y-.095,z-s*.049],[.018,.006,.024])
    const woofer=[x-.233,y-.244,z-s*.006]
    g.disk(trim,woofer,Z,.067,.021,18)
    for(let j=-3;j<=3;j++)g.box(ink,[woofer[0],woofer[1]+.014*j,z-s*.018],[.105-j*j*.005,.005,.003])
  }
  const roof=get(/^Roof (?:panel|outer pressing)/)
  if(roof)for(const x of c.lights){
    const y=c.roof-.044*Math.abs(x-.53)
    for(const s of sides){
      const z=s*.533
      roof.box(0x44464a,[x,y,z],[.233,.045,.081],.019)
      roof.box(ivory,[x-.068,y-.024,z],[.054,.007,.042],.003)
      roof.rod(trim,[x-.012,y-.044,z],[x+.083,y-.044,z],.009)
      for(const d of [-.012,.083])roof.rod(trim,[x+d,y-.044,z],[x+d,y-.019,z],.009)
    }
  }
  const dash=get('Dashboard and climate controls')
  if(!dash)return
  if(id==='sienna'||id==='bz4x'){
    const x=id==='sienna'?-.906:-.737,y=id==='sienna'?.918:.907
    dash.box(ink,[x,y,0],[.042,.078,.334],.011)
    for(let i=-3;i<=3;i++)dash.box(i?metal:0xc1362c,[x+.022,y,.029*i],[.006,.013,.017])
    for(const s of sides){
      dash.disk(bright,[x+.025,y,s*.133],X,.024,.022,16)
      dash.disk(trim,[x+.038,y,s*.133],X,.02,.006,16)
    }
  }else{
    const long=id==='grandhighlander',x=long?-.632:-.781,y=long?1.203:1.065
    const w=long?.29:.19
    dash.box(ink,[x,y,0],[.02,.163,w+.027],.01)
    dash.box(0x172f42,[x+.011,y,0],[.004,.136,w])
    for(let i=-2;i<=2;i++)dash.box(metal,[x+.014,y+i*.022,w*.369],[.002,.006,.019])
    const p=(u,v)=>[x+.016,y+v,w*u]
    for(const k of [-.24,-.05,.18])dash.bar(0x465e70,p(k,-.056),p(k-.092,.061),.003,.003)
    dash.bar(0x58aec8,p(.201,-.06),p(.068,.007),.005,.005)
    dash.bar(0x58aec8,p(.068,.007),p(-.29,.029),.005,.005)
  }
}

export function toyotaUtilityDetail({id,parts,profile}){
  const pending=new Map()
  const find=key=>parts.find(p=>typeof key==='string'?p.name===key:key.test(p.name))?.group
  function get(key){
    const group=find(key)
    if(!group)return
    if(!pending.has(group)){
      const g=new Casting()
      if(group.name.startsWith('Row ')){
        // Original first pair of rails is symmetric about the seat centre.
        const rail=group.children[0].geometry
        if(!rail.boundingBox)rail.computeBoundingBox()
        const {min,max}=rail.boundingBox
        const three=group.name.startsWith('Row 3')||group.name.startsWith('Row 2')&&!fits[id].chairs
        g.seat=[(min.x+max.x)/2+.012,min.y,(min.z+max.z)/2,three?.411:.464]
      }
      pending.set(group,g)
    }
    return pending.get(group)
  }
  const ctx={id,c:fits[id],low:profile?.tier==='Low',find,get}
  powertrain(ctx)
  junction(ctx)
  cabin(ctx)
  toyotaCorners(ctx)
  const mat=new MeshStandardMaterial({vertexColors:true,metalness:.29,roughness:.57})
  for(const [group,g] of pending)if(g.parts.length)g.bake(group,mat)
}
