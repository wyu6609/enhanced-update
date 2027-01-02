import * as T from 'three'
import {bevelBox} from './bevelBox.js'

const tau=2*Math.PI, X=[1,0,0], Y=[0,1,0], Z=[0,0,1]
const vec=p=>new T.Vector3(...p)
const axis=(a,b)=>vec(b).sub(vec(a)).normalize().toArray()
const rot=(a,t)=>new T.Quaternion().setFromAxisAngle(vec(a),t)
const aim=(a,b)=>new T.Quaternion().setFromUnitVectors(vec(a),vec(b))
const add=(p,n,d)=>p.map((c,i)=>c+n[i]*d)
const lerp=(a,b,f)=>vec(a).lerp(vec(b),f).toArray()
const radial=(r,a,z=0)=>[r*Math.cos(a),r*Math.sin(a),z]
const circle=(n,fn)=>{for(let i=0;i<n;i++)fn(tau*i/n,i)}

// Axial mounting face shared by the disc hat and the closed end of a drum.
// Bolt holes go through the face so they stay open when the hub separates.
export function mountingFace(radius,bore,lugs,lugRadius,depth,low){
  const face=new T.Shape()
  face.absarc(0,0,radius,0,tau,false)
  const hole=(x,y,r)=>{
    const path=new T.Path()
    path.absarc(x,y,r,0,tau,true)
    face.holes.push(path)
  }
  hole(0,0,bore)
  if(lugs>1)circle(lugs,a=>hole(lugRadius*Math.cos(a),lugRadius*Math.sin(a),.0075))
  return new T.ExtrudeGeometry(face,{depth,curveSegments:low?5:8,bevelEnabled:false})
}

// A car uses thousands of untextured fasteners, ribs and rods. Reuse
// Three's vertex order and normals, but do not build UVs and temporary
// face arrays for each copy. Every piece owns its mutable attributes.
const rods=new Map()
let cube
function layout(g,n){
  const unit=new Float64Array(g.attributes.position.array)
  if(n){
    // Keep the unrounded circle until the actual radius is known.
    // Both side rings and both cap rings include their closing vertex.
    let step=0
    for(let i=0;i<unit.length;i+=3)if(unit[i]||unit[i+2]){
      const a=step++%(n+1)/n*tau
      unit[i]=Math.sin(a)
      unit[i+2]=Math.cos(a)
    }
  }
  const template={unit,index:g.index.array,normal:g.attributes.normal.array}
  g.dispose()
  return template
}
function scaled({unit,index,normal},w,h,d){
  const pos=new Float32Array(unit.length)
  for(let i=0;i<unit.length;i+=3){
    pos[i]=unit[i]*w
    pos[i+1]=unit[i+1]*h
    pos[i+2]=unit[i+2]*d
  }
  const g=new T.BufferGeometry()
  g.setIndex(new T.BufferAttribute(index.slice(),1))
  g.setAttribute('position',new T.BufferAttribute(pos,3))
  g.setAttribute('normal',new T.BufferAttribute(normal.slice(),3))
  return g
}
function cylinder(r,end,h,n){
  if(end!==r||!(r>0&&h>0&&Number.isInteger(n)&&n>=3&&n<=64))
    return new T.CylinderGeometry(end,r,h,n)
  if(!rods.has(n))rods.set(n,layout(new T.CylinderGeometry(1,1,1,n),n))
  return scaled(rods.get(n),r,h,r)
}
function box(w,h,d){
  if(!(w>0&&h>0&&d>0))return new T.BoxGeometry(w,h,d)
  return scaled(cube??=layout(new T.BoxGeometry()),w,h,d)
}

// All untextured casting pieces have the same three RGB/XYZ streams.
// Fill the final typed buffers directly. A sequential index is implicit on
// extrusions, so those pieces don't need their own temporary index arrays.
function mergeCastings(parts){
  let count=0,indexCount=0
  for(const {attributes,index} of parts){
    count+=attributes.position.count
    indexCount+=index?.count??attributes.position.count
  }
  const result=new T.BufferGeometry()
  const position=new Float32Array(count*3)
  const normal=new Float32Array(count*3)
  const color=new Float32Array(count*3)
  const indices=count>65535?new Uint32Array(indexCount):new Uint16Array(indexCount)
  let base=0,offset=0
  for(const {attributes,index} of parts){
    position.set(attributes.position.array,base*3)
    normal.set(attributes.normal.array,base*3)
    color.set(attributes.color.array,base*3)
    if(index){
      const array=index.array
      for(let j=0;j<array.length;j++)indices[offset++]=array[j]+base
    }else{
      for(let j=0;j<attributes.position.count;j++)indices[offset++]=j+base
    }
    base+=attributes.position.count
  }
  result.setIndex(new T.BufferAttribute(indices,1))
  result.setAttribute('position',new T.BufferAttribute(position,3))
  result.setAttribute('normal',new T.BufferAttribute(normal,3))
  result.setAttribute('color',new T.BufferAttribute(color,3))
  return result
}

// Bake each rigid assembly into one draw call. Keep the pivot local to
// its mesh, so explosion and time seeking remain independent.
class Casting {
  parts=[]
  put(geometry,color,position,rotation) {
    if(rotation)geometry.applyQuaternion(rotation)
    if(position)geometry.translate(...position)
    geometry.deleteAttribute('uv')
    const n=geometry.attributes.position.count
    const tint=new T.Color(color), rgb=new Float32Array(n*3)
    for(let i=0;i<n;i++)tint.toArray(rgb,i*3)
    geometry.setAttribute('color',new T.BufferAttribute(rgb,3))
    this.parts.push(geometry)
  }
  box(c,p,whd,r=0,q) {
    this.put(r?bevelBox(...whd,r):box(...whd),c,p,q)
  }
  bar(c,a,b,w,h) {
    this.box(c,lerp(a,b,.5),[w,vec(a).distanceTo(vec(b)),h],0,aim(Y,axis(a,b)))
  }
  rod(c,a,b,r,end=r,n=10) {
    this.put(cylinder(r,end,vec(b).distanceTo(vec(a)),n),c,lerp(a,b,.5),aim(Y,axis(a,b)))
  }
  disk(c,p,v,r,w,n=12) {
    this.rod(c,add(p,v,-w/2),add(p,v,w/2),r,r,n)
  }
  path(c,points,r,n=points.length*3,sides=7) {
    this.put(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(vec)),n,r,sides),c)
  }
  lathe(c,p,dir,points,n=40) {
    this.put(new T.LatheGeometry(points.map(pt=>new T.Vector2(...pt)),n),c,p,aim(Y,dir))
  }
  merge() {
    return mergeCastings(this.parts)
  }
  bake(parent,material,pivot=[0,0,0]) {
    const geometry=this.merge()
    geometry.translate(...pivot.map(v=>-v))
    const mesh=new T.Mesh(geometry,material)
    mesh.position.fromArray(pivot)
    parent.add(mesh)
    this.parts.length=0
    return mesh
  }
}

export { Casting, tau, X, Y, Z, vec, axis, rot, add, lerp, radial, circle }

export function castingKit(part) {
  const material=new T.MeshStandardMaterial({vertexColors:true,metalness:.54,roughness:.435})
  const pending=[], moving=[]
  function rotate(node,dir,speed) {
    const rest=node.quaternion.clone(), spinAxis=vec(dir)
    moving.push(t=>node.quaternion.setFromAxisAngle(spinAxis,t*speed).multiply(rest))
  }
  function item(name,system,offset,{housing=false,pivot,dir,speed=1,inspection,hydraulicPort}={}) {
    const root=part(name,system,offset)
    if(inspection)root.userData.inspection=inspection
    if(hydraulicPort)root.userData.hydraulicPort=hydraulicPort
    if(housing)root.userData.housing=true
    const casting=new Casting()
    casting.userData=root.userData
    pending.push(()=>{
      const node=casting.bake(root,housing?material.clone():material,pivot)
      if(dir)rotate(node,dir,speed)
    })
    return casting
  }
  function finish() {
    for(const bake of pending)bake()
    pending.length=0
  }
  function spin(angle) {
    for (const pose of moving) pose(angle)
  }
  return {item,rotate,finish,spin}
}
