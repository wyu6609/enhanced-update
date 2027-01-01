import {loadDirectoryCar} from './directory/engineering.js'
import {sonataBody} from './directory/sonataBody.js'
import {loadSonataBody} from './directory/sonataImported.js'

export const prepareBody=loadSonataBody

export const loadCar=studio=>loadDirectoryCar(studio,'sonata',sonataBody,loadSonataBody)
