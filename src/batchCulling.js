// Changing this flag alone can leave a previously culled draw list cached.
// Invalidate through the public visibility API without changing any part.
export function setBatchCulling(mesh,enabled){
  if(mesh.perObjectFrustumCulled===enabled)return
  mesh.perObjectFrustumCulled=enabled
  if(mesh.instanceCount){
    const visible=mesh.getVisibleAt(0)
    mesh.setVisibleAt(0,!visible)
    mesh.setVisibleAt(0,visible)
  }
}
