import {showroomArtworkFile} from '../src/showroomArtworkFile.js'
import {vehiclePreview} from '../src/vehiclePreview.js'
import atlas from '../src/showroomAtlas.json' with {type:'json'}
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
import {defaultFeaturedId,featured,filterCars,searchMake,resolveFeaturedIndex,slides,summary} from '../src/showroom.js'
import {routePath,parseRoute} from '../src/routes.js'
import {languages} from '../src/languageOptions.js'

function checkImage(folder,id){
  const file=new URL('../public/showroom/'+folder+'/'+id+'.webp',import.meta.url)
  assert.equal(readFileSync(file).toString('ascii',8,12),'WEBP',file.pathname)
}

test('first showroom visit features the Tesla Model X Plaid and returning visitors resume their last selection',()=>{
  assert.equal(defaultFeaturedId,'modelx')
  const index=resolveFeaturedIndex()
  assert.equal(slides[index].id,'modelx')
  assert.ok(index>=4&&index<slides.length-4,'Fill both sides of the nine-car strip')
  assert.equal(slides[resolveFeaturedIndex('juniper')].id,'juniper')
  assert.equal(slides[resolveFeaturedIndex('m3')].id,'m3')
  assert.equal(slides[resolveFeaturedIndex('cybertruck')].id,'cybertruck')
  assert.equal(slides[resolveFeaturedIndex('missing-vehicle')].id,'modelx')
})

test('the fast swipe sheet pairs a cutaway and exterior for every vehicle',()=>{
  const path=new URL('../public/showroom/'+atlas.file,import.meta.url)
  const data=readFileSync(path)
  assert.equal(data.toString('ascii',8,12),'WEBP')
  assert.ok(data.length<200*1024,'Keep the combined previews under 200 KiB')
  assert.deepEqual(atlas.ids,slides.map(s=>s.id).sort(),'Run node tools/showroom-atlas.mjs after updating the fleet')
  assert.equal(atlas.rows,Math.ceil(2*slides.length/atlas.columns))
})

test('strip and vehicle picker use small exteriors with a full exterior fallback',()=>{
  for(const {id} of featured){
    checkImage('strip',id)
    const preview=vehiclePreview(id)
    assert.equal(preview.src,showroomArtworkFile('./showroom/strip/'+id+'.webp'))
    const img={src:preview.src,style:{}}
    preview.onError({currentTarget:img})
    assert.equal(img.src,vehiclePreview(id,true).src)
    preview.onError({currentTarget:img})
    assert.equal(img.style.visibility,'hidden')
  }
})

test('showroom covers each vehicle and keeps destinations relative to the deployment base',async t=>{
  const vite=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}})
  t.after(()=>vite.close())
  const {cars,manufacturers,vehiclesForMake}=await vite.ssrLoadModule('/src/catalog.js')
  const items=filterCars(cars,'','')
  assert.deepEqual(items,vehiclesForMake(''))
  assert.deepEqual(featured.map(s=>s.id),items.map(c=>c.id))
  assert.deepEqual(featured.map(s=>s.id).sort(),Object.keys(cars).sort())
  for(const {id} of featured){
    checkImage('hero',id+'-small')
    assert.ok(cars[id])
    checkImage('hero',id)
  }
  for(const car of items){
    const {id}=car
    checkImage('exterior',id)
    assert.equal(vehiclePreview(id,true).src,showroomArtworkFile('./showroom/exterior/'+id+'.webp'))
    assert.match(summary(car),/^\d{4} · .+/)
    assert.doesNotMatch(summary(car),/undefined/)
    assert.ok(Number.isFinite(car.duration) && car.duration>0)
    const base='/AutoSchema3D/'
    assert.deepEqual(parseRoute(base+routePath(id,false),base),{id,film:false,lang:null})
    for(const lang of Object.keys(languages))
      assert.deepEqual(parseRoute(base+routePath(id,true,lang),base),{id,film:true,lang})
  }
  for(const make of manufacturers)
    assert.deepEqual(filterCars(cars,'',make),vehiclesForMake(make))
  // The exact Raptor model precedes the longer Raptor R trim.
  assert.deepEqual(filterCars(cars,' F150 raptor ','Ford'),[cars.raptor,cars.f150])
  for(const [query,id] of Object.entries({
    'Elantra N':'elantran',ElantraN:'elantran','Tesla Model S':'models',
    'Chevy Corvette':'zr1','RS 3':'rs3',RS3:'rs3',Juniper:'juniper',
  }))assert.equal(filterCars(cars,query)[0]?.id,id,query)
  assert.deepEqual(filterCars(cars,'EV'),filterCars(cars,'Electric'))
  assert.deepEqual(filterCars(cars,'EV').map(c=>c.id).sort(),
    items.filter(c=>c.electric||c.id==='juniper').map(c=>c.id).sort())
  assert.deepEqual(filterCars(cars,'Tesla EV'),vehiclesForMake('Tesla'))
  assert.ok(filterCars(cars,'Toyota SUV').includes(cars.rav4))
  for(const [query,make] of Object.entries({丰田:'Toyota',特斯拉:'Tesla',টেসলা:'Tesla',टोयोटा:'Toyota'})){
    assert.equal(searchMake(query),make)
    assert.deepEqual(filterCars(cars,query),vehiclesForMake(make))
  }
  assert.ok(filterCars(cars,'宝马3').includes(cars.m3))
  assert.ok(filterCars(cars,'宝马3').every(c=>c.make==='BMW'))
  assert.deepEqual(filterCars(cars,'未知3'),[])
  assert.deepEqual(filterCars(cars,'model Y 2026',''),[cars.juniper])
  assert.deepEqual(filterCars(cars,'model Y','Honda'),[])
  assert.deepEqual(filterCars(cars,'Mercedes-Benz G700',''),[cars.g700])
  assert.equal(cars.g700.title,'2020 Mercedes-Benz G-Class AMG G 63')
  assert.deepEqual(filterCars(cars,'AMG G63',''),[cars.g700])
  assert.deepEqual(filterCars(cars,'G-Class','Mercedes-Benz'),[cars.g700])
  assert.deepEqual(filterCars(cars,'Huracan STO','Lamborghini'),[cars.sto])
  assert.deepEqual(filterCars(cars,'Huracán',''),[cars.sto])
  assert.deepEqual(filterCars(cars,'Ioniq 5 N','Hyundai'),[cars.ioniq5n])
  assert.deepEqual(filterCars(cars,'GT3','Mercedes-Benz'),[cars.amggt3])
  assert.deepEqual(filterCars(cars,'GR-FOUR','Toyota'),[cars.grcorolla,cars.gryaris])
})
