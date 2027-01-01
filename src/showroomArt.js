import atlas from './showroomAtlas.json'
import {hasNativeArtworkPair} from './showroomArtworkFile.js'
import {cars} from './catalog.js'
import {slides} from './showroom.js'
import {vehiclePreview} from './vehiclePreview.js'
import alignment from './revealAlignment.json'
import {hasDetailOverlay,revealAlignment,artworkFamily,revealPaths,hasRegisteredArtwork,desktopArtworkFamily,observeArtworkFamily,originalArtworkFamily,requestArtworkPair} from './artworkSources.js'

const tiles=new Map(atlas.ids.map((id,i)=>[id,i*2]))
export function tileStyle(id,strip){
  if(hasNativeArtworkPair(id)||!tiles.has(id))return null
  const tile=tiles.get(id)+(strip?1:0)
  const {columns,rows}=atlas
  return {
    backgroundSize:columns*100+'% '+rows*100+'%',
    backgroundPosition:(tile%columns)*100/(columns-1)+'% '+Math.floor(tile/columns)*100/(rows-1)+'%',
  }
}

export async function decodePreview(event,ready,allowDetached=false){
  const img=event.currentTarget,url=img.src
  try{await img.decode()}catch{if(!img.naturalWidth)return}
  if((allowDetached||img.isConnected)&&img.src===url)ready(url)
}

// Keep three visible slots and up to seven recently loaded pairs. Retaining
// decoded offscreen pairs avoids rebuilding them on short direction reversals.
export function artworkWindow(track,placeholder,t){
  const pages=new Map()
  let sheet,active,prewarmTimer
  let family=artworkFamily()
  function preview(item){
    const {art,id}=item
    if(item.art.dataset.pair&&!item.failed)return
    let el
    if(sheet&&tiles.has(id)&&!hasRegisteredArtwork(id,family)&&!hasDetailOverlay(id,family)&&!item.failed){
      el=document.createElement('div')
      el.className='pairPreview'
      el.setAttribute('aria-hidden','true')
      for(const strip of [false,true]){
        const tile=document.createElement('div')
        tile.className='quickPreview'+(strip?' previewExterior':'')
        Object.assign(tile.style,tileStyle(id,strip),{backgroundImage:'url("'+sheet.src+'")'})
        el.append(tile)
      }
    }else{
      el=placeholder.cloneNode(true)
      el.lastElementChild.textContent=t(item.failed?'Preview unavailable for {name}':'Loading {name}',{name:cars[id].name})
    }
    item.preview?.remove()
    item.preview=el
    art.prepend(el)
  }
  function page(at){
    if(pages.has(at))return pages.get(at)
    const {id}=slides[at]
    const node=document.createElement('div'),art=document.createElement('div')
    node.className='carPage'
    art.className='displayArt'
    art.dataset.car=id
    art.dataset.artworkFamily=family
    if(hasRegisteredArtwork(id,family)||hasDetailOverlay(id,family))art.dataset.registered='true'
    if(hasDetailOverlay(id,family))art.dataset.overlay='true'
    node.append(art)
    const item={node,art,id,at}
    pages.set(at,item)
    preview(item)
    return item
  }
  function pair(item){
    if(item.full?.dataset.ready==='hero'&&item.exterior?.dataset.ready){
      item.art.dataset.pair='ready'
      item.status?.remove()
      item.preview?.remove();item.preview=null
      if(item.id===slides[active]?.id)scheduleNeighbors()
    }else if((item.exteriorFailed&&item.full?.dataset.ready)||item.full?.dataset.ready==='fallback'||item.failed){
      if(item.full?.dataset.ready){item.preview?.remove();item.preview=null}
      item.art.dataset.pair='unavailable'
      if(!item.status){
        item.status=document.createElement('p')
        item.status.className='revealUnavailable'
        item.art.append(item.status)
      }
      item.status.textContent=t(item.exteriorFailed?'Exterior preview unavailable':'Cutaway preview unavailable')
    }
  }
  function scheduleNeighbors(){
    clearTimeout(prewarmTimer)
    if(navigator.connection?.saveData)return
    const index=active
    prewarmTimer=setTimeout(()=>{
      if(active!==index)return
      load(index-1);load(index+1);prune()
    },80)
  }
  function exterior(item){
    if(item.exterior){
      if(!item.exterior.dataset.ready&&item.id===slides[active]?.id&&item.exterior.fetchPriority!=='high')item.exterior.fetchPriority='high'
      return
    }
    const img=new Image(),layer=document.createElement('div')
    item.exterior=img
    layer.className='revealExterior'
    img.alt=''
    img.decoding='async'
    img.fetchPriority=item.id===slides[active]?.id?'high':'low'
    const [w,h,x,y]=revealAlignment(item.id,originalArtworkFamily,alignment)
    Object.assign(img.style,{width:w+'%',height:h+'%',left:x+'%',top:y+'%'})
    layer.append(img)
    item.art.append(layer)
    img.onload=e=>decodePreview(e,()=>{
      if(pages.get(item.at)!==item)return
      img.dataset.ready='true'
      pair(item)
    },true)
    img.onerror=()=>{
      if(hasDetailOverlay(item.id,originalArtworkFamily)&&!item.triedStrip){
        item.triedStrip=true
        img.src=revealPaths(item.id,originalArtworkFamily).strip
        return
      }
      item.exteriorFailed=true
      pair(item)
    }
    img.src=revealPaths(item.id,originalArtworkFamily).exterior
  }
  function load(at){
    if(!slides[at])return
    const item=page(at),{id,art}=item
    if(family===desktopArtworkFamily&&!item.originalFallback){
      if(item.request&&at===active)item.request.setPriority('high')
      if(item.full||item.request)return
      item.request=requestArtworkPair(id,{family,resolvePaths:revealPaths,priority:at===active?'high':'low'})
      item.request.promise.then(result=>{
        if(pages.get(at)!==item)return
        const img=result.hero,outer=result.exterior,layer=document.createElement('div')
        item.full=img;item.exterior=outer
        art.dataset.artworkFamily=result.family
        if(hasDetailOverlay(id,result.family)){art.dataset.overlay='true';art.dataset.registered='true'}
        else delete art.dataset.overlay
        if(!hasRegisteredArtwork(id,result.family)&&!hasDetailOverlay(id,result.family))delete art.dataset.registered
        img.className='cutaway';img.alt=t('{name} engineering cutaway',{name:cars[id].name})
        img.width=1600;img.height=800;img.dataset.ready='hero'
        outer.alt='';outer.dataset.ready='true'
        const [w,h,x,y]=revealAlignment(id,result.family,alignment)
        Object.assign(outer.style,{width:w+'%',height:h+'%',left:x+'%',top:y+'%'})
        layer.className='revealExterior';layer.append(outer)
        art.prepend(img);art.append(layer);pair(item)
      }).catch(()=>{
        if(pages.get(at)!==item)return
        item.originalFallback=true;item.request=null;art.dataset.artworkFamily=originalArtworkFamily;delete art.dataset.registered;delete art.dataset.overlay;load(at)
      })
      return
    }
    exterior(item)
    if(item.full){
      if(!item.full.dataset.ready&&at===active&&item.full.fetchPriority!=='high')item.full.fetchPriority='high'
      return
    }
    const img=new Image(1600,800)
    item.full=img
    img.className='cutaway'
    img.alt=t('{name} engineering cutaway',{name:cars[id].name})
    img.decoding='async'
    img.fetchPriority=at===active?'high':'low'
    img.onload=e=>decodePreview(e,url=>{
      if(pages.get(at)!==item||item.full!==img)return
      img.dataset.ready=url.includes('/hero/')?'hero':'fallback'
      pair(item)
    },true)
    img.onerror=()=>{
      if(pages.get(at)!==item)return
      if(img.src.includes('/hero/')){
        img.alt=cars[id].name
        img.src=vehiclePreview(id,true,originalArtworkFamily).src
      }else{
        img.remove()
        item.failed=true;pair(item);preview(item)
      }
    }
    art.prepend(img)
    img.src=revealPaths(id,originalArtworkFamily).hero
  }
  function cancel(item){
    item.request?.cancel()
    for(const img of [item.full,item.exterior]){
      if(!img)continue
      img.onload=img.onerror=null
      if(!img.dataset.ready)img.removeAttribute('src')
    }
  }
  function prune(){
    for(const [at,item] of pages){
      if(Math.abs(at-active)<=1)continue
      item.node.remove()
      const keep=pages.size<=7
      if(!keep||!item.full){
        pages.delete(at)
        cancel(item)
      }
    }
  }
  const stopFamily=observeArtworkFamily(next=>{
    family=next
    clearTimeout(prewarmTimer)
    for(const item of pages.values()){cancel(item);item.node.remove()}
    pages.clear()
    if(active!==undefined)api.show(active)
  })
  const api={
    show(index){
      active=index
      prune()
      for(let at=Math.max(0,index-1);at<=Math.min(slides.length-1,index+1);at++){
        const {node,art}=page(at),offset=at-index
        node.style.transform='translateX('+offset*100+'%)'
        node.dataset.offset=offset
        if(offset)art.setAttribute('aria-hidden','true')
        else art.removeAttribute('aria-hidden')
        if(!node.parentNode)track.append(node)
      }
      // Start the visible pair and both reversal neighbors during movement.
      // Existing sharp nodes are reused; requests remain confined to this window.
      load(index)
      clearTimeout(prewarmTimer)
      if(pages.get(index)?.art.dataset.pair==='ready')scheduleNeighbors()
      prune()
    },
    setSheet(image){
      if(!image)return
      sheet=image
      for(const item of pages.values())preview(item)
    },
    focus(index){
      load(index)
      // Both full-resolution layers share one readiness boundary; no single-side draft.
      prune()
    },
    neighbors(index){
      load(index-1)
      load(index+1)
      prune()
    },
    destroy(){
      stopFamily()
      clearTimeout(prewarmTimer)
      for(const item of pages.values())cancel(item)
      track.replaceChildren()
      pages.clear()
    }
  }
  return api
}
