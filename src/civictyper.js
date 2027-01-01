import {touringCar} from './cars/touringCar.js'
import {design} from './cars/civictyperDesign.js'
import config from './cars/civictyper.json' with {type:'json'}
import {hondaTypeR,typeRConfig,typeRPlumbing} from './directory/hondaTypeR.js'

export function loadCar(studio){
  return touringCar(studio,'civictyper',typeRConfig(config),{
    ...design,plumbing:typeRPlumbing,auxiliaries:hondaTypeR,
  },
    ['all','engine','boost','intake','gearbox','drive','suspension','brakes','exhaust'])
}
