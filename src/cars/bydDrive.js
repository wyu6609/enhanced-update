import {wheelAngle} from './evOperation.js'
import {castingKit,circle,rot,X,Y,Z} from './castings.js'
import {gear} from './helicalGear.js'

const sides=[-1,1],aluminium=0x96a3af,iron=0x536270,black=0x232935,steel=0xc6d0d8
const copper=0xd57233,brass=0xe1b35e,orange=0xff6812,blue=0x297d9b,pcb=0x215e55

function bladePack(item,e4){
  const L=e4?2.127:2.29,W=e4?1.39:1.47,y=e4?.105:.145,h=e4?.135:.121
  const layers=[]
  const pack=(name,spread,housing=false)=>{
    const g=item(name,'battery',spread,{housing})
    if(e4)layers.push(g)
    return g
  }
  const tray=pack('Blade battery structural tray and sill mounts',[.03,-.473,0],true)
  tray.box(iron,[0,y+.005,0],[L,.01,W])
  const lid=pack((e4?'80':'82.5')+' kWh battery cover and insulation',[.146,.89,-.38],true)
  lid.box(aluminium,[0,y+h,0],[L,.009,W],.004)
  for(const s of sides){
    tray.box(aluminium,[0,y+h/2,s*(W/2-.014)],[L,h-.006,.028])
    tray.box(iron,[s*(L/2-.01),y+h/2,0],[.02,h-.006,W-.056])
    lid.box(black,[0,y+h-.006,s*(W/2-.017)],[L-.019,.004,.018])
    for(let i=-6;i<=6;i++){
      const x=i*L*.076
      tray.box(iron,[x,y+.016,s*(W/2+.009)],[.075,.017,.047],.006)
      tray.disk(steel,[x,y+.022,s*(W/2+.015)],Y,.009,.016,6)
    }
  }
  for(let j=-4;j<=4;j++)lid.box(steel,[L*.101*j,y+h+.005,0],[.03,.007,W-.087])
  // U9 has direct cooling at both faces. The upper plate lifts with its
  // sheet to expose the blades during a battery inspection.
  const plate=pack('Lower cooling plate and refrigerant manifold',[.03,-.242,.12])
  for(const face of e4?[-1,1]:[-1]){
    const at=y+(face>0?h-.016:.018)
    const sheet=face>0?pack('Upper direct cooling plate cover',[-.014,.58,-.24],true):plate
    sheet.box(blue,[0,at,0],[L-.053,.006,W-.067])
    for(let j=-17;j<=17;j++)sheet.box(0x5da4ae,[0,at+face*.003,j*W*.026],[L-.11,.005,.019])
    for(const s of sides){
      sheet.disk(steel,[s*(L/2-.049),at,0],Z,.006,W-.089)
      sheet.disk(blue,[-L/2+.019,at,s*.31],X,.008,.074,12)
    }
  }
  const links=pack('Blade terminal bus bars and insulated jumpers',[.022,.288,.017])
  const rails=pack('Cell voltage taps and sensing looms',[.11,.401,.06])
  const zmax=W/2-.049,cellY=y+.061
  // The Seal teardown shows two longitudinal fields of 86. U9 has no
  // published count in the brochure, so show only a sample in each window.
  if(!e4){
    const pitch=2*zmax/86
    for(const s of sides){
      const x=.092+s*.504,span=.988
      for(let j=0;j<2;j++){
        const cells=pack('High-voltage cell bank '+(s<0?j+1:j+3)+' - 43 LFP blades',[s*.18,.08,j?.147:-.147])
        for(let i=0;i<43;i++){
          const n=j*43+i,z=(n-42.5)*pitch
          cells.box(i%2?0x476f9d:0x326095,[x,cellY,z],[span,.075,pitch-.0012])
          for(const end of sides){
            const u=x+end*(span/2-.014)
            cells.box(steel,[u,cellY+.039,z],[.016,.006,.01])
            if((n%2?-s:s)===end&&n!==85)links.box(copper,[u,cellY+.044,z+pitch/2],[.016,.004,pitch+.007])
          }
        }
      }
      for(const t of sides){
        rails.box(black,[x+t*.447,cellY+.044,0],[.013,.009,zmax*2])
        for(let i=-4;i<=4;i++)rails.box(brass,[x+t*.462,cellY+.045,i*.156],[.038,.004,.008])
      }
    }
    links.box(copper,[.092,cellY+.044,42.5*pitch],[.061,.004,.014])
  }else{
    const width=zmax*2
    for(let j=0;j<4;j++){
      const x=.084+(j-1.5)*.46
      const cells=pack('High-voltage cell window '+(j+1)+' - Blade sample',[(j-1.5)*.105,.073,0])
      for(const s of sides){
        cells.box(0x3a5268,[x+s*.154,cellY+.003,0],[.15,.079,width])
        for(let i=-6;i<=6;i++)cells.box(iron,[x+s*.154,cellY+.045,i*.093],[.144,.005,.015])
      }
      for(let k=0;k<10;k++){
        const u=x+(k-4.5)*.0156
        cells.box(k%2?0x2d6885:0x427ca1,[u,cellY+.003,0],[.0145,.079,width])
        for(const s of sides)cells.box(steel,[u,cellY+.046,s*(zmax-.021)],[.011,.006,.02])
        if(k<9)links.box(copper,[u+.0078,cellY+.051,(k%2?1:-1)*(zmax-.021)],[.023,.004,.018])
      }
      for(const s of sides){
        rails.box(orange,[x,cellY+.048,s*(zmax-.045)],[.455,.007,.012])
        for(const k of sides)rails.box(black,[x+k*.15,cellY+.049,s*(zmax-.045)],[.028,.009,.023])
      }
    }
  }
  const x=-L/2+.113
  const bdu=pack('Battery disconnect unit and main contactors',[-.254,.15,-.184])
  bdu.box(iron,[x,y+.035,-.181],[.164,.021,.627],.005)
  for(const s of sides){
    const z=-.256+s*.099
    bdu.box(black,[x,y+.069,z],[.118,.049,.121],.011)
    for(const t of sides){
      bdu.box(copper,[x+t*.051,y+.095,z],[.041,.006,.095])
      bdu.disk(steel,[x+t*.05,y+.101,z],Y,.01,.007,6)
    }
    links.box(orange,[0,y+.061,s*(W/2-.038)],[L-.051,.014,.013])
  }
  const feeds=pack('Front and rear high-voltage feedthroughs',[.045,.186,-.19])
  for(const k of sides)for(const z of e4?[-.212,.212]:[-.074]){
    const u=k*(L/2-.011)
    feeds.box(black,[u,cellY,z],[.034,.055,.105],.008)
    for(const s of sides)feeds.disk(orange,[u+k*.018,cellY,z+s*.022],X,.018,.029,12)
  }
  const fuse=pack('Traction fuse and current sensor',[-.36,.34,.132])
  fuse.box(black,[x,y+.064,.009],[.131,.049,.103],.009)
  fuse.disk(0xeae5cc,[x,y+.09,.009],X,.017,.127)
  for(const s of sides)fuse.disk(brass,[x+s*.057,y+.09,.009],X,.02,.019)
  const board=pack('Battery management board and harness sockets',[-.211,.352,.337])
  board.box(iron,[x,y+.047,.309],[.163,.037,.381],.007)
  board.box(pcb,[x,y+.069,.309],[.159,.006,.374])
  for(let i=-3;i<=3;i++){
    board.box(black,[x,y+.079,.309+i*.048],[.049,.012,.031])
    for(const s of sides)board.box(steel,[x+s*.059,y+.081,.309+i*.048],[.028,.021,.029])
  }
  if(e4){
    // The U9 tub and seat rails start at 220 mm. Fit both cooling sheets,
    // cells and terminal bosses together below that plane, while preserving
    // the clearance to the front splitter at 88 mm. Keep spread offsets intact.
    const scale=.86,shift=.092-y*scale
    for(const layer of layers)for(const g of layer.parts)g.scale(1,scale,1).translate(0,shift,0)
    return {length:L,y:cellY*scale+shift}
  }
  return {length:L,y:cellY}
}

function drive(item,pack,{x,y,z,k,s,e4,label,e4Detail,sealDetail}){
  const induction=!e4&&k<0,inspection=k<0?'frontUnit':'rearUnit'
  const motor=(name,delta,options)=>item(label+' '+name,'hybrid',delta,{inspection,...options})
  const gears=(name,delta,options)=>item(label+' '+name,'gearbox',delta,{inspection,...options})
  const spin=(a,b,speed)=>({pivot:[a,b,0],dir:Z,speed})
  // Illustrative helical pairs. Use pitch radii for shaft centres and the
  // same tooth counts for both meshing phase and animated speed.
  const [p,q,r,t]=e4?[22,61,23,70]:induction?[23,64,20,75]:[21,61,21,73]
  const ratio=q/p*t/r,ratio2=t/r
  const mx=x+k*.203,my=y+.015,bx=x+k*.109,by=y+.082
  const input=z+s*(e4?.154:.188),out=input+s*.046
  const u=Math.hypot(mx-bx,my-by)/(p+q),v=Math.hypot(x-bx,y-by)/(r+t)
  const alpha=Math.atan2(by-my,bx-mx),beta=Math.atan2(y-by,x-bx)
  const radius=e4?.135:induction?.116:.14,d=e4?.119:.15
  const cover=motor('electric motor casing',[.457*k,.188,-s*.18],{housing:true})
  cover.lathe(aluminium,[mx,my,z],Z,[[radius,-d],[radius+.015,-d],[radius+.02,-d+.014],
    [radius+.02,d-.014],[radius+.015,d],[radius,d],[radius,-d]],36)
  cover.disk(iron,[mx,my,z-s*d],Z,radius+.015,.012,32)
  circle(16,(a,i)=>{
    const center=[mx+(radius+.018)*Math.cos(a),my+(radius+.018)*Math.sin(a),z]
    cover.box(iron,center,[.011,.009,d*1.95],0,rot(Z,a))
    if(i%2===0)cover.disk(steel,center,Z,.006,d*2+.014,6)
  })
  const stator=motor('motor stator and copper windings',[k*.29,.095,e4?s*.312:-.37])
  const rotor=motor('motor rotor',[k*.076,.08,e4?s*.621:-.781],spin(mx,my,ratio))
  const R=radius-.049
  // Leave room for the model's laminated outer stack inside the jacket.
  const core=(e4?e4Detail:sealDetail)?radius-.002:radius
  stator.lathe(steel,[mx,my,z],Z,[[R+.023,-d+.017],[core,-d+.017],[core,d-.017],[R+.023,d-.017],[R+.023,-d+.017]],36)
  circle(32,a=>{
    const cx=mx+(R+.017)*Math.cos(a),cy=my+(R+.017)*Math.sin(a)
    stator.disk(copper,[cx,cy,z],Z,.009,d*2-.013,7)
    for(const j of sides)stator.box(0xbc6025,[cx,cy,z+j*(d-.008)],[.021,.013,.01],0,rot(Z,a+.54))
  })
  rotor.disk(iron,[mx,my,z],Z,R,d*2-.047,32)
  rotor.disk(steel,[mx,my,z+s*.022],Z,.018,d*2+.064,16)
  if(induction){
    circle(24,a=>rotor.box(copper,[mx+R*Math.cos(a),my+R*Math.sin(a),z],[.004,.007,d*2-.044],0,rot(Z,a)))
    for(const j of sides)rotor.disk(copper,[mx,my,z+j*(d-.021)],Z,R+.002,.007,32)
  }else circle(10,a=>rotor.box(0x407f9c,[mx+(R-.009)*Math.cos(a),my+(R-.009)*Math.sin(a),z],
    [.012,.026,d*2-.042],0,rot(Z,a)))
  const pin=gears('reduction pinion',[k*.265,.183,s*.462],spin(mx,my,ratio))
  const counter=gears('countershaft and final pinion',[k*.169,.298,s*.51],spin(bx,by,-ratio2))
  const output=gears('reduction gear'+(e4?' and wheel output':' and differential'),[k*.076,-.172,s*.441],spin(x,y,1))
  gear(pin,mx,my,input,p*u,p,s,alpha,steel)
  gear(counter,bx,by,input,q*u,q,-s,alpha+Math.PI+Math.PI/q,aluminium)
  gear(counter,bx,by,out,r*v,r,s,beta,steel)
  gear(output,x,y,out,t*v,t,-s,beta+Math.PI+Math.PI/t,brass)
  counter.disk(steel,[bx,by,(input+out)/2],Z,.016,.125,16)
  if(e4){
    output.rod(steel,[x,y,out-s*.025],[x,y,s*.488],.024)
    circle(16,a=>output.box(iron,[x+.023*Math.cos(a),y+.023*Math.sin(a),s*.468],[.005,.005,.052],0,rot(Z,a)))
  }else{
    output.disk(steel,[x,y,0],Z,.023,.584,18)
    output.disk(iron,[x,y,out-.049],Z,.054,.095,24)
    circle(10,a=>output.disk(steel,[x+.044*Math.cos(a),y+.044*Math.sin(a),out-.011],Z,.006,.021,6))
  }
  const casting=gears('reduction drive housing',[k*.28,-.24,s*.794],{housing:true})
  const races=gears('shaft bearings and output seal',[k*.12,.056,s*.684])
  const seal=!e4&&!!sealDetail
  for(const [a,b,radius] of [[mx,my,.065],[bx,by,u*q+.019],[x,y,t*v+.016]]){
    const differential=seal&&a===x,bore=differential ? .0235 : .018
    if(seal){
      // Annular recesses for the two shaft pilots and differential seal.
      const lip=bore+.003
      casting.lathe(aluminium,[a,b,out],Z,[[lip,.027],[radius,.027],[radius,.043],[lip,.043],[lip,.027]],28)
      if(a!==x)casting.disk(iron,[a,b,out+.045],Z,.04,.008,24)
    }else{
      casting.disk(aluminium,[a,b,out+s*.035],Z,radius,.016,28)
      casting.disk(iron,[a,b,out+s*.045],Z,.04,.008,24)
    }
    circle(7,q=>casting.disk(steel,[a+(radius-.01)*Math.cos(q),b+(radius-.01)*Math.sin(q),out+s*.044],Z,.006,.013,6))
    const c=[a,b,out+s*.022]
    races.lathe(steel,c,Z,[[bore,-.006],[.034,-.006],[.034,.006],[bore,.006],[bore,-.006]],20)
    const path=differential ? .028 : .026
    circle(10,q=>races.disk(iron,[a+path*Math.cos(q),b+path*Math.sin(q),c[2]],Z,differential ? .0035 : .004,.014,8))
  }
  const iy=my+radius+.064
  const inv=motor('traction inverter',[k*.256,.524,s*.156],{housing:true})
  inv.box(aluminium,[mx,iy,z],[.263,.085,.252],.012)
  for(let i=-5;i<=5;i++)inv.box(steel,[mx+i*.02,iy+.043,z],[.007,.013,.232])
  const control=motor('power stage and phase bus bars',[k*.157,.294,s*.278])
  control.box(pcb,[mx,iy,z],[.248,.008,.237])
  for(let i=-1;i<=1;i++){
    control.box(black,[mx,iy+.014,z+i*.07],[.145,.022,.057])
    control.box(copper,[mx+k*.09,iy+.019,z+i*.07],[.061,.007,.02])
    control.box(copper,[mx+k*.116,iy-.068,z+i*.07],[.008,.181,.02])
  }
  const cable=motor('shielded DC supply',[.067*k,.05,-s*.193])
  for(const j of sides){
    const w=z+j*.022
    const path=[[k*pack.length*.498,pack.y,w],[x-.263*k,y-.069,w],[x-.082*k,iy-.062,w],[mx-.129*k,iy,w]]
    cable.path(orange,path,.012,19)
    if(j>0)cable.userData.powerPath=path
    cable.box(orange,[mx-.127*k,iy,w],[.042,.039,.038],.006)
  }
  // Keep U9-specific fittings on their original rigid or rotating casts.
  if(e4)e4Detail?.({x,y,z,k,s,mx,my,bx,by,d,out,iy,radius,cover,rotor,stator,output,casting,inv,control,cable})
  let rearStack
  if(k>0&&!e4){
    // Mains input terminates at the charger in the rear 8-in-1 unit.
    // Its DC output returns over the pack feed shared with the inverter.
    cable.userData.chargePath=cable.userData.powerPath
    const board=motor('8-in-1 vehicle and powertrain controllers',[.197,.447,-.22])
    board.box(pcb,[mx,iy+.058,z],[.24,.009,.227])
    for(let i=-2;i<=2;i++)board.box(black,[mx+i*.044,iy+.068,z],[.03,.014,.051])
    const charger=item('8-in-1 onboard charger and DC-DC converter','charging',[.32,.384,-.16],{inspection})
    charger.box(iron,[mx,iy+.103,z],[.264,.063,.258],.01)
    for(let i=-5;i<=5;i++)charger.box(aluminium,[mx+i*.021,iy+.137,z],[.008,.012,.237])
    const pdu=item('Power distribution unit and AC input','charging',[.259,.291,-.292],{inspection})
    pdu.box(black,[mx,iy+.085,z-.178],[.224,.093,.096],.009)
    for(const j of sides)pdu.disk(orange,[mx+j*.047,iy+.091,z-.228],Z,.022,.028,14)
    rearStack={board,charger,pdu}
  }
  if(!e4)sealDetail?.({x,y,z,k,mx,my,bx,by,radius,d,out,iy,rotor,stator,output,casting,cover,inv,control,cable,rearStack})
}

export function bydMotors({part,id,dimensions,e4Detail,sealDetail}){
  const {item,finish,spin}=castingKit(part)
  const e4=id==='u9',pack=bladePack(item,e4)
  for(const k of sides)for(const s of e4?sides:[1]){
    const label=e4?(k<0?(s>0?'Front':'Passenger front'):(s>0?'Driver rear':'Passenger rear')):(k<0?'Front':'Rear')
    const x=k*(e4?1.45:dimensions.wheelbase*.5),y=e4?.364:dimensions.tire[k>0?1:0]
    drive(item,pack,{x,y,z:e4?s*.212:-.074,k,s,e4,label,e4Detail,sealDetail})
  }
  finish()
  return (t,spread,phase)=>spin(wheelAngle(t,phase))
}
