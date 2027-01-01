import {flow} from './cars/hybridFlow.js'
import {mechanicalViewer} from './cars/mechanicalViewer.js'
import {powertrain} from './cars/powertrain.js'
import {platform} from './cars/platform.js'
import {loadCRVBody} from './cars/crvImported.js'
import {body} from './cars/hondaBody.js'

export {loadCRVBody as prepareBody}
export function loadCar(studio) {
  return mechanicalViewer(studio,{
    id:'crv', flow, motor:powertrain, chassis:platform, exterior:body, loadBody:loadCRVBody,
    chapters:["all","engine","ev","series","direct","drive","regen","suspension","all"]
  })
}
