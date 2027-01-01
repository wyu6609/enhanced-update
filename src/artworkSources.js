import {ids} from './cars/models.js'
import {hasNativeArtworkPair,showroomArtworkFile} from './showroomArtworkFile.js'
import {desktopArtworkManifest} from './desktopArtworkManifest.js'

export const originalArtworkFamily='mobile-original'
export const desktopArtworkFamily='desktop-high-res'
// These corrected exteriors share the cutaway's exact 2:1 coordinate system.
// Phone derivatives stay small; immutable original files remain available.
export const registeredArtworkIds=Object.freeze(['chiron','gx550','brz','ls500h'])
export const hasRegisteredArtwork=(id,family=artworkFamily())=>hasNativeArtworkPair(id)||(family===desktopArtworkFamily&&registeredArtworkIds.includes(id))
export const desktopArtworkQuery='(min-width:831px) and (hover:hover) and (pointer:fine)'

export function desktopArtworkEligible({matches=false,userAgent='',mobile=false,maxTouchPoints=0,platform=''}={}){
  return matches&&!mobile&&!/Android|iPhone|iPad|iPod|Mobile|Windows Phone|IEMobile|Opera Mini/i.test(userAgent)&&!(platform==='MacIntel'&&maxTouchPoints>1)
}
export function artworkFamily(scope=globalThis,manifest=desktopArtworkManifest){
  if(!manifest.enabled||manifest.ids.length!==ids.length||new Set(manifest.ids).size!==ids.length)return originalArtworkFamily
  const n=scope.navigator||{}
  return desktopArtworkEligible({matches:!!scope.matchMedia?.(desktopArtworkQuery).matches,userAgent:n.userAgent,mobile:n.userAgentData?.mobile,maxTouchPoints:n.maxTouchPoints,platform:n.platform})?desktopArtworkFamily:originalArtworkFamily
}
export function artworkPaths(id,family=artworkFamily(),manifest=desktopArtworkManifest){
  const enhanced=family===desktopArtworkFamily&&manifest.enabled&&manifest.ids.length===ids.length&&manifest.ids.includes(id)
  const base='./showroom/'+(enhanced?'desktop-high-res/':'')
  const originals=enhanced?manifest.originalViews?.[id]||[]:[]
  const view=(folder,originalView=folder)=>{
    const original=!enhanced||originals.includes(originalView)
    const revision=enhanced&&registeredArtworkIds.includes(id)?'?v=wheel-pair-1':''
    return showroomArtworkFile((original?'./showroom/':base)+folder+'/'+id+'.webp')+revision
  }
  return {family:enhanced?desktopArtworkFamily:originalArtworkFamily,hero:view('hero'),exterior:view('exterior'),strip:view('strip','exterior')}
}
export function artworkAlignment(id,family,original,manifest=desktopArtworkManifest){
  return hasRegisteredArtwork(id,family)?[100,100,0,0]:(family===desktopArtworkFamily&&manifest.desktopAlignment?.[id])||original[id]||[100,112.5,0,-6.25]
}
// A transparent detail layer only makes sense over its stationary exterior.
export const hasDetailOverlay=(id,family=artworkFamily())=>family===desktopArtworkFamily&&['supra','4runner','chiron'].includes(id)
export function revealPaths(id,family,manifest=desktopArtworkManifest){
  const paths=artworkPaths(id,family,manifest)
  if(!hasDetailOverlay(id,paths.family))return paths
  return {...paths,hero:'./showroom/details/desktop/hero/'+id+'.webp'}
}
export function revealAlignment(id,family,original){
  if(hasDetailOverlay(id,family)&&!hasRegisteredArtwork(id,family))return [100,112.5,0,-6.25]
  return artworkAlignment(id,family,original)
}
export function observeArtworkFamily(change,scope=globalThis,manifest=desktopArtworkManifest){
  if(!manifest.enabled||!scope.matchMedia)return ()=>{}
  const media=scope.matchMedia(desktopArtworkQuery)
  let previous=artworkFamily(scope,manifest)
  const update=()=>{const next=artworkFamily(scope,manifest);if(next!==previous){previous=next;change(next)}}
  media.addEventListener('change',update)
  return ()=>media.removeEventListener('change',update)
}

// Both decoded images cross the readiness boundary together. A failure in
// either enhanced layer immediately cancels its partner and retries BOTH originals.
export function requestArtworkPair(id,{family=artworkFamily(),priority='auto',resolvePaths=artworkPaths,createImage=()=>new Image(),manifest=desktopArtworkManifest}={}){
  let stopped=false,attempt=[],images=[]
  function stopAttempt(){for(const stop of attempt)stop();attempt=[]}
  function decode(src){
    return new Promise((resolve,reject)=>{
      const image=createImage();images.push(image);let settled=false
      const cancel=()=>{if(settled)return;settled=true;image.onload=image.onerror=null;image.removeAttribute('src');reject(new Error('Artwork cancelled'))}
      attempt.push(cancel)
      image.decoding='async';image.fetchPriority=priority
      image.onerror=()=>{if(settled)return;settled=true;image.onload=image.onerror=null;reject(new Error('Artwork unavailable'))}
      image.onload=async()=>{
        try{await image.decode()}catch{if(!image.naturalWidth){image.onerror?.();return}}
        if(settled||stopped)return
        settled=true;image.onload=image.onerror=null;resolve(image)
      }
      image.src=src
    })
  }
  async function load(paths){const [hero,exterior]=await Promise.all([decode(paths.hero),decode(paths.exterior)]);if(stopped)throw new Error('Artwork cancelled');return {hero,exterior,family:paths.family}}
  const paths=resolvePaths(id,family,manifest)
  const promise=load(paths).catch(error=>{
    stopAttempt()
    if(stopped||paths.family===originalArtworkFamily)throw error
    return load(resolvePaths(id,originalArtworkFamily,manifest))
  })
  return {promise,setPriority(value){priority=value;for(const image of images)if(!image.complete)image.fetchPriority=value},cancel(){stopped=true;stopAttempt()}}
}
