import donors from './src/cars/donors.json' with {type:'json'}
import {deliveryArchive} from './tools/juniper-delivery.mjs'
import {fleetSource} from './src/cars/fleetSource.js'
import {playbackFile} from './src/playbackFile.js'
import {showroomArtworkFile} from './src/showroomArtworkFile.js'
import {collectionModels} from './src/cars/collectionModels.js'
import {ids,modelName} from './src/cars/models.js'
import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'
import {createHash} from 'node:crypto'
import {cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, unlinkSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {parseRoute, routeDirectories} from './src/routes.js'

import alignment from './src/revealAlignment.json' with {type:'json'}
import {revealPaths, revealAlignment, hasDetailOverlay, originalArtworkFamily, desktopArtworkFamily, desktopArtworkQuery} from './src/artworkSources.js'

// Inline only the featured vehicles' geometry. Missing URLs must work without the app bundle.
function missingDocument() {
  const html = readFileSync(new URL('./public/404.html',import.meta.url),'utf8')
  const featured = [...html.matchAll(/^ +\['([a-z0-9]+)',/gm)].map(match=>match[1])
  function pairs(family) {
    return Object.fromEntries(featured.map(id=>{
      const {hero,exterior} = revealPaths(id,family)
      const box = revealAlignment(id,family,alignment)
      return [id,{hero,exterior,box,overlay:hasDetailOverlay(id,family)}]
    }))
  }
  const art = {query:desktopArtworkQuery, mobile:pairs(originalArtworkFamily), desktop:pairs(desktopArtworkFamily)}
  return html.replace('/* showroom-data */ null',JSON.stringify(art))
}

// GitHub Pages serves the public 404 document for missing navigations.
// Mirror it locally before Vite can rewrite unknown URLs to the app shell.
function missingPages() {
  function install(server) {
    server.middlewares.use((req, res, next) => {
      if (!['GET','HEAD'].includes(req.method) || !req.headers.accept?.includes('text/html')) return next()
      const path = req.url.split('?')[0]
      if (path === '/404.html') {
        res.setHeader('Content-Type','text/html; charset=utf-8')
        return res.end(missingDocument())
      }
      if (['/', '/index.html', '/plaid', '/plaid/', '/plaid/index.html'].includes(path)
          || parseRoute(path) || path.startsWith('/docs/') || /\.[^/]+$/.test(path) && !path.endsWith('.html')) return next()
      res.writeHead(404, {'Content-Type':'text/html; charset=utf-8', 'Cache-Control':'no-store'})
      res.end(missingDocument())
    })
  }
  return {name:'missing-pages', configureServer:install, configurePreviewServer:install}
}


// Serve the same entry at clean URLs in development. Let Vite handle its
// normal module transforms, HMR and query parameters.
function devRoutes() {
  return {
    name: 'autoschema3d-dev-routes',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        const path = req.url.split('?')[0]
        if (parseRoute(path)) req.url = '/index.html' + req.url.slice(path.length)
        next()
      })
    },
    transformIndexHtml(_html,ctx) {
      if(ctx?.path === '/plaid/index.html')return
      return [{tag:'base', attrs:{href:'/'}, injectTo:'head-prepend'}]
    },
  }
}

// Keep the showroom independent of the renderer. Only a vehicle URL has
// enough information to start loading the studio and the selected model.
export function routeDocument(template, directory, preload) {
  const base = '../'.repeat(directory.split('/').length - 1) || './'
  const route = parseRoute('/' + directory)
  const tags = ['<base href="' + base + '">']
  if (route) {
    const {id} = route
    tags.push(preload.main, preload.viewer, preload[id])
    // The browser can start the current car's large archive while parsing
    // modules. Keep other vehicles, Home and the catalog off this path.
    const panels = (id === 'sonata' || id === 'sonatahybrid') ? 'sonata/body.bin' : id === 'elantra' ? 'elantra/body.bin' : (id === 'mustang' || id === 'sentra') ? id+'/body.bin' : id === 'highlander' ? 'highlander/body.bin' : id === 'gr86' ? 'gr86/2022.bin' : id === 'corolla' ? 'corolla/body.bin' : id === 'accord' ? 'accord/body.bin' : id === 'taycanct' ? 'taycanct/body.bin' : id === 'crv' ? 'crv/body.bin' : id === 'x6' ? 'x6/body.bin' : id === 'm3' ? 'm3/modified.glb' : id === 'rav4' ? 'rav4/hybrid-v2.dat' : id === 'modelx' ? 'modelx/geometry.dat'
      : id === 'juniper' ? 'juniper/juniper-v3.dat'
      : Object.hasOwn(donors,fleetSource(id)) ? fleetSource(id)+'/body.bin' : null
    if (panels) tags.push('<link rel="preload" as="fetch" crossorigin href="./' + panels + '">')
    // Link previews request static HTML without running React.
    const vehicle = modelName(id)
    const names = {en:'English',cmn:'Mandarin',zh:'Cantonese',hi:'Hindi','bn-BD':'Bengali'}
    const mode = route.knoll ? 'Knolling View' : route.film ? 'Animation' : '360° Showroom'
    const title = [vehicle, mode, names[route.lang]].filter(Boolean).join(' · ') + ' | AutoSchema3D'
    template = template.replace('<title>AutoSchema3D</title>', '<title>' + title + '</title>')
  }
  return template.replace('<head>', '<head>\n  ' + tags.filter(Boolean).join('\n  '))
}

// Follow static imports only. In particular, the bootstrap's dynamic
// imports must not cause a first visit to download every vehicle.
export function offlineChunks(bundle) {
  const chunks = Object.values(bundle).filter(item => item.type === 'chunk')
  const code = Object.keys(bundle).filter(path => /\.(html|js|css)$/.test(path))
  const presets = Object.values(bundle).filter(item => item.type === 'asset' &&
    item.originalFileNames?.some(path => path.startsWith('src/turntable/'))).map(item => item.fileName)
  const shell = new Set(['index.html'])
  function include(target, path) {
    if (target.has(path) || shell.has(path) || !bundle[path]) return
    target.add(path)
    const chunk = bundle[path]
    for (const file of chunk.imports ?? []) include(target, file)
    for (const file of chunk.viteMetadata?.importedCss ?? []) include(target, file)
  }
  for (const chunk of chunks) {
    if ((chunk.isEntry && chunk.name !== 'plaid') || chunk.name === 'home') include(shell, chunk.fileName)
  }
  // A first visit can open a deep link before the service worker controls
  // the page. Recover its already loaded chunks from the HTTP cache on prime.
  const setup = {}
  const fleet=chunks.find(chunk=>chunk.name==='fleetBody')
  for (const name of ['viewer', ...ids]) {
    const files = new Set()
    for (const chunk of chunks) {
      if (chunk.name === name || chunk.name === name+'-tour' || (name === 'viewer' && chunk.name === 'main')) include(files, chunk.fileName)
    }
    // The shared decoder and variant modules are lazy imports. Only
    // recover the selected car's pieces when a deep link starts the app.
    const donor=fleetSource(name)
    if(fleet&&Object.hasOwn(donors,donor)){
      include(files,fleet.fileName)
      for(const file of fleet.dynamicImports??[]){
        if(bundle[file]?.name?.startsWith(name))include(files,file)
      }
      files.add(donor+'/body.bin')
    }
    if (name==='sonata'||name==='sonatahybrid') files.add('sonata/body.bin')
    if (name==='mustang'||name==='sentra') files.add(name+'/body.bin')
    if (name==='gr86') files.add('gr86/2022.bin')
    if (Object.hasOwn(collectionModels,name)||name==='wrx'||name==='santafe'||name==='accord'||name==='taycanct'||name==='crv'||name==='x6'||name==='highlander'||name==='elantra'||name==='corolla') files.add(name+'/body.bin')
    if(name==='m3'){
      const imported=chunks.find(chunk=>chunk.name==='m3Imported')
      if(imported){include(files,imported.fileName);files.add('m3/modified.glb')}
    }
    if(name==='g700'){
      for(const file of readdirSync('public/g700'))if(/\.(bin|webp)$/.test(file))files.add(name+'/'+file)
    }
    if (name === 'rav4') {
      for (const file of presets) files.add(file)
      for (const file of code) if (file.startsWith('assets/prepareRav4.worker-')) files.add(file)
    }
    setup[name] = [...files].sort()
  }
  return {shell:[...shell], files:code.filter(path => !shell.has(path)).concat(presets), setup}
}

function offlineAssets() {
  return {
    name: 'autoschema3d-offline-assets',
    apply: 'build',
    writeBundle({dir}, bundle) {
      writeFileSync(join(dir,'404.html'),missingDocument())
      // Only replace the production copies. Keep the full import for
      // development, and version both files together for returning visitors.
      const source=join(dir,'juniper/juniper-v2')
      const delivery=join(dir,'juniper/juniper-v3')
      const {data,bytes}=deliveryArchive(JSON.parse(readFileSync(source+'.json')),readFileSync(source+'.dat'))
      writeFileSync(delivery+'.json',JSON.stringify(data))
      writeFileSync(delivery+'.dat',bytes)
      unlinkSync(source+'.dat')
      unlinkSync(source+'.json')
      const preload = {}
      for (const chunk of Object.values(bundle)) {
        if (chunk.type !== 'chunk') continue
        // Keep only the selected model and its captions in deep-link hints.
        const entry=chunk.name.replace(/-tour$/,'')
        if (['main','viewer',...ids].includes(entry)) {
          preload[entry] = (preload[entry] || '') + '<link rel="modulepreload" crossorigin href="./' + chunk.fileName + '">'
        }
      }
      const template = readFileSync(join(dir, 'index.html'), 'utf8')
      for (const directory of ['', ...routeDirectories]) {
        const folder = join(dir, directory)
        mkdirSync(folder, {recursive:true})
        writeFileSync(join(folder, 'index.html'), routeDocument(template, directory, preload))
      }

      // Publish the reviewed studies separately from the offline app shell.
      // Gallery downloads are opt-in and do not compete with vehicle loading.
      for(const id of ids){
        const input=join('docs','vehicles',id)
        if(!existsSync(input+'.html'))continue
        const out=join(dir,'docs','vehicles')
        mkdirSync(out,{recursive:true})
        cpSync(input+'.html',join(out,id+'.html'))
        if(existsSync(input))cpSync(input,join(out,id),{recursive:true})
      }

      // Include copied public files and route metadata so changes to model
      // assets, audio or the list of links also install a new worker.
      const worker = readFileSync(new URL('./tools/cache-worker.js', import.meta.url), 'utf8')
      const logos = readdirSync(join(dir, 'makes')).filter(name => name.endsWith('.svg')).map(name => 'makes/' + name)
      const chunks = offlineChunks(bundle)
      const shell = chunks.shell
        .concat(logos, 'fonts/dm-sans.woff2', 'mark.svg','favicon.ico','apple-touch-icon.png').sort()
      // The traffic pack is loaded by URL during the Tesla camera chapter.
      const files = chunks.files.concat(Object.keys(bundle).filter(path=>path.endsWith('.mp3')||/^assets\/tesla-traffic-.*\.bin$/.test(path)))
      for (const folder of [...ids,'thumbs','media','showroom/hero','showroom/exterior','showroom/strip']) {
        if (!existsSync(join(dir, folder))) continue
        for (const entry of readdirSync(join(dir, folder), {withFileTypes:true})) {
          if (!entry.isFile() || entry.name === 'index.html') continue
          if ((folder === 'showroom/exterior' || folder === 'showroom/strip') && !/\.webp$/i.test(entry.name)) continue
          if (folder === 'showroom/hero' && !/\.(webp|webm|mp4)$/i.test(entry.name)) continue
          files.push(folder + '/' + entry.name)
        }
      }
      const metadata = {shell, files:files.sort().map(file=>showroomArtworkFile(playbackFile(file))), setup:chunks.setup, routes:routeDirectories, preload}
      const hash = createHash('sha256').update(worker).update(JSON.stringify(metadata))
      for (const path of [...shell, ...files]) hash.update(path).update(readFileSync(join(dir,path)))
      const version = hash.digest('hex').slice(0,20)
      const header = 'const build = ' + JSON.stringify({version, ...metadata}) + '\n'
      writeFileSync(join(dir,'sw.js'), header + worker)
    },
  }
}

// A proxy or service worker can omit Content-Length. These are sizes of
// the packed files before any extra HTTP content encoding.
export default defineConfig({ cacheDir: '.cache/vite', base: './',
  define: {
    __PANEL_SIZES__: JSON.stringify({
      rav4:statSync(new URL('./public/rav4/hybrid-v2.dat',import.meta.url)).size,
      modelx:statSync(new URL('./public/modelx/geometry.dat',import.meta.url)).size,
    }),
  },
  build:{rollupOptions:{input:{index:'index.html',plaid:'plaid/index.html'}}},
  plugins: [react(),devRoutes(),missingPages(),offlineAssets()] })
