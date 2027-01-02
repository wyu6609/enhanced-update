import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
import {ids,models} from '../src/cars/models.js'
import {collectionModels} from '../src/cars/collectionModels.js'
import {filmDownload} from '../src/filmDownloads.js'
import {vehicles} from '../src/directory/vehicles.js'
import {languages} from '../src/languageOptions.js'

test('film exports pair every narration with complete timed scripts before rendering',async t=>{
  const vite=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}})
  t.after(()=>vite.close())
  const {filmTracks,soundtrack}=await vite.ssrLoadModule('/src/languages.js')
  const {cars}=await vite.ssrLoadModule('/src/catalog.js')
  const outros=JSON.parse(readFileSync('src/animation/teslaOutro.json','utf8'))
  const reads=JSON.parse(readFileSync('src/animation/narration.json','utf8'))
  for(const id of ids){
    const tracks=await filmTracks(id)
    assert.deepEqual(Object.keys(tracks),Object.keys(languages),id)
    const script=models[id]?.systems && JSON.parse(readFileSync('src/cars/'+id+'-tour.json','utf8'))
    for(const [lang,{source,chapters,captions}] of Object.entries(tracks)){
      const label=id+' '+lang
      assert.equal(source,'./media/'+id+'-'+lang+'.mp3',label)
      assert.equal(chapters[0][0],0,label)
      assert.ok(captions.length>0,label)
      if(cars[id].make==='Tesla'){
        const start=id==='juniper'?180:120
        assert.equal(cars[id].duration,start+15,label)
        assert.equal(chapters.at(-1)[0],start,label)
        // The short tours keep their 300 ms fade after the FSD cue.
        assert.ok(Math.abs(captions.at(-3).end-(id==='juniper'?180:119.7))<1e-6,label)
        assert.deepEqual(captions.slice(-2),outros[id][lang].map((text,j)=>({
          text,start:start+j*7.5,end:start+(j+1)*7.5,
        })),label)
        const rail=soundtrack(id,lang)
        assert.deepEqual(rail.chapters.at(-1),chapters.at(-1),label)
        assert.notEqual(rail.title(start-.01),rail.title(start),label)
        assert.equal(rail.title(start+15),chapters.at(-1)[1],label)
        if(id!=='juniper')assert.equal(rail.captions.length,0,label)
        if(lang==='en')assert.equal(rail.title(start),'Annual savings',label)
        else assert.notEqual(rail.title(start),'Annual savings',label)
      }
      if(id==='juniper'){
        assert.equal(chapters.length,15,label)
        assert.equal(captions.length,32,label)
        assert.deepEqual(chapters.slice(8,14).map(([start])=>start),captions.slice(24,30).map(c=>c.start),label)
        if(lang==='en')assert.deepEqual(chapters.slice(8,14).map(([,title])=>title),[
          'Camera coverage','Onboard AI computer','Driver attention','Steering & braking','FSD (Supervised)','Electric cycle',
        ])
      }
      if(script){
        const extended=['cybertruck','model3','models','modelx'].includes(id)
        assert.equal(chapters.length,extended?15:9,label)
        assert.equal(captions.length,extended?25:18,label)
        const breaks=reads.breaks[id]?.[lang]
        if(breaks){
          assert.equal(breaks.length,9)
          breaks.forEach((at,i)=>{
            assert.ok(at>10*i+2&&at<10*i+8,label)
            assert.equal(captions[i*2].end,at,label)
            assert.equal(captions[i*2+1].start,at,label)
          })
        }
        if(extended){
          const reference=(await filmTracks('juniper'))[lang]
          assert.deepEqual(chapters.slice(9,14),reference.chapters.slice(8,13).map(([at,title])=>[at-54,title]))
          if(breaks)assert.equal(reads.coverage[lang].length,5)
          assert.deepEqual(captions.slice(18,23),reference.captions.slice(24,29).map(({start,end,text},i)=>({
            start:start-54,end:end-54,text:breaks?reads.coverage[lang][i]:text
          })))
        }
        assert.deepEqual(chapters.slice(0,9),script[lang].map(([name],i)=>[10*i,name]),label)
        assert.deepEqual(captions.slice(0,18).map(c=>c.text),script[lang].flatMap(row=>row.slice(1)),label)
      }
      let previous=0
      for(const {start,end,text} of captions){
        assert.ok(text.trim()&&start>=previous&&end>start&&end<=cars[id].duration,label+' at '+start)
        previous=end
      }
    }
  }
})

test('prebuilt films link to a localized asset and retired cuts are never linked',()=>{
  for(const id of ids){
    for(const lang of Object.keys(languages)){
      const url=filmDownload(id,lang)
      if(vehicles[id]||collectionModels[id]||['r34','r35','taycanct','elantran','camry2020','fk8','captiva','gt3rs','civictyper','bz4x','k5','u9','seal','ls500h','nx350h','gx550','m2','rs7r','zr1','raptor','everest','sienna','4runner','g700','amggt3','gryaris','grcorolla'].includes(id)||id==='supra'||id==='x6'||id==='camryhybrid'||id==='juniper'||models[id]?.make==='Tesla')assert.equal(url,undefined,id)
      else{
        const release=id==='rav4'?'films-rav4-v8':'films-tours-v10'
        assert.equal(url,'https://github.com/wyu6609/AutoSchema3D/releases/download/'+release+'/AutoSchema3D-'+id+'-'+lang+'.mp4')
      }
    }
  }
  assert.equal(filmDownload('unpublished','en'),undefined)
})
