import {useText} from './uiText.js'
import {modelCreditGroups} from './modelCredits.js'
import {commonText} from './commonText.js'
import React,{useState,useEffect,useRef} from 'react'
import {Play,MessageSquare,ArrowRight,X,Check,CarFront,Github,UserRound,ArrowUpRight,Box,ChevronDown} from 'lucide-react'
import {presets,graphicsSettings,saveGraphics} from './renderQuality.js'
import {languages,langCode} from './languageOptions.js'
import {persist} from './storage.js'
import {AccentSettings} from './accentSettings.jsx'
import {TourDialogs} from './tourPlayback.js'

export function Brand(){
  const t=useText(commonText)
  return <a className="brand" href="./" aria-label={t('AutoSchema3D showroom')}><CarFront size={26}/><span>AutoSchema<b>3D</b></span></a>
}

export function Icon({icon:Symbol,label,active=false,...props}){
  return <button type="button" className={'icon'+(active?' active':'')} aria-label={label} title={label} {...props}>
    <Symbol size={20} strokeWidth={1.85}/>
  </button>
}

export function Sheet({title,close,children}){
  const t=useText(commonText)
  const playback=React.useContext(TourDialogs)
  React.useLayoutEffect(()=>playback?.hold(),[playback])
  const dialog=useRef()
  React.useLayoutEffect(()=>{
    const node=dialog.current
    const opener=document.activeElement
    node.showModal()
    return ()=>{
      node.close()
      if(opener?.isConnected)opener.focus({preventScroll:true})
    }
  },[])
  return <dialog ref={dialog} aria-label={title} onCancel={close} onClick={e=>{if(e.target===e.currentTarget)close()}}>
    <div className="sheet">
      <div className="row"><h2>{title}</h2><Icon icon={X} label={t('Close')} onClick={close}/></div>
      {children}
    </div>
  </dialog>
}


export function Welcome({close,startup=false}){
  const t=useText(commonText)
  return <Sheet title={t('AutoSchema3D Beta')} close={close}>
    <div className="betaNotice">

      <strong>{t('BETA')}</strong>
      <h2>{t('Welcome to')}<br/>AutoSchema3D</h2><p className="welcomeTagline">Interactive 3D Automotive Engineering Showroom</p><div className="welcomeCar"><img src="./showroom/hero/modelx.webp" alt="Tesla Model X Plaid cutaway"/></div><div className="welcomeFeatures"><span><CarFront size={20}/><b>3D Cutaway Views</b></span><span><Box size={20}/><b>Interactive Engineering</b></span><span><Play size={20}/><b>Guided Animations</b></span></div>
      <button className="primary apply" onClick={close}>{startup?<>{t('Explore showroom')} <ArrowRight size={18} aria-hidden="true"/></>:t('Close')}</button>
      <footer className="welcomeLegal">
      <p>{t('Vehicle models and animations are continuously being refined. Some details may differ from real-world specifications.')}</p>
      <small>{t('For repairs, follow the manufacturer’s service manual.')}</small>
      <small>{t('Vehicle names, logos, trademarks and designs belong to their respective owners. AutoSchema3D is independent and is not affiliated with, sponsored by or endorsed by any vehicle manufacturer. Third-party assets remain subject to their respective licenses.')}</small>
      </footer>
    </div>
  </Sheet>
}

export function Settings({close,showAbout=true,showWelcome,children,beforeReload}) {
  const t=useText(commonText)
  const current=graphicsSettings().preset
  const [quality,choose]=useState(current)
  return <Sheet title={t('Display settings')} close={close}>
    <h3>{t('Graphics quality')}</h3>
    <div className="quality">{presets.map(q=><button key={q} aria-pressed={q===quality} onClick={()=>choose(q)}>{t(q)}</button>)}</div>
    <p>{t(({Auto:'Match resolution to this device.',Low:'Lower resolution in motion. A sharper view at rest on phones.',Medium:'Smooth edges with moderate GPU use.',High:'Maximum detail with adaptive resolution up to 3×.'})[quality])}</p>
    {current!==quality && <button className="primary apply" onClick={()=>{saveGraphics({preset:quality,adaptive:true}); beforeReload?.(); location.reload()}}>{t('Apply and reload')}</button>}
    <AccentSettings/>
    {children}
    {showAbout&&<section className="about" aria-labelledby="about-title">
      <h3 id="about-title">{t('About AutoSchema3D')}</h3>
      {showWelcome&&<button className="showWelcome" aria-haspopup="dialog" onClick={showWelcome}>
        <MessageSquare size={19} aria-hidden="true"/>{t('Show welcome message')}
      </button>}
      <AboutLinks/>
    </section>}
  </Sheet>
}

function AboutLinks(){
  const t=useText(commonText)
  return <>
    <a href="https://github.com/wyu6609" target="_blank" rel="noopener noreferrer">
      <UserRound size={19} aria-hidden="true"/>
      <span>{t('Created by William Yu')}<small>@wyu6609</small></span>
      <ArrowUpRight size={17} aria-label={t('Opens in a new tab')}/>
    </a>
    <a href="https://github.com/wyu6609/AutoSchema3D" target="_blank" rel="noopener noreferrer">
      <Github size={19} aria-hidden="true"/>
      <span>{t('GitHub repository')}<small>wyu6609/AutoSchema3D</small></span>
      <ArrowUpRight size={17} aria-label={t('Opens in a new tab')}/>
    </a>
    <a href="https://wyu6609.github.io/AutoSchema3D/" target="_blank" rel="noopener noreferrer"><CarFront size={19} aria-hidden="true"/><span>{t('Original interface')}<small>AutoSchema3D V1</small></span><ArrowUpRight size={17} aria-label={t('Opens in a new tab')}/></a>
    <details className="modelCredits">
      <summary><Box size={19} aria-hidden="true"/>{t('Model credits')}<ChevronDown size={17} aria-hidden="true"/></summary>
      <p>{t('Choose a model to view its source. License links include adaptation notes.')}</p>
      {modelCreditGroups.map(({make,credits})=>
        <section className="creditGroup" key={make} aria-label={make}>
          <h4 className="creditMake">{t(make)}</h4>
          <ul>
            {credits.map(({id,title,author,source,terms,notice,via,local,sharedWith})=>
              <li key={id}>
                <a className="modelSource" href={source} target="_blank" rel="noopener noreferrer">
                  <span>{title}
                    <small>{local?t('Blender file · Creator and license unverified'):author}</small>
                    {sharedWith&&<small>{t('Also used for {model}',{model:sharedWith})}</small>}
                  </span>
                  <ArrowUpRight size={15} aria-label={t('Opens in a new tab')}/>
                </a>
                {!local&&<div>
                  <a href={'./'+notice} target="_blank" rel="noopener noreferrer">{terms}</a>
                  {via&&<a href={via} target="_blank" rel="noopener noreferrer">Visionless</a>}
                </div>}
              </li>)}
          </ul>
        </section>)}
    </details>
  </>
}

export function About({close}){
  const t=useText(commonText)
  return <Sheet title={t('About AutoSchema3D')} close={close}>
    <div className="about"><AboutLinks/></div>
  </Sheet>
}

const languageNames={en:'English',cmn:'Mandarin',zh:'Cantonese',hi:'Hindi','bn-BD':'Bengali'}

export function LanguageSheet({lang,select,close}){
  const t=useText(commonText)
  return <Sheet title={t('Language and narration')} close={close}>
      {Object.entries(languages).map(([code,name])=><button className="option" key={code} aria-pressed={lang===code} onClick={()=>{
        persist('language',code);select(code);close()
      }}><span lang={langCode[code]}>{name}</span><small>{t(languageNames[code])!==name?t(languageNames[code]):''}</small>{lang===code&&<Check/>}</button>)}
    </Sheet>
}
