import {altimaTrim} from './directory/altimaTrim.js'
import {altimaPower} from './directory/altimaPower.js'
import {altimaRunning} from './directory/altimaRunning.js'
import {altimaCabin} from './directory/altimaCabin.js'
import * as T from 'three'
import {loadDirectoryCar} from './directory/engineering.js'
import {prepareShell} from './cars/packedShell.js'

const labels={
  nose:['Front bumper and grille',[-1.73,.23,0]],rear:['Rear bumper',[1.71,.24,0]],
  hood:['Hood',[-.89,1.02,0]],lid:['Trunk lid',[1.23,.98,0]],
  deck:['Trunk return and plate relief',[1.56,.71,0]],
  wiper:['Windshield wipers',[-.72,.85,0]],screen:['Windshield',[-.53,1.45,0]],
  backlight:['Rear glass',[.69,1.44,0]],filler:['Fuel filler door',[.72,.22,1.21]],
  roof:['Roof and quarter panels',[0,1.94,0]],bay:['Radiator support and inner wings',[-.68,.67,0]]
}
for(const s of [1,-1]){
  const side=s>0?'L':'R',name=s>0?'Left ':'Right '
  for(const [k,n,x,y,z] of [
    ['door','front door',-.32,.17,1.67],['pane','front door glass',-.36,1.05,1.8],
    ['rearDoor','rear door',.69,.17,1.67],['rearPane','rear door glass',.75,1.05,1.8],
    ['head','headlight',-1.41,.55,1.06],['tail','rear lamp',1.49,.67,1.15]
  ])labels[k+side]=[name+n,[x,y,z*s]]
}

function fittings(panels){
  panels.get('roof').userData.cabinCover='roof'
  for(const s of [1,-1]){
    const side=s>0?'L':'R'
    for(const row of ['front','rear']){
      const rear=row==='rear'
      const door=panels.get((rear?'rearDoor':'door')+side)
      const pane=panels.get((rear?'rearPane':'pane')+side)
      for(const panel of [door,pane])Object.assign(panel.userData,{
        door:row,doorSide:s,cabinCover:s>0?'left':'right'
      })
      door.userData.doorHinge=new T.Vector3(rear?.292:-.864,.612,s*(rear?.829:.84))
      door.userData.doorAngle=rear?.87:.96
    }
  }
  Object.assign(panels.get('hood').userData,{doorHinge:new T.Vector3(-1.028,.943,0),doorAngle:-1.02})
  Object.assign(panels.get('lid').userData,{doorHinge:new T.Vector3(1.811,1.049,0),doorAngle:1.12})
  panels.get('deck').userData.door='hatch'
}
export function prepareBody(options){
  return prepareShell('altima',options,labels,(part,panels)=>{
    fittings(panels)
    altimaTrim(part,panels)
    altimaCabin({part,profile:options?.profile})
  })
}
export const loadCar=studio=>loadDirectoryCar(studio,'altima',undefined,prepareBody,config=>{
  altimaRunning(config)
  altimaPower(config)
})
