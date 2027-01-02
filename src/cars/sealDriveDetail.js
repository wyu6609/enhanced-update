import {Matrix4} from 'three'
import {Casting,X,Y,Z,add,axis,circle,rot} from './castings.js'
import {bydMotors} from './bydDrive.js'

// 2024 European Seal Excellence AWD. Front induction unit, rear PMSM with
// integrated charging, DC conversion, motor, vehicle and battery controls.
// https://www.bydauto.ie/assets/1/product-guides/my24/my24_byd_seal.pdf (pp. 18, 30)
// https://www.marklines.com/en/teardown/fev-byd-seal_ev_2023my_eu
// The end turns, cooling ribs, shaft fits and board layouts are illustrated
// at the installed bearing centres, not measured factory winding or PCB data.
const iron=0x495664,graphite=0x27323f,black=0x121b24,alloy=0x95a4b0,steel=0xd1dbe3
const bronze=0x975122,copper=0xde873c,insulator=0xba4818,orange=0xff7217
const sides=[-1,1]

function machine({mx,my,z,k,d,radius,rotor,stator,cover,out},low){
  const p=[mx,my,z],r=radius-.049,n=low?18:30
  const at=(a,q,t)=>[mx+q*Math.cos(a),my+q*Math.sin(a),z+t]
  // Stacks of punched electrical steel seat against the jacket. Group
  // sheets into packets, with six axial tie seams and a recessed edge.
  const count=low?4:11,pitch=2*(d-.017)/count
  for(let j=0;j<count;j++){
    const w=-d+.017+j*pitch
    stator.lathe(j%2?0x82929f:0x748692,p,Z,[
      [radius-.002,w],[radius,w+.001],[radius,w+pitch-.001],[radius-.002,w+pitch]
    ],low?24:36)
  }
  circle(6,a=>stator.bar(iron,at(a,radius-.001,-d+.018),at(a,radius-.001,d-.018),.003,.003))

  for(const s of sides){
    const dir=[0,0,s]
    // Link each conductor pair without encroaching on the rotor cage.
    circle(low?16:32,(a,i)=>{
      const w=Math.PI/32,t=s*(d-.007)
      const bridge=at(a+w,r+.014,t)
      stator.bar(i%2?bronze:copper,at(a,r+.019,t-s*.012),bridge,.005,.006)
      stator.bar(copper,bridge,at(a+2*w,r+.019,t-s*.012),.005,.006)
    })
    // Front cage end rings and rear magnet retainers are different sizes.
    const edge=k<0?r-.008:r-.003
    rotor.lathe(k<0?iron:alloy,p,dir,[[.018,.125],[edge,.125],[edge,.129],
      [edge-.008,.132],[.034,.132],[.029,.137],[.018,.137],[.018,.125]],n)
    circle(k<0?6:10,a=>{
      if(k>0)rotor.box(0x2c566c,at(a,r-.014,.132*s),[.009,.023,.004],0,rot(Z,a))
      rotor.disk(black,at(a,r-.026,.132*s),Z,.005,.002,8)
      if(!low)rotor.disk(steel,at(a,r-.026,.133*s),Z,.0025,.002,6)
    })
  }
  // The input pinion used to end before the outboard bearing. Its pilot
  // continues through the race and stops inside the cover.
  rotor.rod(steel,[mx,my,z+.202],[mx,my,out+.032],.0178,.0178,n)
  rotor.disk(iron,[mx,my,out-.011],Z,.021,.006,n)
  circle(8,a=>{
    cover.bar(alloy,at(a,.074,-d-.008),at(a,radius+.011,-d-.004),.011,.012)
    cover.disk(steel,at(a,radius+.012,-d-.012),Z,.006,.009,6)
  })
}

function transaxle({x,y,mx,my,bx,by,output,casting,out},low){
  // Both CV joints are driven by a differential. Bring the half shafts
  // through the two lip seals, and carry the splines on the rotating stub.
  const n=low?14:28
  for(const s of sides){
    const dir=[0,0,s],datum=[x,y,s*.223]
    output.lathe(iron,datum,dir,[[.022,.002],[.027,.002],[.027,.012],[.024,.016],[.022,.016]],n)
    circle(low?8:14,a=>output.box(steel,[x+.023*Math.cos(a),y+.023*Math.sin(a),s*.256],
      [.004,.005,.044],0,rot(Z,a)))
    casting.lathe(graphite,datum,dir,[[.0236,-.019],[.041,-.019],[.041,-.011],
      [.035,-.006],[.026,-.006],[.0236,-.009],[.0236,-.019]],n)
  }
  const cap=(a,b)=>[a,b,out+.051]
  const input=cap(mx,my),counter=cap(bx,by),diff=cap(x,y)
  for(const p of [input,counter]){
    casting.disk(graphite,p,Z,.026,.012,n)
    casting.disk(alloy,add(p,Z,.007),Z,.017,.005,n)
  }
  // The inboard extension of the differential needs its own bearing boss.
  casting.lathe(alloy,[x,y,-.204],Z,[[.026,0],[.04,0],[.044,.014],[.037,.026],
    [.037,.237],[.059,.255],[.059,.264],[.026,.264],[.026,0]],n)
  for(const [a,b] of [[input,counter],[counter,diff],[input,diff]]){
    const u=axis(a,b)
    casting.bar(alloy,add(a,u,.035),add(b,u,-.036),.012,.016)
  }
  circle(6,a=>output.disk(steel,[x+.045*Math.cos(a),y+.045*Math.sin(a),out-.099],Z,.006,.008,6))
}

function inverter({mx,iy,z,k,inv,control,cable},low){
  const at=(u,h,v)=>[mx+k*u,iy+h,z+v]
  // Three isolated legs and their DC bus rails. In assembled view all
  // the devices fit below the inverter's finned lid.
  for(const s of sides){
    inv.box(iron,at(s*.119,.043,0),[.014,.009,.235])
    for(const v of [-.1,0,.1])inv.disk(steel,at(s*.119,.049,v),Y,.006,.006,6)
    const u=-.096+s*.01
    control.box(insulator,at(u,.009,0),[.017,.01,.207])
    control.box(copper,at(u,.016,0),[.013,.006,.201])
    for(const v of [-.07,0,.07]){
      control.box(copper,at(-.082,.02,v+s*.014),[.05,.005,.011])
      control.disk(steel,at(u,.024,v+s*.014),Y,.004,.004,6)
    }
  }
  for(const v of [-.07,0,.07]){
    control.box(orange,at(.118,-.038,v),[.021,.021,.029])
    control.disk(steel,at(.106,.024,v),Y,.006,.005,6)
    for(let j=-2;j<=2;j++){
      control.box(iron,at(j*.025,.027,v),[.019,.004,.035])
      control.box(steel,at(j*.025,.03,v),[.014,.003,.022])
      if(!low)for(const s of sides)control.box(copper,at(j*.025,.027,v+.021*s),[.009,.003,.007])
    }
  }
  for(const v of [-.022,.022]){
    const path=cable.userData.powerPath
    for(const [a,b] of [[path[0],path[1]],[path.at(-1),path.at(-2)]]){
      const contact=[a[0],a[1],z+v],u=axis(a,b)
      cable.disk(graphite,add(contact,u,.036),u,.016,.029,12)
      cable.disk(orange,add(contact,u,.041),u,.017,.008,12)
      cable.disk(steel,add(contact,u,.051),u,.014,.004,10)
    }
  }
  const foot=cable.userData.powerPath[0]
  cable.box(black,add(foot,X,.021*k),[.018,.04,.079])
  cable.box(orange,add(foot,Y,.023),[.046,.011,.044])
  cable.box(black,at(-.135,.022,0),[.022,.011,.078])
  cable.box(orange,at(-.135,.03,0),[.017,.006,.042])
  if(k<0){
    inv.box(graphite,at(0,.05,0),[.082,.004,.057])
    inv.box(0xf9b93a,at(.026,.053,0),[.022,.002,.041])
    for(const v of [-.012,0,.012])inv.box(steel,at(-.012,.053,v),[.031,.002,.004])
  }
}

function onboard({mx,iy,z,rearStack},low){
  const {board,charger,pdu}=rearStack
  const at=(u,h,v)=>[mx+u,iy+h,z+v]
  // Separate VCU and battery management circuits on the upper controller
  // board, below the charger. The front induction axle has no such stack.
  for(const s of sides){
    const v=s*.072
    board.box(graphite,at(0,.066,v),[.049,.009,.051])
    board.box(iron,at(0,.071,v),[.038,.004,.04])
    board.box(black,at(.091,.068,v),[.046,.016,.056])
    for(let i=-2;i<=2;i++){
      board.box(steel,at(.1,.076,v+i*.01),[.02,.003,.004])
      if(!low)board.box(copper,at(-.038,.063,v+i*.008),[.021,.002,.003])
    }
    for(let j=0;j<3;j++){
      const pos=at(-.095+j*.016,.068,v)
      board.disk(iron,pos,Y,.007,.014,10)
      board.disk(steel,add(pos,Y,.007),Y,.006,.002,10)
    }
    charger.box(alloy,at(0,.137,s*.115),[.254,.01,.012])
    for(const u of [-.118,0,.118])charger.disk(steel,at(u,.143,s*.115),Y,.006,.007,6)
    const connector=at(s*.047,.091,-.228)
    pdu.disk(graphite,add(connector,Z,-.01),Z,.021,.011,16)
    pdu.disk(orange,add(connector,Z,-.016),Z,.018,.006,16)
    pdu.box(insulator,add(connector,Y,.022),[.021,.007,.015])
  }
  charger.box(iron,at(0,.133,0),[.266,.004,.254])
  charger.box(black,at(0,.144,0),[.097,.004,.065])
  charger.box(0xf6ac27,at(-.027,.146,0),[.028,.002,.049])
  for(const v of [-.015,-.005,.005,.015])charger.box(steel,at(.017,.146,v),[.043,.002,.003])
  pdu.box(iron,at(0,.131,-.179),[.209,.008,.083])
  for(const u of [-.093,.093])for(const v of [-.204,-.152])pdu.disk(steel,at(u,.137,v),Y,.006,.006,6)
}

export function sealMotors(options){
  const low=options.profile?.low||options.profile?.tier==='Low'
  return bydMotors({...options,id:'seal',sealDetail:drive=>{
    machine(drive,low)
    transaxle(drive,low)
    inverter(drive,low)
    if(drive.rearStack)onboard(drive,low)
  }})
}

// Add to the existing baked geometry in mesh-local coordinates. In particular,
// keep each wheel, shaft and disc under its original spin and spread transform.
function fitCasting(parts,name,build,replace=false){
  const mesh=parts.find(p=>p.name===name)?.group.children[0]
  if(!mesh)return
  const c=new Casting(),prior=mesh.geometry
  if(!replace)c.parts.push(prior)
  build(c)
  mesh.geometry=c.merge()
  prior.dispose()
}

// European CCS Combo 2, with seven AC/signal contacts above the two DC pins.
// https://ev-database.org/uk/car/2002/BYD-SEAL-825-kWh-AWD-Excellence
function inlet(c,{port:[x,y,z],portSlope:[u,v]}){
  const at=(a,b,h)=>[x+a,y+b,z-h]
  c.box(black,at(0,0,-.026),[.139,.137,.061],.017)
  c.disk(iron,at(0,.017,.004),Z,.047,.012,24)
  c.disk(graphite,at(0,.017,.01),Z,.043,.005,24)
  c.box(graphite,at(0,-.038,.004),[.084,.04,.015],.007)
  const pin=(a,b,r)=>{
    c.disk(black,at(a,b,.012),Z,r+.003,.005,12)
    c.disk(steel,at(a,b,.015),Z,r,.003,12)
    c.disk(bronze,at(a,b,.0165),Z,r*.7,.001,10)
  }
  pin(0,.017,.006)
  for(const side of sides){
    pin(.012*side,.041,.003)
    pin(.024*side,.017,.006)
    pin(.012*side,-.005,.006)
    pin(.022*side,-.038,.011)
  }
  // Preserve the existing rear-quarter tangent and clearance to the flap.
  const fit=new Matrix4().set(1,0,0,0, 0,1,0,0, u,v,.42,.58*z-u*x-v*y-.003, 0,0,0,1)
  for(const g of c.parts)g.applyMatrix4(fit)
}

export function fitSealHardware(parts,profile,dimensions){
  const low=profile?.low||profile?.tier==='Low'
  for(const s of sides)for(const i of [0,1]){
    const name=(s>0?'Driver':'Passenger')+(i?' rear':' front')
    const hub=dimensions.track[i]/2,dir=[0,0,s]
    // Bridge the gap between the outer bellows and the inboard hub face.
    fitCasting(parts,name+' CV half shaft',shaft=>{
      const at=t=>[0,0,s*t]
      shaft.rod(steel,at(hub-.065),at(hub-.028),.026,.026,16)
      shaft.disk(iron,at(hub-.064),Z,.045,.017,18)
      for(const joint of [.28,hub-.112])for(const j of sides)
        shaft.disk(alloy,at(joint+.036*j),Z,.055,.006,16)
      if(!low)circle(12,a=>shaft.box(iron,[.026*Math.cos(a),.026*Math.sin(a),s*(hub-.045)],
        [.003,.004,.028],0,rot(Z,a)))
    })
    fitCasting(parts,name+' ventilated brake rotor',disc=>{
      const r=i?.158:.164
      circle(low?24:40,a=>disc.box(iron,[(r-.004)*Math.cos(a),(r-.004)*Math.sin(a),0],
        [.009,.003,.012],0,rot(Z,a+.25)))
      disc.lathe(graphite,[0,0,0],dir,[[.067,.031],[.072,.031],[.072,.034],[.067,.034]],28)
      circle(5,a=>disc.disk(steel,[.059*Math.cos(a),.059*Math.sin(a),s*.044],Z,.005,.005,6))
    })
  }
  fitCasting(parts,'Rear right charging socket',c=>inlet(c,dimensions),true)
  fitCasting(parts,'Rear charge inlet to power distribution unit',feed=>{
    const [x,y,z]=dimensions.port
    for(const s of sides){
      feed.disk(graphite,[x+s*.021,y,z+.046],Z,.016,.035,12)
      feed.disk(orange,[x+s*.021,y,z+.065],Z,.014,.006,12)
    }
  })
}
