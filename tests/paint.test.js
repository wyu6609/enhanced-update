import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Color,Group,Mesh,MeshPhysicalMaterial,MeshStandardMaterial,Texture} from 'three'
import {stockExterior} from '../src/cars/stockExterior.js'
import {ids} from '../src/cars/models.js'
import {bodyFinish,colorHex,savedPaint,savePaint,showroomColors,validRgb} from '../src/paint.js'

test('every showroom model has an sRGB default, including zero-padded colors',()=>{
  assert.deepEqual(Object.keys(showroomColors).sort(),[...ids].sort())
  assert.ok(Object.values(showroomColors).every(validRgb))
  assert.equal(colorHex(0x007fff),'#007fff')
  for(const n of [-1,0x1000000,5.1,null,'5',NaN])assert.equal(validRgb(n),false)
})

test('paint changes stay with each vehicle, and reset restores only that vehicle',t=>{
  let contents='{}'
  const before=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:()=>contents,setItem:(_,s)=>{contents=s},
  }})
  t.after(()=>{if(before)Object.defineProperty(globalThis,'localStorage',before)
    else delete globalThis.localStorage})
  assert.equal(savedPaint('f150'),showroomColors.f150)
  assert.ok(savePaint('f150',0))
  assert.ok(savePaint('mustang',0x001234))
  assert.equal(savePaint('f150',1.2),false)
  assert.equal(savePaint('unknown',0),false)
  assert.equal(savedPaint('f150'),0)
  assert.ok(savePaint('f150',showroomColors.f150))
  assert.deepEqual(JSON.parse(contents),{mustang:0x001234})
  assert.equal(savedPaint('mustang'),0x001234)
  contents='invalid'
  assert.equal(savedPaint('mustang'),showroomColors.mustang)
  delete globalThis.localStorage
  assert.equal(savePaint('f150',0),false)
})

test('only opaque body material and original batch colors change',()=>{
  const root=new Group()
  const make=(name,transparent=false)=>new MeshStandardMaterial({name,transparent})
  const paint=make('pearl-paint'),glass=make('pearl-paint',true),trim=make('Chrome')
  root.add(new Mesh(undefined,[paint,glass,trim]))
  const panel=make('Body')
  panel.userData={base:new Color(),bodyPaint:true}
  const batch=new Mesh(undefined,panel),applied=[]
  batch.isBatchedMesh=true
  batch.userData.keys=['door','fender','hood']
  batch.setColorAt=(i,color)=>{applied[i]=color.getHex()}
  root.add(batch)
  const finish=bodyFinish(root,'juniper')
  assert.equal(finish.size,2)
  assert.equal(paint.roughness,.12)
  assert.equal(panel.roughness,.12)
  assert.equal(trim.roughness,1)
  assert.equal(glass.roughness,1)
  const rgb=0x164779
  finish.apply(rgb)
  finish.apply(-1)
  assert.equal(paint.color.getHex(),rgb)
  assert.equal(panel.userData.base.getHex(),rgb)
  assert.deepEqual(applied,[rgb,rgb,rgb])
  assert.equal(glass.color.getHex(),0xffffff)
  assert.equal(trim.color.getHex(),0xffffff)
})

test('Chiron rear panels share the hood finish when repainting and resetting',async()=>{
  const body=new Group(),panels={}
  await stockExterior({id:'chiron',part(name){
    const group=new Group()
    body.add(group)
    panels[name]=group
    return group
  }})
  const paint=name=>panels[name].children.filter(mesh=>mesh.material.userData.bodyPaint)
  const hood=paint('Hood')[0].material
  assert.equal(hood.color.getHex(),showroomColors.chiron)
  for(const name of ['Rear clamshell','Rear bumper','Retractable rear wing','Roof panel and side frames','Left front door','Right front door']){
    assert.ok(paint(name).length,name)
    for(const mesh of paint(name))assert.equal(mesh.material,hood,name)
  }
  const lamp=panels['Rear bumper'].children.find(mesh=>mesh.material.name==='Red tail lamp').material
  const red=lamp.color.getHex(),finish=bodyFinish(body,'chiron')
  for(const color of [0x58a738,showroomColors.chiron]){
    finish.apply(color)
    assert.equal(hood.color.getHex(),color)
    assert.equal(lamp.color.getHex(),red)
  }
})

test('gloss survives previews, paint changes and resets without replacing the material',()=>{
  const root=new Group(),map=new Texture()
  const pearl=new MeshPhysicalMaterial({name:'pearl-paint',map,metalness:.26,roughness:.25,
    clearcoat:.58,clearcoatRoughness:.19,vertexColors:true})
  const coat=new MeshStandardMaterial({name:'Metallic pearl',roughness:.09})
  const mesh=new Mesh(undefined,[pearl,coat])
  root.add(mesh)
  const shader=pearl.onBeforeCompile=()=>{}
  const preview=bodyFinish(root,'rav4')
  assert.equal(pearl.clearcoat,1)
  assert.equal(pearl.clearcoatRoughness,.065)
  assert.equal(pearl.roughness,.16)
  preview.apply(0x01020a)
  const finish=bodyFinish(root,'rav4')
  for(const color of [0x000000,0x155bab,showroomColors.rav4]){
    finish.apply(color)
    assert.equal(pearl.color.getHex(),color)
    assert.equal(coat.color.getHex(),color)
    assert.equal(coat.roughness,.09)
    assert.equal(pearl.clearcoat,1)
    assert.equal(pearl.clearcoatRoughness,.065)
  }
  assert.equal(mesh.material[0],pearl)
  assert.equal(pearl.onBeforeCompile,shader)
  assert.equal(pearl.map,map)
  assert.equal(pearl.metalness,.26)
  assert.equal(pearl.vertexColors,true)
})

test('factory-painted hardware has a gloss finish but keeps its own colors',()=>{
  const root=new Group()
  const parts=['Palisade SE silver painted guard','R_Front_Door_carpaint_second.007',
    'Hybrid blue enamel','RAV4 door pressing','Unpainted trim'].map(name=>
    new MeshStandardMaterial({name,roughness:.6,color:0x536781}))
  parts[3].userData.fixedPaint=true
  root.add(new Mesh(undefined,parts))
  const finish=bodyFinish(root)
  assert.equal(finish.size,0)
  finish.apply(0xbc0011)
  for(const m of parts)assert.equal(m.color.getHex(),0x536781)
  assert.deepEqual(parts.map(m=>m.roughness),[.12,.12,.12,.12,.6])
})
