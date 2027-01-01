import * as T from 'three'
import {lexusExhaustOutlets} from '../cars/lexusExhaust.js'

// The chassis supplies its fitted dimensions, including the alternate tips
// used by imported shells. Coordinates are in assembled metres, +X aft.
const slopes={
  accord:.6,civic:.6,hrv:.8,highlander:1,grandhighlander:.751,explorer:.8,edge:.536,
  elantra:.922,kona:.355,venue:.484,tucson:.873,sonata:.885,sonatahybrid:.6,pilot:1,
}
const sides=[1,-1]
export function exhaustPorts(id,{tip:[x,y,z],tips,tipRadius:r=.04,tipPitch=2.25*r,tipAxis,outerTipInset=0,downTip}){
  const down=slopes[id]??0
  const stream=[Math.sqrt(1-down*down),-down,0]
  const port=(w,dx=0)=>({center:[x+dx,y,w],dir:stream})
  if(id==='is500'||id==='is350')return sides.flatMap(s=>lexusExhaustOutlets(id,s))
  if(id==='4runner')return [{center:[x,y,z],dir:[.614,-.13,-.779]}]
  if(id==='amggt3'||id==='g700'){
    const [aft,up,out]=tipAxis??[0,0,1]
    return sides.flatMap(s=>(id==='g700'?[-tipPitch/2,tipPitch/2]:[0]).map(dx=>
      ({center:[x+dx,y,s*z],dir:[aft,up,s*out]})))
  }
  if(id==='zr1')return [-.177,-.059,.059,.177].map(w=>port(w))
  if(id==='gt3rs')return sides.map(s=>port(s*.061))
  if(id==='grcorolla')return [port(-z),port(0,.007),port(z)]
  // Two tips in a single recess, rather than one on each side.
  if(id==='miata'||id==='sonatahybrid'||id==='palisade'){
    const pitch=id==='miata'?r*2.322:id==='sonatahybrid' ? .068 : tipPitch
    return sides.map(s=>port(z+s*pitch/2))
  }
  if(tips===1)return [port(z)]
  if(tips===3)return [-1,0,1].map(i=>port(z+i*tipPitch))
  if(tips===4){
    const ports=sides.flatMap(s=>sides.map(k=>{
      const w=k*tipPitch/2
      return port(s*z+w,id==='k5'?-.019-s*.18*w:k===s?-outerTipInset:0)
    }))
    if(downTip)for(const s of sides)ports.push({center:[downTip[0],downTip[1],s*downTip[2]],dir:[0,-1,0]})
    return ports
  }
  return sides.map(s=>port(s*z))
}

// Analytic, camera-facing mist. All outlets share one draw, no texture,
// simulation history or per-frame particle allocation. The shader starts
// each wisp at the lip, lets it entrain air, then dissipates it as it rises.
function condensation(ports){
  const count=18,origins=[],axes=[],phases=[]
  ports.forEach(({center,dir=[1,0,0]},j)=>{
    for(let i=0;i<count;i++){
      origins.push(...center)
      axes.push(...dir)
      phases.push((i+j*.31)/count,j*2.4+i*17.3)
    }
  })
  const geometry=new T.InstancedBufferGeometry()
  geometry.setIndex([0,1,2,2,3,0])
  geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  for(const [name,values,size] of [['origin',origins,3],['axis',axes,3],['phase',phases,2]])
    geometry.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(values),size))
  geometry.instanceCount=ports.length*count
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,
    uniforms:{clock:{value:0},strength:{value:0},speed:{value:1}},
    vertexShader:`
      attribute vec3 origin, axis;
      attribute vec2 phase;
      uniform float clock, strength, speed;
      varying vec2 p;
      varying float alpha, twist;
      void main(){
        float t=fract(clock*0.83*speed+phase.x);
        float travel=t*(1.12-0.38*t);
        float eddy=phase.y+clock*2.4;
        vec3 centre=origin+axis*travel;
        // Downturned tips flatten into the air above the ground.
        centre.y=max(0.065,centre.y)+0.21*t*t;
        centre.x+=max(0.0,-axis.y*travel-origin.y+0.065);
        centre+=t*vec3(.051*cos(eddy),.045*sin(eddy),.075*sin(eddy*.7));
        float radius=.052+t*(.23+.05*sin(eddy));
        vec4 eye=modelViewMatrix*vec4(centre,1.);
        eye.xy+=position.xy*radius;
        gl_Position=projectionMatrix*eye;
        p=position.xy;
        twist=eddy+3.*t;
        alpha=strength*smoothstep(.0,.075,t)*(1.-smoothstep(.14,1.,t))*(.18+.05*sin(eddy));
      }`,
    fragmentShader:`
      varying vec2 p;
      varying float alpha, twist;
      void main(){
        vec2 q=p+.10*sin(p.yx*5.+twist);
        float density=max(0.,1.-dot(q,q));
        gl_FragColor=vec4(.32,.38,.44,alpha*density*density);
        #include <colorspace_fragment>
      }`,
  })
  const mist=new T.Mesh(geometry,material)
  mist.name='Exhaust condensation'
  mist.frustumCulled=false
  return mist
}

export function createIdle(ports){
  let mist
  return {
    get mist(){return mist?.visible?mist:null},
    update(parent,time,activity,showExhaust=true){
      // Match the hybrid's gradual shutdown and restart, even while muted.
      const power=activity?.engineGain??activity?.combustion??0
      if(mist)mist.visible=false
      if(!power||!ports.length)return 0
      if(showExhaust){
        mist??=condensation(ports)
        if(mist.parent!==parent)parent.add(mist)
        mist.visible=true
        const {clock,strength,speed}=mist.material.uniforms
        clock.value=time
        strength.value=power/Math.pow(ports.length,.25)
        speed.value=Math.sqrt((activity.rpm||750)/750)
      }
      // Small displacement at the rubber engine mounts. Never shake the
      // camera or move the wheels relative to the contact patch.
      const crank=activity.crank??time*2*Math.PI
      return power*(.0012*Math.sin(2*crank)+.0004*Math.sin(3*crank+.7))
    },
    dispose(){
      if(!mist)return
      mist.removeFromParent()
      mist.geometry.dispose()
      mist.material.dispose()
      mist=null
    },
  }
}
