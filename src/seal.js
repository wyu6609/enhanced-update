import {batteryCar} from './cars/batteryCar.js'
import {sealMotors,fitSealHardware} from './cars/sealDriveDetail.js'
import {fitSealCockpit} from './cars/sealCockpit.js'
import {fitSealExterior} from './cars/sealExteriorDetail.js'
import {fitSealStructure} from './cars/sealStructure.js'
import {fitSealUnderfloor} from './cars/sealUnderfloor.js'
import {sealEnds} from './cars/sealEnds.js'

// European Excellence, front and rear e-axles and 235/45R19 tires.
export const dimensions={wheelbase:2.92,front:.885,rear:.995,width:1.875,height:1.46,
  track:[1.62,1.625],tire:[.34705,.34705],tread:[.235,.235],clearance:.145,dual:true,coils:true,
  port:[1.671,.879,-.9],portSlope:[.075,.29],color:0x89b8ce,suv:false}
function fitBody(parts,profile,part){
  fitSealHardware(parts,profile,dimensions)
  fitSealCockpit(parts,profile,part)
  fitSealStructure(parts)
  fitSealExterior(parts,profile,part)
  fitSealUnderfloor(parts,profile,part,dimensions)
}
export const loadCar=studio=>batteryCar(studio,'seal',dimensions,sealEnds,sealMotors,fitBody)
