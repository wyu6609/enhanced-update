import test from 'node:test'
import assert from 'node:assert/strict'
import {DirectionalLight, Group, Mesh, PerspectiveCamera, Scene} from 'three'
import {renderStationary} from '../src/model/renderStationary.js'

test('stationary orbit keeps the previous vehicle matrices and updates the studio', () => {
  const world = new Scene(), camera = new PerspectiveCamera(), car = new Group()
  const wheel = new Mesh(), light = new DirectionalLight(), plate = new Group()
  wheel.position.set(1, .33, -.8)
  car.add(wheel)
  world.add(car, light, plate)
  world.updateMatrixWorld()
  const renderer = {render(scene, view) {
    if (scene.matrixWorldAutoUpdate) scene.updateMatrixWorld()
    view.updateMatrixWorld()
  }}
  const matrices = () => [camera, car, wheel, plate, light].map(o => o.matrixWorld.toArray())
  function check() {
    renderStationary(renderer, world, camera, car)
    assert.equal(world.matrixWorldAutoUpdate, true)
    const actual = matrices()
    renderer.render(world, camera)
    assert.deepEqual(actual, matrices())
  }
  camera.position.set(6, 2, 5)
  camera.lookAt(car.position)
  light.position.set(-6, 2, 4)
  plate.scale.setScalar(1.5)
  let visits = 0
  const update = wheel.updateMatrixWorld
  wheel.updateMatrixWorld = function(force) { visits++; update.call(this, force) }
  check()
  assert.equal(visits, 1, 'only the reference render should update the wheel')
  delete wheel.updateMatrixWorld
  car.rotation.y = .65
  check()
  world.position.x = -1.5
  check()
  assert.throws(() => renderStationary({render() { throw Error('interrupted') }},
    world, camera, car), /interrupted/)
  assert.equal(world.matrixWorldAutoUpdate, true)
  wheel.position.x = 2
  renderer.render(world, camera)
  assert.deepEqual(wheel.matrixWorld, car.matrixWorld.clone().multiply(wheel.matrix))
})
