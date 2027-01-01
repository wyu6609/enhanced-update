import {loadDirectoryCar} from './directory/engineering.js'
import {sonataHybridBody} from './directory/sonataHybridBody.js'
import {loadSonataBody} from './directory/sonataImported.js'

export const loadCar=studio=>loadDirectoryCar(studio,'sonatahybrid',sonataHybridBody,args=>loadSonataBody(args,true))
