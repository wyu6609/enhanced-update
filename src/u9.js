import {fitU9Bays} from './cars/u9Bays.js'
import {mechanicalViewer} from './cars/mechanicalViewer.js'
import {fitU9Doors} from './cars/u9Doors.js'
import {fitU9Cockpit} from './cars/u9Cockpit.js'
import {u9Body,u9Panels} from './cars/u9Body.js'
import {u9Motors,u9Chassis} from './cars/u9Mechanical.js'

function fitBody(parts,profile,part){
  fitU9Doors(parts,profile)
  fitU9Cockpit(parts,profile)
  fitU9Bays(parts,profile,part)
}

export function loadCar(studio){
  return mechanicalViewer(studio,{id:'u9',motor:u9Motors,chassis:u9Chassis,exterior:u9Body,fitBody,panels:u9Panels,
    tourSpans:{battery:3.4,hybrid:4.1,gearbox:4.25,drive:4.25,brakes:4.55,charging:1.6},
    chapters:['all','battery','hybrid','gearbox','drive','suspension','brakes','charging','all']})
}
