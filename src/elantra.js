import {Group} from 'three'
import {loadDirectoryCar} from './directory/engineering.js'
import {elantraBody} from './directory/elantraBody.js'
import {loadElantra} from './directory/elantraImported.js'

// Keep the original SE cabin and controls. The donor door cards share the
// imported window frames and hinges, so omit the old cards on successful load.
function buildElantra(args){
  if(!args.cabinOnly)return elantraBody(args)
  return elantraBody({...args,part(name,...rest){
    return / (front|rear) door card$/i.test(name)?new Group():args.part(name,...rest)
  }})
}

export const prepareBody=loadElantra

export const loadCar=studio=>loadDirectoryCar(studio,'elantra',buildElantra,loadElantra)
