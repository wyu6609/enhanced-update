import {gtrBrakes} from './gtrBrakes.js'
import {bbsLM} from './gtrWheels.js'
import {joint} from './motorCore.js'
import {turbocharger} from './performanceMotor.js'
import {X,Y,Z,add,axis,lerp} from './castings.js'
import {spur} from './collectionDrive.js'

// 2017 US Premium mechanical reference. Liberty Walk is an exterior
// conversion. No unsupported engine tune or power conversion is assumed.
// https://usa.nissannews.com/en-US/releases/us-2017-nissan-gt-r-press-kit
// https://owners.nissanusa.com/content/techpub/ManualsAndGuides/GTR/2017/2017-GTR-owner-manual.pdf (8-8)
// Dimensions are metres, engine-local detail is in mm. Castings, internal
// gear tooth counts, pipe paths and component envelopes are schematic.
const dark=0x191f25, rubber=0x30343c, iron=0x535e69, steel=0x909fa9
const alloy=0xb7c3c9, silver=0xdce0dc, brass=0xc59b53, copper=0xa36e48
const red=0xb31826, blue=0x347aca, white=0xdeddd3
const pair=[-1,1]
const ratios=[4.056,2.301,1.595,1.248,1.001,.796]
const rearRatio=3.7,frontRatio=2.937
const motorX=-1.22, motorY=.365, back=1.39
const counterX=66, counterY=-88
const returnZ=-.185
const spacing=110 // drawing pitch, not a manufacturer bore-pitch claim

export const r35Mechanicals={
  front:-2.35,rear:2.36,axis:back,length:4.71,width:2.1,height:1.37,
  trackFront:.89,trackRear:.91,tire:.356,tireRear:.35375,
  base:-.84,floor:.24,style:'sedan',drive:'awd',
  motor:{
    engine:'VR38DETT',layout:'V6',origin:[motorX,motorY,0],angle:60,
    bore:95.5,stroke:88.4,spacing,firing:[1,2,3,4,5,6],portOnly:true,turbos:2,
    accent:0x474e56,transmission:'dct',gears:6,finalDrive:rearRatio,
    wheelRate:1/(ratios[4]*rearRatio),output:[back,.35375,0],
    exhaust:[[-.963,.273,-.287],[-.963,.273,.287]]
  },
  running:{
    rim:20,rimWidth:9.5,rimWidthRear:10.5,width:.255,widthRear:.285,
    spokes:10,pattern:'split',lugs:5,lugRadius:.05715,
    rotor:.195,rotorRear:.19,rotorThickness:.0326,rotorRearThickness:.03,
    pistons:6,pistonsRear:4,drilled:true,caliper:0xcd6f29,
    frontSuspension:'wishbone',rearSuspension:'multi',adaptive:true,hydraulic:true,
    groundClearance:.11,radiatorX:-1.963,radiatorY:.431,radiatorWidth:.761,
    tips:4,tip:[2.302,.31,.55],tipRadius:.056,tipPitch:.126,outerTipInset:.025,
    tipColor:steel
  },
  design:{alloy:bbsLM,brakes:gtrBrakes,steering:frontRack,plumbing:vr38,transmission:gr6,drivetrain:attesa,auxiliaries:engineBay,filler:radiatorNeck}
}

function vr38(rig){
  const {surface,make,journals,deck,local,mounts}=rig
  const cooler=local([-2.125,.339,0])[2]
  // Each IHI feeds its own front cooler, electronic throttle and plenum.
  for(const side of pair){
    const label=side>0?'Right ':'Left ', tx=side*308,ty=100,tz=21
    const cylinders=journals.filter(p=>(p.number%2?1:-1)===side)
    const port=d=>[side*((deck+32)*.5+Math.sqrt(.75)*d),Math.sqrt(.75)*(deck+32)-.5*d]
    const [ix,iy]=port(-76),[ex,ey]=port(76)
    const part=(group,name,x,y,z,housing=false)=>make(group,label+name,[side*x,y,z],housing)
    surface(part('intake','VR38 intake plenum and three runners',.167,.44,.04,true),({disk,tube,box})=>{
      disk(alloy,side*141,304,0,45,307)
      for(const {z} of cylinders){
        tube(alloy,22,[[ix,iy,z],[side*58,308,z],[side*89,343,z],[side*135,313,z]])
        disk(steel,ix,iy,z,25,9,'x')
        box(iron,side*152,345,z,13,10,9)
      }
      disk(iron,side*141,304,-153,43,9)
    })
    surface(part('intake','Throttle body and electronic actuator',.281,.238,-.226),({disk,sleeve,box})=>{
      const x=side*141
      sleeve(steel,x,304,-184,38,30,57)
      disk(brass,x,304,-184,29,3,0)
      disk(iron,x,304,-184,4,85,'x')
      box(dark,x+side*42,305,-182,26,52,35)
      for(const s of pair)disk(silver,x+s*29,330,-212,4,9,'z',6)
    })
    surface(part('intake','Air cleaner, MAF and compressor inlet',.401,.148,-.38,true),({box,disk,tube})=>{
      const x=side*469
      box(dark,x,145,-573,148,112,167)
      box(rubber,x,161,-573,156,8,174)
      for(let j=-4;j<=4;j++)box(iron,x+14*j,202,-573,5,6,126)
      box(iron,x,155,-461,76,56,51)
      box(dark,x,191,-459,44,22,32)
      tube(dark,33,[[x,146,-502],[x,146,-448],[side*373,107,-345],[tx,ty,-165],[tx,ty,tz-64]])
      for(const z of [-142,-127,-112,-97,-82,-67])disk(z===-67?steel:rubber,tx,ty,z,35,7)
    },true)
    const outlet=local(mounts.exhaust[side>0?0:1])
    surface(part('engine','Integral turbine manifold and downpipe',.354,-.118,.211),({tube,disk})=>{
      for(const {z} of cylinders){
        tube(copper,17,[[ex,ey,z],[ex+side*38,ey,z],[tx,ty+56,z*.45+36],[tx,ty+22,tz+36]])
        disk(iron,ex,ey,z,23,13,'x')
      }
      tube(iron,29,[[tx,ty,tz+64],[tx,ty-9,147],[tx,-12,213],outlet])
      disk(alloy,...outlet,35,12)
    })
    turbocharger(rig,label+'IHI ',side,tx,ty,tz)
    surface(part('boost','Turbo oil feed, drain and coolant lines',.385,.034,.112),({tube,disk})=>{
      tube(brass,5,[[tx,ty+21,tz],[tx,ty+55,tz],[side*185,130,96],[side*120,72,128]])
      tube(steel,9,[[tx,ty-20,tz],[tx,-31,tz],[side*213,-98,82],[side*94,-111,48]])
      for(const s of pair){
        tube(iron,6,[[tx+14*s,ty,0],[tx+24*s,ty-43,-28],[side*167,81,-112+s*22],[side*116,93,-100+s*20]])
        disk(silver,tx+14*s,ty,0,10,9,'z',6)
      }
    })
    surface(make('boost','Front charge air cooler and end tanks, '+label.trim(),[side*.267,.085,-.51],true),({box})=>{
      box(iron,side*198,-24,cooler,317,168,75)
      for(const x of [31,365])box(steel,side*x,-24,cooler,45,177,84)
      for(let n=-8;n<=8;n++)box(alloy,side*198,n*9-24,cooler-39,294,3,4)
    })
    surface(part('boost','Charge pipes, clamps and recirculation valve',.429,.225,-.278),({tube,disk})=>{
      const x=side*413
      tube(steel,26,[[tx+side*47,ty,tz-36],[side*384,69,-121],[x,14,-477],[x,-61,-777],[side*365,-73,cooler]])
      tube(alloy,31,[[side*365,27,cooler],[side*463,53,-794],[side*419,211,-515],
        [side*321,258,-356],[side*177,304,-268],[side*141,304,-202]])
      disk(rubber,side*141,304,-224,37,41)
      for(const z of [-211,-237])disk(silver,side*141,304,z,38,5)
      disk(iron,side*369,236,-422,28,55,'x')
      tube(rubber,15,[[side*381,236,-422],[side*433,212,-396],[side*424,125,-391]])
    })
  }
  // Silver shoulders and red surround frame the six exposed runner crowns.
  surface(make('intake','VR38DETT collector shroud and builder plate',[0,.555,.153],true),({box,disk})=>{
    for(const s of pair){
      box(alloy,s*174,332,0,119,18,316,-s*.24)
      box(red,s*107,349,0,23,11,294)
      for(const z of [-136,136])disk(iron,s*156,345,z,6,8,0,6)
    }
    for(const z of [-155,155])box(red,0,349,z,236,11,25)
    box(dark,0,312,0,52,28,302)
    box(iron,0,329,-163,134,13,45)
    box(silver,0,337,-163,89,4,33)
    for(const z of [-171,-164,-157])box(iron,0,340,z,62,1,2)
    disk(dark,209,312,-126,23,37,0)
    disk(rubber,209,333,-126,26,8,0)
    box(iron,209,339,-126,36,6,9)
  })
  accessories(rig)
}

function accessories({surface,make,crankEnd,moving}){
  const z=-crankEnd-58
  const accessories=[
    ['Alternator',-177,64,32],['A/C compressor',-154,-42,49],
    ['Hydraulic steering pump',175,65,43],['Belt tensioner',82,103,24]
  ]
  const pulleys=[]
  for(const [label,x,y,r] of accessories){
    const side=Math.sign(x)
    const housing=make('engine',label+' and mounting bracket',[side*.265,-.074,-.253],true)
    surface(housing,({disk,box,circle})=>{
      disk(steel,x,y,z+69,r+12,94)
      circle(iron,x,y,z+42,r+9,7,10,43,12)
      box(iron,x*.72,y,z+78,Math.abs(x)*.57,32,21)
      disk(silver,x,y,z+23,r+9,4)
    })
    const pulley=joint(make('engine',label+' pulley',[side*.318,.073,-.329]),x,y,z)
    surface(pulley,({disk,circle})=>{
      disk(dark,0,0,0,r,19)
      circle(iron,0,0,-10,r*.65,r*.44,8,4,6)
      disk(alloy,0,0,-14,9,9,'z',6)
    })
    pulleys.push([pulley,62/r])
  }
  surface(make('engine','Accessory drive belt',[0,-.124,-.39]),({beam})=>{
    const loop=[[-192,-72],[-205,-45],[-209,63],[-195,90],[-174,97],[82,127],[179,108],
      [212,89],[219,60],[205,32],[29,-55],[-8,-62],[-150,-91],[-177,-86],[-192,-72]]
    for(let n=1;n<loop.length;n++)beam(rubber,z,loop[n-1],loop[n],5,18)
  },true)
  moving.push(({theta})=>{for(const [node,rate] of pulleys)node.rotation.z=theta*rate})
}

// Section through the remote GR6. The clutch basket rotates at crank speed.
// Fifth is shown engaged. Other ratios freewheel at their own mesh speeds.
function gr6({make,surface,moving,crankEnd,output}){
  const rear=output[2],face=rear-713, flange=crankEnd+108
  const boxPart=(label,offset,housing)=>make('gearbox',label,offset,housing)
  const input=make('drive','Rear propeller shaft in carbon composite',[0,-.219,.078])
  surface(input,({disk,circle})=>{
    disk(0x282e36,0,0,(flange+face)/2,42,face-flange)
    for(const [z,s] of [[flange,1],[face,-1]]){
      disk(iron,0,0,z,59,30)
      disk(steel,0,0,z+s*28,46,38)
      disk(rubber,0,0,z+s*53,44,16)
      circle(silver,0,0,z,49,8,8,39,8)
    }
  })
  const damper=make('engine','Flywheel and torsional damper',[.183,-.072,.369])
  surface(damper,({disk,circle,gear})=>{
    gear(iron,crankEnd+23,134,80,19)
    disk(steel,0,0,crankEnd+47,109,25)
    circle(brass,0,0,crankEnd+63,73,19,48,12,6)
    disk(iron,0,0,crankEnd+77,41,56)
  })
  surface(make('engine','Flywheel bell housing',[-.189,.224,.337],true),({sleeve,circle})=>{
    sleeve(alloy,0,0,crankEnd+45,151,143,89)
    circle(iron,0,0,crankEnd+8,151,12,14,19,12)
    sleeve(steel,0,0,crankEnd+93,151,63,9)
  })
  const shell=boxPart('Rear GR6 transaxle case and cooling ribs',[-.379,.329,.238],true)
  surface(shell,({sleeve,circle,box})=>{
    sleeve(steel,0,0,face+97,139,129,188)
    sleeve(steel,33,-44,face+392,151,144,400)
    sleeve(alloy,0,0,face+6,140,46,12)
    for(const z of [face+183,face+223,face+562,face+588]){
      sleeve(alloy,33,-44,z,157,142,13)
      circle(iron,33,-44,z,155,9,10,20,16)
    }
    for(let j=-3;j<=3;j++)box(alloy,j*27,99-j*j*2.7,face+392,8,10,329)
    box(iron,33,-189,face+395,202,32,329)
    for(let j=-4;j<=4;j++)box(steel,33+j*20,-207,face+395,8,8,287)
  })
  const basket=boxPart('Dual-clutch input shaft and drive drum',[.296,.218,.074])
  surface(basket,({disk,sleeve,circle})=>{
    disk(steel,0,0,face+20,35,59)
    disk(alloy,0,0,face+41,119,10)
    sleeve(iron,0,0,face+103,119,113,116)
    circle(alloy,0,0,face+96,118,8,13,105,18)
  })
  const packs=[]
  for(const odd of [false,true]){
    const z=face+(odd?72:136),end=face+(odd?563:349)
    const pack=boxPart((odd?'Odd':'Even')+' concentric input shaft and wet clutch plates',[odd?.239:-.236,.197,.279])
    surface(pack,({disk,sleeve,circle})=>{
      for(let j=-4;j<=4;j++)sleeve(j%2?copper:steel,0,0,z+j*6,111,65,4)
      disk(iron,0,0,z,68,44)
      circle(brass,0,0,z+24,51,9,13,12,10)
      if(odd)disk(steel,0,0,(end+z)/2,13,end-z)
      else sleeve(steel,0,0,(end+z)/2,20,15,end-z)
    })
    packs.push(pack)
  }
  const outputShaft=joint(boxPart('GR6 countershaft and selector hubs',[.433,-.188,.157]),counterX,counterY)
  surface(outputShaft,({disk,sleeve,circle})=>{
    disk(iron,0,0,face+414,13,431)
    for(const dz of [260,372,484]){
      sleeve(brass,0,0,face+dz,29,17,25)
      circle(alloy,0,0,face+dz,29,6,5,14,18)
      disk(steel,0,0,face+dz,19,33)
    }
  })
  const free=[]
  // A common centre distance keeps all six mesh pairs tangent. Reduced
  // tooth counts keep the cutaway readable on mobile at normal zoom.
  for(const [j,n] of [2,4,6,1,3,5].entries()){
    const z=face+232+56*j, ratio=ratios[n-1]
    const a=Math.round(72/(1+ratio)),b=72-a
    const driver=boxPart('GR6 speed '+n+' input gear',[-.116,.216,.169+j*.05])
    const driven=joint(boxPart('GR6 speed '+n+' driven gear',[.263,-.229,.169+j*.05]),counterX,counterY)
    surface(driver,({gear})=>gear(steel,z,110*a/72,a,24,Math.atan2(counterY,counterX)))
    surface(driven,({gear})=>gear(n===5?brass:alloy,z,110*b/72,b,24,Math.atan2(counterY,counterX)+Math.PI+Math.PI/b))
    free.push({driver,driven,odd:n%2,ratio:n===5?ratio:b/a})
  }
  surface(boxPart('GR6 shift forks and selector rails',[-.29,.072,.152]),({box,disk})=>{
    for(let j=0;j<3;j++){
      const z=face+260+j*112
      disk(steel,-23+j*24,-136,face+392,8,340)
      box(iron,17+j*12,-136,z,91-j*24,11,16)
      for(const s of pair)box(brass,66+s*29,-114,z,7,58,10)
    }
  })
  surface(boxPart('GR6 hydraulic valve body and solenoids',[.067,-.327,.177]),({box,disk})=>{
    box(alloy,32,-163,face+389,172,17,308)
    for(let i=0;i<8;i++){
      disk(iron,14,-145,face+263+i*36,12,91,'x',12)
      disk(dark,-36,-145,face+263+i*36,13,13,'x',12)
    }
  })
  moving.push(({theta,shaft})=>{
    damper.rotation.z=input.rotation.z=basket.rotation.z=theta
    outputShaft.rotation.z=-shaft
    packs[0].rotation.z=shaft*ratios[5]
    packs[1].rotation.z=shaft*ratios[4]
    for(const gear of free){
      gear.driver.rotation.z=packs[gear.odd].rotation.z
      gear.driven.rotation.z=-gear.driver.rotation.z/gear.ratio
    }
  })
}

function attesa({item,axles,low}){
  // Right side front return shaft. Unlike a conventional front gearbox,
  // the transfer clutch and rear differential stay at the rear axle.
  const transfer=[.783,motorY+counterY*.001,returnZ]
  const clutch=item('ATTESA E-TS multi-plate transfer clutch','drive',[.226,.18,-.317],
    {pivot:transfer,dir:X,speed:frontRatio})
  clutch.disk(iron,transfer,X,.027,.229)
  for(let i=-5;i<=5;i++)clutch.disk(i%2?copper:alloy,add(transfer,X,i*.007),X,.061,.005,20)
  const casePart=item('Rear transfer case and hydraulic actuator','drive',[.332,.22,-.35],{housing:true})
  casePart.lathe(steel,transfer,X,[[.064,-.09],[.073,-.09],[.083,.055],[.083,.132],[.064,.132],[.064,-.09]],24)
  casePart.disk(iron,add(transfer,Z,-.091),X,.023,.135)
  casePart.path(rubber,[add(transfer,Z,-.092),[.92,.263,-.261],[1.02,.221,-.177],[1.075,.213,-.106]],.007)
  const driveGear=[.904,transfer[1],-counterX*.001]
  const takeoff=item('GR6 output transfer gear','drive',[.37,.045,-.181],{pivot:driveGear,dir:X,speed:-rearRatio})
  spur(takeoff,driveGear,X,.05267,27,.023,steel)
  spur(clutch,[driveGear[0],transfer[1],returnZ],X,.06633,34,.023,brass,Math.PI/34)
  for(const {front,x,radius:y,sign,z,label} of axles){
    const p=[x,front?.265:y,front?returnZ:0]
    const ratio=front?frontRatio:rearRatio
    const diff=item(label+'differential carrier and '+(front?'side gears':'1.5-way limited-slip plates'),
      'drive',[sign*.235,-.212,.191],{pivot:p,dir:Z})
    diff.disk(iron,p,Z,.051,.093,20)
    const ring=add(p,Z,front?.041:-.066)
    spur(diff,ring,Z,.091,front?47:37,.018,alloy)
    for(const s of pair){
      diff.disk(brass,add(p,Y,s*.042),Y,.025,.027,14)
      diff.disk(steel,add(p,Z,s*.027),Z,.039,.025,18)
      if(!front)for(let i=0;i<5;i++)diff.disk(i%2?copper:steel,add(p,Z,s*(.046+i*.006)),Z,.048,.004,16)
      const from=add(p,Z,s*.115),to=[x,y,(z-.075)*s]
      const axle=item(label+(s>0?'left':'right')+' CV half shaft and tripod joints','drive',
        [sign*.129,-.12,.476*s],{pivot:from,dir:axis(from,to),speed:s})
      diff.rod(steel,add(p,Z,.034*s),from,.016,.016,14)
      axle.rod(steel,from,to,.016,.016,14)
      axle.rod(steel,to,[x,y,s*z],.016,.016,14)
      axle.disk(iron,lerp(from,to,.48),Z,.024,.081,16)
      for(const [end,d] of [[from,s],[to,-s]]){
        axle.disk(iron,end,Z,.045,.071,18)
        for(let i=0;i<6;i++)axle.disk(dark,add(end,Z,d*(.039+i*.009)),Z,.041-i*.003,.007,low?10:16)
        axle.disk(alloy,add(end,Z,d*.092),Z,.023,.006,12)
      }
    }
    const shell=item(label+'final drive casting and bearing retainers','drive',[sign*.261,.247,-.244],{housing:true})
    shell.lathe(steel,p,Z,[[.052,-.106],[.069,-.106],[.113,-.073],[.113,.074],[.069,.106],[.052,.106],[.052,-.106]],24)
    for(const s of pair){
      shell.disk(iron,add(p,Z,s*.096),Z,.063,.013,20)
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4
        shell.disk(silver,[x+.056*Math.sin(a),p[1]+.056*Math.cos(a),p[2]+.107*s],Z,.006,.011,6)
      }
    }
    const pinion=[x-sign*.098,front?p[1]:motorY+counterY*.001,front?returnZ:ring[2]]
    const input=item(label+'hypoid pinion and companion flange','drive',[sign*.166,-.21,-.155],
      {pivot:pinion,dir:X,speed:front?ratio:-ratio})
    input.disk(iron,pinion,X,.018,.157)
    input.disk(brass,pinion,X,.034,.041,20)
    input.disk(steel,add(pinion,X,-sign*.067),X,.041,.024)
    if(front){
      const from=add(pinion,X,.067), bearing=[-.281,.305,returnZ], end=add(transfer,X,-.108)
      const mount=item('Front return shaft centre support','drive',[.04,-.251,-.283])
      mount.disk(dark,bearing,X,.052,.039)
      mount.box(iron,add(bearing,Y,-.051),[.067,.013,.134])
      for(const [a,b,r,n] of [[from,bearing,.0254,1],[bearing,end,.02135,2]]){
        const dir=axis(a,b)
        const shaft=item('Front return propeller shaft section '+n,'drive',[.033*n,-.167,-.275],{pivot:a,dir,speed:ratio})
        shaft.rod(iron,a,b,r,r,16)
        for(const [q,d] of [[a,1],[b,-1]]){
          shaft.disk(steel,add(q,dir,.028*d),dir,.038,.044,14)
          shaft.disk(iron,add(q,dir,.058*d),dir,.034,.016,14)
          shaft.disk(brass,add(q,dir,.014*d),Z,.011,.079,10)
        }
      }
    }
  }
}

function radiatorNeck(core,[x,y]){
  core.disk(iron,[x,y+.025,0],Y,.024,.057)
  core.disk(alloy,[x,y+.057,0],Y,.032,.013)
  core.disk(0xe49e36,[x,y+.065,0],Y,.018,.004)
}

function engineBay({item,low}){
  const battery=item('12V battery, terminal cables and fusible links','frame',[-.17,.348,-.518])
  battery.box(dark,[-.875,.565,-.436],[.147,.168,.221],.009)
  battery.box(iron,[-.875,.645,-.436],[.154,.022,.229],.005)
  for(const s of pair){
    const z=-.436+s*.085
    battery.disk(alloy,[-.899,.664,z],Y,.013,.027,12)
    battery.box(s>0?red:rubber,[-.899,.679,z],[.043,.023,.035],.004)
    battery.path(dark,[[-.899,.662,z],[-.959,.641,z],[-.972,.513,z+.067],[-.974,.427,-.331]],.008)
    battery.box(dark,[-.894,.604,-.436+s*.143],[.107,.109,.046],.005)
  }
  const strut=item('Front crossmember brace and tower mounts','frame',[-.155,.475,0])
  strut.path(iron,[[-1.37,.655,-.546],[-1.2,.687,-.325],[-1.02,.702,-.215],[-1.02,.702,.215],
    [-1.2,.687,.325],[-1.37,.655,.546]],.019,24,10)
  for(const s of pair){
    strut.disk(iron,[-1.37,.648,s*.546],Y,.063,.018)
    for(let i=0;i<3;i++)strut.disk(alloy,[-1.37+.046*Math.cos(i*2.094),.661,s*.546+.046*Math.sin(i*2.094)],Y,.007,.009,6)
  }
  const coolant=item('Pressurised coolant reservoir and expansion hose','cooling',[-.322,.263,.233])
  coolant.box(white,[-1.816,.544,.232],[.115,.118,.192],.019)
  coolant.box(0xe5ce9e,[-1.816,.525,.232],[.12,.009,.199],.004)
  coolant.disk(iron,[-1.826,.615,.175],Y,.027,.029)
  coolant.disk(brass,[-1.826,.631,.175],Y,.017,.005)
  coolant.path(rubber,[[-1.806,.57,.145],[-1.783,.56,.066],[-1.815,.464,.014],[-1.96,.473,0]],.007)
  const fluids=item('Hydraulic steering reservoir and washer filler','frame',[-.414,.21,-.31])
  fluids.disk(iron,[-1.805,.524,-.29],Y,.049,.115)
  fluids.disk(dark,[-1.805,.594,-.29],Y,.045,.033)
  fluids.path(rubber,[[-1.805,.48,-.29],[-1.69,.419,-.302],[-1.46,.428,-.177]],.012)
  fluids.box(white,[-1.91,.355,.627],[.123,.172,.105],.012)
  fluids.path(white,[[-1.91,.417,.627],[-1.816,.473,.618],[-1.79,.543,.615]],.022)
  fluids.disk(blue,[-1.79,.554,.615],Y,.028,.013)
  const cooler=item('Thermostatic engine oil cooler and scavenge lines','cooling',[-.491,-.046,-.324])
  cooler.box(iron,[-2.046,.351,-.552],[.044,.147,.223],.009)
  for(let j=-7;j<=7;j++)cooler.box(alloy,[-2.071,.351+j*.009,-.552],[.008,.003,.207])
  for(const s of pair)cooler.path(rubber,[[-2.024,.379,-.55+s*.082],[-1.882,.326,-.497+s*.048],
    [-1.691,.26,-.446+s*.043],[-1.5,.235,-.31+s*.042],[-1.235,.234,-.081+s*.02]],.009,low?11:19,8)
}

// The hydraulic rack must clear the crankcase and offset front differential.
function frontRack({item,base,floor},{x,radius,z,width}){
  const rack=item('Hydraulic steering rack and tie rods','suspension',[-.26,.075,.19])
  const hub=x-.19,y=radius-.019
  rack.disk(steel,[hub,y,0],Z,.026,.792)
  rack.disk(iron,[hub,y,0],Z,.036,.401)
  for(const s of pair){
    const start=[hub,y,s*.382], end=[x-.087,radius+.011,s*(z-width*.5-.044)]
    rack.rod(steel,start,end,.013)
    rack.rod(iron,end,[x,radius,s*(z-width*.5-.032)],.019)
    for(let j=0;j<9;j++)rack.disk(dark,lerp(start,end,.026*j),Z,.032-.001*j,.008,14)
    rack.path(steel,[[hub-.025,y,s*.157],[hub-.041,y+.042,s*.157],[hub,y+.042,.28]],.004)
  }
  const shaft=item('Steering intermediate shaft and universal joints','suspension',[-.02,.18,.361])
  const a=[hub,y,.299], b=[-1.436,.434,.412], c=[base-.066,floor+.224,.396]
  shaft.rod(steel,a,b,.017)
  shaft.rod(iron,b,c,.014)
  for(const p of [a,b,c]){
    shaft.disk(steel,p,Y,.011,.061)
    shaft.disk(iron,p,Z,.012,.059)
  }
}
