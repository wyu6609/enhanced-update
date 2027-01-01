import {prepare} from './directory/refined.js'
import {loadDirectoryCar} from './directory/engineering.js'

export const prepareBody=options=>prepare('mazda3hatch',options)
export const loadCar=studio=>loadDirectoryCar(studio,'mazda3hatch',undefined,prepareBody)
