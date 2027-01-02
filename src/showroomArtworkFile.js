// Both images of a native registered pair must move to the same cache identity.
const revisions=Object.freeze({r34:'bayside-v1',r35:'lbworks-v1',bronco2:'bronco-photo-v2',taycanct:'three-quarter-pair-3'})
export const hasNativeArtworkPair=id=>Object.hasOwn(revisions,id)

export function showroomArtworkFile(path){
  const match=/^(?:\.\/)?showroom\/(?:desktop-high-res\/)?(?:hero|exterior|strip|cards)\/([a-z0-9]+)(?:-small)?\.webp$/.exec(path)
  return match&&hasNativeArtworkPair(match[1])?path+'?v='+revisions[match[1]]:path
}
