import {wheelAngle} from './evOperation.js'
import {tractionAssembly} from './teslaTraction.js'
import {teslaDiscs} from './teslaDiscs.js'
import * as T from 'three'
import {Casting,castingKit,rot,Y,Z,circle} from './castings.js'
import {factoryTire} from './factoryTire.js'
import {factoryFitments} from './factoryFitments.js'
import {cybertruckWheel} from './cybertruckAero.js'
import {plaidWheel} from './plaidWheels.js'
import {builder,material,seq,mix,curve} from './bodyKit.js'
import {cybertruckCockpit} from './cybertruckCockpit.js'
import {plaidBrakes} from './plaidBrakes.js'
import {teslaDimensions} from './tesla2026Body.js'

const S=[-1,1],side=s=>s>0?'Driver':'Passenger'
const cast=0x89929a, steel=0xb2babd, charcoal=0x32383e, black=0x181a20,
  orange=0xff791e,blue=0x397ca0,red=0xb52028
const isTruck=id=>id==='cybertruck'
export function teslaMotors(options){
  return tractionAssembly(options,teslaDimensions[options.id])
}

export function teslaChassis({part,id,profile,wheelBuilder,brakeBuilder,chargeBuilder,dimensions:d=teslaDimensions[id]}){
  const truck=isTruck(id),a=d.wheelbase/2
  const {item,finish,spin,rotate}=castingKit(part)
  const wheels=teslaDimensions[id] && factoryFitments[id]
  const tires=new Map()
  const metal=wheels && new T.MeshStandardMaterial({vertexColors:true,metalness:.64,roughness:.35})
  const f=-a-d.front,r=a+d.rear
  const cradle=item(truck?'Structural underbody and front/rear castings':'Aluminium underbody and crash rails','frame',[0,-.45,0])
  const low=d.clearance+.08
  // Stop the sills between the tire envelopes. Tie their ends together
  // behind the wheel wells, then run the crash rails inboard of the rims.
  const start=-a+d.tire[0]+.145,end=a-d.tire[1]-.145
  const ties=[start+.08,end-.08]
  for(const s of S){
    cradle.box(cast,[(start+end)/2,low+.11,s*.805],[end-start,.16,.10],.017)
    for(const ax of [-a,a]){
      const i=ax<0?0:1,y=d.tire[i]
      cradle.bar(cast,[ties[i],low+.08,s*.55],[ax,y+.035,s*.45],.116,.115)
      cradle.bar(cast,[ax,y+.035,s*.45],[ax+(ax<0?-.39:.39),y-.02,s*.53],.096,.115)
      cradle.box(steel,[ax+(ax<0?-.36:.36),y-.036,s*.44],[.31,.109,.19],.024)
    }
  }
  for(const x of [ties[0],0,ties[1]]){
    // Fit the braces below the Model S donor's 325 mm carpet.
    const y=id==='models'?low+.061:low+.1
    cradle.box(cast,[x,y,0],[.133,.112,1.63],.014)
  }
  for(const x of [f+.47,r-.43])cradle.box(cast,[x,low+.17,0],[.115,.12,1.28],.018)
  for(const k of [-1,1]){
    const ax=k*a,y=d.tire[k<0?0:1],x=ax-k*.19
    const bar=item((k<0?'Front':'Rear')+' anti-roll bar and end links','suspension',[k*.18,-.22,0])
    bar.path(steel,[[ax,y-.052,-.73],[x,y-.085,-.58],[x,y-.085,.58],[ax,y-.052,.73]],.015,16,8)
    for(const s of S)bar.rod(steel,[ax,y-.052,s*.73],[ax+.045,y+.09,s*.73],.011,.011,9)
    if(truck){
      const rack=item((k<0?'Front':'Rear')+' steer-by-wire rack and actuator','suspension',[k*.24,.21,0])
      rack.rod(cast,[ax+k*.085,y+.035,-.393],[ax+k*.085,y+.035,.393],.031,.031,16)
      rack.box(charcoal,[ax+k*.065,y+.078,0],[.148,.095,.24],.016)
      for(const s of S)rack.rod(steel,[ax+k*.085,y+.035,s*.393],[ax+.04,y+.085,s*.793],.017,.017,10)
    }
  }
  const n=profile?.tier==='Low'?40:56
  for(let i=0;i<2;i++)for(const s of S){
    const ax=(i?1:-1)*a,y=d.tire[i],z=s*d.track[i]/2,tireW=d.tread[i],
       radius=y,hub=[ax,y,z],name=side(s)+(i?' rear':' front')
    const fit=factoryFitments[id][i?'rear':'front']
    const axle=item(name+' CV half shaft','drive',[i?.32:-.32,-.1,s*.65],
      {pivot:[ax,y,0],dir:[0,0,1],speed:1})
    const inner=(truck||d.dual||!i)?s*.28:s*.58
    axle.rod(steel,[ax,y,inner],[ax,y,z-s*.058],.029,.029,12)
    for(const zz of [inner,z-s*.112]){
      axle.disk(charcoal,[ax,y,zz],[0,0,1],.054,.081,16)
      for(let k=0;k<5;k++)axle.disk(black,[ax,y,zz+(k-2)*.014],[0,0,1],.06,.01,16)
    }
    const lower=item(name+' lower control arm','suspension',[i?.24:-.25,-.24,s*.53])
    for(const x of [ax-.22,ax+.21])lower.bar(cast,[x,low+.045,s*.49],[ax,y-.095,z-s*.085],.075,.052)
    lower.disk(charcoal,[ax,y-.093,z-s*.083],[0,1,0],.043,.036,12)
    const strut=id==='bz4x'&&!i
    const upper=item(name+(i?' rear link and upright':strut?' strut upright':' upper wishbone and upright'),'suspension',[i?.20:-.24,.26,s*.5])
    if(!strut)for(const x of [ax-.17,ax+.16])upper.bar(cast,[x,y+.20,s*.55],[ax,y+.115,z-s*.081],.043,.042)
    upper.bar(cast,[ax,y-.11,z-s*.091],[ax,y+.125,z-s*.091],.065,.052)
    upper.bar(steel,[ax+.09,y,s*.49],[ax+.065,y,z-s*.09],.024,.026)
    const spring=item(name+(d.coils?' damper and coil spring':' air spring and adaptive damper'),'suspension',[i?.15:-.15,.47,s*.43])
    // The spring must be inboard by the time it passes the inner rim lip.
    // Allow the air bellows more room than the narrower coil.
    const reach=(fit.B-.028+.08)/.454
    const topInset=.107+(fit.W/2+(d.coils?.087:.103)-.107)/reach
    const bot=[ax+.04,y-.08,z-s*.107],top=[ax-.067,y+.374,z-s*topInset]
    spring.rod(steel,bot,top,.025,.025,14)
    const p=t=>bot.map((v,j)=>mix(v,top[j],t))
    spring.rod(cast,p(.08),p(.55),.046,.046,16)
    if(d.coils){
      spring.path(charcoal,seq(56,t=>{
        const [x,y,z]=p(.34+.57*t)
        return [x+.064*Math.cos(t*34),y,z+.064*Math.sin(t*34)]
      }),.008,64,6)
    }else{
      spring.rod(charcoal,p(.51),p(.94),.080,.064,22)
      for(let k=0;k<4;k++)spring.rod(black,p(.55+k*.094),p(.592+k*.094),.084,.084,22)
    }
    spring.disk(steel,top,[0,1,0],.089,.021,20)
    if(truck)teslaDiscs(item,{hub,s,front:!i,name,profile,truck})
    else{
      const brake=item(name+' ventilated brake rotor','brakes',[0,-.15,s*.88],{pivot:hub,dir:[0,0,1],speed:1})
      const caliper=item(name+' brake caliper','brakes',[i?.12:-.16,.14,s*.65])
      const buildBrakes=brakeBuilder??(id==='modelx'||id==='models'?plaidBrakes:null)
      if(buildBrakes)buildBrakes(brake,caliper,{hub,s,front:!i,profile})
      else {
        brake.disk(steel,hub,[0,0,1],.185,.035,n)
        brake.disk(cast,[ax,y,z+s*.023],[0,0,1],.096,.034,24)
        circle(24,t=>brake.disk(0x6b747a,[ax+.153*Math.cos(t),y+.153*Math.sin(t),z+s*.020],[0,0,1],.004,.005,7))
        caliper.box(red,[ax-.136,y+.069,z+s*.018],[.112,.162,.078],.028)
      }
    }
    const label=name+' '+fit.rim+'-inch wheel and tire'
    if(!wheels){
      // The BYD Seal and Toyota bZ4X supply their own wheel assemblies.
      const wheel=item(label,'wheels',[0,0,s*1.11],{pivot:hub,dir:Z,speed:1})
      wheelBuilder(wheel,{hub,radius,tireW,s,profile})
      continue
    }
    const rim=new Casting()
    const build=wheelBuilder??(truck?cybertruckWheel:plaidWheel)
    build(rim,{hub,s,profile,fit})
    const assembly=rim.bake(part(label,'wheels',[0,0,s*1.11]),metal,hub)
    if(!tires.has(fit))tires.set(fit,factoryTire({...fit,tread:wheels.tread,low:profile?.tier==='Low'}))
    const tire=tires.get(fit).clone()
    if(s<0)tire.rotation.y=Math.PI
    assembly.add(tire)
    rotate(assembly,Z,1)
  }
  const cool=item('Liquid cooling radiator and heat pump','cooling',[-.75,.1,0])
  cool.box(charcoal,[f+.47,.55,0],[.13,.29,1.02],.018)
  for(let j=0;j<17;j++)cool.box(steel,[f+.394,.416+j*.015,0],[.011,.008,.98])
  cool.box(cast,[f+.53,.62,-.41],[.27,.16,.24],.02)
  cool.disk(steel,[f+.44,.59,.41],[1,0,0],.10,.19,20)
  for(const s of S){
    const circuit=item(side(s)+' glycol cooling pipes','cooling',[0,-.33,s*.43])
    if(truck||id==='models'||id==='modelx'){
      const port=[-a+.24,d.clearance+.03+(truck?.088:.054),s*(truck?.067:.372)]
      circuit.path(black,[port,[port[0]-.069,port[1],port[2]],
        [port[0]-.136,port[1]+.115,s*.41],[f+.56,.538,s*.377],[f+.44,.52,s*.34]],.011,20,7)
    }
    circuit.path(blue,[[f+.44,.52,s*.34],[-a+.28,low+.14,s*.64],[a-.35,low+.14,s*.64],[a,.45,s*.29]],.015,24,8)
  }
  if(chargeBuilder)chargeBuilder(item)
  else{
    const charge=item('Rear left charging socket and onboard charger','charging',[.51,.35,.64])
    const x=truck?a+.399:id==='models'?2.20:a+.63,z=truck?.987:id==='models'?.872:.858,y=truck?.991:id==='models'?.846:.958
    charge.box(black,[x,y,z-.04],[.139,.112,.09],.016)
    for(const k of [-1,1])charge.disk(steel,[x+k*.029,y+.006,z+.009],[0,0,1],.014,.009,12)
    charge.box(cast,[a-.38,low+.23,.46],[.31,.128,.27],.014)
    const bayX=a-.24-.172,bayY=d.clearance+.03+(truck?.18:.146)+.085
    const path=[[bayX,bayY,.217],[bayX,bayY,.32],[a-.38,low+.24,.46],
      [truck?a+.48:a+.09,truck?.84:.58,truck?.64:.58],[x,y,z-.07]]
    charge.path(orange,path,.014,18,8)
    charge.userData.chargePath=path
  }
  finish()
  return (time,spread,phase)=>spin(wheelAngle(time,phase))
}
export function cybertruckCabin({part,profile}){
  const base=teslaDimensions.cybertruck.clearance+.29
  const {begin,box,skin,bead,rod,panel,finish,markRange}=builder(part)
  const carpet=material('Woven carpet',0x27282b,.03,.91),trim=material('Charcoal interior trim',0x292e35,.22,.45),
    leather=material('Black leather',0x25282c,.07,.59),upholstery=leather,
    insert=material('Seat upholstery',0x3c4045,.05,.73),
    metal=material('Brushed trim',0xb1b5b9,.65,.32),screen=material('Touchscreen',0x15263b,.2,.15,0x0c1e38),
    buckle=material('Buckle red',0xc8222c,.19,.45),accent=material('Cabin display illuminated line',0x86bce2,.18,.2,0x12436e)
  const cab=(n,o)=>begin(n,o,'cab')
  const front=-1.21,back=1.043
  cab('Passenger floor and sill covers',[0,-.34,0])
  box(carpet,(front+back)/2-.013,base,0,back-front+.026,.07,1.61,.014)
  for(const s of S){
    box(trim,(front+back)/2,base+.125,s*.767,back-front,.25,.085,.018)
    box(carpet,.011,base+.05,s*.832,2.118,.078,.119,.014)
    // Kick panel between the rear doorway and bed bulkhead.
    box(trim,1.046,base+.374,s*.8,.179,.741,.152,.014)
  }
  box(trim,front-.055,base+.26,0,.09,.50,1.53,.018)
  // The inner skins cover the bare exterior panels visible below the glass.
  for(const s of S){
    cab(side(s)+' front door card',[-.27,.03,s*1.34])
    const lo=-1.15,hi=-.105,top=1.153
    const z=.856,span=hi-lo
    box(trim,(lo+hi)/2,(top+base)/2,s*z,span,top-base,.082,.026)
    box(carpet,(lo+hi)/2,top-.108,s*(z-.042),span-.06,.128,.017,.008)
    const sill=(t,h,d)=>[mix(lo,hi,t),1.201+.083*t+h,s*(z+d)]
    const crown=[[-.059,-.054],[-.052,-.056],[-.011,-.044],[0,-.023],[0,.025]]
    skin(trim,seq(10,t=>crown.map(([h,d])=>sill(t,h,d))))
    skin(upholstery,seq(10,t=>[sill(t,-.049,-.054),sill(t,-.105,-.049)]))
    box(trim,hi-.334,top-.224,s*(z-.067),.59,.06,.115,.022)
    rod(trim,[hi-.52,top-.218,s*(z-.106)],[hi-.607,top-.05,s*(z-.059)],.024)
  }
  cab('Cargo bed and bulkhead',[.6,.12,0])
  {
    // End the floor and side returns just inside the closed tailgate.
    const length=1.8246,width=1.2954,x=2.836-length/2,y=.852-.045
    box(carpet,x,y,0,length,.09,width,.007)
    for(let k=-8;k<=8;k++)box(trim,x,y+.046,.074*k,length-.032,.009,.031,.003)
    for(const s of S){
      const z=s*width/2
      box(trim,x,y+.255,z+s*.018,length,.42,.036,.005)
      box(carpet,x,y+.472,z+s*.074,length,.026,.148,.006)
      const wall=(u,dz,h)=>[x+(u-.5)*length,y+h,z+s*dz]
      skin(trim,[0,1].map(u=>{
        const lip=.045+(.7279-.2241*u)
        const edge=.005+.116*u
        return [wall(u,.131,.484),wall(u,edge,lip),wall(u,edge+.018,lip),wall(u,.149,.484)]
      }))
      for(const dx of [-.758,.753])bead(metal,[[x+dx-.026,y+.19,z],[x+dx-.026,y+.151,z-s*.017],
        [x+dx+.026,y+.151,z-s*.017],[x+dx+.026,y+.19,z]],.006)
    }
    box(trim,1.119,y+.49,0,.06,.257,1.516,.012)
    box(trim,1.069,y+.683,0,.035,.18,1.29,.003)
  }
  box(trim,back,base+.32,0,.085,.48,1.53,.02)
  const rows=[[-.66,S],[.49,[-1,0,1]]]
  for(let i=0;i<rows.length;i++){
    const [x,positions]=rows[i]
    for(const s of positions){
      const z=s*(i?.47:.40),w=i?.462:.51
      const y=base+.23,h=.64
      cab((i?'Second row':'Front')+' '+(s===0?'centre':side(s))+' seat',[.15*i,.32,s*.59])
      for(const k of S)box(metal,x,y-.155,z+k*w*.31,.44,.035,.044,.005)
      box(trim,x,y-.091,z,.39,.14,w-.073,.04)
      box(upholstery,x-.046,y,z,.51,.147,w,.06)
      box(insert,x-.055,y+.069,z,.37,.027,w-.12,.014)
      box(buckle,x+.08,y+.067,z+(s===0?1:-s)*w*.47,.046,.09,.035,.01)
      for(const k of S)box(upholstery,x-.03,y+.052,z+k*(w*.5-.045),.41,.08,.089,.034)
      if(i===0)markRange('cushion')
      // Bolstered sides curve into a narrower shoulder, keeping the
      // sightline between the seats open from the back of the cabin.
      const back=(t,v,d)=>{
        const shoulder=curve(.55,1,t),a=Math.abs(v)
        return [x+.149+.13*t-.027*Math.sin(Math.PI*t)+d,
          y+.047+h*t-.05*shoulder*a**5,z+(w*.5-.056*shoulder)*v]
      }
      const face=[[-1,-.004],[-.95,-.051],[-.83,-.073],[-.69,-.061],[-.57,-.052],
        [0,-.05],[.57,-.052],[.69,-.061],[.83,-.073],[.95,-.051],[1,-.004]]
      skin(upholstery,seq(16,t=>face.map(([v,d])=>back(t,v,d))))
      skin(upholstery,seq(16,t=>face.map(([v])=>back(t,v,.053-.057*v**8))))
      skin(upholstery,[face.map(([v,d])=>back(1,v,d)),face.map(([v])=>back(1,v,.053-.057*v**8))])
      for(const k of S){
        bead(metal,seq(16,t=>back(t,k*.69,-.062)),.0019,5)
      }
      for(const k of S)rod(metal,[x+.28,y+h-.015,z+k*.063],[x+.28,y+h+.066,z+k*.063],.009)
      box(upholstery,x+.28,y+h+.047,z,.146,.173,.259,.043)
    }
  }
  cybertruckCockpit({cab,skin,box,panel,rod,bead,profile,leather,trim,metal,carpet,screen,accent,upholstery})
  for(const [name,z,w] of [['Brake pedal',.359,.092],['Accelerator pedal',.219,.051]]){
    cab(name,[-.23,-.13,z+.24])
    rod(trim,[front+.066,base+.38,z],[front+.21,base+.15,z],.013)
    box(trim,front+.21,base+.15,z,.029,.108,w,.008)
    for(let i=0;i<4;i++)box(metal,front+.228,base+.116+i*.02,z,.004,.009,w-.012)
  }
  finish()
}
