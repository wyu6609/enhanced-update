import {showroomArtworkFile} from '../src/showroomArtworkFile.js'
import {ids} from '../src/cars/models.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {hasRegisteredArtwork,hasDetailOverlay,revealPaths,revealAlignment,artworkAlignment,artworkFamily,artworkPaths,desktopArtworkEligible,desktopArtworkFamily,observeArtworkFamily,originalArtworkFamily,requestArtworkPair} from '../src/artworkSources.js'
const manifest={enabled:true,ids}
const desktop={matches:true,userAgent:'Mozilla/5.0 Windows NT',platform:'Win32'}
const tick=()=>new Promise(resolve=>setImmediate(resolve))
function images(){
  const created=[]
  const createImage=()=>{const image={naturalWidth:100,removeAttribute(){this.src=''},decode:()=>Promise.resolve()};created.push(image);return image}
  return {created,createImage}
}
test('desktop eligibility excludes phones, tablets and coarse/touch layouts irrespective of DPR or width',()=>{
  assert.equal(desktopArtworkEligible(desktop),true)
  for(const override of [{matches:false},{mobile:true},{userAgent:'Android desktop mode'},{userAgent:'iPhone'},{userAgent:'iPad'},{platform:'MacIntel',maxTouchPoints:5}])assert.equal(desktopArtworkEligible({...desktop,...override}),false)
  assert.equal(desktopArtworkEligible({...desktop,maxTouchPoints:10}),true,'Touch-capable Windows desktop still needs primary fine-pointer media match')
})
test('disabled or incomplete manifest never exposes desktop asset URLs',()=>{
  const disabled={enabled:false,ids:[]}
  const scope={matchMedia:()=>({matches:true}),navigator:{userAgent:desktop.userAgent}}
  assert.equal(artworkFamily(scope,disabled),originalArtworkFamily)
  assert.equal(artworkFamily(scope,{enabled:true,ids:['supra']}),originalArtworkFamily)
  assert.equal(artworkFamily(scope,manifest),desktopArtworkFamily)
  assert.equal(artworkPaths('supra',desktopArtworkFamily,disabled).hero,'./showroom/hero/supra.webp')
  assert.equal(artworkPaths('supra',desktopArtworkFamily,manifest).hero,'./showroom/desktop-high-res/hero/supra.webp')
  assert.equal(artworkPaths('supra',originalArtworkFamily,manifest).strip,'./showroom/strip/supra.webp')
})
test('family watcher fires only on eligibility changes and removes its media listener',()=>{
  let listener,removed=0;const media={matches:true,addEventListener(_,fn){listener=fn},removeEventListener(_,fn){assert.equal(fn,listener);removed++}}
  const calls=[],scope={navigator:{userAgent:desktop.userAgent},matchMedia:()=>media}
  const stop=observeArtworkFamily(value=>calls.push(value),scope,manifest)
  listener();assert.deepEqual(calls,[])
  media.matches=false;listener();listener();assert.deepEqual(calls,[originalArtworkFamily])
  media.matches=true;listener();assert.deepEqual(calls,[originalArtworkFamily,desktopArtworkFamily])
  stop();assert.equal(removed,1)
})
test('a pair is not exposed before both full images finish decoding',async()=>{
  const {created,createImage}=images();const request=requestArtworkPair('supra',{family:desktopArtworkFamily,manifest,createImage})
  request.setPriority('high');assert.ok(created.every(image=>image.fetchPriority==='high'))
  let completed=false;request.promise.then(()=>completed=true)
  let finish;created[1].decode=()=>new Promise(resolve=>finish=resolve)
  created[0].onload();created[1].onload();await tick();assert.equal(completed,false)
  finish();const pair=await request.promise;assert.equal(pair.hero,created[0]);assert.equal(pair.exterior,created[1]);assert.equal(pair.family,desktopArtworkFamily)
})
test('one failed enhanced half immediately retries BOTH original halves, never mixed families',async()=>{
  const {created,createImage}=images();const request=requestArtworkPair('supra',{family:desktopArtworkFamily,manifest,createImage})
  created[0].onerror();await tick()
  assert.equal(created.length,4);assert.equal(created[1].src,'','unfinished enhanced partner cancelled')
  assert.equal(created[2].src,'./showroom/hero/supra.webp');assert.equal(created[3].src,'./showroom/exterior/supra.webp')
  created[2].onload();created[3].onload();const pair=await request.promise
  assert.equal(pair.family,originalArtworkFamily);assert.equal(pair.hero,created[2]);assert.equal(pair.exterior,created[3])
})
test('cancelling a detached window stops both requests without starting fallback',async()=>{
  const {created,createImage}=images();const request=requestArtworkPair('supra',{family:desktopArtworkFamily,manifest,createImage})
  request.cancel();await assert.rejects(request.promise,/cancelled/);await tick();assert.equal(created.length,2);assert.ok(created.every(image=>image.src===''))
})

test('desktop per-view fidelity fallbacks keep exact originals and strip follows exterior',()=>{
  const heroFallback={...manifest,originalViews:{supra:['hero']}}
  const hero=artworkPaths('supra',desktopArtworkFamily,heroFallback)
  assert.equal(hero.family,desktopArtworkFamily)
  assert.equal(hero.hero,'./showroom/hero/supra.webp')
  assert.equal(hero.exterior,'./showroom/desktop-high-res/exterior/supra.webp')
  const exteriorFallback={...manifest,originalViews:{supra:['exterior']}}
  const exterior=artworkPaths('supra',desktopArtworkFamily,exteriorFallback)
  assert.equal(exterior.hero,'./showroom/desktop-high-res/hero/supra.webp')
  assert.equal(exterior.exterior,'./showroom/exterior/supra.webp')
  assert.equal(exterior.strip,'./showroom/strip/supra.webp')
  assert.equal(artworkPaths('supra',originalArtworkFamily,heroFallback).exterior,'./showroom/exterior/supra.webp')
})
test('desktop alignment overrides never affect mobile or whole-pair original fallback',()=>{
  const original={supra:[101,113,1,-6]},configured={...manifest,desktopAlignment:{supra:[99,112,0,-5]}}
  assert.deepEqual(artworkAlignment('supra',desktopArtworkFamily,original,configured),[99,112,0,-5])
  assert.deepEqual(artworkAlignment('supra',originalArtworkFamily,original,configured),original.supra)
  assert.deepEqual(artworkAlignment('missing',desktopArtworkFamily,original,configured),[100,112.5,0,-6.25])
})



test('all desktop pairs exist and mobile retains original URLs and alignment',async()=>{
 const {desktopArtworkManifest:m}=await import('../src/desktopArtworkManifest.js');const fs=await import('node:fs');assert.deepEqual([...m.ids].sort(),[...ids].sort());
 for(const id of m.ids){for(const view of ['hero','exterior','strip']){const mobile=artworkPaths(id,originalArtworkFamily)[view];assert.equal(mobile,showroomArtworkFile('./showroom/'+view+'/'+id+'.webp'));assert.ok(fs.existsSync('public/'+mobile.slice(2).split('?')[0]));assert.ok(fs.existsSync('public/showroom/desktop-high-res/'+view+'/'+id+'.webp'));const desktop=revealPaths(id,desktopArtworkFamily)[view];assert.ok(fs.existsSync('public/'+desktop.slice(2).split('?')[0]),desktop)}
 assert.equal(hasDetailOverlay(id,originalArtworkFamily),false);assert.deepEqual(revealPaths(id,originalArtworkFamily),artworkPaths(id,originalArtworkFamily));assert.deepEqual(artworkAlignment(id,originalArtworkFamily,{[id]:[101,112,0,-5]}),['taycanct','bronco2','r34','r35'].includes(id)?[100,100,0,0]:[101,112,0,-5])}
})

test('Taycan mobile and desktop use the matching native pair with a shared fresh cache identity',()=>{
  for(const family of [originalArtworkFamily,desktopArtworkFamily]){
    const paths=revealPaths('taycanct',family)
    const base='./showroom/'+(family===desktopArtworkFamily?'desktop-high-res/':'')
    for(const view of ['hero','exterior','strip']){
      const expected=base+view+'/taycanct.webp?v=three-quarter-pair-3'
      assert.equal(paths[view],expected)
      assert.equal(showroomArtworkFile(expected.split('?')[0].slice(2)),expected.slice(2))
    }
    assert.deepEqual(revealAlignment('taycanct',family,{taycanct:[100,112.5,0,-6.25]}),[100,100,0,0])
  }
  assert.equal(hasRegisteredArtwork('taycanct'),true)
  assert.equal(showroomArtworkFile('./showroom/strip/rav4.webp'),'./showroom/strip/rav4.webp')
})

test('GT-R artwork keeps both layers on one native canvas in each family',()=>{
  for(const id of ['r34','r35'])for(const family of [originalArtworkFamily,desktopArtworkFamily]){
    const paths=revealPaths(id,family)
    assert.equal(hasRegisteredArtwork(id),true)
    assert.deepEqual(revealAlignment(id,family,{[id]:[101,112,0,-5]}),[100,100,0,0])
    const revision=id==='r34'?'bayside-v1':'lbworks-v1'
    for(const view of ['hero','exterior','strip'])assert.ok(paths[view].endsWith('/'+id+'.webp?v='+revision))
  }
})
