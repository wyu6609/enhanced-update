import donors from './cars/donors.json' with {type:'json'}
import {models} from './cars/models.js'

const exteriorCredits = {
  altima:["2024 Nissan Altima","DogeAvalon2006","2024-nissan-altima-911fb81fe0e9417ba486cbfeb4376f58",null,"Standard"],
  r34:["Nissan GTR R34 Skyline - GT-R Skyline","Pooya_dh","nissan-gtr-r34-skyline-gt-r-skyline-5eed440cfd094c5a8fdc9929eb43ab02",null,"BY"],
  r35:["Nissan GTR R35 Liberty Walk","Jan Esch","nissan-gtr-r35-liberty-walk-6c207e792ecf48039d1ebbb4fb8e51bb",null,"BY"],
  edge:["2019 Ford Edge","Nieve5677","2019-ford-edge-6812586921b3418b816b4e7906a24b0c",null,"BY"],
  mazda3hatch:["2020 Mazda 3 Hatchback","Ddiaz Design","2020-mazda-3-hatchback-a72de3f3c1604409a7e6fc6be9854c9d",null,"BY-NC-SA"],
  bronco2:["2021 Ford Bronco 2-door","Ddiaz Design","2021-ford-bronco-2-door-98b8590146a8447da52a1fefce064f0b",null,"BY-NC-SA"],
  broncosport:["2022 Ford Bronco","tonielpro520","2022-ford-bronco-9eda0b20a8454f7b936ac2a393d82e8f",null,"BY"],
  ...donors,
  accord:['2021 Honda Accord','Ddiaz Design','2021-honda-accord-e742636e46814de5af1568542e7c9bdb',null,'BY-NC-SA'],
  taycanct:['2021 Porsche Taycan Turbo S Cross Turismo','Ddiaz Design','2021-porsche-taycan-turbo-s-cross-turismo-d5f64b488a9d4978b1665139935ed59e',null,'BY-NC-SA'],
  sentra:['2021 Nissan Sentra Sylphy ePower','Ddiaz Design','2021-nissan-sentra-sylphy-epower-92a9cabd5ae94cf1a745748652501307',null,'BY-NC-SA','CREDITS.md'],
  mustang:['2024 Ford Mustang GT','Ddiaz Design','2024-ford-mustang-gt-16f0753d26a04a089223f2d9107a777f',null,'BY-NC-SA','CREDITS.md'],
  elantra:['2021 Hyundai Elantra','KOElkast1007','2021-hyundai-elantra-19ea8faf080140429e83fc6968fcfae1',null,'Standard'],
  crv:['2025 Honda CR-V 1.5 VTEC Turbo CVT','Palma123 JAAT','2025-honda-cr-v-15-vtec-turbo-cvt-91c6673859444597bf006a0ef8570005',null,'BY'],
  sonata:['Hyundai Sonata 2024 (SEL and Hybrid Blue)','Nieve5677','hyundai-sonata-2024-3fa9a81188344d53b7e2bb893082a3d7',null,'BY'],
  highlander:['Toyota Highlander 2020','ItsDiyor','toyota-highlander-2020-ff144d062f244a3ebfae71bc2a41564b',null,'BY'],
  corolla:['Toyota Corolla 2020','ItsDiyor','toyota-corolla-2020-6d7d34ee42734d1ab28a6b1f1c5fc4fc',null,'BY'],
  x6:['2022 BMW X6M Competition','Es-star kings','2022-bmw-x6m-competition-7e5665c023c24938bc06c2872ea30cc1',null,'BY'],
  gr86:['2022 Toyota GR86 - EU','Ddiaz Design','2022-toyota-gr86-eu-2724aadbf88b4706a26cf7d1b2332d0c',null,'BY-NC-SA'],
  m3:['BMW M3 Competition, modified','VTX','bmw-m3-competition-641603169bfa4285a297a59883c653de',null,'BY-NC-SA'],
  santafe:['2024 Hyundai Santa Fe','KOElkast1007','2024-hyundai-santa-fe-a1ee29b80c844b13ba56ac7e28971a53',null,'Standard'],
  g700:['2020 Mercedes-Benz G-Class AMG G 63','Ddiaz Design','2020-mercedes-benz-g-class-amg-g-63-64db1862be754722bbf4f23695bf06a5',null,'BY-NC-SA'],
  traffic:['Low Poly cars pack','matisosanimation','low-poly-cars-pack-1d942e1a2f564690a5d703fdc08657b3'],
  modelx:['Tesla Model X Plaid (2021)','geyges','tesla-model-x-plaid-2021-10e3e02cb14e40419e54151d2144c01a',null,'Standard'],
  models:['Tesla Model S Plaid (2021)','geyges','tesla-model-s-plaid-2021-1dc136976d8746deb1b90700bbd55232',null,'Standard'],
  k5:['Kia K5 2025','Doniyor 3D','kia-k5-2025-1fa025db826442f18db0401757f5695a',null,'BY'],
  rav4:['2023 RAV4 Hybrid','Ddiaz Design','2023-toyota-rav4-hybrid-ed155ad0cb7d447085a519eaff9aa2df',null,'BY-NC-SA'],
  camryhybrid:['2025 Camry Hybrid','Ddiaz Design','2025-toyota-camry-xv80-hybrid-53f8cbf2483940fba956f4e740a3a4ae',null,'BY-NC-SA'],
  supra:['GR Supra','J5nnym1r™','toyota-gr-supra-371c9c1ded6440699b7c261c0fb82a2c',null,'BY-NC'],
  f90:['M5 CS F90','fvrenbld','bmw-m5-cs-f90-8f74fb3420e24213aaeea33dc99450a3',null,'BY'],
  rs3:['2023 RS3 Sedan Performance','Ddiaz Design','2023-audi-rs3-sedan-performance-baeb16a9d4234577a0a2ebea8a9e380e',null,'BY-NC-SA'],
  rs5:['Audi RS5','WillisChiejina','audi-rs5-75d636ab26b1423ca61ffd0fd758fd0a',null,'BY'],
  civic:['Honda Civic','ItsDiyor','honda-civic-81317a396a1947d48fa17d1c1cb20108',null,'BY'],
  juniper:['Tesla Model Y 2025','joyemeng','tesla-model-y-2025-a66f7673a09d4fcb84d37111433f05a9','model-y'],
  model3:['2024 Tesla Model 3','RBLXSupercars','2024-tesla-model-3-fd22be415215453693d67e33aa7812d0','model-3'],
  cybertruck:['Tesla Cybertruck 2025','Nieve5677','tesla-cybertruck-2025-0fe4980c8cbc441382bfb7d4cf9f092e','cybertruck'],
}

// About and the README share one record per source. A locally authored or
// unlicensed input must never inherit another car's Sketchfab attribution.
const sketchfabCredits=Object.entries(exteriorCredits)
  .filter(([,entry])=>entry[4]!=='Local')
  .map(([id,[title,author,asset,study,license='BY',noticeFile='CREDITS.txt']])=>({
    id,title,author,
    sharedWith:id==='is350'?models.is500.title:null,
    source:'https://sketchfab.com/3d-models/'+asset,
    terms:license==='Standard'?'Sketchfab Standard':'CC '+license+' 4.0',
    notice:['edge','mazda3hatch','bronco2','broncosport'].includes(id)?'refined/CREDITS.txt':id==='traffic'?'THIRD-PARTY-NOTICES.txt':id+'/'+noticeFile,
    via:study?'https://vision-less.com/'+study+'?lang=en':null,
  }))

// Keep local imports identifiable without assigning an unverified creator or license.
const localIds=['camry','chiron','divo','durango','ioniq5n','velostern','sto','gt63','wrx','grgt','gt86']
const localCredits=localIds.map(id=>({
  id,title:models[id].name,notice:id+'/CREDITS.txt',local:true,source:'./'+id+'/CREDITS.txt',
}))
export const modelCredits=[...sketchfabCredits,...localCredits]

// Keep the original attribution records intact and group only their presentation.
const standaloneMakes={rav4:'Toyota',juniper:'Tesla'}
const otherAssets='Other assets'
const creditMake=id=>standaloneMakes[id]??models[id]?.make??otherAssets
const byLabel=new Intl.Collator('en',{numeric:true,sensitivity:'base'})
const byMake=new Map()
for(const credit of modelCredits){
  const make=creditMake(credit.id)
  if(!byMake.has(make))byMake.set(make,[])
  byMake.get(make).push(credit)
}
export const modelCreditGroups=[...byMake]
  .sort(([a],[b])=>a===otherAssets?1:b===otherAssets?-1:byLabel.compare(a,b))
  .map(([make,credits])=>({make,credits:[...credits].sort((a,b)=>byLabel.compare(a.title,b.title))}))
