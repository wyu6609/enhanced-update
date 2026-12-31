import React,{useState} from 'react'
import {ChevronDown,RotateCcw} from 'lucide-react'
import {useText} from './uiText.js'
import {commonText} from './commonText.js'
const key='autoschema-interface-accent',fallback='#e40920'
const valid=value=>/^#[0-9a-f]{6}$/i.test(value||'')
function saved(){try{const value=localStorage.getItem(key);return valid(value)?value:fallback}catch{return fallback}}
function apply(value,save=true){
  if(!valid(value))return
  const root=document.documentElement
  root.style.setProperty('--interface-accent',value)
  const rgb=[1,3,5].map(i=>parseInt(value.slice(i,i+2),16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4)
  root.style.setProperty('--interface-on-accent',rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722>.179?'#111111':'#ffffff')
  if(save)try{localStorage.setItem(key,value)}catch{}
}
apply(saved(),false)
export function AccentSettings(){
  const t=useText(commonText)
  const [color,setColor]=useState(saved)
  const [draft,setDraft]=useState(color.toUpperCase())
  function choose(value){if(!valid(value))return;setColor(value);setDraft(value.toUpperCase());apply(value)}
  return <details className="accentSettings">
    <summary><span className="accentDot" style={{background:color}}/>{t('Interface color')}<ChevronDown size={18} aria-hidden="true"/></summary>
    <div className="accentFields">
      <input type="color" value={color} aria-label={t('Interface color')} onInput={e=>choose(e.currentTarget.value)} onChange={e=>choose(e.currentTarget.value)}/>
      <input type="text" value={draft} aria-label="HEX" maxLength={7} spellCheck={false} onChange={e=>{const v=e.target.value;setDraft(v);if(valid(v)){setColor(v);apply(v)}}} onBlur={()=>setDraft(color.toUpperCase())}/>
      <button type="button" onClick={()=>choose(fallback)} aria-label={t('Reset color')} title={t('Reset color')}><RotateCcw size={17}/></button>
    </div>
    <p>{t('Choose any color or enter a HEX value.')}</p>
  </details>
}
