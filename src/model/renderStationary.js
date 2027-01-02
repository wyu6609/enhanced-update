import {Matrix4} from 'three'

const previousRoot = new Matrix4()

// Caller has confirmed an unchanged, installed mechanical pose. Keep the
// turntable, environment, camera, light targets and render list live. Never
// change an individual mesh's update flags, visibility, order or parent.
export function renderStationary(renderer, world, camera, vehicle) {
  if (!world.matrixWorldAutoUpdate || vehicle.parent !== world) {
    return renderer.render(world, camera)
  }
  previousRoot.copy(vehicle.matrixWorld)
  world.updateWorldMatrix(false, false)
  vehicle.updateWorldMatrix(false, false)
  if (!previousRoot.equals(vehicle.matrixWorld)) return renderer.render(world, camera)
  for (const child of world.children) {
    if (child !== vehicle) child.updateMatrixWorld(true)
  }
  world.matrixWorldAutoUpdate = false
  try {
    return renderer.render(world, camera)
  } finally {
    world.matrixWorldAutoUpdate = true
  }
}
