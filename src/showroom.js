import {specs} from './specs/index.js'
import {alphabeticalIds,modelName,models} from './cars/models.js'

export const featured=alphabeticalIds.map(id=>({id}))
export const defaultFeaturedId='modelx'

// Keep four real neighbors on each side of the first visit's nine-wide
// strip. Rotate at a make boundary without changing the directory order.
const makeOf=({id})=>models[id]?.make??modelName(id).split(' ')[0]
const initial=featured.findIndex(car=>car.id===defaultFeaturedId)
const firstMake=makeOf(featured.at(initial-4))
const start=featured.findIndex(car=>makeOf(car)===firstMake)
export const slides=[...featured.slice(start),...featured.slice(0,start)]

export function resolveFeaturedIndex(id=defaultFeaturedId){
  const saved=slides.findIndex(car=>car.id===id)
  return saved>=0?saved:slides.findIndex(car=>car.id===defaultFeaturedId)
}

// Keep combining marks in Indic scripts. Fold Latin accents and punctuation
// so Huracán, F-150 and RS 3 match their unaccented / compact spellings.
const normalize=text=>text.normalize('NFKD').toLowerCase()
  .replace(/[\u0300-\u036f]/g,'').replace(/[^\p{L}\p{M}\p{N}]/gu,'')
const aliases={
  Audi:'奥迪 奧迪 ऑडी অডি',BMW:'宝马 寶馬 बीएमडब्ल्यू বিএমডব্লিউ',
  Bugatti:'布加迪 बुगाटी বুগাটি',BYD:'比亚迪 比亞迪 बीवाईडी বিওয়াইডি',
  Chevrolet:'chevy 雪佛兰 雪佛蘭 शेवरले শেভ্রোলেট',Dodge:'道奇 डॉज ডজ',
  Ford:'福特 फोर्ड ফোর্ড',Honda:'本田 होंडा হোন্ডা',
  Hyundai:'现代 現代 हुंडई হুন্ডাই',Kia:'起亚 起亞 किआ কিয়া',
  Lamborghini:'兰博基尼 蘭博基尼 लैम्बोर्गिनी ল্যাম্বরগিনি',
  Lexus:'雷克萨斯 雷克薩斯 लेक्सस লেক্সাস',Mazda:'马自达 馬自達 माज़दा মাজদা',
  'Mercedes-Benz':'mercedes benz 奔驰 賓士 平治 मर्सिडीज মার্সিডিজ',
  Nissan:'日产 日產 निसान নিসান',Porsche:'保时捷 保時捷 पोर्श पोর্শে',
  Subaru:'斯巴鲁 斯巴魯 सुबारू সুবারু',Tesla:'特斯拉 टेस्ला টেসলা',
  Toyota:'丰田 豐田 टोयोटा টয়োটা',
}
const makes=new Map()
for(const name of new Set(featured.map(makeOf))){
  for(const alias of [name,...(aliases[name]?.split(' ')??[])])makes.set(normalize(alias),name)
}
export const searchMake=query=>makes.get(normalize(query))||''

const categories={
  electric:['ev'],ev:['ev'],hybrid:['hybrid','mild','phev'],gasoline:['gas'],
  pickup:['pickup'],truck:['pickup'],suv:['suv','coupeSuv'],coupe:['coupe','coupeSuv'],
  sedan:['sedan'],roadster:['roadster'],wagon:['wagon'],hatchback:['hatchback'],
  minivan:['minivan'],fastback:['fastback'],sportback:['fastback'],diesel:['diesel'],phev:['phev'],
}

export function filterCars(cars,query,make){
  const selected=alphabeticalIds.map(id=>cars[id]).filter(car=>car&&(!make||car.make===make))
  if(!query.trim())return selected
  const tokens=query.trim().split(/\s+/).map(normalize).filter(Boolean)
  if(!tokens.length)return []
  const words=[],facets=[]
  let brand=searchMake(query)
  for(const token of tokens){
    if(makes.has(token)){brand=makes.get(token);continue}
    // A translated make can be joined directly to a trim, as in 宝马3.
    const prefix=token.match(/^([^\x00-\x7f]+)([a-z0-9].*)$/u)
    if(prefix&&makes.has(prefix[1])){
      brand=makes.get(prefix[1])
      words.push(prefix[2])
    }else if(Object.hasOwn(categories,token))facets.push(categories[token])
    else words.push(token)
  }
  const model=words.join('')
  const ranked=[]
  for(const car of selected){
    if(brand&&car.make!==brand)continue
    const {fuel,body}=specs[car.id]
    if(!facets.every(types=>types.includes(fuel)||types.includes(body)))continue
    if(!model){ranked.push({car,score:0});continue}
    const makeName=normalize(car.make)
    const names=[car.name,car.title||models[car.id]?.title||''].map(normalize)
    if(brand&&/^\d$/.test(model)&&!normalize(car.name).includes(model))continue
    const fields=[...names,car.id,makeName,normalize(car.spec),normalize(car.aliases||'')]
    const exact=names.some(name=>name===model||name===makeName+model)
    const prefix=names.some(name=>name.startsWith(model)||name.startsWith(makeName+model))
    const compact=fields.some(field=>field.includes(model))
    if(!compact&&!words.every(word=>fields.some(field=>field.includes(word))))continue
    // A suffix such as the S in Model S must belong to the model name.
    if(!compact&&words.at(-1).length===1&&words.length>1)continue
    ranked.push({car,score:exact?0:prefix?1:compact?2:3})
  }
  return ranked.sort((a,b)=>a.score-b.score).map(hit=>hit.car)
}

export function summary(car){
  const [year,trim]=car.spec.split('·').map(s=>s.trim())
  if(car.id==='f90')return year+' · F90 Competition'
  if(car.id==='m3')return year+' · Competition'
  if(car.id==='juniper')return year+' · Premium AWD'
  return year+' · '+trim
}
