import {BufferAttribute,DynamicDrawUsage,MathUtils} from 'three'
const {smoothstep,lerp:mix}=MathUtils

// The donor is authored roof-up. Keep immutable rest coordinates so a tap
// midway through the travel retraces the same bows and never adds drift.
export function rigTop(top,panes){
  const surfaces=[...top.children,...panes].map(mesh=>{
    const g=mesh.geometry,p=g.attributes.position
    const rest=p.array.slice(),pane=panes.includes(mesh)
    const front=new Float32Array(p.count),back=new Float32Array(p.count)
    if(!pane)for(let j=0;j<p.count;j++){
      const x=p.getX(j),y=p.getY(j),z=p.getZ(j)
      front[j]=smoothstep(y,1.024,1.135)*(1-smoothstep(x,.71,.91))
      back[j]=smoothstep(x,.81,.925)*(1-smoothstep(Math.abs(z),.413,.5))
    }
    p.setUsage(DynamicDrawUsage)
    if(!pane)g.setAttribute('normal',new BufferAttribute(new Float32Array(rest.length),3).setUsage(DynamicDrawUsage))
    return {g,p,rest,pane,front,back}
  })
  let last
  function set(value){
    if(value===last)return
    last=value
    const raise=smoothstep(value,0,.76),glass=smoothstep(value,.76,1)
    const fold=1-raise
    const turn=Math.PI*Math.min(1,value/.76)
    // The glass backlight pivots as a rigid pane. The fabric around its
    // perimeter follows the same motion and blends into the fixed skirt.
    const angle=.487*fold,cos=Math.cos(angle),sin=Math.sin(angle)
    const reach=Math.cos(turn),lift=Math.sin(turn)
    const bowX=.828-.068*raise,bowY=.884+.316*raise
    for(const {g,p,rest,pane,front,back} of surfaces){
      const a=p.array
      if(pane)g.setDrawRange(0,glass?g.index.count:0)
      for(let i=0;i<a.length;i+=3){
        const x=rest[i],y=rest[i+1],z=rest[i+2]
        if(pane){
          // Drop the frameless window into its own door before unlatching.
          a[i+1]=mix(.799,y,glass)
          a[i+2]=mix(Math.sign(z)*.709,z,glass)
          continue
        }
        // Anchored rear skirt, moving centre bow and folding front rail.
        const f=front[i/3],b=back[i/3]
        const length=(.76-x)*(1-.17*fold)
        const deck=.852+.095*(x-.76)
        const dx=x-1.217,dy=y-.952
        const baseX=mix(mix(.842+.84*(x-.76),x,raise),1.217+dx*cos-dy*sin,b)
        const baseY=mix(mix(deck,y,raise),.952-.08*fold+dx*sin+dy*cos,b)
        a[i]=mix(baseX,bowX+length*reach,f)
        a[i+1]=mix(baseY,bowY+length*lift+(y-1.2)*(.25+.75*raise),f)
        a[i+2]=z*(1+.105*f*fold)
      }
      p.needsUpdate=true
      if(!pane)g.computeVertexNormals()
      g.computeBoundingBox()
      g.computeBoundingSphere()
    }
  }
  set(0)
  top.userData.softTop=set
}
