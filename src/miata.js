import {loadBody} from './cars/miataShell.js'
import {performanceBody} from './cars/performanceBody.js'
import {touringCar} from './cars/touringCar.js'
import {design} from './cars/miataDesign.js'
import config from './cars/miata.json' with {type:'json'}

export function loadCar(studio){
  return touringCar(studio,'miata',config,{...design,async loadBody(ctx){
    const shell=await loadBody(ctx)
    return {...shell,runningConfig:{running:{...config.running,tip:[1.912,.238,-.287],tipRadius:.032}},includesCabin:true,install(part){
      performanceBody({part,profile:ctx.profile,id:'miata',cabinOnly:true,
        config:{...config,design:{...design,fittedCabin:true}}})
      shell.install(part)
    }}
  }},
    ['all','engine','valves','intake','gearbox','drive','differential','suspension','all'])
}
