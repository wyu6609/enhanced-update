import {collectionDimensions} from './collectionDimensions.js'
import {performanceChassis} from './performanceChassis.js'
import {performanceMotor} from './performanceMotor.js'
import {twinOutput} from './performanceTransaxles.js'
import {mercedesAutomatic,zfAutomatic} from './performanceAutomatics.js'
import {gr86Manual} from './toyotaManual.js'
import {gt63Caliper} from './gt63Brakes.js'
import {boxerManifolds} from '../directory/transaxle.js'
import {hellcatIntake,hemiTiming} from './collectionHemi.js'
import {supercarEngine,midExhaust,chironExhaust,midTank} from './collectionMidEngine.js'
import {axleDrives,gt86Silencer} from './collectionDrive.js'
import {ioniqMotor,ioniqChassis,ioniqTourTime,grHybrid} from './collectionTraction.js'

// See docs/collection-internals.md. Front and rear dimensions use SI
// units. Wheel diameters and bead widths are the nominal sizes in inches.
const midCoolant=(start,end)=>{
  const side=Math.sign(end[2])
  return [start,[start[0]+.186,.276,side*.45],[-.83,.239,side*.624],
    [.35,.235,side*.627],[.615,.319,side*.46],end]
}
const conventional={
  durango:{
    base:-1.019,floor:.364,style:'suv',drive:'awd',
    motor:{layout:'V8',origin:[-1.479,.473,0],bore:103.9,stroke:90.9,spacing:113.3,portOnly:true,
      angle:90,firing:[1,8,4,3,6,5,7,2],oddLeft:true,gears:8,finalDrive:3.70,accent:0xbb3924,
      output:[-.602,.473,0]},
    running:{rim:20,rimWidth:10,width:.295,lugs:5,lugRadius:.0635,spokes:5,rotor:.2,rotorRear:.175,
      rotorThickness:.036,rotorRearThickness:.032,pistons:6,pistonsRear:4,adaptive:true,caliper:0xc7151d,
      frontSuspension:'wishbone',groundClearance:.198,tip:[2.566,.423,.53],tipRadius:.051},
    design:{transmission:zfAutomatic,timing:hemiTiming,plumbing:hellcatIntake},
  },
  velostern:{
    base:-.879,floor:.245,style:'hatch',drive:'fwd',
    motor:{layout:'I4',origin:[-1.515,.369,-.152],transverse:true,bore:86,stroke:86,spacing:96,
      firing:[1,3,4,2],rod:143,turbos:1,frontIntercooler:true,gears:6,transmission:'manual',
      finalDrive:3.25,output:[-1.325,.32355,.184],accent:0x8cabcf},
    running:{rim:19,rimWidth:8,width:.235,spokes:5,rotor:.1725,rotorRear:.157,rotorThickness:.030,
      pistons:1,pistonsRear:1,adaptive:true,caliper:0xc81925,groundClearance:.136,tip:[1.975,.278,.519],tipRadius:.054},
    design:{transmission:twinOutput},
  },
  gt86:{
    base:-.803,floor:.215,style:'sedan',drive:'rwd',
    motor:{layout:'H4',bore:86,stroke:86,spacing:113,origin:[-1.229,.328,0],
      dualInjection:true,angle:180,firing:[1,3,2,4],transmission:'manual',gears:6,
      finalDrive:4.1,output:[-.509,.328,0]},
    running:{rim:17,rimWidth:7,width:.215,spokes:5,lugRadius:.05,rotor:.147,rotorRear:.145,pistons:2,
      pistonsRear:1,caliper:0x5c6265,rearSuspension:'wishbone',groundClearance:.13,tip:[2.039,.333,.443],tipRadius:.055},
    design:{plumbing:boxerManifolds,transmission:gr86Manual,silencer:gt86Silencer},
  },
  gt63:{
    base:-.865,floor:.254,style:'sedan',drive:'awd',
    motor:{layout:'V8',bore:83,stroke:92,spacing:90,origin:[-1.374,.393,0],
      turbos:2,hotV:true,numbering:'bank',firing:[1,5,4,8,6,3,7,2],gears:9,
      wetStart:true,output:[-.568,.393,0],finalDrive:3.27,accent:0x4a515d},
    running:{rim:20,rimWidth:9.5,rimWidthRear:11,width:.265,widthRear:.295,spokes:5,
      rotor:.195,rotorRear:.18,rotorThickness:.036,rotorRearThickness:.026,pistons:6,pistonsRear:1,
      frontSuspension:'multi',rearSteer:true,rearSteerName:'AMG rear-axle steering actuator',airSpring:true,adaptive:true,drilled:true,caliper:0xf6b819,tips:4,tip:[2.545,.338,.553],tipRadius:.043,outerTipInset:.016},
    design:{transmission:mercedesAutomatic,caliper:gt63Caliper},
  },
  grgt:{
    base:-.54,floor:.228,style:'sedan',drive:'rwd',
    motor:{layout:'V8',origin:[-1.011,.32,0],bore:87.5,stroke:83.1,spacing:97.5,
      hotV:true,turbos:2,gears:8,parallelHybrid:true,output:[1.3625,.3515,0],
      finalDrive:1,wheelRate:25/94,accent:0x51565c},
    running:{rim:20,rimWidth:9.5,rimWidthRear:11.5,width:.265,widthRear:.325,spokes:10,
      rotor:.2,rotorRear:.185,drilled:true,pistons:6,pistonsRear:4,discFinish:0x67686a,
      frontSuspension:'wishbone',rearSuspension:'wishbone',caliper:0xd73221,
      tips:4,tip:[2.352,.294,.391],tipRadius:.047,outerTipInset:.014},
    design:{transmission:grHybrid,drivetrain:axleDrives},
  },
}
function bugatti(running){
  return {
    base:-.851,floor:.204,style:'sedan',drive:'awd',
    motor:{layout:'W16',origin:[1.02,.375,0],output:[.186,.366,0],
      bore:86,stroke:86,finalDrive:3.636,wheelRate:1/(3.636*1.057),rearEngine:true,coolant:[[.775,.452,.314],[.775,.422,-.314]]},
    running:{rim:20,rimRear:21,rimWidth:10,rimWidthRear:13.5,width:.285,widthRear:.355,spokes:5,
      rotor:.210,rotorRear:.2,radialClearance:.044,pistons:8,pistonsRear:6,discFinish:0x66686c,drilled:true,
      frontSuspension:'wishbone',rearSuspension:'wishbone',tips:4,...running},
  }
}
const rear={
  // Four rearward pipes share the central finisher. Two more exit under the diffuser.
  chiron:bugatti({adaptive:true,caliper:0x007aca,tip:[2.226,.29,.12],tipRadius:.043,tipPitch:.098,
    downTip:[1.916,.257,.366]}),
  divo:bugatti({caliper:0x137eac,tip:[2.166,.417,.105],tipRadius:.047}),
  sto:{
    base:-.847,floor:.205,style:'sedan',drive:'rwd',
    motor:{layout:'V10',origin:[.913,.375,0],bore:84.5,stroke:92.8,output:[1.50,.375,0],
      finalDrive:4.8937,wheelRate:1/4.789,coolant:[[.686,.462,.312],[.686,.435,-.312]]},
    running:{rim:20,rimWidth:8.5,rimWidthRear:11,width:.245,widthRear:.305,spokes:5,lugs:1,
      rotor:.195,rotorRear:.18,pistons:6,pistonsRear:4,rearSteer:true,rearSteerName:'Rear-wheel steering actuator',adaptive:true,drilled:true,discFinish:0x66686b,
      rotorThickness:.034,rotorRearThickness:.028,frontSuspension:'wishbone',rearSuspension:'wishbone',
      caliper:0xf7641b,tips:2,tip:[2.027,.59,.159],tipRadius:.056},
  },
}
for(const c of Object.values(rear))c.design={coolantPath:midCoolant,
  drivetrain:axleDrives,exhaust:midExhaust,fuelTank:midTank}
rear.chiron.design.exhaust=chironExhaust

export function collectionConfig(id){
  const base=conventional[id]??rear[id]??(id==='ioniq5n'&&ioniqChassis)
  if(!base)throw Error('Missing collection vehicle '+id)
  const config={...base,...collectionDimensions[id]}
  const motor={...config.motor}
  motor.wheelRate??=1/motor.finalDrive
  const running={tipColor:0x424952,...config.running}
  // The low noses need a narrower, recessed radiator below the sloping
  // front lid. Locate it from the bumper datum like the return plumbing.
  if(rear[id])Object.assign(running,{
    radiatorX:config.front+.455,radiatorY:id==='sto'?.343:.356,radiatorWidth:.79,
  })
  // Keep exhaust trims tied to an overhang refit. The prototype and
  // imported shell can differ slightly near the lower diffuser.
  if(running.tip)running.tip=[Math.min(running.tip[0],config.rear-.018),...running.tip.slice(1)]
  return {...config,running,motor}
}

// Imported Blender shells include the original cockpit, seats and trim.
// Keep them detached from these assemblies and their articulated shafts.
export function collectionSystems(id){
  const config=collectionConfig(id)
  const engine=id==='ioniq5n'?ioniqMotor:rear[id]?supercarEngine:performanceMotor
  return {
    tourTime:id==='ioniq5n'?ioniqTourTime:config.motor.layout==='W16'?boostTourTime:undefined,
    motor:args=>engine({...args,id,config}),
    chassis:args=>performanceChassis({...args,id,config}),
  }
}

// The narrated handoff to four turbos uses the second half of this shot.
function boostTourTime(phase,age){
  if(phase==='boost')return age
}
