import * as T from 'three'
import {vortex} from './knollLayout.js'

// The last staggered part has finished all horizontal motion at this point.
// During the vertical settle its overhead silhouette is already final.
const aligned=.75+.25*vortex.staggerMs/vortex.duration

export function contactSheet(scene){
  const mask=new T.WebGLRenderTarget(1,1,{format:T.RedFormat,depthBuffer:false})
  const ink=new T.MeshBasicMaterial({side:T.DoubleSide,depthTest:false,toneMapped:false})
  const camera=new T.OrthographicCamera()
  camera.up.set(0,0,-1)
  const pitch=new T.Vector2()
  const plane=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{mask:{value:mask.texture},pitch:{value:pitch},opacity:{value:0}},
    vertexShader:`
      varying vec2 st;
      void main(){
        st=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 st;
      uniform sampler2D mask;
      uniform vec2 pitch;
      uniform float opacity;
      void main(){
        // Four bilinear taps soften just the contour, including inside cutouts.
        vec2 d=.75*pitch;
        vec2 e=vec2(d.x,-d.y);
        float coverage=texture2D(mask,st+d).r+texture2D(mask,st-d).r
                      +texture2D(mask,st+e).r+texture2D(mask,st-e).r;
        gl_FragColor=vec4(.04,.07,.11,.25*coverage*opacity);
      }`
  })
  const sheet=new T.Mesh(plane,mat)
  // Only the vehicle is on the capture camera's layer. Exclude both the
  // receiver and the showroom glass so neither can fill holes in the mask.
  sheet.layers.set(1)
  sheet.visible=false
  sheet.position.set(0,-.003,.014)
  scene.add(sheet)
  let dirty=true
  return {
    fit(width,depth,height){
      // Cap the single-channel texture at 1 MiB even on high-DPI screens.
      const density=Math.min(64,1024/Math.max(width,depth))
      mask.setSize(Math.ceil(width*density),Math.ceil(depth*density))
      pitch.set(1/mask.width,1/mask.height)
      sheet.scale.set(width,1,depth)
      const top=height+2*vortex.funnelHeight+1
      camera.position.set(0,top,0)
      camera.lookAt(0,0,0)
      camera.left=-width/2
      camera.right=width/2
      camera.top=depth/2
      camera.bottom=-depth/2
      camera.far=top+1
      camera.updateProjectionMatrix()
      dirty=true
    },
    update(renderer,t){
      sheet.visible=t>aligned
      if(!sheet.visible)return
      mat.uniforms.opacity.value=.12*T.MathUtils.smoothstep(t,aligned,1)
      if(!dirty)return
      const previous=renderer.getRenderTarget(),material=scene.overrideMaterial
      try{
        scene.overrideMaterial=ink
        renderer.setRenderTarget(mask)
        renderer.render(scene,camera)
        dirty=false
      }finally{
        renderer.setRenderTarget(previous)
        scene.overrideMaterial=material
      }
    },
    dispose(){
      sheet.removeFromParent()
      mask.dispose()
      plane.dispose()
      mat.dispose()
      ink.dispose()
    }
  }
}
