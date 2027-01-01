import {artworkPaths,originalArtworkFamily} from './artworkSources.js'

// Desktop cards and strip share a bounded, approximately 480px derivative.
// Phones retain the exact original strip/exterior URLs and fallback behavior.
export function vehiclePreview(id,large=false,family){
  const paths=artworkPaths(id,family),original=artworkPaths(id,originalArtworkFamily)
  const enhanced=paths.family!==originalArtworkFamily
  return {
    src:enhanced?paths.strip:large?original.exterior:original.strip,
    onError(e){
      const img=e.currentTarget
      if(img.src.includes('/desktop-high-res/')){
        img.src=large?original.exterior:original.strip
      }else if(large||img.src.includes('/exterior/'))img.style.visibility='hidden'
      else img.src=original.exterior
    }
  }
}
