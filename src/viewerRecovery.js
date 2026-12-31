// Network availability alone is not evidence of a WebGL failure.
export function viewerFailure(error,graphics,online){
  if(graphics||/graphics context|WebGL context/i.test(error?.message))
    return '3D graphics unavailable. Check WebGL or try another browser.'
  if(online===false)return 'You’re offline. Reconnect to load this vehicle.'
  return 'Vehicle files could not be loaded. Try again or choose another vehicle.'
}

// A tab may still reference a hashed vehicle chunk removed by a Pages
// release. A rejected module is cached for this document's lifetime.
// Reload the selected route once, never loop on a broken/offline release.
export function retryModuleLoad(error,host=window){
  if(!/failed to fetch dynamically imported module|importing a module script failed|error loading dynamically imported module|unable to preload CSS/i.test(error?.message))return false
  if(host.navigator.onLine===false)return false
  const key='enhanced-update-module-retry'
  try{
    const now=Date.now()
    if(now-Number(host.sessionStorage.getItem(key))<60000)return false
    host.sessionStorage.setItem(key,String(now))
    host.location.reload()
    return true
  }catch{
    // Private browsing can block storage. Without a guard, offer manual reload.
    return false
  }
}
