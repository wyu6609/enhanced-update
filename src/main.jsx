import './knoll.css'
import {DraftingDock as ShowroomDock,DraftingParts,DraftingPresets} from './DraftingControls.jsx'
import {commonText} from './commonText.js'
import {vehiclePreview} from './vehiclePreview.js'
import {PartInspector} from './PartInspector.jsx'
import {OperatingModes} from './OperatingModes.jsx'
import {DoorControls} from './DoorControls.jsx'
import {PaintPicker} from './PaintPicker.jsx'
import {DirectoryDownload} from './directory/Download.jsx'
import {filmDownload} from './filmDownloads.js'
import {TourDialogs,tourDialogs,saveTourBookmark,takeTourBookmark} from './tourPlayback.js'
import {durationStamp,playbackSeconds,timelineKey,tourStamp as stamp} from './tourTiming.js'
import {models} from './cars/models.js'
import React,{useState,useEffect,useLayoutEffect,useRef} from 'react'
import { createRoot } from 'react-dom/client'
import {MessageSquare, ArrowLeft, ChevronDown, ChevronLeft, ChevronRight, Layers, Play, Pause, Settings2,
  Check, RotateCcw, Plus, Minus, Maximize, Minimize, X, Volume2, VolumeX,
  Captions, Tags, SkipBack, SkipForward, Languages, ListVideo, Rotate3D,
  Box, Combine, Download, Cpu, Share2, ScanLine, Search, Ellipsis, Info} from 'lucide-react'
import {Specs} from './specs/Specs.jsx'
import {visionStart,savingsStart} from './animation/teslaSequence.js'
import {defaultTransparency} from './animation/transparency.js'
import {engineLink, knollPath, parseRoute, routePath} from './routes.js'
import {cars} from './catalog.js'
import {filterCars,searchMake} from './showroom.js'
import {homeText} from './homeText.js'
import {useSoundtrack,languages,langCode} from './languages.js'
import {read} from './storage.js'
import {Brand,Icon,Sheet,Welcome,Settings,About,LanguageSheet} from './controls.jsx'
import {MakeFilter,MakeLogo} from './MakeFilter.jsx'
import {registerCache,primeCache} from './registerCache.js'
import {useStudio} from './useStudio.js'
import {assembledTest,progressiveFor} from './loadTiming.js'
import {LanguageContext,useText,uiLocale} from './uiText.js'
import {viewerText} from './viewerText.js'
import './app.css'
import './mobileViewer.css'
import './showroom360.css'
import './viewerDesignEight.css'
import './draftingTheme.css'
import './draftingViewer.css'

// Keep all relative assets (including audio) rooted at the app across pushState.
const root=new URL('.',document.baseURI)
document.querySelector('base').href=root.href
const shareRoot=import.meta.env.DEV ? 'https://wyu6609.github.io/enhanced-update/' : root
function readView(){
  const route=parseRoute(location.pathname,root.pathname)
  const knoll=!!route&&!route.film&&(!!route.knoll||new URLSearchParams(location.search).get('knoll')==='1')
  const saved=read('language','en')
  return {car:cars[route?.id??'rav4'],film:!!route?.film,
    knoll,directEngine:!knoll&&engineLink(route?.id,route?.film,location.search),
    component:knoll?null:new URLSearchParams(location.search).get('component'),
    lang:route?.lang??(Object.hasOwn(languages,saved)?saved:'en')}
}

const image=(id,name='all')=>'./thumbs/'+id+'-'+name+'.webp'
function Share({car,lang,directEngine=false,showLabel=false}){
  const t=useText(viewerText)
  const [result,setResult]=useState(null)
  const film=!!lang
  const label=t(film?'Share animation':'Share showroom')
  const url=new URL(routePath(car.id,film,lang)+(directEngine?'?part='+models[car.id].part:''),shareRoot).href
  useEffect(()=>{
    if(result!=='copied')return
    const timer=setTimeout(()=>setResult(null),2000)
    return ()=>clearTimeout(timer)
  },[result])
  async function share(){
    if(navigator.share){
      try{return await navigator.share({title:document.title,url})}
      catch(error){if(error.name==='AbortError')return}
    }
    try{await navigator.clipboard.writeText(url);setResult('copied')}
    catch{setResult('manual')}
  }
  return <>
    {showLabel?<button onClick={share}><Share2 size={19}/>{result==='copied'?t('Link copied'):label}</button>:
      <Icon label={label} icon={result==='copied'?Check:Share2} onClick={share}/>}
    {!showLabel&&result==='copied'&&<span className="copyNote" role="status">{t('Link copied')}</span>}
    {result==='manual'&&<Sheet title={label} close={()=>setResult(null)}>
      <input className="shareUrl" aria-label={t('Share link')} readOnly autoFocus value={url} onFocus={e=>e.target.select()}/>
    </Sheet>}
  </>
}

function VehiclePicker({car,choose,close}){
  const t=useText(viewerText)
  const [make,setMake]=useState('')
  const searchText=useText(homeText)
  const [query,setQuery]=useState(()=>car.make||'')
  const input=useRef(null)
  const list=useRef(null)
  // A make typed into search is also the selected manufacturer. Keep the
  // initial filter editable so browsing another brand needs no extra reset.
  const queryMake=searchMake(query)
  const activeMake=queryMake||make
  const results=filterCars(cars,query,activeMake)
  function changeQuery(next){
    // A typed manufacturer takes precedence over a prior dropdown filter.
    if(searchMake(next))setMake('')
    setQuery(next)
  }
  function changeMake(next){
    if(queryMake||!query.trim()){
      setMake('')
      setQuery(next)
    }else setMake(next)
  }
  function selectMakeText(e){
    if(queryMake)e.currentTarget.select()
  }
  function clearQuery(){
    setQuery('')
    input.current?.focus()
  }
  return <Sheet title={t('Select vehicle')} close={close}>
    <div className="pickerSearch">
      <Search size={18} aria-hidden="true"/>
      <input ref={input} type="search" aria-label={searchText('Search vehicles')}
        placeholder={searchText('Search vehicles')} value={query} autoComplete="off"
        autoCapitalize="none" spellCheck={false} enterKeyHint="search"
        onFocus={selectMakeText} onClick={selectMakeText}
        onChange={e=>changeQuery(e.target.value)}
        onKeyDown={e=>{
          if(e.nativeEvent.isComposing)return
          if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}
          if(e.key==='Enter'){
            e.preventDefault()
            if(results.length===1){choose(results[0]);close()}
            else list.current?.querySelector('button')?.focus()
          }
        }}/>
      {query&&<button type="button" aria-label={searchText('Clear search')} onClick={clearQuery}><X size={17}/></button>}
    </div>
    <div className="vehicleFilter">
      <MakeFilter value={activeMake} onChange={changeMake}/>
      <span role="status">{t(results.length===1?'{n} vehicle':'{n} vehicles',{n:results.length})}</span>
    </div>
    <div ref={list} className="vehicleList" key={activeMake+'|'+query}>
      {!results.length&&<p className="pickerEmpty">{searchText('No vehicles found')}</p>}
      {results.map(c=><button key={c.id} className="option vehicle" aria-current={car===c?'true':undefined}
        onClick={()=>{choose(c);close()}}>
        <img alt="" loading="lazy" decoding="async" {...vehiclePreview(c.id)}/><span><span className="makeName"><MakeLogo make={c.make}/><span>{c.name}</span></span><small>{c.spec}</small></span>{car===c&&<Check/>}
      </button>)}
    </div>
  </Sheet>
}

// Until a tour arrives, the loader provides numbered chapter placeholders.
// Never translate delivered chapter titles, captions or narration here.
function chapterLabel(t,track,index,name=track.chapters[index][1]){
  if(!track.captions.length && name==='Chapter '+(index+1))return t('Chapter {n}',{n:index+1})
  return name
}

function ChapterTrack({track,duration,index,time,seek,lang}){
  const {chapters}=track
  const t=useText(viewerText)
  const [hover,setHover]=useState(null)
  const [keyboard,setKeyboard]=useState(false)
  const hideTimer=useRef()
  useEffect(()=>()=>clearTimeout(hideTimer.current),[])

  // Measure the visible rail, not the native slider's extra half-thumb at each end.
  function preview(e){
    clearTimeout(hideTimer.current)
    setKeyboard(false)
    const {left,width}=e.currentTarget.parentElement.getBoundingClientRect()
    const at=Math.max(0,Math.min(1,(e.clientX-left)/width))*duration
    setHover(chapters.findLastIndex(([start])=>start<=at))
  }
  function release(e){
    if(e.pointerType!=='mouse')hideTimer.current=setTimeout(()=>setHover(null),900)
  }
  function keyDown(e){
    setHover(null)
    setKeyboard(e.key!=='Escape')
    const nextTime=timelineKey(e.key,e.shiftKey,time,duration)
    if(nextTime!==null){
      e.preventDefault()
      seek(nextTime)
    }else if(e.key==='PageUp'||e.key==='PageDown'){
      e.preventDefault()
      const next=Math.max(0,Math.min(chapters.length-1,index+(e.key==='PageUp'?1:-1)))
      seek(chapters[next][0])
    }
  }

  const highlighted=keyboard?index:hover
  const hint=chapters[highlighted]
  const end=i=>chapters[i+1]?.[0]??duration
  return <div className="chapterTrack">
    <div className="segments" aria-hidden="true">
      {chapters.map(([start],i)=>{
        const length=end(i)-start
        const fill=Math.max(0,Math.min(1,(time-start)/length))
        return <span key={start} className={i===highlighted?'preview':''}
          style={{width:length/duration*100+'%'}}><i style={{width:fill*100+'%'}}/></span>
      })}
    </div>
    <input className="timeline" type="range" aria-label={t('Animation timeline')}
      aria-valuetext={stamp(time,duration)+' / '+durationStamp(duration)+', '+(index+1)+' / '+chapters.length+', '+chapterLabel(t,track,index)}
      lang={langCode[lang]} step=".01" min="0" max={duration} value={time}
      onChange={e=>seek(+e.target.value)} onPointerDown={preview} onPointerMove={preview}
      onPointerUp={release} onPointerCancel={()=>setHover(null)}
      onPointerLeave={e=>{if(e.pointerType==='mouse'&&!e.buttons)setHover(null)}}
      onFocus={e=>setKeyboard(e.target.matches(':focus-visible'))} onKeyDown={keyDown}
      onBlur={()=>{setKeyboard(false);setHover(null)}}/>
    {hint&&<div className="chapterHint" aria-hidden="true" lang={langCode[lang]}
      style={{'--position':(hint[0]+end(highlighted))/2/duration*100+'%'}}>
      <b>{stamp(hint[0])}</b><span>{chapterLabel(t,track,highlighted)}</span>
    </div>}
  </div>
}

function Transparency({v,inspection=false}){
  const t=useText(viewerText)
  const {transparency:value,setTransparency:change,automatic}=v
  const inspecting=v.inspecting||inspection
  const reset=inspecting?t('Reset transparency to {n}%',{n:defaultTransparency}):t('Follow the animation’s transparency')
  // Native ranges do not fire change when Auto already shows the value
  // the user taps (notably 0 on the opening shot).
  function pinValue(e){
    if(!inspecting&&automatic)change(e.currentTarget.valueAsNumber)
  }
  return <div className="transparency">
    <label htmlFor="glassFade">{t('Transparency')}</label>
    <input type="range" id="glassFade" min="0" max="100" value={value}
      aria-valuetext={t(!inspecting&&automatic?'{n}% transparent, automatic':'{n}% transparent',{n:value})} title={t('Transparency of surrounding components')}
      onPointerUp={pinValue} onKeyDown={e=>{if(e.key==='Home'&&value===0)pinValue(e)}}
      style={{'--progress':value+'%'}} onChange={e=>change(e.target.valueAsNumber)}/>
    <span aria-hidden="true">{value}%</span>
    <button type="button" className="fadeReset" aria-label={t(inspecting?'Reset transparency':'Auto transparency')} title={reset}
      disabled={automatic} onClick={()=>change(undefined)}>
      {inspecting?<RotateCcw size={16} aria-hidden="true"/>:t('Auto')}
    </button>
  </div>
}

function DownloadFilm({car,lang,v}){
  const t=useText(viewerText)
  const href=filmDownload(car.id,lang)
  if(!href)return <DirectoryDownload key={car.id+'-'+lang} car={car} lang={lang} v={v}/>
  const label=t('Download MP4, {language}',{language:languages[lang]})
  return <a className="icon download" download href={href}
    aria-label={label} title={label}><Download size={19} strokeWidth={1.85}/><span>MP4</span></a>
}

function SoundToggle({v}){
  const t=useText(viewerText)
  return <Icon label={t(v.muted?'Unmute':'Mute')} icon={v.muted?VolumeX:Volume2} onClick={v.toggleMute}/>
}

function Transport({car,v,track,lang,index,film,cc,setCC}){
  const t=useText(viewerText)
  const replay=!v.playing&&v.time>=car.duration
  const label=t(replay?'Replay animation':v.playing?'Pause animation':'Play animation')
  const chapter=i=>v.seek(track.chapters[i]?.[0]??0)
  return <div className="transport" inert={!film}>
    <div className="buttons">
      <Icon label={t('Previous chapter')} icon={SkipBack} onClick={()=>chapter(playbackSeconds(v.time-track.chapters[index][0])>3?index:index-1)}/>
      <button className="play" aria-label={label} title={label} disabled={v.loading||!!v.error} onClick={v.play}>
        {replay?<RotateCcw size={22} strokeWidth={2.5}/>:v.playing?<Pause fill="currentColor"/>:<Play size={21} fill="currentColor"/>}</button>
      <Icon label={t('Next chapter')} icon={SkipForward} disabled={index===track.chapters.length-1} onClick={()=>chapter(index+1)}/>
    </div>
    <div className="scrub">
      <span className="time">{stamp(v.time,car.duration)}</span>
      <ChapterTrack key={car.id} track={track} duration={car.duration} index={index}
        time={v.time} seek={v.seek} lang={lang}/>
      <span className="time">{durationStamp(car.duration)}</span>
    </div>
    <div className="buttons">
      <Icon label={t('Captions')} icon={Captions} active={cc} aria-pressed={cc} onClick={()=>setCC(!cc)}/>
      <SoundToggle v={v}/>
    </div>
    {v.audioError&&<button className="retry" onClick={v.play}>{t('Retry narration')}</button>}
  </div>
}

function Chapters({v,track,lang,index,film,cc,focus}){
  const t=useText(viewerText)
  const rail=useRef()
  const [browsing,setBrowsing]=useState(false)
  const [collapsed,setCollapsed]=useState(false)
  const autoCollapsed=useRef(false)
  useEffect(()=>{if(!film){autoCollapsed.current=false;setCollapsed(false);return}if(index>=1&&!autoCollapsed.current){autoCollapsed.current=true;setCollapsed(true)}},[film,index])
  const cue=cc?track.captions.find(c=>v.time>=c.start&&v.time<c.end):null
  const move=d=>rail.current.scrollBy({left:d*rail.current.clientWidth*.8,behavior:'smooth'})
  useLayoutEffect(()=>{
    if(!film||collapsed)return
    const list=rail.current
    const active=list.children[index]
    if(!active || focus || browsing)return
    const reveal=()=>{
      if(list.contains(document.activeElement)&&document.activeElement.matches(':focus-visible'))return
      const item=active.getBoundingClientRect(), box=list.getBoundingClientRect()
      if(item.left>=box.left && item.right<=box.right)return
      list.scrollBy({left:item.left-box.left+(item.width-box.width)/2,
        behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
    }
    const observer=new ResizeObserver(reveal)
    observer.observe(list)
    return ()=>observer.disconnect()
  },[film,index,track,focus,browsing,collapsed])
  const title=track.title(v.time)
  return <section className="player" data-collapsed={collapsed} aria-label={t('Animation chapters')} inert={!film}>
    <button type="button" className="chapterCollapse" aria-expanded={!collapsed} aria-controls="animation-chapter-rail" aria-label={t('Chapters')} onClick={()=>setCollapsed(c=>!c)}><ChevronDown size={16} style={{transform:collapsed?'rotate(180deg)':undefined}}/></button>
    <div className="row chapter">
      <h2><ListVideo size={20}/>{t('Chapters')} <small>{index+1} / {track.chapters.length}</small></h2>
      <div className="caption" lang={langCode[lang]} aria-live="off">{track.retry?<button onClick={track.retry}>{t('Retry captions')}</button>:cue?.text}</div>
      <div className="arrows">
        <Icon label={t('Earlier chapters')} icon={ChevronLeft} onClick={()=>move(-1)}/>
        <Icon label={t('More chapters')} icon={ChevronRight} onClick={()=>move(1)}/>
      </div>
    </div>
    <div className="chapterRail" id="animation-chapter-rail" ref={rail} hidden={collapsed}
      onFocus={e=>{
        if(!e.target.matches(':focus-visible'))return
        setBrowsing(true)
        // Cancel any automatic scroll still in flight before revealing focus.
        const list=e.currentTarget
        list.scrollTo({left:list.scrollLeft,behavior:'instant'})
        e.target.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
      }}
      onBlur={()=>setBrowsing(false)}>
      {track.chapters.map(([start,name],i)=><button key={start} aria-current={index===i?'step':undefined}
        title={chapterLabel(t,track,i,name)} onClick={()=>v.seek(start)}>
        <small>{index===i?<Play size={12} fill="currentColor"/>:String(i+1).padStart(2,'0')} <time>{stamp(start)}</time></small>
        <strong lang={langCode[lang]}>{chapterLabel(t,track,i,i===index?title:name)}</strong>
      </button>)}
    </div>
  </section>
}

// Keep the initial markup mounted through the first model download. React
// only updates the meter, so bootstrapping never restarts the drawing.
function useIntro(startup,progress,status,error,label,car) {
  useLayoutEffect(()=>{
    const intro=document.getElementById('intro')
    if(!intro)return
    if(error){intro.remove();return}
    const name=intro.querySelector('.loadName')
    if(name)name.textContent=car.name
    const meter=intro.querySelector('progress')
    meter.value=progress
    meter.setAttribute('aria-label',label)
    intro.querySelector('b').textContent=progress+'%'
    intro.querySelector('[role=status]').textContent=status
    if(startup)return
    intro.inert=true
    intro.classList.add('ready')
    intro.setAttribute('aria-hidden','true')
    const timer=setTimeout(()=>intro.remove(),200)
    return ()=>clearTimeout(timer)
  },[startup,progress,status,error,label,car])
}

function LoadFailure({car,error,choose}){
  const t=useText(viewerText)
  const previous=cars[read('featuredVehicle')]
  const [online,setOnline]=useState(navigator.onLine)
  useEffect(()=>{
    const sync=()=>setOnline(navigator.onLine)
    window.addEventListener('online',sync)
    window.addEventListener('offline',sync)
    sync()
    return ()=>{
      window.removeEventListener('online',sync)
      window.removeEventListener('offline',sync)
    }
  },[])
  const message=online&&error==='You’re offline. Reconnect to load this vehicle.'?'Back online. Retry this vehicle.':error
  return <div className="error" role="alert">
    <strong>{car.name}</strong>
    <span>{t(message)}</span>
    <button className="primary" onClick={()=>location.reload()}>{t('Try again')}</button>
    <div className="recoveryLinks">
      {previous?.id&&previous!==car&&<button onClick={()=>choose(previous)}><ArrowLeft size={16}/>{previous.name}</button>}
      <a className="loadExit" href="./#vehicles">{t('All vehicles')}</a>
    </div>
  </div>
}

function VehicleLoading({car,progress,status}){
  const t=useText(viewerText)
  return <div className="loader">
    <div className="loadPanel">
      <img key={car.id} className="loadPoster" alt="" {...vehiclePreview(car.id)}/>
      <strong className="loadName">{car.name}</strong>
      <progress className="loadMeter" aria-label={t('Loading vehicle')} aria-describedby="loadStage"
        value={progress} max={100} aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}/>
      <div className="loadInfo"><span id="loadStage" role="status">{status}</span><b>{progress}%</b></div>
      <a className="loadExit" href="./#vehicles">{t('All vehicles')}</a>
    </div>
  </div>
}

const phone=matchMedia('(max-width:720px), (max-width:830px) and (pointer:coarse), (max-width:960px) and (max-height:540px) and (pointer:coarse)')
function usePhone(){
  const [matches,setMatches]=useState(phone.matches)
  useEffect(()=>{
    const update=()=>setMatches(phone.matches)
    phone.addEventListener('change',update)
    return ()=>phone.removeEventListener('change',update)
  },[])
  return matches
}

function ViewerMenu({car,v,open,close}){
  const t=useText(viewerText),common=useText(commonText)
  return <Sheet title={t('360° Showroom')} close={close}>
    <div className="viewerMenu">
      <button onClick={()=>open('language')}><Languages size={19}/>{common('Language')}</button>
      <button onClick={()=>open('settings')}><Settings2 size={19}/>{common('Display settings')}</button>
      <Share car={car} showLabel directEngine={models[car.id]&&v.mode===(car.electric?'hybrid':'engine')}/>
      {v.inspecting&&<button aria-pressed={v.xray} onClick={()=>{v.toggleXray();close()}}><ScanLine size={19}/>{t('X-ray')}</button>}
      <button onClick={()=>{v.reset();close()}}><RotateCcw size={19}/>{t('Reset view')}</button>
      {!v.wholeCarXray&&<button onClick={()=>{v.toggle();close()}}><Layers size={19}/>{t(v.amount?'Assemble':'Explode')}</button>}
      {v.inspecting&&<button onClick={()=>{v.setTransparency(undefined);close()}}><RotateCcw size={19}/>{t('Reset transparency')}</button>}
      <div className="row">
        <button aria-pressed={v.spin} onClick={()=>v.rotate(!v.spin)}><Rotate3D size={19}/>{t('Auto rotate')}</button>
        <Icon icon={Minus} label={t('Zoom out')} onClick={()=>v.zoom(1/1.2)}/>
        <Icon icon={Plus} label={t('Zoom in')} onClick={()=>v.zoom(1.2)}/>
      </div>
      <button aria-haspopup="dialog" onClick={()=>open('welcome')}><MessageSquare size={19}/>{common('Show welcome message')}</button>
      <button aria-haspopup="dialog" onClick={()=>open('about')}><Info size={19}/>{common('About AutoSchema3D')}</button>
      <button onClick={()=>window.open('https://wyu6609.github.io/AutoSchema3D/','_blank','noopener,noreferrer')}><Layers size={19}/>{common('Original interface')} (V1)</button>
    </div>
  </Sheet>
}

function App(){
  const [view,setView]=useState(readView)
  const {car,film,lang}=view
  const phoneLayout=usePhone()
  const mobile=phoneLayout&&!film
  const t=useText(viewerText,lang)
  const [sheet,open]=useState(null), [expanded,setExpanded]=useState(false), [labels,setLabels]=useState(true)
  const [drawer,setDrawer]=useState(false)
  const [layout,setLayout]=useState('wheel')
  const focus=expanded
  function setFocus(on){
    setExpanded(on)
    setDrawer(false)
    const root=document.documentElement
    // Keep the in-page expanded view on browsers that disallow fullscreen.
    if(on&&!film&&document.fullscreenEnabled&&!document.fullscreenElement){
      root.requestFullscreen().catch(()=>{})
    }else if(!on&&document.fullscreenElement===root){
      document.exitFullscreen().catch(()=>{})
    }
  }
  useEffect(()=>{
    const sync=()=>{if(!document.fullscreenElement)setExpanded(false)}
    document.addEventListener('fullscreenchange',sync)
    return ()=>document.removeEventListener('fullscreenchange',sync)
  },[])
  useLayoutEffect(()=>{setFocus(false)},[car.id,film])
  useLayoutEffect(()=>{if(sheet)setDrawer(false)},[sheet])
  const track=useSoundtrack(car.id,lang)
  const previewEntry=progressiveFor(car.id)&&!film&&!view.directEngine&&
    !/[?&](part|component|t)=/.test(location.search)
  const v=useStudio(car,film,lang,track,labels,view.directEngine,mobile,previewEntry,view.knoll,changeKnoll)
  function changeKnoll(){
    if(view.knoll&&history.state?.fromExplorer){
      history.back()
      return
    }
    const url=new URL(view.knoll?routePath(car.id,false):knollPath(car.id),root)
    url.search=location.search
    for(const key of ['part','component','knoll','t'])url.searchParams.delete(key)
    if(view.knoll)history.replaceState(null,'',url)
    else history.pushState({fromExplorer:true},'',url)
    setDrawer(false)
    setView(readView())
  }
  useEffect(()=>{
    if(!mobile&&sheet==='more')open(null)
  },[mobile,sheet])
  const [cc,setCC]=useState(true)
  const index=track.chapters.findLastIndex(([start])=>v.time>=start)
  const dialogs=React.useMemo(()=>film?tourDialogs(v.audioProps.ref):null,[film,lang,car.id])
  useLayoutEffect(()=>dialogs?.mount(),[dialogs])
  function savePlayback(){
    if(dialogs&&!v.error)saveTourBookmark(car.id,lang,v.audioProps.ref.current.currentTime,cc,dialogs.wasPlaying())
  }
  useEffect(()=>{
    if(v.loading||v.error||!film)return
    const bookmark=takeTourBookmark(car.id,lang)
    if(!bookmark)return
    setCC(bookmark.cc)
    v.seek(bookmark.time)
    if(bookmark.playing&&v.audioProps.ref.current.paused)v.play()
  },[v.loading,v.error,film,car.id,lang])
  function choosePart(name,step=false) {
    if(name==='all'||v.transparency===0)v.setTransparency(undefined)
    if(mobile||window.innerWidth<980)setDrawer(false)
    if(models[car.id]){
      const url=new URL(location.href)
      url.searchParams.delete('component')
      if(name==='engine')url.searchParams.set('part',models[car.id].part)
      else url.searchParams.delete('part')
      history.replaceState(null,'',url)
    }
    v.system(name,step)
  }
  const draftEntry=useRef(null)
  useEffect(()=>{
    if(v.loading||v.error||film)return
    const key=car.id+'|'+(view.component||'')
    if(draftEntry.current===key)return
    draftEntry.current=key
    const component=view.component
    if(component&&car.systems.some(([id])=>id===component))choosePart(component)
    else if(!view.directEngine&&!assembledTest&&!view.knoll)v.spread(.85)
  },[v.loading,v.error,car.id,film,view.component])
  useLayoutEffect(()=>{
    if(!v.loading&&!v.error)registerCache()
  },[v.loading,v.error])
  useEffect(()=>{
    const restore=()=>{open(null);setView(readView())}
    const back=event=>{if(event.persisted)restore()}
    window.addEventListener('popstate',restore)
    window.addEventListener('pageshow',back)
    return ()=>{
      window.removeEventListener('popstate',restore)
      window.removeEventListener('pageshow',back)
    }
  },[])
  useLayoutEffect(()=>{
    // Normalize the home page and short links without adding a Back step.
    const path=new URL(view.knoll?knollPath(car.id):routePath(car.id,film,lang),root).pathname
    const url=new URL(location.href)
    url.pathname=path
    url.searchParams.delete('knoll')
    if(url.href!==location.href)history.replaceState(history.state,'',url)
    document.documentElement.lang=uiLocale(lang)
    document.title=car.name+' · '+(view.knoll?t('Knolling View'):film?t('Guided Tour')+' · '+languages[lang]:t('360° Showroom'))+' | AutoSchema3D'
  },[car,film,lang,t,view.knoll])
  useEffect(()=>primeCache(lang,car.id),[lang,car.id])
  function navigate(change){
    const next={...view,...change,knoll:false}
    if(next.car!==car)next.component=null
    if(next.car!==car || next.film!==film || (film && next.lang!==lang)){
      const url=new URL(routePath(next.car.id,next.film,next.lang),root)
      url.search=location.search
      if(models[car.id])url.searchParams.delete('part')
      if(next.car!==car || !next.film)url.searchParams.delete('t')
      if(next.car!==car)url.searchParams.delete('component')
      next.directEngine=!!(!next.film && next.car===car && models[car.id]?.part && v.inspectionMode===(car.electric?'hybrid':'engine'))
      if(next.directEngine)url.searchParams.set('part',models[car.id].part)
      history.pushState(null,'',url)
    }
    setView(next)
  }
  function switchMode(){
    if(!film)v.startFilm(v.inspecting?0:undefined)
    navigate({film:!film})
  }
  const modeDisabled=v.loading||!!v.error
  const close=()=>open(null)
  const inside=v.seated&&!v.error&&!film
  const closing=film&&v.time>=savingsStart(car.id)
  useLayoutEffect(()=>{
    if(inside)v.canvas.current?.focus({preventScroll:true})
  },[inside])
  useEffect(()=>{
    const escape=e=>{if(e.key==='Escape'&&!sheet&&!e.defaultPrevented){if(v.knoll)v.toggleKnoll();else if(drawer)setDrawer(false);else if(inside)v.sit(false);else{setFocus(false);v.select(null)}}}
    window.addEventListener('keydown',escape)
    return ()=>window.removeEventListener('keydown',escape)
  },[sheet,mobile,inside,drawer,v.knoll,view.knoll])
  function watchChapter(start){
    if(modeDisabled||film)return
    v.startFilm(start)
    navigate({film:true})
  }
  const showDoors=v.panels.keys.length>0&&!film&&!v.inspecting&&!v.xray&&!v.amount&&!v.loading&&!v.error
  const night=showDoors&&v.headlights!=='off'
  const staged=car.id==='rav4' && v.mode==='all' && !film
  const percentage=Math.round(v.amount*100)
  const startup=v.loading&&!v.switching&&!v.preview
  const status=v.transfer?t(v.status)+' · '+(v.transfer.bytes/1e6).toFixed(1)+' MB':t(v.status)
  useIntro(startup,v.progress,status,v.error,t('Loading AutoSchema3D'),car)
  useEffect(()=>{
    if(startup)return
    let entry
    try{
      entry=JSON.parse(sessionStorage.getItem('showroom-launch'))
      sessionStorage.removeItem('showroom-launch')
    }catch{return}
    if(!v.error && film && entry?.film && entry.path===location.pathname && Date.now()-entry.when<60000
      && v.audioProps.ref.current?.paused)v.play()
  },[startup])
  const displayModel=!film && car.make && car.name.toLowerCase().startsWith(car.make.toLowerCase()+' ')
    ? car.name.slice(car.make.length).trim() : ''
  return <LanguageContext.Provider value={lang}>
    <TourDialogs.Provider value={dialogs}>
  <main data-knoll={v.knoll||undefined} inert={startup} aria-busy={v.loading} className={['draftingViewer',inside?'seated':'',closing?'savings':'',mobile?'mobileViewer':'',film?'film':'studio360',drawer?'partsOpen':'',focus?'focus':'',v.switching?'switching':'',v.error?'loadFailed':''].join(' ')}>
    <header>
      <Brand/>
      <nav className="draftViewerNav" aria-label={t('View mode')}><a href="./"><small>01</small> {t('Overview')}</a><a href={'./'+routePath(car.id,false)} aria-current={!film?'page':undefined}><small>02</small> {t('Showroom')}</a>{film&&<button onClick={switchMode}>{t('Guided Tour')}</button>}</nav>
      <div className="tools">
        {!mobile&&<><button className="language" onClick={()=>open('language')} aria-label={t('Narration language, {language}',{language:languages[lang]})}><Languages size={20}/><span>{languages[lang]}</span><ChevronDown size={14}/></button>
        <Icon label={t('Display settings')} icon={Settings2} onClick={()=>open('settings')}/></>}
        {phoneLayout&&film&&<button className="modeToggle" disabled={modeDisabled} onClick={switchMode}>
          <ArrowLeft size={17}/>{t('360° Showroom')}
        </button>}
        {mobile&&inside&&<button className="phoneTour" aria-label={t('Guided Tour')} disabled={modeDisabled} onClick={switchMode}><Play size={13} fill="currentColor"/>{t('Guided Tour')}</button>}
        {mobile&&<Icon icon={Ellipsis} label={t('Viewer options')} aria-haspopup="dialog" onClick={()=>open('more')}/>}
      </div>
    </header>
    <section className="stage" data-make={car.make} data-xray={v.wholeCarXray||undefined} data-night={night||undefined} aria-label={t('3D vehicle viewer')}>
      <div className="glow" ref={v.glow} aria-hidden="true"/>
      {!film&&!inside&&!v.knoll&&<DraftingParts key={'parts-'+car.id} {...{car,v,choosePart,mobile}}/>}
      <div className="row identity">
        <div className="vehicleName" data-long={car.name.length>=27||undefined}>
          {mobile&&<span className="mobile360"><Rotate3D size={14}/>{t('360° Showroom')}</span>}
          <h1><button onClick={()=>open('cars')} aria-haspopup="dialog" data-as-model={displayModel || undefined} data-as-make={displayModel ? car.make : undefined} aria-label={displayModel ? car.name : undefined}>{car.name}<ChevronDown/></button></h1>
          <div className="byline">
            <span className="spec">{car.spec}</span>
            <button type="button" className="specButton" onClick={()=>open('specs')} aria-haspopup="dialog"
              aria-label={t('Specs')} title={t('Specs')}>
              <Info size={21} aria-hidden="true"/>
            </button>
            <PaintPicker key={'paint-'+car.id} id={car.id} v={v}/>
          </div>
          {/* X-ray toggles off and Assemble closes a spread. Only inspection needs a return button. */}
          {!film&&(v.inspecting /* || v.xray || v.amount>0 */)&&<button className="fullCar" onClick={()=>choosePart('all')}>
            <ArrowLeft size={17}/>{t('Full car')}{v.transparency===0&&v.panels.keys.length>0&&' · '+t('Doors')}
          </button>}
        </div>
        {film&&!closing&&<Transparency v={v}/>}
        {!film&&!inside&&!v.knoll&&<DraftingPresets v={v}/>}
        <div className="viewTools">
          {!v.knoll&&!inside&&!film&&!modeDisabled&&<OperatingModes key={'modes-'+car.id} car={car} v={v}
        choose={choosePart} onStart={()=>{
          if(v.mode!=='all')choosePart('all')
          else if(v.transparency===0)v.setTransparency(undefined)
        }}/>}
          {!film&&<SoundToggle v={v}/>}
          {showDoors&&<DoorControls key={'doors-'+car.id} v={v}/>}
          {film&&Number.isFinite(visionStart(car.id))&&<button className="icon visionJump"
            title={t('Cameras & AI')} aria-label={t('Cameras & AI')} disabled={v.loading||!!v.error}
            onClick={()=>{
              v.setTransparency(undefined)
              v.seek(visionStart(car.id))
              if(!v.playing)v.play()
            }}>
            <Cpu size={19} aria-hidden="true"/><span>{t('Cameras & AI')}</span>
          </button>}
          {film&&car.make!=='Tesla'&&!['bz4x','civictyper','k5','u9','seal','ls500h','nx350h','gx550','m2','rs7r','zr1','raptor','everest','sienna','4runner','g700','amggt3','gryaris','grcorolla'].includes(car.id)&&<DownloadFilm car={car} lang={lang} v={v}/>}
          {!mobile&&<Share key={car.id+(film?lang:v.mode)} car={car} lang={film?lang:undefined} directEngine={models[car.id]&&v.mode===(car.electric?'hybrid':'engine')}/>}
          <Icon label={t(focus?'Exit expanded view':'Expand view')} icon={focus?Minimize:Maximize} onClick={()=>setFocus(!focus)}/>
        </div>
      </div>
      <div className="viewport" aria-busy={v.loading}>
        {!film&&!inside&&!v.knoll&&<><span className="draftStageLabel">{t(v.knoll?'Knolling View':v.amount?'Exploded view':'Full vehicle')}</span><span className="draftDragHint">{t('Drag to rotate')}</span></>}
        <canvas data-phase={v.preview?"orbit":v.loading?"loading":v.error?"error":"full"} onDoubleClick={mobile&&!v.loading?v.reset:undefined} style={{visibility:(v.loading&&!v.preview)||v.error?'hidden':'visible'}} ref={v.canvas} tabIndex={0} role="img" aria-label={inside?t('Drag or use arrows to look around'):t('{name} 3D model. Drag or use arrows to orbit, pinch or use plus and minus to zoom.',{name:car.name})}/>
        {v.inspecting&&!modeDisabled&&<span className="partPin" ref={v.partPin} aria-hidden="true" hidden/>}
        <div key={car.id} ref={v.markers} className="markers" data-language={lang} hidden={v.loading||!film||!labels} aria-hidden="true">
          {[0,1,2].map(i=><div key={i} hidden><i/><span/></div>)}
        </div>
        {v.error&&<LoadFailure car={car} error={v.error} choose={car=>navigate({car})}/>}
      </div>
      {inside&&<div className="seatControls">
        <button type="button" className="leaveSeat" onClick={()=>v.sit(false)}><ArrowLeft size={18}/>{t('Exit cockpit')}</button>
        <span>{t('Drag or use arrows to look around')}</span>
        <Icon label={t('Look forward')} icon={RotateCcw} onClick={v.reset}/>
      </div>}
      {v.knoll&&<>
        <div className="flatTitle"><strong>{car.name}</strong><span>{t('Knolling View')}</span></div>
        <div className="flatTools" role="group" aria-label={t('Knolling View')}>
          <button type="button" className="flatBack" onClick={v.toggleKnoll}><ArrowLeft size={17}/>{t('Back')}</button>
          <Icon icon={Minus} label={t('Zoom out')} onClick={()=>v.zoom(1/1.2)}/>
          <Icon icon={Plus} label={t('Zoom in')} onClick={()=>v.zoom(1.2)}/>
          <Icon icon={RotateCcw} label={t('Reset view')} onClick={v.reset}/>
        </div>
      </>}
      {!v.knoll&&!v.loading&&!v.error&&!closing&&<div className="orbit">
        {!film&&
          <button type="button" className={'icon xray'+(v.xray?' active':'')} aria-label={t('X-ray')} title={t('X-ray')} aria-pressed={v.xray} onClick={v.toggleXray}>
            <ScanLine size={18}/>{t('X-ray')}
          </button>}
        <Icon icon={Plus} label={t('Zoom in')} onClick={()=>v.zoom(1.2)}/>
        <Icon icon={Minus} label={t('Zoom out')} onClick={()=>v.zoom(1/1.2)}/>
        {film&&<button type="button" className={'icon xray'+(labels?' active':'')} aria-label={t('Part labels')} title={t('Part labels')}
          aria-pressed={labels} onClick={()=>setLabels(!labels)}><Tags size={18}/>{t('Labels')}</button>}
        <Icon icon={RotateCcw} label={t('Reset view')} onClick={v.reset}/>
      </div>}
      {v.inspecting&&!modeDisabled&&<PartInspector {...{v,car,lang,track,watchChapter,choosePart}}/>}
      {!film&&!inside&&!v.knoll&&<ShowroomDock {...{car,v,choosePart,staged,focus,percentage,mobile}} transparent={<Transparency v={v} inspection/>} tour={<button className="scTour" aria-label={t('Guided Tour')} title={t('Guided Tour')} disabled={modeDisabled} onClick={switchMode}><Play size={19}/><span>{t('Animation')}</span></button>}/>}
      <div className="dock" hidden={!film}>
        <Transport {...{car,v,track,lang,index,film,cc,setCC}}/>
      </div>
      {v.preview&&<progress className="loadMeter previewProgress" aria-label={t('Loading vehicle')}
        value={v.progress} max={100}/>}
      {v.switching&&!v.preview&&<VehicleLoading car={car} progress={v.progress} status={status}/>}
    </section>
    <div className="tray" hidden={!film}>
      <Chapters key={car.id} {...{v,track,lang,index,film,cc,focus}}/>
    </div>
    <audio {...v.audioProps}/>
    {sheet==='specs'&&<Sheet title={t('Vehicle specs')} close={close}>
      <Specs car={car} image={image(car.id)}/>
    </Sheet>}
    {mobile&&sheet==='more'&&<ViewerMenu {...{car,v,open,close}}/>}
    {sheet==='cars'&&<VehiclePicker car={car} choose={c=>navigate({car:c})} close={close}/>}
    {sheet==='language'&&<LanguageSheet lang={lang} select={code=>navigate({lang:code})} close={close}/>}
    {sheet==='settings'&&<Settings close={close} showAbout={!mobile} showWelcome={()=>open('welcome')} beforeReload={savePlayback}>
      <div className="vehicleVolume">
        <label className="row" htmlFor="vehicleVolume">{t('Vehicle sounds')}<span>{v.effects}%</span></label>
        <input type="range" id="vehicleVolume" value={v.effects} aria-valuetext={v.effects+'%'}
          style={{'--progress':v.effects+'%'}} onChange={e=>v.changeEffects(e.target.valueAsNumber)}/>
        <p>{t('Adjust engine, door and assembly sounds separately from narration.')}</p>
      </div>
    </Settings>}
    {sheet==='welcome'&&<Welcome close={close}/>}
    {sheet==='about'&&<About close={close}/>}
  </main>
    </TourDialogs.Provider>
  </LanguageContext.Provider>
}
createRoot(document.getElementById('root')).render(<App/>)
