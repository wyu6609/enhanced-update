import {hondaFour} from './hondaFour.js'
import {hondaV6,passportCoolantPath} from './hondaV6.js'
import {fordCoolantPath} from './fordEngineBay.js'
import {accessories,storage,transverseSilencer,detailedVehicle} from './serviceHardware.js'
import {hondaCVT,hondaAutomatic} from '../cars/hondaTransmissions.js'
import {gr86Manual} from '../cars/toyotaManual.js'
import {performanceManual} from '../cars/performanceManual.js'
import {toyotaCVT} from './toyotaCVT.js'
import {uaAutomatic} from '../cars/toyotaAutomatic.js'
import {ascentWheel} from './ascentWheel.js'
import {sportBrakes} from './is350Sport.js'
import {ultimateFrontBrake} from './is500Brake.js'
import {configureTransmission} from './fleetTransmissions.js'
import {aa80e} from './aa80e.js'
import {fordAutomatic} from '../cars/performanceAutomatics.js'
import {urTiming,urInduction} from './is500Power.js'
import {torsen,is500Hardware,filler} from './is500Running.js'
import {is500Silencer} from '../cars/lexusExhaust.js'
import {lexusWheel} from './lexusWheel.js'
import {sonataBlueWheel} from './sonataBlueWheel.js'
import {sonataHybridChapters,sonataHybridPower,sonataSilencer,sonataCradle,sonataStabilizer,sonataTank} from './sonataHybridPower.js'
import {explorerWheel,explorerSilencer} from './explorerRunning.js'
import {grandHighlanderWheel,grandHighlanderSilencer} from './grandHighlanderRunning.js'
import {edgeWheel,edgeSilencer} from './edgeRunning.js'
import {elantraHardware} from './elantraRunning.js'
import {konaHardware} from './konaRunning.js'
import {bigBendWheel} from './broncoWheel.js'
import {palisadeHardware} from './palisadeRunning.js'
import {santafeHardware} from './santafeRunning.js'
import {sonataHardware} from './sonataRunning.js'
import {tucsonHardware} from './tucsonRunning.js'
import {venueHardware} from './venueRunning.js'
import {accordWheel,accordBrakes,accordStabilizer,accordSteering,accordPlumbing,
  accordExhaust,accordSpare} from './accordRunning.js'
import {hrvDesign} from './hrvRunning.js'
import {passportHardware} from './passportRunning.js'
import {pilotHardware} from './pilotRunning.js'
import {pilotTiming} from './pilotTiming.js'
import {civicWheel} from './civicWheel.js'
import {civicBrakes,civicStabilizer,civicSteering,civicPlumbing,civicExhaust,civicAncillaries,civicTank} from './civicRunning.js'
import {corollaWheel} from './corollaWheel.js'
import {mechanicalViewer} from '../cars/mechanicalViewer.js'
import {performanceChassis} from '../cars/performanceChassis.js'
import {performanceMotor} from '../cars/performanceMotor.js'
import {vehicles} from './vehicles.js'
import {exterior} from './exterior.js'
import {variator,boxerManifolds} from './transaxle.js'
import {manualCentreDrive} from './boxerDrive.js'
import {torsionBeam,articulation} from './suspension.js'
import {altimaCover} from './altimaCover.js'
import {compressionLinkage} from './variableCompression.js'
import {mustangWheel,mustangBrakes,mustangExhaust,mustangHose,mustangSteering} from './mustangRunning.js'
import {mustangIntake} from './mustangIntake.js'

export const chapters=['all','engine','intake','valves','gearbox','drive','suspension','exhaust','all']

// Only the overhang split, not total length or axle spacing, is estimated
// when no front bumper-to-axle measurement is available. Wheel designs and
// bracket, rail, brake and engine mount details are illustrative.
const split={
  altima:.456,sentra:.477,mazda3:.49,
  rogue:.51,forester:.492,
  highlander:.466,telluride:.46,
}
// Front hub to bumper, mm. Same-generation references used where noted
// in docs/directory-silhouettes.md. Rear overhang is always the remainder.
const measuredFront={
  corolla:935,elantra:895,tucson:895,venue:790,sportage:904,cx5:965,cx50:960,outback:1021,
  pilot:1018.54,palisade:965,santafe:915,sonata:950,
}
const spokes={
  civic:5,accord:5,corolla:8,altima:10,sentra:6,elantra:5,mazda3:8,rogue:5,tucson:5,
  sportage:5,cx5:10,cx50:7,forester:5,outback:5,highlander:5,pilot:5,telluride:6,
  palisade:5,explorer:5,mustang:5,
}

export function directoryConfig(id,vehicle=vehicles[id]) {
  if(!vehicle)throw Error('Unknown vehicle '+id)
  const v=vehicle
  const tireCode=/^(\d+)\/(\d+)R(\d+)$/i.exec(v.tire)
  if(!tireCode)throw Error('Unknown tire specification for '+id)
  const width=v.width*.001,length=v.length*.001,height=v.height*.001,axis=v.wheelbase*.0005
  const front=-axis-.001*(v.frontOverhang??measuredFront[id]??(v.length-v.wheelbase)*(v.split??split[id]??.48))
  const rear=front+length,trackFront=v.frontTrack*.0005,trackRear=v.rearTrack*.0005
  const section=tireCode[1]*.001,rim=Number(tireCode[3]),tire=rim*.0127+section*tireCode[2]*.01
  const rearCode=v.rearTire?/^(\d+)\/(\d+)R(\d+)$/i.exec(v.rearTire):tireCode
  if(!rearCode)throw Error("Unknown rear tire specification for "+id)
  const sectionRear=Number(rearCode[1])*.001,rimRear=Number(rearCode[3]),tireRear=rimRear*.0127+sectionRear*rearCode[2]*.01
  // Missing clearances use the exterior's illustration estimate.
  // Keep the measurements null in the catalog.
  const clearance=(v.clearance??(id==='mustang'?130:id==='civic'?134:145))*.001,floor=clearance+.125
  const bronco=id==='bronco2'||id==='broncosport'
  const drive=bronco?'4wd':v.drive==='4WD'?'awd':v.drive.toLowerCase()
  const layout=/boxer/i.test(v.engine)?'H4':v.engine.match(/I[34]|V[68]/i)?.[0].toUpperCase()
  const boxer=layout==='H4',transverse=!bronco&&!boxer && drive!=='rwd'
  const cvt=/CVT|IVT|continuously variable/i.test(v.transmission)
  const turbo=/turbo/i.test(v.engine)
  const dualClutch=/dual[- ]clutch|\bDCT\b/i.test(v.transmission)
  const transmission=cvt?'cvt':dualClutch?'dct':/manual/i.test(v.transmission)?'manual':'automatic'
  const gears=cvt?1:Number(v.transmission.match(/\d+/)?.[0])
  const bore=v.bore
  // Nominal stroke. The Rogue's control shaft varies its actual stroke.
  const stroke=id==='rogue'?90.1:v.stroke
  if(!layout||!bore||!stroke||!gears)throw Error('Incomplete engine dimensions for '+id)
  // The BRZ and GR86 carry the crank farther back and lower than an AWD
  // Subaru. These package offsets are illustrative, relative to the axle.
  const coupeBoxer=boxer&&drive==='rwd'
  // Leave room for the GT's two airbox inlets behind the cooling pack.
  const originX=id==='mustang'?-axis+.154:transverse?-axis-.213:coupeBoxer?-axis+.032:boxer?-axis-.343:-axis+.062
  const y=bronco?.632:Math.max(tire+(coupeBoxer?.021:.045),clearance+.19)
  const output=transverse?[-axis,tire,.128]:[originX+(boxer?.816:.858),bronco?.478:tire,0]
  const motor={
    engine:v.engine,layout,transverse,output,origin:[originX,y,transverse?-.14:0],
    bore,stroke,turbos:turbo?1:0,transmission,gears,accent:turbo?0x902e2a:0x404c58,
    spacing:bore+(boxer?18:10),
    dualInjection:coupeBoxer||['corolla','corollahatch','mustang','tucson',
      'sportage','highlander','grandhighlander','santafe','sorento','sonata'].includes(id),
    portOnly:['civic','hrv','elantra','kona','venue','seltos','forte','soul','k4',
      'kicks','versa','murano'].includes(id),
    launchGear:cvt&&['corolla','corollahatch'].includes(id),
    chain:cvt&&(boxer||['rogue','murano','elantra','kona','venue','seltos','forte','soul','k4'].includes(id)),
    twinScroll:turbo&&(bronco||boxer||id==='edge'||id==='explorer'),
    atkinson:['k4','forte','seltos','soul','kona'].includes(id),
    // Demonstration speed in wheel revolutions per second.
    wheelRate:1/3.4,finalDrive:3.4,
  }
  if(id==='pilot'||id==='passport')Object.assign(motor,{numbering:'bank',firing:[1,4,2,5,3,6]})
  if(id==='rogue')Object.assign(motor,{firing:[1,2,3],rod:149})
  if(boxer){
    if(drive==='awd')motor.frontOutput=[-axis,tire,0]
    // Single downpipe for the turbo, single overpipe for the sport coupes.
    const pipes=turbo||coupeBoxer?[-1]:[-1,1]
    motor.exhaust=pipes.map(s=>[originX+.349,y-.1,.218*s])
  }
  const beam=/torsion|twist/i.test(v.rearSuspension)
  const rearSuspension=id.startsWith('bronco')?'solid':beam?'beam':/wishbone|short and long arm/i.test(v.rearSuspension)?'wishbone':'multi'
  const large=v.seats>5
  const twinTips=large||coupeBoxer||['cx5','cx50','cx30','cx9','mazda3','mazda3hatch','explorer','edge','murano'].includes(id)
  const spokeCount=v.spokes??spokes[id]??5
  const running={
    width:section,rim,widthRear:sectionRear,rimRear,spokes:spokeCount,pattern:spokeCount>6?'straight':'split',
    rail:width*.234,finish:0x9ba3ab,edge:0xcad0d5,
    frontSuspension:'strut',rearSuspension,
    doubleJoint:/double-ball/i.test(v.frontSuspension),integralLink:/integral/i.test(v.rearSuspension),
    rotor:large?.167:.145,rotorRear:large?.159:.14,
    caliper:0x646a70,pistons:large?2:1,pistonsRear:1,
    ventedRear:large||coupeBoxer||id==='wrx',tips:id==='wrx'?4:twinTips?2:1,
    tip:[rear-.022,clearance+.101,width*.284],tipRadius:.034,
    tower:Math.min(height*.51,tire+.39),seat:tire+.302,
  }
  // Align only the four visible outlets to the VB bumper cutouts.
  if(id==='wrx')Object.assign(running,{tip:[2.259,.286,.566],tipPitch:.09,outerTipInset:.011})
  // Nissan BR service data separates the four- and five-stud wheel ends.
  if(id==='sentra')Object.assign(running,{rotor:.14,rotorThickness:.024,lugs:5,lugRadius:.05715,tip:[2.164,.266,.50],tipRadius:.028})
  if(id==='kicks'||id==='versa')Object.assign(running,{rotor:.129,rotorThickness:.022,lugs:4,lugRadius:.05})
  const design={}
  if(id==='sonatahybrid'){
    // Smartstream G2.0 GDI HEV with the 39 kW parallel motor and engine
    // disconnect clutch. The demonstration uses the direct fifth ratio.
    Object.assign(motor,{parallelHybrid:true,atkinson:true,firing:[1,3,4,2],origin:[originX,tire+.019,-.13],
      battery:[.763,.432,0],output:[-axis,tire,.268],finalDrive:3.51,wheelRate:1/3.51,
      coolant:[[originX-.103,.576,-.242],[originX-.083,.345,-.114]],airbox:[-237,245,-106],exhaust:[[originX+.298,.338,-.081]]})
    Object.assign(design,{wheel:sonataBlueWheel,transmission:sonataHybridPower,silencer:sonataSilencer,
      cradle:sonataCradle,stabilizer:sonataStabilizer,fuelTank:sonataTank})
    Object.assign(running,{rimWidth:6.5,lugs:5,lugRadius:.05715,finish:0x939fa8,edge:0xd4dce0,
      rail:.502,frontPivot:.451,tankFront:axis-.94,rotor:12*.0127,rotorRear:11.2*.0127,ventedRear:false,groundClearance:clearance,
      radiatorX:front+.215,radiatorY:.435,radiatorWidth:.787,tips:2,tip:[rear-.257,.252,-.565],tipRadius:.03})
  }
  if(id==='highlander'){
    // The LE shell already supplies a single right-hand muffler and downturned outlet.
    Object.assign(running,{tips:1,tip:[2.323,.354,-.449],tipRadius:.028})
    design.silencer=({item,join,axis})=>{
      const pipe=item('Rear axle exhaust bend','exhaust',[.25,-.12,-.28])
      pipe.path(0x686d70,[join,[axis-.15,.363,-.146],[axis,.464,-.251],
        [axis+.122,.46,-.363],[1.645,.395,-.443],[1.704,.39,-.449]],.028,26,12)
    }
  }
  if(id==='grandhighlander'&&v.trim==='XLE'){
    Object.assign(design,{wheel:grandHighlanderWheel,silencer:grandHighlanderSilencer})
    Object.assign(running,{spokes:10,pattern:'straight',rimWidth:7.5,lugRadius:.06,
      finish:0xc3c6c8,edge:0xe1e4ea,cap:0x44484b,tips:1,tip:[rear-.273,.308,-.49],tipRadius:.03})
  }
  if(id==='corolla'||id==='corollahatch'){
    design.wheel=args=>corollaWheel({...args,hatch:id==='corollahatch'})
    running.spokes=id==='corolla'?8:12
    running.tip=[rear-.166,clearance+.084,width*.284]
  }
  if(id==='explorer'){
    Object.assign(motor,{finalDrive:3.58,wheelRate:1/3.58})
    Object.assign(design,{wheel:explorerWheel,exhaust:explorerSilencer,transmission:fordAutomatic})
    Object.assign(running,{rimWidth:7.5,lugRadius:.05715,rotor:.1725,rotorRear:.16,
      ventedRear:false,finish:0xc1c5ca,edge:0xe1e6e9,cap:0x142b61,groundClearance:clearance,
      tip:[2.431,.3,.612],tipRadius:.03,radiatorY:.593})
  }
  if(id==='edge'){
    motor.finalDrive=3.8
    Object.assign(design,{wheel:edgeWheel,silencer:edgeSilencer})
    Object.assign(running,{lugRadius:.054,rimWidth:8,rotor:.1725,rotorRear:.158,pistons:2,
      ventedRear:false,finish:0xc5c8c9,edge:0xeff0f1,cap:0x142b61,groundClearance:clearance,
      tip:[2.352,.394,.596],tipRadius:.048,radiatorY:.548})
  }
  if(detailedVehicle(id)){
    design.auxiliaries=accessories
    design.fuelTank=storage
    motor.pump=[originX+.067,y+.285,motor.origin[2]+.161]
    motor.detailed=true
    if(turbo){
      motor.frontIntercooler=true
      motor.fordBay=true
      motor.coolerY=tire+.06
      if(bronco)motor.exhaust=[[originX+.297,.341,-.235]]
      motor.accent=0x252c31
      motor.pump=bronco?[originX+.175,y+.327,.106]:[originX-.097,y+.315,.038]
      design.coolantPath=fordCoolantPath
    }
    if(id==='mazda3hatch'){
      Object.assign(running,{tip:[2.087,.265,.581],tipRadius:.045,railFrontX:-1.988,rotor:.14,rotorRear:.1325,pistons:1,ventedRear:false})
      design.silencer=transverseSilencer
    }
  }
  if(bronco){
    // Ford Bronco technical specifications, drivetrain, suspension and brakes.
    Object.assign(motor,{firing:[1,3,4,2],finalDrive:3.73,wheelRate:1/3.73,
      ratios:[4.714,2.997,2.149,1.769,1.521,1.275,1,.853,.689,.636]})
    design.transmission=fordAutomatic
    Object.assign(running,{frontSuspension:'wishbone',rimWidth:7.5,lugs:6,lugRadius:.06985,
      rotor:.1555,rotorThickness:.034,rotorRear:.154,rotorRearThickness:.024,ventedRear:true,pistons:2,pistonsRear:1,
      finish:0x525459,edge:0x656970,cap:0x191c20,groundClearance:clearance,
      railFrontX:front+.29,radiatorX:front+.31,radiatorY:.84,tip:[rear-.49,clearance+.154,.374]})
  }
  if(id==='tucson'&&v.trim==='SE'&&drive==='fwd')tucsonHardware(motor,running,design,axis,tire,clearance)
  if(id==='cx5')Object.assign(running,{rimWidth:7,rotor:.1485,rotorRear:.1515,spokes:5,pattern:'split',
    finish:0x858b94,groundClearance:clearance,lugs:5,lugRadius:.05715,tip:[rear-.055,.286,.613],tipRadius:.042})
  if(id==='cx50')Object.assign(running,{rimWidth:7,rotor:.163,rotorRear:.1625,spokes:10,pattern:'straight',
    finish:0x22262b,edge:0x41464c,groundClearance:clearance,lugs:5,lugRadius:.05715,tip:[rear-.041,.284,.642],tipRadius:.042})
  if(id==='altima'){
    Object.assign(motor,{finalDrive:4.828,wheelRate:1/4.828})
    design.wheel=altimaCover
    Object.assign(running,{rimWidth:7,lugs:5,lugRadius:.05715,finish:0xbec1c6,rotor:11.65*.0127,
      rotorRear:11.5*.0127,ventedRear:false,tips:2,tip:[rear-.148,.194,.546],tipRadius:.027,groundClearance:clearance})
  }
  if(id==='cx9')Object.assign(running,{rimWidth:8,rotor:.16,rotorRear:.1625,ventedRear:false,spokes:5,pattern:'split',
    finish:0x888990,groundClearance:clearance,lugs:5,lugRadius:.05715,tip:[rear-.068,.339,.678],tipRadius:.041})
  if(id==='cx30')Object.assign(running,{rimWidth:6.5,finish:0x747780,rotor:11.6*.0127,rotorRear:10.4*.0127,lugs:5,
    lugRadius:.05715,groundClearance:clearance,tip:[rear-.039,.309,.526],tipRadius:.041})
  if(id==='sonata'&&v.trim==='SEL'&&drive==='fwd')sonataHardware(motor,running,design,axis,tire,clearance)
  if(id==='santafe'&&v.trim==='SE'&&drive==='fwd')santafeHardware(motor,running,design,axis,tire,clearance)
  if(id==='palisade'&&v.trim==='SE'&&drive==='fwd')palisadeHardware(motor,running,design,axis,tire,clearance)
  // Kia US 2024 Telluride LX. Convert disc diameters in inches to radii in metres.
  if(id==='telluride')Object.assign(running,{rimWidth:7.5,rotor:13.4*.0127,rotorRear:12*.0127,ventedRear:false})
  if(id==='accord'){
    // US LX 1.5T, M-CVT. Keep the existing demonstration pulley sweep.
    Object.assign(motor,{frontExhaust:true,finalDrive:5.363,wheelRate:1/5.363,
      exhaust:[[originX-.328,.51,0]],coolant:[[originX-.143,.595,-.281],[originX-.132,.367,-.267]]})
    Object.assign(design,{wheel:accordWheel,brakes:accordBrakes,stabilizer:accordStabilizer,
      steering:accordSteering,plumbing:accordPlumbing,exhaust:accordExhaust,auxiliaries:accordSpare})
    Object.assign(running,{rimWidth:7.5,lugs:5,lugRadius:.05715,wheelOffset:.045,
      finish:0xbfc5ca,edge:0xe2e6e9,cap:0xb6bec5,
      rotor:11.5*.0127,rotorRear:11.1*.0127,rotorThickness:.0254,rotorRearThickness:.01016,
      groundClearance:clearance,radiatorX:-2.195,radiatorY:.52,radiatorWidth:.693,
      tips:2,tip:[2.295,.245,.585],tipRadius:.027})
  }
  if(id==='pilot'){
    pilotHardware(motor,running,design,axis,tire,clearance)
    design.timing=pilotTiming
  }
  if(id==='passport')passportHardware(motor,running,design,axis,tire,clearance)
  if(id==='hrv'){
    // RZ1H3 2WD, naturally aspirated K20Z5 and M-CVT.
    Object.assign(motor,{frontExhaust:true,finalDrive:5.436,wheelRate:1/5.436,
      exhaust:[[-1.91,.559,0]],coolant:[[originX-.138,.638,-.326],[originX-.131,.374,-.275]]})
    Object.assign(design,hrvDesign)
    Object.assign(running,{rimWidth:6.5,lugs:5,lugRadius:.05715,wheelOffset:.05,pattern:'straight',
      finish:0xc2c8cc,edge:0xe1e6e9,cap:0xbec6cb,rail:.463,frontPivot:.439,tower:.812,seat:.665,
      rotor:12.3*.0127,rotorRear:12.2*.0127,rotorThickness:.025,rotorRearThickness:.01,
      groundClearance:clearance,tankFront:.423,radiatorX:-2.103,radiatorY:.539,radiatorWidth:.698,
      tips:1,tip:[2.074,.299,-.633],tipRadius:.024})
  }
  if(id==='civic'){
    // US FE2, K20C2 and M-CVT. The existing illustrative pulley sweep
    // drives the wheels through the LX's 3.941 final reduction.
    Object.assign(motor,{frontExhaust:true,finalDrive:3.941,wheelRate:1/3.941,
      exhaust:[[-1.93,.519,0]],coolant:[[originX-.138,.563,-.326],[originX-.131,.356,-.275]]})
    Object.assign(design,{wheel:civicWheel,brakes:civicBrakes,stabilizer:civicStabilizer,
      steering:civicSteering,plumbing:civicPlumbing,exhaust:civicExhaust,auxiliaries:civicAncillaries,fuelTank:civicTank})
    Object.assign(running,{rimWidth:7,lugs:5,lugRadius:.05715,wheelOffset:.045,finish:0x25282e,
      rotor:11.1*.0127,rotorRear:10.2*.0127,rotorThickness:.023,rotorRearThickness:.009,
      groundClearance:clearance,tankFront:axis-.94,radiatorX:-2.126,radiatorY:.467,radiatorWidth:.663,
      tips:1,tip:[2.164,.248,-.543],tipRadius:.025})
  }
  if(id==='mustang'){
    design.transmission=performanceManual
    // US 300A, MT82-D4, standard brakes and exhaust. Dimensions in
    // docs/references/11-mustang.md. Retain one crank turn per second.
    Object.assign(motor,{numbering:'bank',firing:[1,5,4,8,6,3,7,2],finalDrive:3.55,wheelRate:1/3.55,
      exhaust:[-1,1].map(s=>[originX+.306,y-.111,s*.165])})
    Object.assign(design,{wheel:mustangWheel,brakes:mustangBrakes,exhaust:mustangExhaust,coolantPath:mustangHose,
      steering:mustangSteering,plumbing:mustangIntake})
    Object.assign(running,{rimWidth:8.5,lugs:5,lugRadius:.05715,finish:0x22262c,edge:0x383d44,cap:0x101318,
      rotor:.176,rotorRear:.175,rotorThickness:.032,rotorRearThickness:.026,pistons:4,ventedRear:true,
      pistonRadius:.023,pistonRearRadius:.0225,caliper:0x323539,groundClearance:clearance,
      tips:2,tip:[rear-.055,.302,.675],tipRadius:.04445,radiatorX:-1.929,radiatorY:.439,radiatorWidth:.694})
  }
  if(id==='is500'||id==='is350'){
    const v8=id==='is500'
    design.wheel=spec=>lexusWheel(spec,v8)
    if(v8)design.frontBrakes=ultimateFrontBrake
    else design.brakes=sportBrakes
    // D-4S gas engines, staggered 19-inch wheels, measured IS 500 brakes.
    Object.assign(motor,{dualInjection:true,firing:v8?[1,8,4,3,6,5,7,2]:[1,2,3,4,5,6],finalDrive:3.133,wheelRate:1/3.133,
      exhaust:[-1,1].map(s=>[originX+.31,y-.108,s*.175])})
    Object.assign(running,{frontSuspension:'wishbone',rearSuspension:'multi',rimWidth:8.5,rimWidthRear:9.5,
      finish:v8?0x26272a:0x37393d,edge:v8?0x404246:0x747980,pattern:'split',discFinish:0x666970,
      rotor:v8?.19:.167,rotorRear:v8?.1615:.1485,pistons:v8?6:4,caliper:0xb71922,ventedRear:true,
      tips:v8?4:2,tip:v8?[rear-.032,.277,width*.35]:[2.305,.264,.544],tipRadius:v8?.04:.036,tipStack:v8,groundClearance:clearance})
    design.transmission=aa80e
    motor.output[1]=motor.origin[1]
    motor.gearbox=v8?'AA80E':'AA81E'
    if(v8){
      design.silencer=is500Silencer
      design.timing=urTiming
      design.plumbing=urInduction
      design.differential=torsen
      design.auxiliaries=is500Hardware
      design.filler=filler
      motor.exhaust.reverse() // Bank 1 on the left
      Object.assign(motor,{engineCode:v.engineCode,aspiration:v.aspiration,compression:v.compression,
        chamberHeight:v.stroke/(v.compression-1),numbering:'oddLeft',chain:true,angle:90,
        gearbox:v.transmissionCode,ratios:v.ratios,reverse:v.reverse,finalDrive:v.finalDrive,wheelRate:1/v.finalDrive})
      Object.assign(running,{tipColor:0xdde4eb,ventedRearThickness:.020,pinionTeeth:15,adaptive:true,
        radiatorWidth:.743,radiatorX:-2.004})
    }
  }
  if(id==='crosstrek'){
    Object.assign(motor,{compression:12.5,finalDrive:3.9,wheelRate:1/3.9})
    Object.assign(running,{rimWidth:7,lugs:5,lugRadius:.05715,finish:0x50535b,edge:0x73777d,
      rotor:12.4*.0127,rotorRear:11.2*.0127,ventedRear:true,pistons:2,groundClearance:clearance,
      tip:[rear-.131,.286,.503],tipRadius:.031,radiatorX:-2.094,radiatorY:.489,radiatorWidth:.688})
  }
  if(id==='brz'){
    design.transmission=gr86Manual
    Object.assign(motor,{compression:12.5,finalDrive:4.1,wheelRate:1/4.1,ratios:[3.626,2.189,1.541,1.213,1,.767]})
    Object.assign(running,{rimWidth:7.5,lugs:5,lugRadius:.05,finish:0x737881,edge:0xa6acb3,
      rotor:11.6*.0127,rotorRear:11.4*.0127,pistons:2,ventedRear:true,groundClearance:clearance,
      tip:[rear-.036,.29,.5],tipRadius:.052,radiatorX:-1.862,radiatorY:.407,radiatorWidth:.712})
  }
  if(id==='ascent'){
    design.wheel=ascentWheel
    Object.assign(motor,{compression:10.6,finalDrive:4.444,wheelRate:1/4.444})
    Object.assign(running,{rimWidth:7.5,lugs:5,lugRadius:.05715,finish:0xc1c6cc,edge:0xe2e4e7,
      rotor:13.1*.0127,rotorRear:13*.0127,ventedRear:true,groundClearance:clearance,
      tip:[rear-.041,.344,.578],tipRadius:.043,radiatorX:-2.206,radiatorY:.561,radiatorWidth:.729})
  }
  if(id==='rogue')design.linkage=compressionLinkage
  if(id==='gr86'){
    // 2022 US base 6MT. Rotor specs and gearing follow the Toyota brochure.
    Object.assign(motor,{compression:12.5,finalDrive:4.1,wheelRate:1/4.1,ratios:[3.626,2.189,1.541,1.213,1,.767]})
    Object.assign(running,{rimWidth:7.5,lugs:5,lugRadius:.05,rotor:.147,rotorRear:.145,
      pistons:2,ventedRear:false,groundClearance:clearance,tip:[rear-.134,.269,.439],tipRadius:.052,
      radiatorX:-1.87,radiatorY:.412,radiatorWidth:.71})
    design.transmission=gr86Manual
  }
  if(cvt)design.transmission=variator
  if(motor.launchGear){
    motor.finalDrive=3.79
    motor.wheelRate=1/motor.finalDrive
    design.transmission=toyotaCVT
  }
  if(id==='highlander'||id==='grandhighlander'){
    Object.assign(motor,{finalDrive:3.33,wheelRate:1/3.33})
    design.transmission=uaAutomatic
  }
  if(boxer)design.plumbing=boxerManifolds
  if(boxer&&drive==='awd'&&transmission==='manual')design.transfer=manualCentreDrive
  if(beam)design.rearSuspension=torsionBeam
  if(['civic','hrv','accord'].includes(id))design.transmission=hondaCVT(id)
  if(id==='pilot'||id==='passport')design.transmission=hondaAutomatic
  if(id==='elantra'&&v.trim==='SE')elantraHardware(motor,running,design,clearance)
  if(id==='kona'&&v.trim==='SE'&&drive==='fwd')konaHardware(motor,running,design,clearance)
  if(id==='venue'&&v.trim==='SE'&&drive==='fwd')venueHardware(motor,running,design,axis,tire,clearance)
  if(motor.frontIntercooler)motor.coolerX=(running.radiatorX??front+.255)-.09
  configureTransmission(id,motor,design)
  if(id==='passport')design.coolantPath=passportCoolantPath
  const service=['pilot','passport'].includes(id)?hondaV6:['accord','civic','hrv'].includes(id)?hondaFour:null
  if(service){
    const base=design.auxiliaries
    design.auxiliaries=c=>{base?.(c);service(c)}
  }
  return {id,front,rear,rearBumper:id.startsWith("bronco")?rear-.32:undefined,axis,length,width,height,base:-axis+tire+.11,trackFront,trackRear,
    floor:id==='bronco2'?.52:id==='broncosport'?.49:id==='venue'?.303:id==='tucson'?.364:id==='sonata'?.235:id==='santafe'?.391:id==='palisade'?.41:id==='pilot'?.445:id==='passport'?.465:floor,clearance,tire,tireRear,drive,motor,running,design,style:v.kind}
}

export function loadDirectoryCar(studio,id,buildExterior=exterior,loadBody,configure) {
  const vehicle=vehicles[id],config=directoryConfig(id,vehicle)
  configure?.(config)
  return mechanicalViewer(studio,{
    id,loadBody,chapters:config.motor.parallelHybrid?sonataHybridChapters:
      config.motor.turbos?chapters.map(mode=>mode==='intake'?'air':mode):chapters,
    tourSpans:config.motor.parallelHybrid?{hybrid:1.27,pack:1.44,regen:3.65}:undefined,
    rearSuspensionView:true,
    motor:args=>performanceMotor({...args,config}),
    chassis:args=>articulation(performanceChassis,{...args,config}),
    exterior:args=>buildExterior({...args,vehicle,config}),
  })
}
