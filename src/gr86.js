import {loadDirectoryCar} from './directory/engineering.js'
import {loadGR86} from './directory/gr86Imported.js'

export const prepareBody=loadGR86

export const loadCar=studio=>loadDirectoryCar(studio,'gr86',undefined,loadGR86)
