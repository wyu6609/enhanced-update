import {builder,material} from './bodyKit.js'
import {cargo} from './gtrCargo.js'

// The R35 uses a higher deck over the rear transaxle and run-flat tyres.
// Nissan luggage compartment trim diagram 849, R35.
const trunk={
  pivot:[1.63,.935,.374],floor:.591,
  edge:[[1.716,1.011,0],[1.688,1.002,.321],[1.642,.995,.499],[1.621,.992,.573],
    [1.838,.972,.556],[2.021,.956,.534],[2.15,.914,.488],[2.193,.876,.421],
    [2.229,.841,.357],[2.244,.837,.281],[2.268,.838,0]],
  lip:[[1.762,.975,0],[1.725,.967,.304],[1.713,.958,.433],[1.73,.952,.461],
    [1.836,.939,.478],[1.985,.924,.462],[2.008,.914,.402],[2.045,.882,.339],
    [2.141,.836,.315],[2.173,.809,.271],[2.185,.809,0]],
  base:[[1.555,0],[1.555,.362],[1.555,.451],[1.635,.479],[1.775,.52],[1.962,.489],
    [1.996,.409],[2.016,.351],[2.118,.327],[2.135,.27],[2.148,0]],
  lining:[[1.745,1.002,0],[1.731,.997,.267],[1.709,.993,.384],[1.693,.988,.452],[1.673,.984,.512]],
  fold:[[2.174,.964,0],[2.159,.957,.267],[2.143,.949,.375],[2.093,.944,.415],[2.008,.943,.469]],
  end:[[2.232,.858,0],[2.211,.859,.281],[2.183,.861,.384],[2.145,.893,.433],[2.101,.918,.47]]
}
export function r35Cargo(part,groups){
  cargo(part,groups,trunk)
  // The pedestal rails are up to 3 mm above the curved outer panel.
  // Retain the pads and through-fasteners on the lid in exploded view.
  const {begin,panel,rod,finish}=builder(()=>groups.get('lid'))
  begin('Trunk lid')
  const pad=material('Wing mounting gaskets',0x171a1e,.06,.68)
  const steel=material('Wing reinforcement bolts',0x9ba2ac,.68,.36)
  for(const s of [-1,1]){
    const footprint=[[1.862,.235],[1.878,.218],[2.088,.218],[2.104,.235],
      [2.104,.278],[2.088,.294],[1.878,.294],[1.862,.278]]
    panel(pad,footprint,(x,z,d)=>[x,.992-(x-1.86)*.064+d,s*z],.011)
    for(const x of [1.888,2.074]){
      const y=.965-(x-1.888)*.092
      rod(pad,[x,y-.003,.256*s],[x,1.001,.256*s],.014)
      rod(steel,[x,y-.009,.256*s],[x,y,.256*s],.008,6)
    }
  }
  finish()
}
