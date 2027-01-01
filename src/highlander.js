import {loadDirectoryCar} from './directory/engineering.js'
import {loadHighlander} from './directory/highlanderImported.js'

export {loadHighlander as prepareBody}
export const loadCar=studio=>loadDirectoryCar(studio,'highlander',undefined,loadHighlander)
