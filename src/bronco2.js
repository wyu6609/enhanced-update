import {prepare} from './directory/refined.js'
import {loadDirectoryCar} from './directory/engineering.js'

export const prepareBody=options=>prepare('bronco2',options)
export const loadCar=studio=>loadDirectoryCar(studio,'bronco2',undefined,prepareBody)
