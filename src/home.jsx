import atlas from './showroomAtlas.json'
import {vehiclePreview} from './vehiclePreview.js'
import {observeCatalog} from './catalogImages.js'
import {durationStamp,tourDuration} from './tourTiming.js'
import React,{useCallback,useEffect,useState,useLayoutEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {ArrowLeft,ArrowRight,Box,Car,ChevronDown,ChevronLeft,ChevronRight,Languages,LayoutGrid,Play,Search,Settings2,X} from 'lucide-react'
import {cars,manufacturers} from './catalog.js'
import {artworkWindow,decodePreview,tileStyle} from './showroomArt.js'
import {useCarousel} from './useCarousel.js'
import {slides,filterCars,summary,resolveFeaturedIndex} from './showroom.js'
import {LanguageContext,useText,uiLocale} from './uiText.js'
import {commonText} from './commonText.js'
import {homeText} from './homeText.js'
import {languages} from './languageOptions.js'
import {routePath} from './routes.js'
import {read,persist} from './storage.js'
import {registerCache} from './registerCache.js'
import {Brand,Icon,Welcome,Settings,LanguageSheet} from './controls.jsx'
import {MakeFilter,MakeLogo} from './MakeFilter.jsx'
import './app.css'
import './home.css'
import './reveal.css'
import {RevealControl} from './RevealControl.jsx'
import {specs,specDetails} from './specs/index.js'
import {viewerText} from './viewerText.js'
import './draftingTheme.css'
import './draftingHome.css'

const draftText={...viewerText,...homeText}
const tabs={showroom:'Showroom',vehicles:'Vehicles'}
const tabUrl=key=>location.pathname+location.search+'#'+key
function currentTab(){
  const key=location.hash.slice(1)
  if(key==='animations')return 'vehicles'
  return Object.hasOwn(tabs,key)?key:'showroom'
}
const destination=(car,film,lang)=>'./'+routePath(car.id,film,lang)

// Use a normal same-tab link for a working Back button, history and shareable
// Pages URLs. Remember a deliberate Watch click only for this navigation.
function launch(event,car,film,t,rememberFeatured=false){
  if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||event.button!==0)return
  if(rememberFeatured)saveCar(car.id)
  if(!read('language',null))persist('language',savedLanguage())
  const intro=document.getElementById('intro')
  intro.querySelector('[role=status]').textContent=t('Loading {name}',{name:car.name})
  intro.hidden=false
  try{
    sessionStorage.setItem('showroom-launch',JSON.stringify({path:event.currentTarget.pathname,film,when:Date.now()}))
  }catch{}
}

// One small decoded sheet covers every jump, including Home/End and direction
// changes. Fetch the normal pictures for the visible window only after settling.
function usePreviewSheet(){
  const [sheet,setSheet]=useState(null)
  useEffect(()=>{
    if(navigator.connection?.saveData)return
    let disposed=false
    const image=new Image()
    image.decoding='async'
    image.fetchPriority=currentTab()==='vehicles'?'high':'low'
    image.src='./showroom/'+atlas.file
    // A failed preview must never block the individual images.
    image.decode().then(()=>{if(!disposed)setSheet(image)}).catch(()=>{})
    return ()=>{disposed=true}
  },[])
  return sheet
}

function QuickPreview({id,sheet}){
  const tile=tileStyle(id,true)
  if(!sheet||!tile)return <span className="loadingCar" aria-hidden="true">
    <Car aria-hidden="true" strokeWidth={1.15}/>
  </span>
  return <span className="quickPreview" aria-hidden="true" data-ready="true"
    style={{backgroundImage:'url("'+sheet.src+'")',...tile}}/>
}

// Keep the strip DOM stable. Moving across a detent only changes two buttons,
// not the labels, handlers and image trees of every car in the fleet.
function markThumbnail(button,selected){
  button.tabIndex=selected?0:-1
  if(selected)button.setAttribute('aria-current','true')
  else button.removeAttribute('aria-current')
}

function loadThumbnail(button,selected){
  const img=button.querySelector('img')
  if(img.dataset.ready)return
  img.fetchPriority=selected?'high':'low'
  if(!img.hasAttribute('src'))img.src=img.dataset.src
}

const CatalogPreview=React.memo(function CatalogPreview({id,sheet}){
  return <div className="cardImage">
    <div className="cardArtwork">
      <img alt="" width="640" height="360" decoding="async" data-car={id}
        onLoad={event=>{
          const img=event.currentTarget
          decodePreview(event,()=>{img.dataset.ready='true'})
        }}/>
      <QuickPreview id={id} sheet={sheet}/>
    </div>
  </div>
})

const StripButtons=React.memo(function StripButtons({setIndex}){
  const t=useText(homeText)
  return slides.map(({id},i)=>{
    const preview=vehiclePreview(id)
    return <button key={id} aria-label={t('Show {name}',{name:cars[id].name})} title={cars[id].name}
      tabIndex={-1} onClick={()=>setIndex(i)}>
      <span className="stripPreview">
        <img alt="" width="240" height="120" draggable="false" decoding="async" data-src={preview.src}
          onError={preview.onError} onLoad={e=>{
            const img=e.currentTarget
            decodePreview(e,()=>{img.dataset.ready='true'})
          }}/>
        <span className="quickPreview" aria-hidden="true" style={tileStyle(id,true)}/>
      </span>
      <span className="stripName"><small>{cars[id].make}</small> {modelOf(cars[id])}</span>
    </button>
  })
})

// The selected thumbnail is the only tab stop in the strip.
function VehicleStrip({lastIndex,setIndex,rail,handlers,sheet}){
  const t=useText(homeText)
  function onKey(e){
    const count=slides.length
    const focused=Array.prototype.indexOf.call(rail.current.children,e.target)
    const base=e.repeat&&focused>=0?focused:lastIndex.current
    const next={ArrowLeft:Math.max(0,base-1),ArrowRight:Math.min(count-1,base+1),Home:0,End:count-1}[e.key]
    if(typeof next!=='number'||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.nativeEvent.isComposing)return
    e.preventDefault()
    rail.current.children[next].focus({preventScroll:true})
    setIndex(next)
  }
  return <div ref={rail} className="vehicleStrip" data-sheet={sheet?true:undefined}
    style={sheet?{'--strip-sheet':'url("'+sheet.src+'")'}:undefined}
    role="group" aria-label={t('Choose vehicle')} onKeyDown={onKey} {...handlers}>
    <StripButtons setIndex={setIndex}/>
  </div>
}

const modelOf=car=>car.name.startsWith(car.make+' ')?car.name.slice(car.make.length+1):car.name
const nameOf=car=>car.id==='m3'?'BMW M3':car.id==='f90'?'BMW M5':car.name

// The gesture controller changes the artwork, accessible name, destinations
// and tab stop together before the next paint. React owns the static shell.
function attachShowroom(track,rail,placeholder,lastIndex,lang,t){
  const limited=navigator.connection?.saveData||['slow-2g','2g','3g'].includes(navigator.connection?.effectiveType)
  const mobile=matchMedia('(max-width:830px)')
  const art=artworkWindow(track,placeholder,t)
  const root=track.closest('.hero')
  const explore=root.querySelector('.exploreLink'),watch=root.querySelector('.watchLink')
  const make=root.querySelector('.vehicleMake'),name=root.querySelector('.modelLabel strong')
  const details=root.querySelector('.vehicleSpecs'),meter=root.querySelector('.revealMeter i')
  const [previous,next]=root.querySelectorAll('.heroControls button')
  const save=()=>saveCar(slides[lastIndex.current].id)
  let focusTimer,idleTimer
  function thumbnails(index){
    const count=mobile.matches?(limited?5:7):9
    const start=Math.max(0,Math.min(slides.length-count,index-Math.floor(count/2)))
    for(let i=start;i<start+count;i++)if(i!==index)loadThumbnail(rail.children[i],false)
  }
  function clear(){
    clearTimeout(focusTimer)
    clearTimeout(idleTimer)
  }
  function select(index,target,dragging){
    clear()
    const car=cars[slides[index].id]
    if(lastIndex.current!==index)markThumbnail(rail.children[lastIndex.current],false)
    markThumbnail(rail.children[index],true)
    lastIndex.current=index
    art.show(index)
    root.dataset.car=car.id
    make.textContent=car.make
    name.textContent=modelOf(car)
    const spec=specs[car.id]
    details.textContent=car.spec
    root.querySelector('.vehicleYear').textContent=car.spec.split('\u00b7')[0].trim()
    const values=specDetails(car.id).rows
    const columns=root.querySelectorAll('.draftSpecs strong')
    columns[0].textContent=spec?.engine||'\u2014'
    columns[1].textContent=values.find(([key])=>key==='Transmission')?.[1]||'\u2014'
    columns[2].textContent=spec?.drive||'\u2014'
    const choices=root.querySelector('.draftChoices')
    const systems=car.systems.filter(([key])=>key!=='all').slice(0,5)
    for(const [i,link] of Array.from(choices.children).entries()){
      const entry=systems[i];link.hidden=!entry
      if(!entry)continue
      const [key,label]=entry
      link.href=destination(car,false,lang)+'?component='+encodeURIComponent(key)
      const img=link.querySelector('img')
      img.hidden=true;img.removeAttribute('src');img.dataset.src='./thumbs/'+car.id+'-'+key+'.webp'
      link.querySelector('span').textContent=t(label)
    }
    root.querySelector('.draftPowerLabel').textContent=t(spec?.fuel==='ev'?'Motors':'Engine')
    const annotation=root.querySelector('.draftAnnotation')
    const known=['civictyper','rav4','juniper','supra'].includes(car.id)
    annotation.hidden=!known
    if(known){
      const entry=systems[0]
      annotation.href=destination(car,false,lang)+'?component='+encodeURIComponent(entry[0])
      annotation.querySelector('span').textContent=t(entry[1])
    }
    const nav=document.querySelector('.draftNavShowroom')
    if(nav)nav.href=destination(car,false,lang)
    meter.style.marginLeft=(74*index/Math.max(1,slides.length-1))+'%'
    explore.href=destination(car,false,lang)
    watch.href=destination(car,true,lang)
    track.parentElement.setAttribute('aria-label',car.name)
    previous.disabled=index===0
    next.disabled=index===slides.length-1
    function focus(){
      // Skip cars crossed on the way to the destination. Catching the fling
      // on this same index still needs to bring in its full image.
      if(target&&target()!==index){
        focusTimer=setTimeout(focus,115)
        return
      }
      art.focus(index)
      for(const img of choices.querySelectorAll('a:not([hidden]) img'))img.src=img.dataset.src
      loadThumbnail(rail.children[index],true)
      if(!limited)thumbnails(index)
      idleTimer=setTimeout(()=>{
        save()
        if(limited)thumbnails(index)
        else art.neighbors(index)
      },210)
    }
    if(target)focusTimer=setTimeout(focus,dragging?115:36)
    else focus()
  }
  select(lastIndex.current)
  window.addEventListener('pagehide',save)
  return {select,setSheet:art.setSheet,destroy(){
    clear()
    art.destroy()
    window.removeEventListener('pagehide',save)
  }}
}

function Hero({lang,lastIndex,navigate,sheet}){
  const t=useText(draftText)
  const stage=useRef(null),placeholder=useRef(null)
  const change=useCallback((...args)=>stage.current.select(...args),[])
  const {rail,track,handlers,move,select}=useCarousel(lastIndex.current,change,slides.length)
  const selected=()=>cars[slides[lastIndex.current].id]
  useLayoutEffect(()=>{
    stage.current=attachShowroom(track.current,rail.current,placeholder.current,lastIndex,lang,t)
    return ()=>stage.current.destroy()
  },[track,rail,lastIndex,lang,t])
  useLayoutEffect(()=>stage.current.setSheet(sheet),[sheet,t])
  return <section className="hero revealHero" aria-label={t('Featured vehicles')} aria-roledescription={t('carousel')}>
    <div hidden><span ref={placeholder} className="loadingCar"><Car aria-hidden="true" strokeWidth={1.15}/><span/></span></div>
    <div className="heroLayout">

      <div className="draftParts"><div className="draftPartsTitle"><small>{t('Inspect')}</small><strong>{t('Components')}</strong></div><div className="draftChoices">{Array.from({length:5},(_,i)=><a key={i}><img alt="" width="65" height="39" decoding="async" onLoad={e=>{e.currentTarget.hidden=false}} onError={e=>{e.currentTarget.hidden=true}}/><span/></a>)}</div></div>
      <div className="heroActions">
        <a className="exploreLink" onClick={e=>launch(e,selected(),false,t,true)}>
          {t('Enter Showroom')} <ArrowRight strokeWidth={2.6}/>
        </a>
        <a className="watchLink" onClick={e=>launch(e,selected(),true,t,true)}>
          <Play/> {t('Animation')}
        </a>
      </div>
      <div className="displayCar" data-reveal="true">
        <div className="carTrack" ref={track}/>
        <RevealControl t={t}/><a className="draftAnnotation"><b>01</b><span/></a>
      </div>
      <p className="revealHint">{t('Drag to compare')}</p>
      <div className="heroFooter">
        <div className="featureName">
          <div className="draftEyebrow"><i/><span className="vehicleMake"/><span>/</span><span className="vehicleYear"/></div>
          <div className="modelLabel" aria-live="polite" aria-atomic="true"><h1><strong/></h1></div>
          <span className="vehicleSpecs"/>
        </div>
        <div className="draftSpecs"><div><small className="draftPowerLabel">{t('Engine')}</small><strong/></div><div><small>{t('Transmission')}</small><strong/></div><div><small>{t('Drivetrain')}</small><strong/></div></div>
        <div className="revealCatalog">
        <a className="browseCars" href={tabUrl('vehicles')} onClick={e=>navigate(e,'vehicles')}>
          <LayoutGrid size={20} strokeWidth={1.95}/>{t('All vehicles')} <small>{slides.length}</small>
        </a>
        <div className="heroControls">
          <Icon label={t('Previous featured vehicle')} icon={ChevronLeft} aria-keyshortcuts="ArrowLeft" onClick={()=>move(-1)}/>
          <Icon label={t('Next featured vehicle')} icon={ChevronRight} aria-keyshortcuts="ArrowRight" onClick={()=>move(1)}/>
        </div>
      </div>
      </div>
      <VehicleStrip lastIndex={lastIndex} sheet={sheet} rail={rail} handlers={handlers} setIndex={select}/>
      <div className="revealMeter" aria-hidden="true"><i/></div>
    </div>
  </section>
}

function savedLanguage(){
  const value=read('language',null)
  if(typeof value==='string'&&Object.hasOwn(languages,value))return value
  const locale=navigator.language?.split('-')[0]
  return ({zh:'cmn',yue:'zh',hi:'hi',bn:'bn-BD'})[locale]||'en'
}

function saveCar(id){
  // The viewer persists only successfully loaded cars. A carousel entry is
  // independent so browser Back can restore it even after switching vehicles.
  if(history.state?.showroomCar!==id)history.replaceState({...history.state,showroomCar:id},'')
}

function catalogState(){
  const state=history.state?.catalog
  return {query:typeof state?.query==='string'?state.query:'',
    make:manufacturers.includes(state?.make)?state.make:''}
}

// Keep the shortlist on its own history entry. Works with or without the
// back/forward cache, without putting a new entry on every keystroke.
function useCatalogHistory(tab){
  const library=useRef(null)
  const [{query,make},setFilters]=useState(catalogState)
  useLayoutEffect(()=>{
    const restore=()=>setFilters(catalogState())
    window.addEventListener('popstate',restore)
    return ()=>window.removeEventListener('popstate',restore)
  },[])
  useLayoutEffect(()=>{
    if(tab!=='vehicles')return
    const list=library.current
    const saved=history.state?.catalog
    const same=saved?.make===make&&saved?.query===query
    const selected=same&&Array.from(list.querySelectorAll('a')).find(a=>a.pathname===saved.path)
    list.scrollTop=same?saved.top:0
    if(selected)selected.focus({preventScroll:true})
    let timer
    function save(event){
      if(currentTab()!=='vehicles')return
      const active=event?.target?.closest?.('a')||document.activeElement
      const path=list.contains(active)?active.pathname:null
      const catalog={query,make,top:list.scrollTop,path}
      history.replaceState({...history.state,catalog},'')
    }
    const delay=()=>{clearTimeout(timer);timer=setTimeout(save,130)}
    if(!same)save()
    list.addEventListener('scroll',delay)
    list.addEventListener('click',save,true)
    window.addEventListener('pagehide',save)
    return ()=>{
      clearTimeout(timer)
      list.removeEventListener('scroll',delay)
      list.removeEventListener('click',save,true)
      window.removeEventListener('pagehide',save)
    }
  },[tab,query,make])
  return {library,query,make,search:query=>setFilters({query,make}),setMake:make=>setFilters({query,make}),clear:()=>setFilters({query:'',make:''})}
}

function Home(){
  const [lang,setLang]=useState(savedLanguage)
  const t=useText(homeText,lang)
  const common=useText(commonText,lang)
  const [sheet,open]=useState(null)
  const [initialIndex]=useState(()=>resolveFeaturedIndex(history.state?.showroomCar??read('featuredVehicle')))
  const lastIndex=useRef(initialIndex)
  const [tab,setTab]=useState(currentTab)
  const {library,query,make,search,setMake,clear}=useCatalogHistory(tab)
  const previews=usePreviewSheet()
  useEffect(()=>{
    if(tab==='vehicles')return observeCatalog(library.current)
  },[tab,query,make])
  const results=tab==='showroom'?null:filterCars(cars,query,make)
  const close=()=>open(null)
  function navigate(e,key){
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return
    e.preventDefault()
    if(tab===key)return
    if(key==='showroom'&&history.state?.fromShowroom){history.back();return}
    // Save even if the user navigates before the last scroll has settled.
    const index=lastIndex.current
    if(tab==='showroom')saveCar(slides[index].id)
    history.pushState({...history.state,showroomCar:slides[index].id,fromShowroom:key==='vehicles'},'',e.currentTarget.href)
    setTab(key)
  }
  useLayoutEffect(()=>{
    document.documentElement.lang=uiLocale(lang)
    document.title='AutoSchema3D | '+t(tabs[tab])
  },[tab,lang,t])
  useLayoutEffect(()=>{
    const intro=document.getElementById('intro')
    const reset=event=>{
      intro.hidden=true
      if(event?.persisted)setLang(savedLanguage())
    }
    const sync=()=>setLang(savedLanguage())
    const change=()=>{
      const next=currentTab()
      if(location.hash==='#animations')history.replaceState(history.state,'','#vehicles')
      setTab(next)
    }
    change()
    reset()
    window.addEventListener('storage',sync)
    window.addEventListener('pageshow',reset)
    window.addEventListener('hashchange',change)
    return ()=>{
      window.removeEventListener('storage',sync)
      window.removeEventListener('pageshow',reset)
      window.removeEventListener('hashchange',change)
    }
  },[])
  useEffect(()=>{registerCache()},[])
  return <LanguageContext.Provider value={lang}><main className="showroom">
    <header>
      {tab==='vehicles'&&<div className="returnTitle">
        <a className="returnArrow" aria-label={t('Showroom')} href={tabUrl('showroom')} onClick={e=>navigate(e,'showroom')}><ArrowLeft size={22}/></a>
        <h1>{t('All vehicles')}</h1>
        <span aria-live="polite">{results.length}</span>
      </div>}
      <Brand/>
      <nav className="draftNav" aria-label={t('Navigation')}><a aria-current={tab==='showroom'?'page':undefined} href={tabUrl('showroom')} onClick={e=>navigate(e,'showroom')}><small>01</small>{t('Overview')}</a><i/><a className="draftNavShowroom" href={destination(cars[slides[lastIndex.current].id],false,lang)}><small>02</small>{t('Showroom')}</a></nav>
      <div className="tools">
        {tab==='showroom'?
          <a className="wideBrowse" href={tabUrl('vehicles')} onClick={e=>navigate(e,'vehicles')}>
            <LayoutGrid size={18} strokeWidth={1.9}/>{t('All vehicles')}
          </a>:
          <a className="wideBrowse" href={tabUrl('showroom')} onClick={e=>navigate(e,'showroom')}>
            <ArrowLeft size={18}/>{t('Showroom')}
          </a>}
        <button className="language" onClick={()=>open('language')} aria-label={common('Language')+', '+languages[lang]}>
          <Languages size={20}/><span>{languages[lang]}</span><ChevronDown size={14}/>
        </button>
        <Icon label={common('Display settings')} icon={Settings2} onClick={()=>open('settings')}/>
      </div>
    </header>
    {tab==='showroom'?<Hero lang={lang} lastIndex={lastIndex} navigate={navigate} sheet={previews}/>:
    <section ref={library} key={tab} className="library" data-sheet={previews?true:undefined} aria-label={t('All vehicles')}>
      <div className="libraryTools">
        <div className="libraryTitle">
          <h1 id="libraryTitle">{t('All vehicles')}</h1>
          <span role="status" aria-label={t(results.length===1?'{n} vehicle':'{n} vehicles',{n:results.length})}>{results.length}</span>
        </div>
        <div className="filters">
          <div className="searchBox">
            <Search size={19}/>
            <input aria-label={t('Search vehicles')} placeholder={t('Search vehicles')} value={query} onChange={e=>search(e.target.value)}/>
            {query&&<button aria-label={t('Clear search')} onClick={()=>search('')}><X size={17}/></button>}
          </div>
          <MakeFilter value={make} onChange={setMake} all="All makes"/>
        </div>
      </div>
      {results.length>0&&<p className="catalogHint">{t('Tap a car to explore in 3D.')}</p>}
      <div className="vehicleGrid">
        {results.map(car=><article className="carCard" key={car.id}>
          <CatalogPreview id={car.id} sheet={previews}/>
          <div className="cardMeta">
            <MakeLogo make={car.make}/>
            <div><strong>{nameOf(car)}</strong><span>{summary(car)}</span></div>
          </div>
          <div className="cardActions">
            <a className="cardExplore" href={destination(car,false,lang)} onClick={e=>launch(e,car,false,t)}
              aria-label={t('Explore in 3D')+', '+car.name}>
              <Box size={16}/><b>3D</b>
            </a>
            <a className="cardWatch" href={destination(car,true,lang)} onClick={e=>launch(e,car,true,t)}
              aria-label={t('Watch animation')+', '+car.name}>
              <Play size={14} fill="currentColor"/><span>{t('Watch animation')}</span>
              <time dateTime={'PT'+tourDuration(car.duration)+'S'}>{durationStamp(car.duration)}</time>
            </a>
          </div>
        </article>)}
      </div>
      {!results.length&&<div className="noResults">
        <h3>{t('No vehicles found')}</h3>
        <button onClick={clear}>{t('Clear filters')}</button>
      </div>}
    </section>}
    {sheet==='settings'&&<Settings close={close} showWelcome={()=>open('welcome')}/>}
    {sheet==='welcome'&&<Welcome close={close}/>}
    {sheet==='language'&&<LanguageSheet lang={lang} select={setLang} close={close}/>}
  </main></LanguageContext.Provider>
}

createRoot(document.getElementById('root')).render(<Home/>)
