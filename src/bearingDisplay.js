// Keep unchanged controls out of the style/layout work for a moving camera.
export function updateBearingDisplay(current,compass,views,angle,rotating){
  if(!current)return
  const text=angle+'\u00b0',spin=String(rotating)
  if(current.textContent===text&&current.dataset.spin===spin)return
  if(current.dataset.spin!==spin)current.dataset.spin=spin
  if(current.textContent!==text){
    current.textContent=text
    if(compass)compass.style.transform='rotate('+angle+'deg)'
  }
  for(const button of views?.children??[]){
    const pressed=String(!rotating&&angle===Number(button.dataset.angle))
    if(button.getAttribute('aria-pressed')!==pressed)button.setAttribute('aria-pressed',pressed)
  }
}
