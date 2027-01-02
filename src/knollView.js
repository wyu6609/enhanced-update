import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {profile,pack,pose,vortex} from './knollLayout.js'

const matrix=()=>new T.Matrix4()
const vec=()=>new T.Vector3()

// Use the same boundaries as the model's explode/pick system. RAV4 paint
// batches share an assembly key. Juniper shares GPU batches across assemblies.
export function inventory(car,group){
  group.updateWorldMatrix(true,true)
  const entries=car.assemblies??group.children.map(group=>({group,name:group.name}))
  const items=new Map()
  for(const {group:node,name,system,instances=[],key} of entries){
    let id=node.userData.assemblyKey||node
    if(/^(wheels|brakes|strut)$/.test(id)){
      const c=node.userData.ranges[0].bounds.getCenter(vec())
      id=(c.x<0?'Front ':'Rear ')+(c.z>0?'left ':'right ')+id
    }
    if(!items.has(id))items.set(id,{name:String(typeof id==='string'?id:name||key||'Assembly').replace(/([a-z])([A-Z])/g,'$1 $2'),system,nodes:[],instances:[]})
    const item=items.get(id)
    item.nodes.push({node,local:node.matrix.clone(),world:node.matrixWorld.clone(),auto:node.matrixAutoUpdate})
    for(const {mesh,instance} of instances){
      item.instances.push({mesh,instance,local:mesh.getMatrixAt(instance,matrix())})
    }
  }
  return [...items.values()]
}

function measure(items){
  const parts=[]
  for(const item of items){
    const box=new T.Box3()
    for(const n of item.nodes){
      const {node}=n
      n.local.copy(node.matrix)
      n.world.copy(node.matrixWorld)
      n.auto=node.matrixAutoUpdate
      n.inverse=null
      if(!node.visible)continue
      n.inverse=node.parent.matrixWorld.clone().invert()
      node.traverseVisible(m=>{
        if(!m.isMesh)return
        const source=m.isInstancedMesh?m:m.geometry
        if(!source.boundingBox)source.computeBoundingBox()
        // Morph bounds include the exploded endpoint, which would leave
        // large empty margins around installed RAV4 assemblies.
        const b=m.morphTargetInfluences?new T.Box3().setFromBufferAttribute(m.geometry.attributes.position):source.boundingBox.clone()
        box.union(b.applyMatrix4(m.matrixWorld))
      })
    }
    for(const n of item.instances){
      const {mesh,instance,local}=n
      mesh.getMatrixAt(instance,local)
      n.inverse=null
      if(!mesh.visible||!mesh.getVisibleAt(instance))continue
      n.inverse=mesh.matrixWorld.clone().invert()
      n.world=mesh.matrixWorld.clone().multiply(local)
      const b=new T.Box3()
      mesh.getBoundingBoxAt(mesh.getGeometryIdAt(instance),b)
      box.union(b.applyMatrix4(n.world))
    }
    if(!box.isEmpty())parts.push({...item,...profile(item.name,item.system,box)})
  }
  return parts
}

function contactSheet(parts,scene){
  const plane=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{opacity:{value:0}},
    vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 st;uniform float opacity;void main(){vec2 d=abs(st-.5)*2.; gl_FragColor=vec4(.04,.07,.11,opacity*(1.-smoothstep(.25,1.,length(d))));}'})
  const sheet=new T.InstancedMesh(plane,mat,parts.length)
  scene.add(sheet)
  return {
    fit(){
      parts.forEach((p,i)=>sheet.setMatrixAt(i,matrix().makeScale(p.width*1.26,1,p.depth*1.26)
        .premultiply(matrix().makeRotationFromQuaternion(p.rotation.clone().multiply(p.q.clone().invert())))
        .setPosition(p.target.x,-.003,p.target.z)))
      sheet.instanceMatrix.needsUpdate=true
      sheet.computeBoundingSphere()
    },
    fade(t){mat.uniforms.opacity.value=.105*t**5},
    dispose(){sheet.removeFromParent();sheet.dispose();plane.dispose();mat.dispose()}
  }
}

export function beginKnoll(active,scene,source,canvas,invalidate){
  // Refresh the load snapshot after the normal renderer has closed hinges
  // and restored installed geometry. Never decompose or round its matrices.
  active.group.updateWorldMatrix(true,true)
  active.inventory??=inventory(active.car,active.group)
  const parts=measure(active.inventory)
  const sheet=contactSheet(parts,scene)
  const camera=source.clone(),overhead=source.clone()
  const controls=new OrbitControls(overhead,canvas)
  controls.enabled=false
  controls.maxPolarAngle=Math.PI/2-.01
  controls.addEventListener('change',invalidate)
  const labels=new Map(),batches=new Map()
  for(const p of parts){
    for(const {node} of p.nodes)node.traverseVisible(m=>{if(m.isMesh)labels.set(m,p.name)})
    for(const {mesh,instance} of p.instances){
      if(!batches.has(mesh))batches.set(mesh,new Map())
      batches.get(mesh).set(instance,p.name)
    }
  }
  const ray=new T.Raycaster(),pickables=[...labels.keys(),...batches.keys()]
  let pointer,raf,aspect,entering,progress=0,last=performance.now(),placed=-1
  const tooltip=document.createElement('div')
  tooltip.className='knollTooltip'
  tooltip.hidden=true
  document.body.append(tooltip)
  function clear(){tooltip.hidden=true;cancelAnimationFrame(raf);raf=0}
  function hover(e){
    if(!controls.enabled||e.buttons||e.pointerType==='touch')return clear()
    pointer=e
    if(raf)return
    raf=requestAnimationFrame(()=>{
      raf=0
      const r=canvas.getBoundingClientRect(),{clientX:x,clientY:y}=pointer
      ray.setFromCamera({x:(x-r.left)*2/r.width-1,y:1-(y-r.top)*2/r.height},camera)
      const hit=ray.intersectObjects(pickables,false)[0]
      const name=hit&&(labels.get(hit.object)||batches.get(hit.object)?.get(hit.batchId))
      tooltip.hidden=!name
      if(!name)return
      tooltip.textContent=name
      tooltip.style.left=Math.max(4,Math.min(x+12,innerWidth-tooltip.offsetWidth-8))+'px'
      tooltip.style.top=Math.max(4,y-tooltip.offsetHeight-10)+'px'
    })
  }
  canvas.addEventListener('pointermove',hover)
  canvas.addEventListener('pointerleave',clear)
  controls.addEventListener('change',clear)
  const home=source.clone()
  function fit(){
    const {width,depth,height}=pack(parts,aspect)
    const distance=height+Math.max(depth,width/aspect)*.545/Math.tan(Math.PI/36)
    overhead.aspect=aspect
    overhead.fov=10
    overhead.zoom=1
    overhead.near=.01
    overhead.far=distance*5
    overhead.position.set(0,distance,distance*.00001)
    controls.target.set(0,0,0)
    controls.minDistance=.1
    controls.maxDistance=distance*3
    controls.update()
    controls.saveState()
    home.copy(overhead)
    sheet.fit()
    placed=-1
  }
  function apply(t){
    if(t===placed)return
    placed=t
    for(const p of parts){
      const delta=pose(p,t)
      for(const {node,inverse,world} of p.nodes)if(inverse){
        node.matrixAutoUpdate=false
        node.matrix.multiplyMatrices(inverse,delta).multiply(world)
        node.matrixWorldNeedsUpdate=true
      }
      for(const {mesh,instance,inverse,world} of p.instances)if(inverse)
        mesh.setMatrixAt(instance,matrix().multiplyMatrices(inverse,delta).multiply(world))
    }
    sheet.fade(T.MathUtils.smoothstep(t,.72,1))
  }
  return {
    zoom(factor){if(controls.enabled){overhead.position.sub(controls.target).divideScalar(factor).add(controls.target);controls.update()}},
    reset(){controls.reset()},
    draw(renderer,state,w,h){
      if(aspect!==w/h){aspect=w/h;fit()}
      const now=performance.now()
      const duration=(state.knoll?vortex.duration:vortex.reverseDuration)-(state.savedSpread?vortex.spreadMs:0)
      const previous=progress
      progress=T.MathUtils.clamp(progress+(state.knoll?1:-1)*(state.reducedMotion?.matches?1:(now-last)/duration),0,1)
      last=now
      // Only start on a direction change, never on a redraw, zoom or resize.
      if(entering!==state.knoll){
        entering=state.knoll
        state.sound?.knollStart(entering,progress,duration)
      }
      if(entering&&previous<1&&progress===1)state.sound?.knollEnd()
      controls.enabled=progress===1
      apply(progress)
      const t=T.MathUtils.smoothstep(progress,0,.78)
      const pullback=.12*Math.sin(Math.PI*T.MathUtils.clamp(progress/.78,0,1))**2
      // Interpolate the focal point and viewing distance separately so the
      // vehicle stays centered through the entire arc.
      const distance=source.position.length()
      // Ease out of a close inspection before retracing the funnel.
      const inspect=T.MathUtils.smoothstep(progress,.76,1)
      const target=controls.target.clone().multiplyScalar(inspect)
      const endDistance=T.MathUtils.lerp(home.position.length(),overhead.position.distanceTo(controls.target),inspect)
      const endRotation=home.quaternion.clone().slerp(overhead.quaternion,inspect)
      const focus=source.getWorldDirection(vec()).multiplyScalar(distance).add(source.position).lerp(target,t)
      camera.quaternion.copy(source.quaternion).slerp(endRotation,t)
      camera.position.set(0,0,T.MathUtils.lerp(distance,endDistance,t)).applyQuaternion(camera.quaternion).add(focus)
      camera.position.sub(focus).multiplyScalar(1+pullback).add(focus)
      camera.aspect=aspect
      camera.zoom=1
      camera.fov=T.MathUtils.lerp(source.getEffectiveFOV(),overhead.fov,t)
      camera.near=.01
      camera.far=Math.max(source.far,overhead.far)
      camera.updateProjectionMatrix()
      renderer.render(scene,camera)
      return progress
    },
    reverse(){
      last=performance.now()
      controls.enabled=false
      clear()
    },
    dispose(){
      clear()
      canvas.removeEventListener('pointermove',hover)
      canvas.removeEventListener('pointerleave',clear)
      controls.dispose()
      tooltip.remove()
      sheet.dispose()
      for(const p of parts){
        for(const {node,local,auto} of p.nodes){
          node.matrix.copy(local)
          node.matrixAutoUpdate=auto
          node.matrixWorldNeedsUpdate=true
        }
        for(const {mesh,instance,local} of p.instances)mesh.setMatrixAt(instance,local)
      }
      active.group.updateMatrixWorld(true)
    }
  }
}
