import {loadDirectoryCar} from './directory/engineering.js'
import {loadHighlander} from './directory/highlanderImported.js'

export const loadCar=studio=>loadDirectoryCar(studio,'highlander',undefined,loadHighlander)
