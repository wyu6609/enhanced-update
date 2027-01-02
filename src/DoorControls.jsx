import React,{useEffect,useRef,useState} from 'react'
import {X,Zap} from 'lucide-react'
import {useText} from './uiText.js'
import {viewerText} from './viewerText.js'

// Top views for the side doors, profiles for the hinged lids.
const drawings={
  roof:'M2 16v-4l5-1 3-4m8 4h3l1 5h-2M7 16h9M3 16a2 2 0 1 0 4 0 2 2 0 1 0-4 0Zm13 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0ZM10 7q5-5 10 1m-4 0h4V4',
  front:'M8 18V8l2-4h4l2 4v10l-1 2H9l-1-2ZM8 8l-6 4v3m14-7 6 4v3M9 9h6M9 16h6',
  rear:'M8 18V8l2-4h4l2 4v10l-1 2H9l-1-2ZM8 13l-6 4v2m14-6 6 4v2M9 9h6M9 16h6',
  wings:'M7 17v-4l2-4h6l2 4v4H7Zm0-4-2-7-3-2m15 9 2-7 3-2M9 17v2m6-2v2',
  hatch:'M2 16v-4l4-1 3-4h7l4 5h2v4h-2M16 7l6-3M7 16h9M3 16a2 2 0 1 0 4 0 2 2 0 1 0-4 0Zm13 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0Z',
  hood:'M3 16H2v-4l4-1 4-4h6l4 5h2v4h-2M6 11 1 6M7 16h9M3 16a2 2 0 1 0 4 0 2 2 0 1 0-4 0Zm13 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0Z',
  driving:'M12 5a15 15 0 0 0 0 14C26 19 26 5 12 5ZM2 9l6-3M2 12.5l5-2.5M2 16l5-2.5M2 20l6-3',
  high:'M12 5a15 15 0 0 0 0 14C26 19 26 5 12 5ZM2 6h6M2 10h5M2 14h5M2 18h6',
}
function PanelIcon({name}){
  if(name==='port')return <Zap size={21} aria-hidden="true"/>
  return <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" stroke="currentColor"
    fill="none" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={drawings[name]}/></svg>
}

export function DoorControls({v}){
  const t=useText(viewerText)
  const [expanded,setExpanded]=useState(false)
  const root=useRef(null), trigger=useRef(null)
  const {keys,hatchLabel}=v.panels
  const labels={front:'Front doors',rear:'Rear doors',wings:'Falcon wings',hatch:hatchLabel,hood:'Hood',port:'Charge port'}
  const active=key=>!!v.doorTargets?.[key]
  const all=keys.every(key=>key==='roof'||active(key))
  labels.roof=active('roof')?'Open roof':'Close roof'
  const lit=v.headlights!=='off'
  function dismiss(){
    setExpanded(false)
    trigger.current?.focus({preventScroll:true})
  }
  useEffect(()=>{
    if(!expanded)return
    const outside=e=>{if(!root.current?.contains(e.target))setExpanded(false)}
    const escape=e=>{
      if(e.key==='Escape'){
        e.preventDefault()
        e.stopPropagation()
        dismiss()
      }
    }
    document.addEventListener('pointerdown',outside,true)
    document.addEventListener('focusin',outside,true)
    document.addEventListener('keydown',escape,true)
    return ()=>{
      document.removeEventListener('pointerdown',outside,true)
      document.removeEventListener('focusin',outside,true)
      document.removeEventListener('keydown',escape,true)
    }
  },[expanded])
  return <div ref={root} className="doorControls">
    <button ref={trigger} className={'icon doorToggle'+(expanded||lit||keys.some(active)?' active':'')}
      type="button" title={t('Doors and lights')} aria-label={t('Doors and lights')}
      aria-expanded={expanded} aria-controls={expanded?'door-options':undefined}
      onClick={()=>setExpanded(open=>!open)}>
      <PanelIcon name="front"/>
    </button>
    {expanded&&<div className="doorPopover" id="door-options" role="group" aria-label={t('Doors and lights')}>
      <div className="doorHeading">
        <strong>{t('Doors')}</strong>
        <button type="button" className="doorAll" onClick={()=>v.moveDoor('all')}>{t(all?'Close all':'Open all')}</button>
        <button type="button" className="dismissDoors" aria-label={t('Close controls')} onClick={dismiss}><X size={17}/></button>
      </div>
      <div className="panelChoices">
        {keys.map(key=><button key={key} type="button" aria-pressed={active(key)} onClick={()=>v.moveDoor(key)}>
          <PanelIcon name={key}/><span>{t(labels[key])}</span>
        </button>)}
      </div>
      <div className="panelChoices lightChoices">
        <button type="button" aria-pressed={lit} onClick={()=>v.switchLights('driving')}
          title={t('Headlights and taillights')}>
          <PanelIcon name="driving"/><span>{t('Driving lights')}</span>
        </button>
        <button type="button" aria-pressed={v.headlights==='high'} onClick={()=>v.switchLights('high')}>
          <PanelIcon name="high"/><span>{t('High beams')}</span>
        </button>
      </div>
    </div>}
  </div>
}
