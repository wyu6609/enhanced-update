// Normal vehicle pages load progressively. Diagnostics and comparison
// controls are independent of the production default.
const query=new URLSearchParams(location.search)
const local=location.hostname==='127.0.0.1'||location.hostname==='localhost'
const testBuild=local&&import.meta.env?.VITE_FLEET_PREVIEW==='1'
const flag=local?query.get('pilot'):null
const compare=local&&!flag&&query.get('debug')==='perf'
export const progressiveFor=id=>!compare&&(!flag||flag==='fleet'||flag==='vehicles'||flag===id)
export const assembledTest=local&&(query.get('assembled')==='1'||
  testBuild&&!compare&&!query.has('assembled'))
const enabled=!!flag||testBuild||query.get('debug')==='perf'

export function beginLoad(id,warm){
  if(!enabled)return
  const list=window.__vehiclePerf??=[]
  const start=performance.now()
  const row={id,warm:!!warm,start,stages:{},frames:[],pilot:false}
  if(list.length>=12)list.shift()
  list.push(row)
  function mark(key){
    const now=performance.now()
    row.stages[key]=Math.round((now-start)*10)/10
  }
  function frame(key,canvas){
    if(!canvas.width||!canvas.height||document.hidden)return
    mark(key)
    row.frames.push({key,width:canvas.width,height:canvas.height})
    requestAnimationFrame(()=>{
      if(row.cancelled)return
      mark(key+'AfterPaint')
      if(key==='full'){
        row.resources=performance.getEntriesByType('resource')
          .filter(r=>r.name.includes('/'+id+'/')&&/\.(bin|glb|dat)(\?|$)/.test(r.name))
          .map(r=>({file:new URL(r.name).pathname,bytes:r.transferSize,ms:Math.round(r.duration)}))
        console.info('[vehicle performance]',JSON.stringify(row))
      }
    })
  }
  return {row,mark,frame}
}
