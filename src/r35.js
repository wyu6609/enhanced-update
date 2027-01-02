import {prepareGtr,loadGtr} from './cars/gtrViewer.js'
import {r35Mechanicals} from './cars/r35Mechanicals.js'
import {r35Cabin} from './cars/r35Cabin.js'
import {r35Cargo} from './cars/r35Cargo.js'
import {r35Bonnet} from './cars/r35Bonnet.js'
import {r35Doors} from './cars/r35Doors.js'

export const prepareBody=options=>prepareGtr('r35',options,[r35Cargo,r35Bonnet,r35Doors])
export const loadCar=studio=>loadGtr(studio,'r35',r35Mechanicals,r35Cabin,prepareBody)
