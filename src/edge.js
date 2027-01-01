import {prepare} from './directory/refined.js'
import {loadDirectoryCar} from './directory/engineering.js'

export const prepareBody=options=>prepare('edge',options)
export const loadCar=studio=>loadDirectoryCar(studio,'edge',undefined,prepareBody)
