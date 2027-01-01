// Only publish a link when every narration for this vehicle is available.
// New entries keep the in-browser recorder until their videos are uploaded.
const releases=new Map()
for(const [tag,ids] of [
  ['films-rav4-v8',['rav4']],
  ['films-tours-v10',['f150','camry','crv','f90','g90','m3','rs3','rs5','miata']],
]){
  for(const id of ids)releases.set(id,tag)
}

export function filmDownload(id,lang){
  const release=releases.get(id)
  if(release)return 'https://github.com/wyu6609/AutoSchema3D/releases/download/'+release+'/AutoSchema3D-'+id+'-'+lang+'.mp4'
}
