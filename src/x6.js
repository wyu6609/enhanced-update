import {touringCar} from './cars/touringCar.js'
import {design} from './cars/x6Design.js'
import config from './cars/x6.json' with {type:'json'}

export const prepareBody=design.loadBody

export function loadCar(studio){
  return touringCar(studio,'x6',config,design,
    ['all','engine','boost','air','gearbox','drive','differential','brakes','all'])
}
