import {loadMustang} from './directory/mustangImported.js'
import {loadDirectoryCar} from './directory/engineering.js'

export const loadCar=studio=>loadDirectoryCar(studio,'mustang',undefined,loadMustang)
