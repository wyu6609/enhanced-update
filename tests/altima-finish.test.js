import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
import {prepareBody} from '../src/altima.js'
import {bodyFinish,showroomColors} from '../src/paint.js'

test('Altima keeps continuous paint normals, hard edges and clearcoat through a repaint',async t=>{
  const shell=await prepareBody()
  t.after(()=>shell.dispose())
  const body=new Group(),panels=[]
  shell.install(name=>{
    const panel=new Group()
    panel.name=name
    body.add(panel)
    panels.push(panel)
    return panel
  })
  const finish=bodyFinish(body,'altima')
  finish.apply(0x143f68)
  const skins=panels.flatMap(p=>p.children.filter(m=>m.material?.name==='Metallic pearl'))
  const paint=skins[0].material
  assert.ok(paint.isMeshPhysicalMaterial)
  assert.equal(paint.color.getHex(),0x143f68)
  bodyFinish(body,'altima').apply(showroomColors.altima)
  assert.equal(paint.color.getHex(),showroomColors.altima)
  assert.equal(paint.roughness,.295)
  assert.equal(paint.clearcoat,.9)
  assert.equal(paint.clearcoatRoughness,.135)
  assert.ok(!paint.normalMap&&!paint.bumpMap)
  // Compare coincident vertices within each paint record. Panel returns and the
  // shoulder crease have real splits. The original shell had 7,564 small ones.
  let small=0,sharp=0
  assert.ok(skins.length>=9)
  for(const mesh of skins){
    const {position,normal}=mesh.geometry.attributes
    const seen=new Map()
    for(let i=0;i<normal.count;i++){
      const n=new Vector3().fromBufferAttribute(normal,i)
      assert.ok(Math.abs(n.length()-1)<.00005,mesh.name+' normal')
      const key=[position.getX(i),position.getY(i),position.getZ(i)].join(',')
      if(!seen.has(key)){seen.set(key,n);continue}
      const angle=n.angleTo(seen.get(key))*180/Math.PI
      if(angle>1&&angle<12)small++
      if(angle>=35)sharp++
    }
  }
  assert.ok(small<100,'broken reflection seams: '+small)
  assert.ok(sharp>100,'sharp panel boundaries lost')
})
