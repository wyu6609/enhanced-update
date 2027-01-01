import {prepare} from './directory/refined.js'
import {loadDirectoryCar} from './directory/engineering.js'

export const prepareBody=options=>prepare('broncosport',options)
export const loadCar=studio=>loadDirectoryCar(studio,'broncosport',undefined,prepareBody)
