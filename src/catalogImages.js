import {vehiclePreview} from './vehiclePreview.js'
import {observeArtworkFamily} from './artworkSources.js'

// Share the carousel sheet during a fling. Only sharpen the current viewport
// and a nearby row, even if the user visits the bottom of the list first.
export function observeCatalog(list){
  const images=list.querySelectorAll('.cardArtwork img')
  const connection=navigator.connection
  const saver=!!connection?.saveData
  const slow=saver||['slow-2g','2g','3g'].includes(connection?.effectiveType)
  const margin=saver?0:slow?160:320
  const limit=slow?2:4
  if(!window.IntersectionObserver){
    const retry=({target})=>{
      if(target.dataset.car)vehiclePreview(target.dataset.car,!slow).onError({currentTarget:target})
    }
    list.addEventListener('error',retry,true)
    for(const img of images){
      img.loading='lazy'
      img.src=vehiclePreview(img.dataset.car,!slow).src
    }
    const stopFamily=observeArtworkFamily(()=>{for(const img of images)img.src=vehiclePreview(img.dataset.car,!slow).src})
    return ()=>{stopFamily();list.removeEventListener('error',retry,true)}
  }
  const nearby=new Set(),loading=new Set(),resident=new Set()
  let timer,scrolling=false,disposed=false
  function fill(){
    if(disposed)return
    const sheet=list.hasAttribute('data-sheet')
    // A long browse can otherwise pin the entire collection of decoded 640x360 images. Release
    // the oldest distant photos only when a decoded replacement is ready.
    if(sheet&&resident.size>24){
      for(const img of resident){
        if(nearby.has(img)||loading.has(img))continue
        img.removeAttribute('data-ready')
        img.removeAttribute('src')
        resident.delete(img)
        if(resident.size<=24)break
      }
    }
    if((scrolling&&sheet)||loading.size>=limit)return
    const {top,bottom}=list.getBoundingClientRect()
    const next=[]
    for(const img of nearby){
      if(resident.has(img))continue
      const rect=img.getBoundingClientRect()
      const distance=Math.max(top-rect.bottom,rect.top-bottom,0)
      if(distance<=margin)next.push({img,distance,width:rect.width})
    }
    next.sort((a,b)=>a.distance-b.distance)
    for(const {img,distance,width} of next){
      if(loading.size>=limit)break
      resident.add(img)
      loading.add(img)
      img.fetchPriority=distance?'low':'auto'
      const large=!saver&&!(slow&&width<=220)&&width*window.devicePixelRatio>240
      img.src=vehiclePreview(img.dataset.car,large).src
    }
  }
  const observer=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries){
      if(isIntersecting)nearby.add(target)
      else nearby.delete(target)
    }
    fill()
  },{root:list,rootMargin:margin+'px 0px'})
  function scroll(){
    scrolling=true
    clearTimeout(timer)
    timer=setTimeout(()=>{scrolling=false;fill()},90)
  }
  function done({target,type}){
    if(!loading.delete(target))return
    if(type==='error'){
      const before=target.src
      vehiclePreview(target.dataset.car,false).onError({currentTarget:target})
      if(target.src!==before){loading.add(target);return}
    }
    fill()
  }
  const stopFamily=observeArtworkFamily(()=>{
    for(const img of images){img.removeAttribute('data-ready');img.removeAttribute('src');img.style.visibility=''}
    resident.clear();loading.clear();fill()
  })
  list.addEventListener('scroll',scroll,{passive:true})
  list.addEventListener('load',done,true)
  list.addEventListener('error',done,true)
  for(const img of images){
    if(img.hasAttribute('src')){
      resident.add(img)
      if(!img.complete)loading.add(img)
    }
    observer.observe(img)
  }
  return ()=>{
    disposed=true
    stopFamily()
    clearTimeout(timer)
    observer.disconnect()
    list.removeEventListener('scroll',scroll)
    list.removeEventListener('load',done,true)
    list.removeEventListener('error',done,true)
  }
}
