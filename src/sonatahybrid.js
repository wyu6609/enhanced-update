import {loadDirectoryCar} from './directory/engineering.js'
import {sonataHybridBody} from './directory/sonataHybridBody.js'
import {loadSonataBody} from './directory/sonataImported.js'

export const prepareBody=args=>loadSonataBody(args,true)

export const loadCar=studio=>loadDirectoryCar(studio,'sonatahybrid',sonataHybridBody,prepareBody)
