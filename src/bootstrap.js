import atlas from './showroomAtlas.json'
import {showroomArtworkFile} from './showroomArtworkFile.js'
import {read} from './storage.js'
import {langCode} from './languageOptions.js'

// Localize the first paint and the offline fallback even when the viewer
// chunk is unavailable. Do not override the language of a shared film.
const boot={
  en:['Starting viewer','Unable to load. Check your connection.','Retry','Loading AutoSchema3D'],
  cmn:['正在启动 3D 视图','加载失败，请检查网络连接。','重试','正在加载 AutoSchema3D'],
  hi:['व्यूअर शुरू हो रहा है','लोड नहीं हुआ। इंटरनेट कनेक्शन जाँचें।','फिर कोशिश करें','AutoSchema3D लोड हो रहा है'],
  'bn-BD':['ভিউয়ার চালু হচ্ছে','লোড করা যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করুন।','আবার চেষ্টা করুন','AutoSchema3D লোড হচ্ছে'],
}
const requested=location.pathname.match(/\/animation\/([^/]+)\/(?:index\.html)?$/)?.[1]??read('language','en')
const ui=requested==='zh'?'cmn':typeof requested==='string'&&Object.hasOwn(boot,requested)?requested:'en'
document.documentElement.lang=langCode[ui]
const [starting,failed,retryLabel,loading]=boot[ui]
document.getElementById('introStatus').textContent=starting
document.querySelector('#intro progress').setAttribute('aria-label',loading)

// Resolve the directory before pushState changes a relative Pages <base>.
const root=new URL('.',document.baseURI)
document.querySelector('base').href=root.href
const home=location.pathname===root.pathname || location.pathname===root.pathname+'index.html'

if(home){
  document.getElementById('intro').hidden=true
  // Start the single preview sheet while the direct catalog's JS loads.
  if(['#vehicles','#animations'].includes(location.hash)&&!navigator.connection?.saveData){
    const link=document.createElement('link')
    link.rel='preload'
    link.as='image'
    link.href='./showroom/'+atlas.file
    document.head.appendChild(link)
  }
}else{
  // A slow viewer download should never trap someone on a blank screen.
  const id=location.pathname.slice(root.pathname.length).split('/')[0]
  const identity=document.getElementById('loadIdentity')
  if(/^[a-z0-9]+$/.test(id)){
    const poster=new Image()
    poster.className='loadPoster'
    poster.alt=''
    poster.onerror=()=>poster.remove()
    poster.src=showroomArtworkFile('./showroom/strip/'+id+'.webp')
    const name=document.createElement('strong')
    name.className='loadName'
    name.textContent=document.title.includes(' · ')?document.title.split(' · ')[0]:id.toUpperCase()
    identity.append(poster,name)
  }
  const exit=document.createElement('a')
  exit.href='./#vehicles'
  exit.className='loadExit'
  exit.textContent=({cmn:'全部车辆',hi:'सभी गाड़ियाँ','bn-BD':'সব গাড়ি'})[ui]??'All vehicles'
  identity.parentElement.append(exit)
}

;(home?import('./home.jsx'):import('./main.jsx')).catch(error=>{
  console.error(error)
  const intro=document.getElementById('intro')
  if(!intro)return
  intro.hidden=false
  intro.querySelector('progress')?.remove()
  intro.querySelector('b')?.remove()
  intro.querySelector('[role=status]').textContent=failed
  const retry=document.createElement('button')
  retry.textContent=retryLabel
  retry.onclick=()=>location.reload()
  intro.querySelector('.loadInfo').append(retry)
})
