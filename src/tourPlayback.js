import {createContext} from 'react'

// One gate per car, language and mode. A replacement sheet can take the hold
// before the outgoing sheet's microtask runs. Never resume a previous source.
export const TourDialogs=createContext(null)

export function tourDialogs(ref){
  let depth=0, resume=false, mounted=true
  return {
    mount(){mounted=true;return ()=>{mounted=false;resume=false}},
    hold(){
      const audio=ref.current
      if(!audio)return
      depth+=1
      if(depth===1 && !audio.paused){
        resume=true
        audio.pause()
      }
      return ()=>{
        --depth
        queueMicrotask(()=>{
          if(!mounted||depth||!resume||ref.current!==audio)return
          resume=false
          if(audio.paused&&!audio.ended)audio.play().catch(()=>{})
        })
      }
    },
    wasPlaying(){return resume||ref.current?.paused===false},
    takeResume(){
      const play=resume
      resume=false
      return play
    }
  }
}

const bookmarkKey='enhanced-update-tour-quality-bookmark'

// Consume on this reload only. A different visit or a different narration
// must not pick up the old timestamp or autoplay intent.
export function saveTourBookmark(id,lang,time,cc,playing){
  try{
    sessionStorage.setItem(bookmarkKey,JSON.stringify({id,lang,time,cc,playing,when:Date.now()}))
  }catch{}
}

export function takeTourBookmark(id,lang){
  try{
    const value=sessionStorage.getItem(bookmarkKey)
    sessionStorage.removeItem(bookmarkKey)
    if(!value||performance.getEntriesByType('navigation')[0]?.type!=='reload')return
    const item=JSON.parse(value)
    if(item?.id===id&&item.lang===lang&&Number.isFinite(item.time)&&item.time>=0&&
      typeof item.cc==='boolean'&&typeof item.playing==='boolean'&&Date.now()-item.when<120000)return item
  }catch{}
}
