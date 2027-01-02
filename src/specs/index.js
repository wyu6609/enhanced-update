import {gtrSpecs} from './gtr.js'
import {vehicles} from '../directory/vehicles.js'
import {collectionSpecs} from './collection.js'
import {core} from './core.js'
import {europe} from './europe.js'
import {international} from './international.js'
import {asia} from './asia.js'

const directory=Object.fromEntries(Object.entries(vehicles).map(([id,v])=>[id,{...v,body:v.kind,fuel:v.hybrid?'hybrid':'gas'}]))
export const specs = {...gtrSpecs, ...core, ...europe, ...asia, ...international, ...collectionSpecs, ...directory}

const bodies = {
  minivan:'Minivan',coupe:'Coupe', wagon:'Wagon', suv:'SUV', coupeSuv:'Coupe SUV', sedan:'Sedan', fastback:'Sportback',
  pickup:'Crew cab pickup', roadster:'Roadster', hatchback:'Hatchback',
}
const fuels = {
  diesel:'Diesel',gas:'Gasoline', hybrid:'Hybrid', mild:'Mild hybrid', phev:'Plug-in hybrid', ev:'Electric',
}
const transmissions = {
  dualAxle:'Single-speed front, two-speed rear',
  sequential:'sequential',automatic:'automatic', manual:'manual', cvt:'CVT', dct:'dual-clutch', eCVT:'Electronic CVT',
  multistage:'Multistage eCVT + automatic',single:'Single-speed', hybrid:'Hybrid direct drive',
}

// Keep EPA city/highway/combined ratings separate. A plug-in hybrid has
// a second set of gasoline-only estimates, independent of the MPGe values.
export function specDetails(id) {
  const spec = specs[id]
  const car = spec.productionFuel ? {...spec,fuel:spec.productionFuel} : spec
  const {body,fuel,engine,transmission,speeds,drive,torque,hp,seats,mpg,mpge,range,sources} = car
  const efficiency = mpge || mpg
  const unit = mpge ? 'MPGe' : 'MPG'
  const metrics = car.targetPS ? [
    ['Minimum target',car.targetPS,'PS'],['Wheelbase',car.wheelbaseMm,'mm'],['Seating',seats,'seats'],
  ] : car.powerKW ? [
    [['gas','diesel'].includes(fuel)?'Power':'System power',car.powerKW,'kW'],
    car.combinedKmL ? ['Combined',car.combinedKmL,'km/L']
      : car.wheelbaseMm ? ['Wheelbase',car.wheelbaseMm,'mm']
      : car.cycle ? ['Range ('+car.cycle+')',car.ratedKm,'km']
      : car.combinedL ? ['Combined',car.combinedL,'L/100 km'] : ['Torque',car.torqueNm,'N·m'],
    ['Seating',seats,'seats'],
  ] : [
    hp ? [['gas','diesel'].includes(fuel)?'Power':'System power',hp,'hp'] : ['EPA range',range,'mi'],
    efficiency ? ['Combined',efficiency[2],unit] : ['Wheelbase',car.wheelbaseMm,'mm'],
    ['Seating',seats,'seats'],
  ]
  const rows = [
    ['Body style',bodies[body]],
    ['Powertrain',fuels[fuel]],
    [fuel==='ev'?'Motors':'Engine',engine],
    ['Drivetrain',drive],
    ['Transmission',directory[id]?transmission:(speeds ? speeds+'-speed ' : '')+transmissions[transmission]],
  ]
  if(gtrSpecs[id])rows.push(
    ['Engine code',car.engineCode],['Gearbox',car.transmissionCode],
    ['AWD',car.awdSystem],['Front brakes',car.frontBrakes],['Rear brakes',car.rearBrakes],
  )
  if(id==='x6')rows.push(['Engine code','S63B44T4'],['Gearbox','M8HP76'],['Final drive','3.15:1'])
  if(id==='taycanct')rows.push(['Launch Control','560 kW'],['Battery system','800 V'],['Peak DC charging','270 kW'])
  if(car.hybrid)rows.push(
    ['Traction motor',car.motorKW+' kW'],['Hybrid battery',car.batteryVolts+' V'],
    ['Engine torque',car.engineTorque+' lb-ft'],['Motor torque',car.motorTorque+' lb-ft'],
  )
  if(car.targetNm)rows.push(['Target torque','At least '+car.targetNm+' N·m'])
  if(car.boostHp)rows.push(['N Grin Boost',car.boostHp+' hp'])
  if(car.torqueNm&&car.wheelbaseMm)rows.push(['Torque',car.torqueNm+' N·m'])
  if(car.batteryKWh)rows.push(['Battery capacity',car.batteryKWh+' kWh'])
  if(car.cycle||(car.combinedL||car.combinedKmL)&&car.torqueNm)rows.push(['Torque',car.torqueNm+' N·m'])
  if(car.sprint)rows.push(['0-100 km/h',car.sprint+' s'])
  if(car.engineCode==='2UR-GSE')rows.push(
    ['Engine code',car.engineCode],['Aspiration',car.aspiration],
    ['Compression ratio',car.compression+':1'],
    ['Valvetrain',car.valves+'-valve DOHC, VVT-iE / VVT-i'],['Injection',car.injection+' port and direct'],
    ['Peak power',hp+' hp at '+car.hpRpm+' rpm'],['Peak torque',torque+' lb-ft at '+car.torqueRpm+' rpm'],
    ['Gearbox',car.transmissionCode],['Final drive',car.finalDrive+':1 Torsen LSD'],
    ['Front brakes','380 mm, 6-piston Brembo'],['Rear brakes','323 mm ventilated'],
  )
  else if(torque)rows.push(['Torque',torque+' lb-ft'])
  if(efficiency)rows.push(['City / highway',efficiency[0]+' / '+efficiency[1]+' '+unit])
  if(fuel==='phev')rows.push(
    ['Gas only',mpg[2]+' MPG combined'],
    ['Electric range','Up to '+range+' mi'],
  )
  return {metrics,rows,sources,market:car.market,hasRatings:Boolean(efficiency)}
}
