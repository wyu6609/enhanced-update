import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readdirSync,readFileSync} from 'node:fs'
import {modelCredits} from '../src/modelCredits.js'

test('About and README reference the same source assets, authors and notices',()=>{
  const readme=readFileSync(new URL('../README.md',import.meta.url),'utf8')
  assert.equal(new Set(modelCredits.map(m=>m.source)).size,modelCredits.length)
  for(const {id,title,author,source,terms,notice,via} of modelCredits){
    const row=readme.split('\n').find(line=>line.includes('['+title+']('+source+')'))
    assert.ok(row?.includes(author)&&row.includes('['+terms+'](public/'+notice+')'),id)
    if(via)assert.ok(row.includes(via),id)
    const attribution=readFileSync(new URL('../public/'+notice,import.meta.url),'utf8')
    assert.ok(attribution.includes(author)&&attribution.includes(source.split('-').pop()),id)
  }
})

test('each public Sketchfab model attribution is included in the About menu',()=>{
  const publicRoot=new URL('../public/',import.meta.url)
  const credited=new Set(modelCredits.map(m=>m.source.split('-').pop().toLowerCase()))
  for(const dir of readdirSync(publicRoot,{withFileTypes:true})){
    if(!dir.isDirectory())continue
    for(const file of ['CREDITS.txt','CREDITS.md']){
      const path=new URL(dir.name+'/'+file,publicRoot)
      if(!existsSync(path))continue
      const notice=readFileSync(path,'utf8')
      // Only documented third-party model sources belong in this registry.
      // Local source files without an original Sketchfab URL are not attributed by guesswork.
      for(const match of notice.matchAll(/https:\/\/sketchfab\.com\/3d-models\/[a-z0-9-]+-([a-f0-9]{32})\b/gi)){
        assert.ok(credited.has(match[1].toLowerCase()),dir.name+'/'+file+': '+match[0])
      }
    }
  }
})
