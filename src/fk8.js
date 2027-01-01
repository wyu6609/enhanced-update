import {typeRManual} from './cars/typeRManual.js'
import {touringCar} from './cars/touringCar.js'
import {interior} from './cars/civictyperInterior.js'
import {hondaTypeR,typeRConfig,typeRPlumbing} from './directory/hondaTypeR.js'

// US standard 2021 Type R. Retain the K20C1 and four-seat interior layout,
// with FK8 axle spacing, track widths, 20-inch tires and manual final drive.
export const config={
  axis:1.35001, front:-2.27701, rear:2.27975, width:1.87706, height:1.4351,
  tire:.3275, trackFront:.8001, trackRear:.79629,
  floor:.228, base:-.953, style:'hatch', drive:'fwd',
  motor:{
    layout:'I4', engine:'K20C1', transverse:true, origin:[-1.56301,.3835,-.162],
    bore:86, stroke:85.9, spacing:94, rod:143, turbos:1, frontIntercooler:true,
    gears:6, transmission:'manual', output:[-1.35001,.3275,.171], finalDrive:4.111,
    ratios:[3.625,2.115,1.529,1.125,.911,.735],wheelRate:1/(4.111*1.125),
    accent:0xc41224,
  },
  running:{
    rim:20, rimWidth:8.5, width:.245, spokes:10, pattern:'straight', lugRadius:.06,
    finish:0x1c1e22, edge:0xcc1526, cap:0xc41224, rotor:.17526, rotorRear:.1524,
    pistons:4, pistonsRear:1, caliper:0xd61726, ventedRear:false, groundClearance:.132,
    frontSuspension:'strut', rearSuspension:'multi', tips:3,
    tip:[2.206,.312,0], tipRadius:.047, centerTipScale:.82, tipPitch:.112, tipColor:0xb4b5ba,
  },
}

function details({begin,box,nose,tail,trim,black,lens,daylight,red,led,accent,paint}){
  begin('Hood intake',[-.309,.735,0])
  box(black,-1.438,.858,0,.184,.041,.436,.016)
  begin('Lower front splitter',[-.937,-.147,0])
  box(black,-2.155,.166,0,.176,.045,1.638,.018)
  box(accent,-2.238,.168,0,.018,.016,1.644,.008)
  begin('Rear spoiler and end plates',[.441,.847,0])
  box(black,1.914,1.318,0,.196,.031,1.412,.014)
  for(const s of [1,-1]){
    box(paint,1.889,1.147,s*.699,.216,.411,.039,.017)
    const side=s>0?'Driver':'Passenger'
    begin(side+' headlight',[-.72,.41,s*.462])
    box(lens,...nose(s*.671,.843,.052),.086,.103,.341,.037)
    box(daylight,...nose(s*.671,.804,.096),.016,.018,.334,.007)
    begin(side+' tail light',[.633,.345,s*.499])
    box(trim,...tail(s*.737,.784,.055),.076,.166,.201,.03)
    box(red,...tail(s*.786,.789,.081),.049,.201,.064,.024)
    for(const v of [.682,.886])box(led,...tail(s*.667,v,.097),.025,.031,.227,.011)
  }
}

export function loadCar(studio){
  return touringCar(studio,'fk8',typeRConfig(config),{
    plumbing:typeRPlumbing,auxiliaries:hondaTypeR,
    details,interior,transmission:typeRManual,manual:true,smoke:true,accent:0xd9182d,
    roofStart:-.19,roofFinish:.757,deck:1.899,division:.136,
  },['all','engine','boost','intake','gearbox','drive','suspension','brakes','exhaust'])
}
