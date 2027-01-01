import narration from './animation/narration.json' with {type:'json'}

// The player and offline manifest must agree on the complete URL. Keep
// original file paths for local export, and unchanged cache keys for voices
// whose mix did not change. Both ./media/... and media/... are valid here.
export function playbackFile(path) {
  const file=path.replace(/^\.\//,'')
  if (!file.startsWith('media/') || !file.endsWith('.mp3') || file.startsWith('media/rav4-')) return path
  if (file==='media/is350-en.mp3') return path+'?v=pearl2-2025'
  if (file.startsWith('media/x6-')) return path+'?v=f96-s63'
  if (file.startsWith('media/g700-')) return path+'?v=amg-g63-2020'
  if (file.startsWith('media/rs5-')) return path+'?v=pearl2-coupe'
  if (file.startsWith('media/chiron-') || file.startsWith('media/divo-')) return path+'?v=signature-intro'
  const track=/^media\/([^-]+)-(.+)\.mp3$/.exec(file)
  if (track && narration.breaks[track[1]]?.[track[2]]) return path+'?v=read-1'
  if (/^media\/(juniper|cybertruck|model3|models|modelx)-/.test(file)) return path + '?v=pearl2-savings'
  if (file.startsWith('media/4runner-')) return path+'?v=iforce-max'
  return path+'?v=pearl2'
}
