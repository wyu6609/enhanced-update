import {assertExplodedTravel} from './explodedTravel.js'
import {assertPowertrainXray} from './powertrainXray.js'
import assert from 'node:assert/strict'
import * as T from 'three'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
globalThis.self=globalThis
globalThis.requestAnimationFrame=f=>setTimeout(f,0)
const checks={
 crv:[/PCU coolant/,/High-voltage system coolant/,/reserve tank/,/Orange dipstick/,/two-motor transaxle/i,/lock-up clutch/],
 accord:[/turbo/i,/CVT/,/Washer tank/,/Radiator upper stay/],
 civic:[/CVT/,/Washer tank/,/Radiator upper stay/],
 hrv:[/CVT/,/Washer tank/,/Radiator upper stay/],
 pilot:[/Radiator air guide/,/Washer reservoir/,/10-speed|10AT/i],
 passport:[/Radiator air guide/,/Washer reservoir/,/9-speed|9AT/i],
 fk8:[/turbo/i,/Fuse box, ECM/,/intercooler/i],
 civictyper:[/turbo/i,/Fuse box, ECM/,/intercooler/i]
}
for(const [id,required] of Object.entries(checks)){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1.6,.01,100)
 const car=await (await import('../src/'+id+'.js')).loadCar({scene,profile:{},camera,progress(){},glassFade:{value:0},shadow:new T.Group(),grid:new T.Group(),preview:()=>false})
 const groups=scene.children.filter(g=>g.userData.explodeOffset)
 const draw=(amount,xray=false,mode='all')=>car.draw({mode,amount,xray,doors:{},engineTime:0},{yaw:47,pitch:19,zoom:1})
 draw(0)
 assert.ok(groups.length>150)
 for(const pattern of required)assert.ok(groups.some(g=>pattern.test(g.name)),id+' '+pattern)
 car.draw({mode:'all',doors:{hood:1},amount:0,engineTime:0},{yaw:42,pitch:20,zoom:1})
 assert.deepEqual(groups.filter(g=>g.quaternion.w!==1).map(g=>g.name),['Hood'])
 draw(0)
 for(const g of groups){
  const b=new T.Box3().setFromObject(g)
  assert.ok([...b.min,...b.max].every(Number.isFinite),id+' '+g.name)
 }
 assertExplodedTravel(car,draw,id)
 draw(0,true)
 assertPowertrainXray(car,id)
 for(const mode of ['engine','drive','gearbox','suspension','wheels','intake']){
  draw(0,false,mode)
  assert.ok(groups.some(g=>g.visible),id+' '+mode)
 }
 draw(0)
 console.log(id,groups.length,'assemblies passed')
 car.dispose()
}
