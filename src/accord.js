import {loadDirectoryCar} from './directory/engineering.js'
import {loadAccordBody} from './directory/accordImported.js'

export const loadCar=studio=>loadDirectoryCar(studio,'accord',undefined,loadAccordBody)
