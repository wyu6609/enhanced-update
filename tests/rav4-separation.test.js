import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, BoxGeometry, Matrix4, Mesh, MeshStandardMaterial, PerspectiveCamera, Vector3 } from 'three'
import {moduleSpread, separateAssembly, separationPath} from '../src/model/rav4Separation.js'
import { makeExploded, prepareMechanics } from '../src/model/exploded.js'
import { createLiftgateSupports } from '../src/model/rav4Supports.js'
import { panels as hinges } from '../src/inspection.js'
import { makeWheels } from '../src/pearlWheels.js'

const near = (a, b) => assert.ok(a.distanceTo(b) < 1e-6, a.toArray() + ' vs ' + b.toArray())
const motion = (mesh, part = mesh.userData.ranges[0]) => new Vector3().fromArray(part.offset)
  .multiplyScalar(mesh.morphTargetInfluences?.[0] ?? 0).add(mesh.userData.travel)

test('RAV4 progressive separation stays aligned through scrubbing, picks and film changes', async t => {
  // Deliberately reuse the same finish and transform. An incorrect merge
  // would move every seat and pane with the hood in both film and inspect.
  const paint = new MeshStandardMaterial()
  function panel(assembly, x, y, z = 0, name) {
    const geometry = new BoxGeometry(0.3, 0.15, 0.3).translate(x, y, z)
    geometry.userData.indexedParts = true
    const source = new Mesh(geometry, paint)
    source.userData.assembly = assembly
    source.userData.panel = name
    return source
  }
  const panels = [
    panel('skin', -1.6, 1.1, 0, 'hood'), panel('roofSkin', 0, 1.65),
    panel('moonroof', 0.4, 1.65), panel('roofRailRight', 0.4, 1.65, -0.7),
    panel('seats', -0.2, 0.6), panel('seats', 0.8, 0.6),
    panel('doorPane', -0.2, 1.2, 0.8, 'frontLeft'), panel('doorStriker:frontLeft', 0.16, 0.9, 0.8),
    panel('gateGlass', 2, 1.4, 0, 'hatch'), panel('liftgateLamp', 2, 1.2, 0.45, 'hatch'),
    panel('quarterLamp', 2, 1.2, 0.8),
  ]
  const model = makeExploded(panels, makeWheels(), null, null, null, [],
    { prepared: prepareMechanics(), bodyCache: new Map() })
  t.after(() => {
    model.dispose()
    for (const { geometry } of panels) geometry.dispose()
    paint.dispose()
  })
  const camera = new PerspectiveCamera(18, 1.6)
  const parts = model.root.children.filter(m => m.userData.ranges)
  const byKey = key => parts.find(m => m.userData.assemblyKey === key)
  function frame(amount, options = {}) {
    model.frame(camera, 0.74, 0.36, 1, { mode: 'all', amount, ...options })
    camera.updateMatrixWorld()
    model.root.updateMatrixWorld()
  }
  const hood = byKey('hood'), door = byKey('frontLeft'), roof = byKey('roofSkin')
  const shell = byKey('chassis'), wheel = byKey('wheels')
  frame(0)
  const initial = parts.map(m => m.matrix.clone())

  await t.test('panel batches split fixed fixtures and keep moving attachments together', () => {
    assert.equal(hood.userData.moviePanel, 'hood')
    assert.equal(byKey('rearSeat').userData.moviePanel, 'rearSeat')
    assert.equal(byKey('frontSeat').userData.moviePanel, undefined)
    for (const key of ['frontLeft', 'frontRight', 'rearLeft', 'rearRight'])
      assert.equal(byKey(key).userData.moviePanel, key)
    assert.equal(byKey('rearLampLeft').userData.moviePanel, undefined)
    for (const mesh of parts) {
      for (const { name, onGate } of mesh.userData.ranges) {
        if (/Body hinge bracket|Lock striker|Roof hinge leaf/.test(name))
          assert.equal(mesh.userData.moviePanel, undefined)
        if (onGate || mesh.name === 'backupCamera' || name === 'Liftgate glass and defogger')
          assert.equal(mesh.userData.moviePanel, 'liftgate')
      }
    }
  })

  await t.test('panels lead, then whole modules move, then service layers separate', () => {
    frame(0.12)
    assert.ok(motion(hood).y > 0)
    assert.equal(motion(wheel).length(), 0)
    assert.equal(motion(byKey('engine')).length(), 0)
    frame(0.5)
    const halfway = parts.map(m => motion(m))
    assert.ok(motion(door).z > 0.3)
    assert.equal(motion(shell).length(), 0)
    for (const mesh of parts) {
      if (mesh.userData.moviePanel === 'roof') near(motion(mesh), motion(roof))
      if (mesh.userData.moviePanel === 'frontLeft') near(motion(mesh), motion(door))
      if (mesh.userData.moviePanel === 'liftgate') near(motion(mesh), motion(byKey('liftgate')))
      if (mesh.userData.assemblyKey === 'mount') assert.equal(motion(mesh).length(), 0)
      if (mesh.name === 'wheels') assert.equal(Math.abs(motion(mesh).z), Math.abs(motion(wheel).z))
    }
    frame(1)
    assert.ok(motion(byKey('moonroof')).y > motion(roof).y)
    assert.ok(motion(byKey('frontLeftGlass')).y > motion(door).y + 0.4)
    const gate = motion(byKey('liftgate'))
    const innerLamp = motion(byKey('rearLampLeftGate'))
    assert.ok(motion(byKey('liftgateGlass')).y > gate.y + 0.35)
    assert.ok(innerLamp.x > gate.x + 0.2)
    assert.ok(motion(byKey('rearLampLeft')).z > innerLamp.z + 0.2)
    assert.ok(motion(door).z > halfway[parts.indexOf(door)].z)
    const pillar = motion(byKey('innerFrameLeft'))
    assert.ok(pillar.z > 0.2 && pillar.y > 0.3)
    assert.ok(motion(door).z > pillar.z + 1 && motion(door).z < 3.5)
    const wheels = parts.filter(m => m.name === 'wheels')
    assert.ok(new Set(wheels.map(m => Math.abs(motion(m).z))).size > 1)
    for (const tire of wheels) {
      assert.equal(motion(tire).x, 0)
      assert.equal(motion(tire).y, motion(wheel).y)
    }
    assert.equal(motion(byKey('spareWheel')).z, 0)
    frame(0.5)
    parts.forEach((m, i) => near(motion(m), halfway[i]))
  })

  await t.test('the full-car layout clears both seat rows, the cargo deck and the battery', () => {
    frame(1)
    const bounds = key => {
      const box = new Box3()
      for (const mesh of parts) {
        if (!mesh.visible || mesh.userData.assemblyKey !== key) continue
        for (const p of mesh.userData.ranges) box.union(p.bounds.clone().translate(motion(mesh, p)))
      }
      assert.ok(!box.isEmpty(), key)
      return box
    }
    const frameBox = bounds('chassis')
    for (const key of ['frontSeat', 'rearSeat', 'sparePan', 'spareTrim']) {
      assert.ok(bounds(key).min.y > frameBox.max.y, key + ' must clear the upper rails')
    }
    assert.ok(bounds('cargoDeck').min.y > bounds('spareTrim').max.y)
    assert.ok(bounds('battery').max.y < frameBox.min.y)
  })

  await t.test('telescoping supports pivot from fixed body sockets, including X-ray copies', () => {
    frame(0, { film: true })
    const supports = createLiftgateSupports()
    const sockets = new Map()
    for (const m of parts.filter(m => m.name === 'liftgate')) {
      supports.bind(m)
      for (const p of m.userData.ranges) {
        if (!['Support socket', 'Upper ball socket', 'Support piston rod', 'Liftgate support barrel'].includes(p.name)) continue
        const key = p.name + Math.sign(p.offset[2])
        sockets.set(key, { mesh: m, point: p.bounds.getCenter(new Vector3()) })
      }
    }
    const piston = sockets.get('Support piston rod1').mesh
    const proxy = { matrix: piston.matrix.clone() }
    assert.ok(supports.bind(piston, proxy))
    const pivot = new Vector3(...hinges.hatch.pivot)
    for (const amount of [0.9, 0.3, 1]) {
      const gate = new Matrix4().makeRotationZ(amount * hinges.hatch.angle)
      gate.setPosition(pivot.clone().sub(pivot.clone().applyMatrix4(gate)))
      supports.apply(gate)
      assert.ok(proxy.matrix.equals(piston.matrix))
      for (const sign of [-1, 1]) {
        const base = sockets.get('Support socket' + sign).point
        const tip = sockets.get('Upper ball socket' + sign).point
        const { mesh: rod, point: mid } = sockets.get('Support piston rod' + sign)
        const barrel = sockets.get('Liftgate support barrel' + sign).mesh
        const insertion = mid.clone().multiplyScalar(2).sub(tip)
        near(base.clone().applyMatrix4(barrel.matrix), base)
        near(tip.clone().applyMatrix4(rod.matrix), tip.clone().applyMatrix4(gate))
        near(insertion.clone().applyMatrix4(rod.matrix), insertion.clone().applyMatrix4(barrel.matrix))
      }
      supports.restore()
      assert.ok(proxy.matrix.equals(new Matrix4()))
      parts.forEach((m, i) => { if (m.visible) assert.ok(m.matrix.equals(initial[i])) })
    }
  })

  await t.test('screen pick and overlay follow an elevated hood back to its mount', () => {
    frame(1)
    const location = hood.userData.ranges[0].bounds.getCenter(new Vector3()).add(motion(hood)).project(camera)
    const part = model.pick(camera, location.x, location.y)
    assert.equal(part, 'Hood and insulation')
    const offset = motion(hood)
    frame(0, { part })
    const overlay = model.root.children.find(m => !m.userData.ranges)
    assert.ok(overlay.visible)
    near(overlay.position, offset.negate())
  })

  await t.test('individual diagrams keep full service offsets, film and reset restore assembly', () => {
    frame(1)
    frame(1, { mode: 'frontLeft', highlight: true })
    for (const mesh of parts.filter(m => m.name === 'frontLeft')) {
      for (const part of mesh.userData.ranges) near(motion(mesh, part), new Vector3(...part.offset))
    }
    assert.ok(wheel.visible)
    assert.equal(motion(wheel).length(), 0)
    frame(0, { film: true })
    parts.forEach((m, i) => { if (m.visible) assert.ok(m.matrix.equals(initial[i])) })
    frame(0.84, { xray: true })
    frame(0)
    parts.forEach((m, i) => {
      assert.ok(m.matrix.equals(initial[i]), m.name)
      assert.equal(m.morphTargetInfluences?.[0] ?? 0, 0)
    })
  })
})

test('RAV4 layers stay together through halfway and clear early without reversing', () => {
  assert.equal(moduleSpread(0.5), 0)
  assert.ok(moduleSpread(0.75) >= 0.875)
  assert.equal(moduleSpread(1), 1)
  for (let i = 1; i <= 1000; i++)
    assert.ok(moduleSpread(i / 1000) >= moduleSpread((i - 1) / 1000))
})

test('RAV4 guide speed stays continuous through the halfway handoff in either direction', () => {
  for (const key of ['frontBumper', 'frontLeft', 'rearRight', 'hood']) {
    const separation = separationPath(key, [0, 0, 0])
    const travel = new Vector3()
    const mesh = {position:new Vector3(), morphTargetInfluences:[0],
      userData:{separation, travel, origin:new Vector3()}}
    function pose(amount) {
      separateAssembly(mesh, amount)
      return mesh.position.clone()
    }
    const step = 1e-6
    const before = pose(0.5 - step)
    const mid = pose(0.5)
    const after = pose(0.5 + step)
    const incoming = mid.clone().sub(before).divideScalar(step)
    const outgoing = after.sub(mid).divideScalar(step)
    assert.ok(incoming.length() > 0 && incoming.distanceTo(outgoing) < 0.001, key)
    assert.deepEqual(pose(0.5), mid)
    assert.deepEqual(pose(0.5 - step), before)
  }
})
