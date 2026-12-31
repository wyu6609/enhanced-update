import {mechanicalViewer} from './mechanicalViewer.js'
import {performanceMotor} from './performanceMotor.js'
import {performanceBody} from './performanceBody.js'
import {performanceChassis} from './performanceChassis.js'

export function touringCar(studio,id,config,design,chapters){
  const build=fn=>args=>fn({...args,config:{...config,design}})
  // Only wait for the asset if its cutouts differ from the fallback fascia.
  const chassis=design.loadBody?async args=>{
    const adapted=await args.bodyReady
    return performanceChassis({...args,config:{...config,...adapted?.runningConfig,design}})
  }:config.fittedRunning?async args=>{
    const running=(await args.bodyReady)?{...config.running,...config.fittedRunning}:config.running
    return performanceChassis({...args,config:{...config,design,running}})
  }:build(performanceChassis)
  return mechanicalViewer(studio,{
    id,chapters,loadBody:design.loadBody,motor:build(performanceMotor),chassis,
    exterior:build(performanceBody),
  })
}
