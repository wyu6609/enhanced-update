import {familyCVT} from './variableDrive.js'
import {transverseAutomatic,pathfinder9AT} from './transverseAutomatic.js'
import {wrxManual} from './wrxManual.js'

// Values refer only to the catalog trims. The 2024 US 1.6 Kicks predates
// the 2.0 Kicks with CVT-XS. In the same model year the Sentra has CVT-XS.
const cvt={
  altima:['CVT8',4.828],murano:['CVT8',4.677],rogue:['CVT-X',5.676],
  sentra:['CVT-XS',5.034],kicks:['CVT7',3.927],versa:['CVT7',3.754],
  outback:['TR580',3.9],forester:['TR580',3.7],legacy:['TR580',3.7],
  impreza:['TR580',3.7],crosstrek:['TR580',3.9],ascent:['TR690',4.444],
  elantra:['IVT',4.892],kona:['IVT',6.052],venue:['IVT',6.052],forte:['IVT',4.892],
  seltos:['IVT',6.052],k4:['IVT',5.149],soul:['IVT',5.715],
}
const stepped={
  sonata:['A8',3.195],tucson:['A8',3.648],palisade:['A8',3.51],
  sportage:['A8',3.648],sorento:['A8',3.798],telluride:['A8',3.51],
  mazda3:['SKYACTIV-Drive',3.422],mazda3hatch:['SKYACTIV-Drive',3.85],
  cx30:['SKYACTIV-Drive',4.095],cx5:['SKYACTIV-Drive',4.624],
  cx50:['SKYACTIV-Drive',4.367],cx9:['SKYACTIV-Drive',4.411],
  edge:['8F',3.8],pathfinder:['GE9F01A',4.334],
}

export function configureTransmission(id,motor,design){
  if(cvt[id]||stepped[id]){
    const [gearbox,finalDrive]=cvt[id]??stepped[id]
    Object.assign(motor,{gearbox,finalDrive,wheelRate:1/finalDrive})
    if(cvt[id]){
      design.transmission=familyCVT
    }else if(id==='pathfinder')design.transmission=pathfinder9AT
    // Tucson adds its measured right-hand support around the same A8.
    else if(!design.transmission)design.transmission=transverseAutomatic
  }
  if(id==='wrx'){
    const ratios=[3.455,1.947,1.367,1.029,.825,.667]
    Object.assign(motor,{ratios,finalDrive:4.111,wheelRate:1/(4.111*ratios[3])})
    design.transmission=wrxManual
  }
}
