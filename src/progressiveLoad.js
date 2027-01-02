import {loaders} from './vehicleLoaders.js'
import {readFleet,readHighlander,readCRV,readM3} from './cars/bodyArchives.js'
import donors from './cars/donors.json' with {type:'json'}
import {fleetSource} from './cars/fleetSource.js'

const readers={highlander:readHighlander,crv:readCRV,m3:readM3}
const stock=new Set(['chiron','divo','durango','ioniq5n','velostern','sto','gt63','grgt','gt86','g700','santafe','wrx'])

// Each selection has one abort signal, one archive owner and one renderer.
// Never start a second car, prefetch the catalog or change the quality profile.
export function prepareVehicle(id,profile,signal,options){
  const request={signal,profile}
  function provide(archive){
    archive.catch(()=>{}) // The awaiting car loader handles fallback or abort.
    function release(){
      signal.removeEventListener('abort',discard)
      archive=null
      delete options.takeBody
      delete options.discardBody
      delete options.finishBody
    }
    function discard(){
      archive?.then(body=>body?.dispose?.(),()=>{})
      release()
    }
    // An unclaimed request belongs to the selection. Once claimed, the
    // builder owns it and may still be using the bytes when navigation aborts.
    signal.addEventListener('abort',discard,{once:true})
    options.finishBody=discard
    options.takeBody=()=>{
      signal.removeEventListener('abort',discard)
      options.discardBody=discard
      options.finishBody=release
      return archive
    }
  }
  const module=loaders[id]()
  const read=readers[id]
  if(read){
    const decoder=id==='m3'
      ? import('./cars/m3Imported.js').then(m=>m.loadM3)
      : module.then(m=>m.prepareBody)
    provide(Promise.all([decoder,read(signal)]).then(([decode,archive])=>{
      signal.throwIfAborted()
      return decode({...request,archive})
    }))
  }else if(stock.has(id)||Object.hasOwn(donors,fleetSource(id))){
    const decoder=stock.has(id)
      ? import('./cars/stockExterior.js').then(m=>m.loadStock)
      : import('./cars/fleetBody.js').then(m=>m.loadFleet)
    provide(Promise.all([decoder,readFleet(id,signal)])
      .then(([decode,archive])=>decode(id,{...request,archive})))
  }
  options.module=module.then(mod=>{
    signal.throwIfAborted()
    if(!options.takeBody&&mod.prepareBody)provide(mod.prepareBody(request))
    return mod
  })
  options.module.catch(()=>{}) // The renderer can still be initializing.
}
