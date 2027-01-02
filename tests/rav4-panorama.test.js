import test from 'node:test'
import assert from 'node:assert/strict'
import {Group, Raycaster, Vector3} from 'three'
import {addRav4Detail} from '../src/model/rav4Detail.js'
import {disposeTree} from '../src/model/renderResources.js'
import {loadHybridBody} from '../src/model/rav4HybridBody.js'

test('RAV4 panorama has two inset panes with rounded corners and a solid bridge', async t => {
  const panels = await loadHybridBody()
  t.after(() => {
    for (const panel of panels) {
      panel.geometry.dispose()
      panel.material.dispose()
    }
  })
  const roof = panels.filter(m => ['moonroof','roofSkin'].includes(m.userData.assembly))
  for (const direction of [-1,1]) {
    const ray = new Raycaster(new Vector3(), new Vector3(0,direction,0))
    function check(x,z,glass) {
      ray.ray.origin.set(x, direction > 0 ? 1.4 : 2, z)
      const hit = ray.intersectObjects(roof, false)[0]?.object
      assert.ok(hit, 'Missing roof surface at '+[x,z])
      assert.equal(hit.material.transparent, glass)
      assert.equal(hit.userData.assembly, glass ? 'moonroof' : 'roofSkin')
    }
    for (const side of [-1,1]) {
      for (const x of [.2,.8]) {
        check(x,side*.38,true)
        check(x,side*.43,false)
      }
      check(-.035,side*.395,false)
      check(1.08,side*.395,false)
      check(.5,side*.2,false)
    }
  }
})

test('RAV4 front headliner, console and visor hardware stay inside the roof', async t => {
  const panels = await loadHybridBody()
  const roof = panels.filter(m => m.userData.assembly === 'roofSkin')
  const cabin = new Group()
  const wheels = new Group()
  t.after(() => disposeTree(new Group().add(...panels, cabin, wheels)))
  addRav4Detail(cabin, wheels, {}, () => {})
  const header = cabin.children.find(m => m.userData.assembly === 'roofSkin')

  // Use the actual curved skin. The outer visor pivots sit lower than
  // the inner ones, and a bounding box misses their small protrusions.
  const down = new Raycaster(new Vector3(), new Vector3(0,-1,0))
  const point = new Vector3()
  const position = header.geometry.attributes.position
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i)
    if (point.x > 0) continue // rear grab handles
    down.ray.origin.set(point.x, 2, point.z)
    const skin = down.intersectObjects(roof, false)[0]
    assert.ok(skin && skin.point.y - point.y >= .002,
      'Expected 2 mm of roof clearance at ' + point.toArray())
  }

  // The console and both folded visors must remain visible from below.
  const up = new Raycaster(new Vector3(), new Vector3(0,1,0))
  for (const z of [-.337, 0, .337]) {
    up.ray.origin.set(-.17, 1.4, z)
    const y = up.intersectObject(header, false)[0]?.point.y
    assert.ok(y > 1.48 && y < 1.55, 'Missing overhead fitting at z=' + z)
  }
})
