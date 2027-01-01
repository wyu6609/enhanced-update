import {touringCar} from './cars/touringCar.js'
import {design} from './cars/m3Design.js'
import config from './cars/m3.json' with {type:'json'}

export const prepareBody=design.loadBody

export function loadCar(studio){
  return touringCar(studio,'m3',config,design,
    ['all','engine','valves','boost','air','gearbox','drive','differential','all'])
}
