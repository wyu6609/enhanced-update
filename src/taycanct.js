import {mechanicalViewer} from './cars/mechanicalViewer.js'
import {loadTaycanCT} from './cars/taycanctImported.js'
import {motor,chassis} from './cars/taycanctDrive.js'

export const prepareBody=loadTaycanCT

export function loadCar(studio){
  return mechanicalViewer(studio,{
    id:'taycanct',loadBody:loadTaycanCT,motor,chassis,
    chapters:['all','battery','hybrid','gearbox','drive','suspension','brakes','charging','all'],
    tourSpans:{battery:3.31,hybrid:4.17,gearbox:4.14,drive:4.14,charging:2.15},
  })
}
