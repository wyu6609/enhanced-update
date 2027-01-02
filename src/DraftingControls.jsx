import React from 'react'
import {LayoutGrid,Check,Layers,Combine,MoveHorizontal,ChevronDown} from 'lucide-react'
import {useText} from './uiText.js'
import {viewerText} from './viewerText.js'
const presets=[[0,'Front'],[50,'3/4 view'],[90,'Side'],[180,'Rear']]
export function DraftingPresets({v}){
 const t=useText(viewerText)
 return <div className="draftPresets" ref={v.views} role="group" aria-label={t('Camera angles')}>
  {presets.map(([yaw,label])=><button key={yaw} data-angle={yaw} disabled={v.loading||!!v.error} onClick={()=>v.steer(yaw)}>{t(label)}</button>)}
 </div>
}
export function DraftingParts({car,v,choosePart,mobile}){
 const t=useText(viewerText)
 const [collapsed,setCollapsed]=React.useState(false)
 return <aside data-collapsed={mobile&&collapsed} className="draftParts" aria-label={t('Components')}>
  <div className="draftPartsHeading"><h2>{mobile?<button className="draftPartsToggle" aria-expanded={!collapsed} onClick={()=>setCollapsed(c=>!c)}>{t('Components')}<ChevronDown size={15}/></button>:t('Components')}</h2><small>{String(car.systems.length-1).padStart(2,'0')}</small></div>
  <div className="draftPartsList" hidden={mobile&&collapsed} role="group" aria-label={t('Components')}>
   {car.systems.map(([id,label],i)=><button key={id} aria-pressed={v.mode===id} disabled={v.loading||!!v.error} onClick={()=>choosePart(id)}>
    <img src={'./thumbs/'+car.id+'-'+id+'.webp'} alt="" loading="lazy" decoding="async" onError={e=>{e.currentTarget.style.visibility='hidden'}}/>
    <span>{t(label)}</span>{v.mode===id?<Check size={16}/>:<small>{String(i).padStart(2,'0')}</small>}
   </button>)}
  </div>
  {!mobile&&<button className="draftXray" role="switch" aria-checked={v.xray} disabled={v.loading||!!v.error} onClick={v.toggleXray}><span>{t('X-ray')}</span><i aria-hidden="true"/></button>}
 </aside>
}
export function DraftingDock({v,staged,percentage,transparent,tour,mobile}){
 const t=useText(viewerText),disabled=v.loading||!!v.error
 return <div className="draftDock" data-mobile-xray={mobile&&v.wholeCarXray}>
  <button className="scSpin draftRotation" aria-label={t(v.spin?'Pause rotation':'Auto rotate')} aria-pressed={v.spin} disabled={disabled} onClick={()=>v.rotate(!v.spin)}>
   <svg viewBox="0 0 24 24" width="25" height="25" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 7V3m0 4h-4M20 7a9 9 0 1 0 1 8"/>{v.spin?<path d="M10 9v6m4-6v6"/>:<path d="m9 15 6-6"/>}</svg><span>{t('Auto rotate')}</span><i/>
  </button>
  <div className="draftBearing" aria-hidden="true"><svg><path ref={v.compass}/></svg><output ref={v.heading}/></div>
  {(!v.wholeCarXray||mobile)&&<div className="draftSpread">
   <div className="draftAssembly">
   <button className="primary" aria-label={t(percentage?'Assemble':'Explode')} disabled={disabled||v.wholeCarXray} onClick={v.toggle}>{percentage?<Combine size={18}/>:<Layers size={18}/>}<span>{t(percentage?'Assemble':'Explode')}</span></button>
   {!v.wholeCarXray&&<button type="button" className="knollButton" title={t('Knolling View')}
     aria-label={t('Knolling View')} aria-pressed={v.knoll} disabled={disabled} onClick={v.toggleKnoll}>
     <LayoutGrid size={18} aria-hidden="true"/>
   </button>}
   </div>
   {mobile&&v.wholeCarXray?<div className="draftInlineTransparency">{transparent}</div>:<><input type="range" min="0" max="100" value={percentage} aria-label={t('Part separation')} aria-valuetext={percentage+'%'} style={{'--progress':percentage+'%'}} disabled={disabled} onChange={e=>v.spread(e.target.valueAsNumber/100)}/><output>{percentage}%</output></>}
  </div>}
  {tour}
  {v.inspecting&&!(mobile&&v.wholeCarXray)&&<div className="draftTransparency">{transparent}</div>}
 </div>
}
