import {prepareGtr,loadGtr} from './cars/gtrViewer.js'
import {r34Mechanicals} from './cars/r34Mechanicals.js'
import {r34Cabin} from './cars/r34Cabin.js'
import {r34Cargo} from './cars/r34Cargo.js'
import {r34Bonnet} from './cars/r34Bonnet.js'
import {r34Doors} from './cars/r34Doors.js'

export const prepareBody=options=>prepareGtr('r34',options,[r34Cargo,r34Bonnet,r34Doors])
export const loadCar=studio=>loadGtr(studio,'r34',r34Mechanicals,r34Cabin,prepareBody)
