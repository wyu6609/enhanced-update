import {ids,models} from '../src/cars/models.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {engineLink, knollPath, parseRoute, routeDirectories, routePath} from '../src/routes.js'
import config, {offlineChunks, routeDocument} from '../vite.config.js'

const languages = ['en','cmn','zh','hi','bn-BD']
const project = '/AutoSchema3D/'

test('vehicle and narrated links round-trip at the domain root and inside Pages', () => {
  assert.equal(routeDirectories.length, ids.length * 9)
  assert.equal(new Set(routeDirectories).size, ids.length * 9)
  for (const id of ids) {
    assert.equal(routePath(id,false,'hi'),id+'/exploded/')
    assert.equal(routePath(id,true),id+'/animation/')
    for (const base of ['/',project]) {
      const flat=knollPath(id)
      assert.equal(flat,id+'/knolling/')
      for(const suffix of [flat,flat.slice(0,-1),flat+'index.html',id+'/knolling/']){
        assert.deepEqual(parseRoute(base+suffix,base),{id,film:false,knoll:true,lang:null})
      }
      assert.equal(parseRoute(base+flat+'en/',base),null)
      assert.match(routeDocument('<head><title>AutoSchema3D</title></head>',flat,{}),/Knolling View/)
      const explorer = {id,film:false,lang:null}
      assert.deepEqual(parseRoute(base+id+'/',base),explorer)
      assert.deepEqual(parseRoute(base+id+'/exploded/',base),explorer)
      assert.deepEqual(parseRoute(base+id+'/animation/',base),{id,film:true,lang:null})
      for (const lang of languages) {
        const path = routePath(id,true,lang)
        assert.equal(path,id+'/animation/'+lang+'/')
        for (const suffix of [path,path.slice(0,-1),path+'index.html']) {
          assert.deepEqual(parseRoute(base+suffix,base),{id,film:true,lang})
        }
      }
    }
  }
  assert.deepEqual(parseRoute('/AutoSchema3D/rav4/', '/AutoSchema3D'),{id:'rav4',film:false,lang:null})
})

test('component links use the selected powertrain', () => {
  for(const [id,{part}] of Object.entries(models))assert.ok(engineLink(id,false,'?part='+part))
  assert.equal(engineLink('f150',false,'?debug=1&part=v8'),true)
  assert.equal(engineLink('f150',true,'?part=v8'),false)
  assert.equal(engineLink('rav4',false,'?part=v8'),false)
  assert.equal(engineLink('f150',false,'?part=unknown'),false)
})

test('the landing page and malformed or unrelated URLs are not vehicle routes', () => {
  for (const path of ['', 'index.html','unknown-raptor/','juniperx/','rav4/unknown/','juniper/exploded/en/',
    'rav4/animation/HI/','rav4/animation/bn-bd/','rav4/animation/zh/de/',
    'juniper/animation/%65n/','rav4//','/juniper/','juniper/../rav4/']) {
    assert.equal(parseRoute(project+path,project),null,path)
  }
  assert.equal(parseRoute('/AutoSchema3D-other/rav4/',project),null)
  assert.equal(parseRoute('/rav4/',project),null)
  assert.throws(()=>routePath('unknown',false),RangeError)
  assert.throws(()=>routePath('rav4',true,'xx'),RangeError)
})

test('all static entries resolve project assets, only vehicle pages preload the viewer', () => {
  const html = '<html><head><script src="./assets/index.js"></script></head></html>'
  const preload = Object.fromEntries([...ids,'main','viewer'].map(id=>[id,'<link rel="modulepreload" href="./'+id+'.js">']))
  for (const directory of ['',...routeDirectories]) {
    const page = routeDocument(html,directory,preload)
    const base = page.match(/<base href="([^"]+)">/)[1]
    assert.ok(page.indexOf('<base') < page.indexOf('<script'))
    assert.equal(page.includes(preload.main),!!directory)
    assert.equal(page.includes(preload.viewer),!!directory)
    for(const id of ids)assert.equal(page.includes(preload[id]),directory.startsWith(id+'/'))
    for (const path of [project,'/']) {
      const root = new URL(path,'https://example.org')
      const entry = new URL(directory,root)
      assert.equal(new URL(base,entry).href,root.href)
      assert.equal(new URL(base,new URL('index.html',entry)).href,root.href)
    }
  }
})

test('only static showroom dependencies install on the landing page', () => {
  const chunk = (name,imports=[],css=[]) => ({
    type:'chunk',name,fileName:name+'.js',imports,
    viteMetadata:{importedCss:new Set(css)},
  })
  const bundle = Object.fromEntries([
    {...chunk('bootstrap'),isEntry:true,dynamicImports:['home.js','main.js']},
    chunk('home',['shared.js'],['home.css']),chunk('shared'),
    chunk('main',['shared.js'],['viewer.css']),chunk('viewer',['three.js']),chunk('three'),
    chunk('rav4',['three.js']),chunk('grcorolla',['mechanical.js']),chunk('mechanical',['three.js']),
    chunk('grcorolla-tour'),chunk('brz-tour'),
  ].map(item=>[item.fileName,item]))
  for(const file of ['index.html','home.css','viewer.css','assets/prepareRav4.worker-hash.js'])bundle[file]={type:'asset'}
  const {shell,files,setup}=offlineChunks(bundle)
  assert.deepEqual(shell.sort(),['bootstrap.js','home.css','home.js','index.html','shared.js'])
  assert.deepEqual(setup.viewer,['main.js','three.js','viewer.css','viewer.js'])
  assert.deepEqual(setup.rav4,['assets/prepareRav4.worker-hash.js','rav4.js','three.js'])
  assert.deepEqual(setup.grcorolla,['grcorolla-tour.js','grcorolla.js','mechanical.js','three.js'])
  assert.deepEqual([...shell,...files].sort(),Object.keys(bundle).sort())
})

test('first visit recovers only the selected imported shell and its own variant modules',()=>{
  const bundle={}
  for(const name of ['home','is500','is350','fleetBody','meshopt','is500Front','is500Badges','is500Rear','zr1Hood','bevel']){
    const fileName=name+'.js'
    bundle[fileName]={type:'chunk',fileName,name}
  }
  bundle['fleetBody.js'].imports=['meshopt.js']
  bundle['fleetBody.js'].dynamicImports=['is500Front.js','is500Rear.js','is500Badges.js','zr1Hood.js']
  bundle['is500Badges.js'].imports=['bevel.js']
  const {shell,setup}=offlineChunks(bundle)
  assert.deepEqual(shell.sort(),['home.js','index.html'])
  assert.deepEqual(setup.is350,['fleetBody.js','is350.js','is350/body.bin','meshopt.js'])
  assert.deepEqual(setup.is500,['bevel.js','fleetBody.js','is350/body.bin','is500.js','is500Badges.js','is500Front.js','is500Rear.js','meshopt.js'])
  assert.ok(setup.zr1.includes('zr1Hood.js')&&!setup.zr1.includes('is500Front.js'))
  assert.ok(!setup.viewer.includes('fleetBody.js'))
  assert.deepEqual(setup.sto,['sto/body.bin'])
  assert.deepEqual(setup.wrx,['wrx/body.bin'])
  assert.ok(!setup.viewer.some(file=>file.endsWith('/body.bin')))
})

test('angle previews stay available offline for the RAV4 only',()=>{
  const name='assets/90-abc.webp'
  const {files,setup}=offlineChunks({[name]:{type:'asset',fileName:name,originalFileNames:['src/turntable/90.webp']}})
  assert.ok(files.includes(name))
  assert.ok(setup.rav4.includes(name))
  assert.ok(!setup.juniper.includes(name))
})

test('shared links distinguish vehicles, modes and languages in static previews', () => {
  const html='<head><title>AutoSchema3D</title></head>'
  assert.match(routeDocument(html,'juniper/animation/zh/',{}),/Tesla Model Y Juniper · Animation · Cantonese/)
  assert.match(routeDocument(html,'rav4/animation/cmn/',{}),/Toyota RAV4 Hybrid · Animation · Mandarin/)
  assert.match(routeDocument(html,'rav4/exploded/',{}),/Toyota RAV4 Hybrid · 360° Showroom/)
})

test('the dev server rewrites recognized URLs internally and preserves the query string', () => {
  const plugin = config.plugins.find(p=>p.name==='autoschema3d-dev-routes')
  let handle
  plugin.configureServer({middlewares:{use(handler) {handle=handler}}})
  for (const path of [...routeDirectories,'index.html','src/bootstrap.js','src/home.jsx','src/main.jsx','media/juniper-en.mp3','assets/viewer.js','showroom/cards/k5.webp']) {
    const req = {url:'/'+path+'?x=1'}
    let forwarded = false
    handle(req,{},()=>{forwarded=true})
    assert.ok(forwarded)
    assert.equal(req.url,path.endsWith('/')?'/index.html?x=1':'/'+path+'?x=1')
  }
  assert.equal(plugin.transformIndexHtml()[0].attrs.href,'/')
})
