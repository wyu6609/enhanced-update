import {BufferGeometry,Float32BufferAttribute} from 'three'
import {X,Z,add} from '../cars/castings.js'

// SE wheel at the upper left of the US guide, p. 20. A central crease
// divides two sloped planes on each of five solid, flared spokes.
export function edgeWheel({wheel,B,lip,color,edge,rot}){
  const points=[],triangles=[]
  const rings=[[.05,.017,.065],[.071,.023,.078],[.093,.028,.091],
    [.15,.035,.102],[.182,.041,.106],[.199,.049,.105],[B-.009,.072,lip]]
  for(const [x,w,z] of rings){
    const loop=[[-1,-.012],[-.934,-.005],[-.87,-.005],[-.075,.002],
      [0,.004],[.075,.002],[.87,-.005],[.934,-.005],[1,-.012],[.988,-.025],
      [-.988,-.025],[-1,-.012]]
    const start=points.length/3
    for(const [u,d] of loop)points.push(x-Math.abs(u)**3*.009,u*w,z+d)
    if(start)for(let j=0;j<loop.length-1;j++){
      const k=start+j,m=k-loop.length
      triangles.push(m,k,k+1,m,k+1,m+1)
    }
  }
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(points,3))
  geometry.setIndex(triangles)
  geometry.computeVertexNormals()
  for(let i=0;i<5;i++){
    const a=2*Math.PI*(i+.5)/5
    wheel.put(geometry.clone(),color,null,rot(Z,a))
    wheel.path(edge,rings.map(([x,,z])=>[Math.cos(a)*x,Math.sin(a)*x,z+.004]),.0013,16,5)
  }
  geometry.dispose()
}

// The 2.0 AWD's single transverse rear can and bent pipes follow the parts
// drawing. Locations within the overhang are estimates from the rear photos.
export function edgeSilencer({item,join,axis:a,running:r}){
  const steel=0x89939c,silver=0xc4c8ca,dark=0x191d20
  const [tx,ty,tz]=r.tip,cx=tx-.264,cy=ty+.087
  const can=item('Rear exhaust Y-pipe','exhaust',[.39,-.116,0])
  can.path(steel,[join,[a-.047,.421,-.233],[a+.134,.419,-.309],
    [cx-.236,cy,-.278],[cx-.133,cy,-.278]],.031,30,12)

  for(const s of [-1,1]){
    const muffler=item((s>0?'Left':'Right')+' rear silencer','exhaust',[.43,-.19,s*.39])
    can.path(steel,[[cx-.133,cy,-.278],[cx-.183,cy,-.064],[cx-.145,cy,.254*s]],.029)
    muffler.box(steel,[cx,cy,.27*s],[.29,.154,.256],.056)
    for(const d of [-1,1])muffler.box(silver,[cx+d*.114,cy,.27*s],[.012,.16,.26],.005)
    const tip=item((s>0?'Left':'Right')+' Exhaust outlet trim','exhaust',[.52,-.113,s*.547])
    const end=[tx,ty,tz*s]
    tip.path(steel,[[cx,cy,.392*s],[cx+.037,cy,.473*s],
      [tx-.14,ty+.012,(tz-.012)*s],[tx-.08,ty,tz*s],end],.032,20,14)
    const direction=[1,0,0]
    tip.lathe(silver,end,direction,[[.032,-.09],[.048,-.056],[.048,.012],[.044,.012],[.044,-.019]],28)
    tip.disk(dark,add(end,direction,-.016),direction,.044,.002,28)
    can.rod(steel,[cx-.048,cy,.393*s],[cx-.048,cy+.047,.506*s],.006)
    can.disk(dark,[cx-.048,cy+.047,.506*s],X,.022,.019)
  }
}
