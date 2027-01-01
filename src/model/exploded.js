import { brakeHydraulics } from '../cars/brakeHydraulics.js'
import { supportBatch } from './rav4Supports.js'
import { assemblyKey, moviePanel, moduleSpread, separateAssembly, separationPath } from './rav4Separation.js'
import { selectionFinishes } from './surfaceDetail.js'
import * as T from 'three'
import { mergeAttributes } from 'three/addons/utils/BufferGeometryUtils.js'
import { casing, mechanicalBatches, prepareMotionBounds, wheelSections } from './mechanics.js'
import { bodySources, cachedBody } from './bodyCache.js'
import { finishBuild } from '../viewerLoading.js'
import { glassMaterial, wholeCarFade } from '../animation/xray.js'
import { createPanelMotion } from '../animation/rav4Motion.js'
import { brakeMotion } from '../pearlWheels.js'
import { headlampMotion } from './headlamps.js'
import { trekComponents } from './trek.js'
import { boxModel } from '../roofKit.js'
import { backrestFold } from './seats.js'
import { chassisMotion } from './chassis.js'
import { sideDoorMotion } from './sideDoorParts.js'
import { liftgateMotion } from './liftgate.js'
import { frontBumperMotion } from './frontBumper.js'
import { rearBumperMotion } from './rearBumper.js'
import { hitchMotion } from './curtHitch.js'
import { forEachTrailerPart, spreadTrailer, trailerPart, towSections } from './trailerInspection.js'
import { cargoPose, cargoSections } from './spareBay.js'

export { prepareMechanics } from './mechanics.js'

// The garage batches by finish. Inspection keeps those batches, with one
// translation vector per vertex. Every triangle in a part moves rigidly.
const transmission = ['transaxle', 'powerSplit', 'MG1', 'MG2']
// At a normal exterior viewing angle the spare is under the cargo board
// and the power-split device and both machines are behind the closed bay.
const enclosed = new Set(['spareWheel', 'spareJack', 'spareHolder', 'spareBag', 'powerSplit', 'MG1', 'MG2'])

// These worker batches mix exposed casings with their contents. Keep the
// original indices and shared buffers, trimming only the contiguous cell
// stacks or gears. If the source layout changes, keep the full batch.
function exteriorRanges(mesh) {
  const {ranges} = mesh.userData
  const first = ranges[0].name
  if (mesh.name === 'battery' && (first === 'Pack tray' || first === 'Tray gasket')) {
    const end = ranges.findIndex(p => p.name === 'Compression beam' || p.name === 'Insulating rail')
    if (end > 0) return ranges.slice(0, end)
  }
  if ((mesh.name === 'rear' && first.startsWith('Reduction gear')) ||
      (mesh.name === 'transaxle' && first === 'MG2 reduction gear')) {
    const start = ranges.findIndex(p => p.name === (mesh.name === 'rear' ? 'Motor barrel' : 'Oil pump housing'))
    if (start > 0) return ranges.slice(start)
  }
  return ranges
}

// Component IDs are also the render-batch keys used by the part picker.
const roofAssembly = ['roofSkin', 'moonroof', 'roofRailLeft', 'roofRailRight']
const sportAero = ['sportFront', 'sportSides', 'sportRear']
const sportSections = [...sportAero, 'sportWheels']
const trailRoof = ['trailRoof', 'trailLights']
const trailFront = ['trailGrille', 'trailGuard']
const trailTent = [...trailRoof, 'tentkit']
const trailSections = [...trailTent, ...trailFront, 'trailDitch', 'trailPanel', 'trailGear', 'trailCarrier', 'trailWheels']
const engineElectrical = ['engineHardware', 'engineWiring']
const cabinElectrical = ['wiring', 'distribution', 'roofWiring', 'forwardCamera']
const bodySections = new Set([
  ...towSections,
  ...sportSections, ...trailSections, ...cargoSections, ...cabinElectrical, ...roofAssembly, ...engineElectrical, 'underCover',
  'backupCamera', 'frontRadar', 'leftRadar', 'rightRadar',
  'chassis', 'leftTrim', 'rightTrim', 'frontLeft', 'frontRight', 'rearLeft', 'rearRight',
  'frontBumper', 'rearBumper', 'hitch', 'liftgate', 'rearLampLeft', 'rearLampRight',
])
// Limit the locator to the vehicle silhouette. Optional roof and tow gear
// and loose wiring are intentionally excluded from the translucent shell.
const landmarks = new Set([
  'shell', ...roofAssembly, ...wheelSections, 'chassis', 'leftTrim', 'rightTrim',
  'frontLeft', 'frontRight', 'rearLeft', 'rearRight', 'frontBumper', 'rearBumper',
  'liftgate', 'lampLeft', 'lampRight', 'rearLampLeft', 'rearLampRight',
])
const systems = {
  ...Object.fromEntries([...bodySections].map((id) => [id, [id]])),
  sport: sportSections,
  trail: trailSections,
  trailRoof,
  trailTent,
  trailCarrier: ['hitch', 'trailCarrier'],
  hitch: ['hitch', 'trailCarrier', 'towLink'],
  trailer: ['hitch', ...towSections],
  towLink: ['hitch', 'towLink'],
  roofSkin: [...roofAssembly, ...trailTent, 'trailGear', 'trailPanel'],
  wiring: [...cabinElectrical, ...engineElectrical],
  engineWiring: engineElectrical,
  cabinWiring: cabinElectrical,
  frontBumper: ['frontBumper', 'frontRadar', 'sportFront', ...trailFront],
  rearBumper: ['rearBumper', 'leftRadar', 'rightRadar', 'sportRear'],
  liftgate: ['liftgate', 'backupCamera'],
  chassis: ['chassis', ...trailFront, ...sportAero, ...cargoSections, 'leftTrim', 'rightTrim', 'frontBumper', 'rearBumper', 'hitch', 'trailCarrier', 'towLink',
    'frontRadar', 'leftRadar', 'rightRadar'],
  frame: ['chassis', ...cargoSections],
  powerSplit: ['powerSplit'],
  MG1: ['MG1'],
  MG2: ['MG2'],
  headlights: ['lampLeft', 'lampRight'],
  taillights: ['rearLampLeft', 'rearLampRight'],
  lampLeft: ['lampLeft'],
  lampRight: ['lampRight'],
  bikes: ['rack', 'inner', 'outer'],
  rack: ['rack'],
  inner: ['inner'],
  outer: ['outer'],
  engineCore: ['engine'],
  fuel: ['fuel'],
  cooling: ['cooling'],
  manifold: ['manifold'],
  transaxle: transmission,
  inverter: ['inverter'],
  battery: ['battery'],
  rear: ['rear'],
  exhaust: ['exhaust'],
  brakeSystem: ['brakes', 'hydraulics', 'brakeControls'],
  brakeControls: ['brakeControls'],
  suspension: ['brakes', 'strut', 'suspension'],
  floor: ['floor', 'underCover'],
  engine: ['engine', ...transmission, 'bay', 'inverter', 'engineHardware', 'fuel', 'cooling', 'manifold'],
  hybrid: ['inverter', ...transmission, 'battery', 'cables', 'rear'],
  underside: ['chassis', 'sparePan', 'hitch', 'suspension', 'exhaust', 'manifold', 'floor', 'underCover', 'rear', 'brakes', 'strut'],
}
const side = (z) => (z < 0 ? -1 : 1)
const layer = (section, name, ...offset) => ({ section, name, offset })

function bodyMotion(panel, assembly, center, extent, source) {
  const { x, y, z } = center,
    s = side(z)
  const name = source.name
  // Imported roof batches span both sides of the car. Preserve the shell
  // inspection category but send each side to its own full-vehicle path.
  const sideShell = /^(quarterGlass|sideCage|rearQuarter)(Left|Right)$/.exec(assembly)
  if (sideShell) {
    const label = {quarterGlass:'quarter window',sideCage:'door opening frame',rearQuarter:'rear quarter panel'}
    return { ...layer('shell', sideShell[2] + ' ' + label[sideShell[1]], 0.08 * x, 1.48, 0.14 * z), overview: assembly }
  }
  if (assembly === 'crossBody') return layer('shell', 'Cowl and hatch surround', 0.08 * x, 1.48, 0.14 * z)
  if (panel === 'hood') return layer('shell', 'Hood and insulation', -0.43, 2.02, 0)
  // Resolve the two complete service units before falling back to the
  // moving liftgate or fixed quarter. The side return belongs to the outer.
  if (assembly === 'liftgateLamp' || assembly === 'quarterLamp') {
    const section = s > 0 ? 'rearLampLeft' : 'rearLampRight'
    const label = s > 0 ? 'Left ' : 'Right '
    return assembly === 'liftgateLamp'
      ? { ...layer(section, label + 'liftgate lamp · Reverse', 1.54, 1.43, 0.24 * s), onGate: true }
      : layer(section, label + 'outer lamp · Stop and turn', 1.45, 1.39, 0.49 * s)
  }
  if (panel === 'hatch') {
    const part = liftgateMotion(assembly, s, center, source)
    if (assembly === 'gateCamera') part.section = 'backupCamera'
    return part
  }
  const lamp = headlampMotion(assembly, s)
  if (lamp) return lamp
  const bodyPart =
    sideDoorMotion(panel, assembly, s) ??
    hitchMotion(assembly, s) ??
    frontBumperMotion(assembly, s) ??
    rearBumperMotion(assembly, s) ??
    chassisMotion(assembly === 'wheelLiner' ? 'chassisLiner' : assembly, s, center)
  if (bodyPart) return bodyPart
  if (assembly === 'visor') return layer('shell', 'Auto Clover rain guard', 0.12, 1.63, s * 0.4)
  switch (assembly) {
    // One translation per component, even where different finishes or a
    // moonroof opening divide a continuous stamping into multiple meshes.
    case 'roofSkin':
      return layer(assembly, 'Roof panel and headliner', 0, 1.94, 0)
    case 'moonroof':
      return layer(assembly, 'Moonroof glass and seal', 0, 2.32, 0)
    case 'roofRailLeft':
    case 'roofRailRight':
      return layer(assembly, (s > 0 ? 'Left' : 'Right') + ' · Gloss black flush rail', 0, 2.16, s * 0.3)
    case 'windscreen':
      return layer('shell', 'Windshield and mirror', -0.2, 1.67, 0)
    case 'pillarLiner':
      return layer('shell', 'A-pillar trim', -0.04, 1.48, s * 0.1)
    case 'bulkhead':
      return layer('shell', 'Engine bay structure', 0.17, 1.06, 0.16 * z)
    case 'intake':
      return layer('bay', 'Intake manifold', -0.19, 0.18, -0.32)
    case 'cover':
      return layer('bay', 'Engine cover', -0.14, 0.65, -0.35)
    case 'inverterLid':
      return layer('inverter', 'Power control unit cover', 0.08, 0.25, 0.38)
    case 'inverterBolts':
      return layer('inverter', 'Cover fastener', 0.08, 0.305, 0.38)
    case 'inverter':
      return layer('inverter', 'High-voltage connector and loom', 0.08, 0.37, 0.38)
    case 'coolant':
      return layer('bay', 'Coolant reservoir', -0.35, 0.32, 0.6 * s)
    case 'airbox':
      return layer('bay', 'Air intake and electrical hardware', 0.04, 0.54, 0.73 * s)
    case 'bay':
      return layer('bay', 'Radiator support', -0.65, 0.13, 0)
    case 'outlet':
      return layer('exhaust', 'Exhaust outlet', 0, -1.44, 0)
    case 'foldedBackrest':
    case 'seats':
      return layer(
        'shell',
        x > 0.15 ? 'Rear seat' : 'Front seat',
        x > 0.15 ? 0.08 : -0.12,
        1.03 + 0.24 * y,
        0.32 * z,
      )
    case 'dash':
      return { ...layer('shell', name || 'Dashboard and console', -0.22, 1.07, 0.08 * z), overview: 'dashboard' }
    case 'trim': {
      // The vertical toe board spans the cabin and stays with the cowl.
      const trim = layer('shell', 'Interior trim', 0.07 * x, 0.67 + 0.29 * y, 0.18 * z)
      if (x < -0.8 && extent.z > 1.3 && extent.y > extent.x) return trim
      return { ...trim, overview: 'cabinLiner' }
    }
    case 'cargoQuarter':
      return layer('shell', name, 0.47, 0.89, 0.73 * s)
    case 'cargoSill':
      return layer('shell', name, 0.76, 0.68, 0)
    case 'tail':
      if (Math.abs(z) > 0.48 && x > 1)
        return layer('shell', 'Cargo side trim', 0.47, 0.89, 0.73 * s)
      return layer('shell', name || (y > 0.83 ? 'Rear quarter trim' : 'Cargo area trim'), 0.76,
        0.55 + 0.18 * y, 0.22 * z)
    case 'roof':
      if (x < -0.76) return layer('shell', 'Windshield and cowl', -0.2, 1.67, 0)
      return layer('shell', 'Pillars and quarter glass', 0.08 * x, 1.48, 0.14 * z)
    default:
      if (x < -2.03 && extent.z > 1) return layer('shell', 'Front fascia', -1.09, 0.74, 0)
      if (x > 2.06 && extent.z > 1) return layer('shell', 'Rear valance', 0.76, 0.65, 0)
      if (y < 0.4 && extent.x > 3.9) return layer('shell', 'Floor pan', 0, 0.48, 0)
      if (Math.abs(z) > 0.55)
        return layer(
          'shell',
          x > 1 ? 'Rear quarter panel' : x < -0.98 ? 'Front fender' : 'Rocker trim',
          0.15 * x,
          0.79 + 0.16 * y,
          0.65 * z,
        )
      return layer('shell', name || 'Body structure', 0.13 * x, 0.87, 0.39 * z)
  }
}

// Keep the rotor, spacer, tire, rim and fasteners coaxial as they spread.
// Travel is measured from the installed wider stance, not the stock rim.
const sportTravel = {
  spacer: ['2-inch wheel spacer · 50.8 mm', 1.115],
  tire: ['Continental SportContact 7 · 255/25 R22', 1.395],
  rim: ['22-inch gloss black five-spoke wheel', 1.76],
  lugs: ['Wheel lug nuts', 1.99],
}
const ko2Travel = {
  spacer: ['1-inch wheel spacer · 25.4 mm', 1.115],
  tire: ['BFGoodrich All-Terrain T/A KO2', 1.395],
  rim: ['17-inch bronze wheel', 1.76],
  lugs: ['Wheel lug nuts', 1.99],
}

function wheelMotion(source, z) {
  const { name, userData } = source
  const s = side(z)
  const component = userData.sportWheel ?? userData.ko2
  if (component) {
    const sport = !!userData.sportWheel
    const [label, distance] = (sport ? sportTravel : ko2Travel)[component]
    return {
      ...layer(sport ? 'sportWheels' : 'trailWheels', label, 0, -0.532, distance * s),
      nuts: component === 'lugs',
    }
  }
  if (/strut|coil|damper/i.test(name)) return layer('strut', name, 0, -0.22, 0.65 * s)
  const out = /tire|casing/i.test(name) ? 1.24 : /cap|lug/i.test(name) ? 1.91 : 1.61
  return layer('wheels', name, 0, -0.49, out * s)
}

const vec = () => new T.Vector3()
const identity = new T.Matrix4()
function measure(position, first, last, transform) {
  const bounds = new T.Box3()
  const point = vec()
  if (position.array instanceof Float32Array && !position.isInterleavedBufferAttribute &&
      !position.normalized && position.itemSize === 3) {
    for (let i = first * 3; i < last * 3; i += 3) bounds.expandByPoint(point.fromArray(position.array, i))
  } else {
    for (let i = first; i < last; i++) bounds.expandByPoint(point.fromBufferAttribute(position, i))
  }
  return transform && !transform.equals(identity) ? bounds.applyMatrix4(transform) : bounds
}

// First detach the tongue from the receiver, then lift the mast, fork
// the two bikes apart and unpack each in its own handed coordinate frame.
function rackMotion(name) {
  if (name === 'Fixed hitch tongue') return layer('rack', name, 1.43, 0.1, 0)
  if (name === 'RidgeBack mast and tilt hinge') return layer('rack', name, 1.64, 0.38, 0)
  if (name === 'Upper cradle straps') return layer('rack', name, 1.77, 0.93, 0)
  return layer('rack', name, 1.77, 0.67, 0)
}
const stations = {
  inner: new T.Vector3(2.89, 0.87, 0.33),
  outer: new T.Vector3(3.78, 0.87, -0.33),
}
const accessoryTypes = {
  'WingBar Edge': 'bars',
  [boxModel]: 'box',
  'Wedge roof tent': 'tent',
  'Yakima RidgeBack 2': 'rack',
}
function bikeMotion(station, assembly, transform) {
  const { name, offset } = trekComponents[assembly]
  const delta = vec().fromArray(offset).applyMatrix3(new T.Matrix3().setFromMatrix4(transform))
  return layer(station, name, ...delta.add(stations[station]).toArray())
}

function copyAssembly(source, kind, output, fitment = null, transform = null) {
  // Mechanical internals are built in body coordinates. Express the
  // wheels and tow rig in that frame without moving the parked geometry.
  if (!transform) {
    source.updateWorldMatrix(true, false)
    transform = source.matrixWorld.clone()
  }
  if (kind === 'wheel' || kind === 'trailer') transform.elements[13] -= fitment?.lift ?? 0
  const g = source.geometry,
    position = g.attributes.position
  if (!position || !source.material.visible) return
  const ranges = g.userData.pieces ?? [{ end: position.count, assembly: source.userData.assembly }]
  const groups = new Map()
  let first = 0,
    firstIndex = 0,
    upright
  for (const { end, assembly, until } of ranges) {
    const start = first
    const indexStart = firstIndex
    first = end
    // Advance both cursors even when a hidden backing or an unrelated
    // finish will be omitted. Indexed pieces have independent vertices.
    firstIndex = until ?? g.index?.count ?? end
    if (assembly === 'occlusion' || assembly === 'inspectionBacking' || start === end) continue
    // Inspection omits trip luggage and shows the complete bench upright.
    // Keep this split local to inspection, even for finishes shared with
    // the body. Apply it before measuring so both backrests spread alike.
    const folded = assembly === 'foldedBackrest'
    if (folded) upright ??= backrestFold.clone().invert().multiply(transform)
    const pose = folded ? upright : transform
    const bounds = measure(position, start, end, pose)
    const center = bounds.getCenter(vec())
    let motion
    if (kind === 'wheel') {
      motion =
        brakeMotion(assembly ?? source.name, side(center.z), center.x < 0) ??
        wheelMotion(source, center.z)
    } else if (kind === 'trailer') {
      motion = assembly ?? trailerPart(source, center)
      if (!motion) continue
    } else if (kind === 'accessory') {
      motion = source.userData.sportPart ?? source.userData.trailPart ?? assembly
      if (!motion) continue
    } else if (kind === 'rack') motion = rackMotion(source.name)
    else if (kind === 'inner' || kind === 'outer') motion = bikeMotion(kind, assembly, pose)
    else if (kind === 'bars') motion = layer('bars', source.name || 'Crossbar', 0, 2.59, 0)
    else if (kind === 'box') motion = layer('roofkit', boxModel, 0, 2.94, 0)
    else if (kind === 'tent') motion = layer('tentkit', 'Roof tent', 0, 3.34, 0)
    else
      motion = bodyMotion(
        kind,
        assembly ?? source.userData.assembly ?? kind,
        center,
        bounds.getSize(vec()),
        source,
      )
    // Isolate upgraded finishes from the rest of each shared batch so the
    // Sport filter can show them without pulling in unrelated hardware.
    if (fitment?.sport && (assembly === 'lampCover' || assembly === 'Caliper')) {
      motion.name = assembly === 'Caliper' ? 'Blue brake caliper' : 'Smoked wraparound lens'
      motion.sportFinish = true
    }
    const suffix = motion.onGate ? 'Gate' : motion.sportFinish ? 'Sport' : motion.deck ? 'Deck' : ''
    const key = folded ? assembly : motion.section + suffix + '/' + assemblyKey(motion.section, motion)
    if (!groups.has(key)) groups.set(key, { pose, pieces: [] })
    groups.get(key).pieces.push({ ...motion, bounds, first: start, end, indexStart, until: firstIndex })
  }
  for (const { pose, pieces } of groups.values()) {
    // Share intact batches. For split paint/trim batches pack only the
    // matching triangles so each section gets a compact morph buffer.
    const copy = new T.BufferGeometry()
    copy.userData.indexedSource = !!g.userData.indexedParts
    let length = 0, indices = 0
    for (const p of pieces) {
      length += p.end - p.first
      indices += p.until - p.indexStart
    }
    if (length === position.count) {
      for (const [key, attribute] of Object.entries(g.attributes)) copy.setAttribute(key, attribute)
      copy.setIndex(g.index)
      // The detached meshes that bake the trailer's flexible connections
      // are inspection-only. Park owns all other intact source buffers.
      copy.userData.borrowed = kind !== 'trailer' || !!source.parent
    } else {
      for (const [key, { array, itemSize, normalized }] of Object.entries(g.attributes)) {
        const compact = new array.constructor(length * itemSize)
        let cursor = 0
        for (const { first, end } of pieces) {
          compact.set(array.subarray(first * itemSize, end * itemSize), cursor)
          cursor += (end - first) * itemSize
        }
        copy.setAttribute(key, new T.BufferAttribute(compact, itemSize, normalized))
      }
      const index = g.index && (length > 65535 ? new Uint32Array(indices) : new Uint16Array(indices))
      let vertex = 0, cursor = 0
      for (const p of pieces) {
        const offset = vertex - p.first
        const count = p.until - p.indexStart
        if (index) {
          for (let j = p.indexStart; j < p.until; j++) index[cursor++] = g.index.array[j] + offset
        } else cursor += count
        p.first = vertex
        p.end += offset
        vertex = p.end
        p.indexStart = cursor - count
        p.until = cursor
      }
      if (index) copy.setIndex(new T.BufferAttribute(index, 1))
    }
    output(pieces[0].section, copy, source.material, pieces, pose)
  }
}

// Only combine finishes on the same assembly so hinges stay independent.
// Retain each range's face and vertex address.
function* buildPanels(sources, output, trail) {
  const batches = new Map()
  function emit(section, g, material, pieces, pose) {
    // Only Park's indexed body and mapped inserts use this shortcut.
    // Preserve local vertex motion for custom shaders and the original
    // transparent sort bounds. Other assemblies have their own timelines.
    const offset = pieces[0].offset
    const rigid = (g.userData.indexedSource || !!material.map) &&
      !material.transparent && !material.transmission && !material.isShaderMaterial &&
      pieces.every(p => p.offset[0] === offset[0] && p.offset[1] === offset[1] && p.offset[2] === offset[2])
    // In body coordinates the part boxes already enclose every vertex.
    // Include the other endpoint of each linear morph for frustum culling.
    // Keep Three's original sphere for transparent depth sorting.
    if (pose.equals(identity) && !material.transparent && !material.transmission) {
      const box = new T.Box3(), end = new T.Box3(), delta = vec()
      for (const p of pieces) {
        box.union(p.bounds)
        if (!rigid) {
          // Morph deltas are rounded to Float32 before upload.
          delta.set(Math.fround(p.offset[0]), Math.fround(p.offset[1]), Math.fround(p.offset[2]))
          box.union(end.copy(p.bounds).translate(delta))
        }
      }
      g.boundingSphere = box.getBoundingSphere(new T.Sphere())
    }
    output(section, g, material, pieces, pose, rigid)
  }
  function collect(section, g, material, pieces, pose) {
    const first = pieces[0]
    if (material.transparent || material.transmission || first.sportFinish || first.onGate)
      return emit(section, g, material, pieces, pose)
    // Normals can be computed before or after paint. Attribute insertion
    // order has no effect on whether the two buffers can share a draw.
    const layout = Object.entries(g.attributes)
      .map(([name, a]) => [name, a.itemSize, a.array.constructor.name, a.normalized].join(':'))
      .sort().join(',')
    const key = [section, assemblyKey(section, first), material.id, !!g.index, layout, pose.elements].join('/')
    if (!batches.has(key)) batches.set(key, { section, material, pose, geometries: [], ranges: [] })
    const batch = batches.get(key)
    batch.geometries.push(g)
    batch.ranges.push(pieces)
  }
  for (const { mesh, kind, pose } of sources) {
    copyAssembly(mesh, kind, collect, trail, pose)
    yield
  }
  for (const { section, material, pose, geometries, ranges } of batches.values()) {
    if (geometries.length === 1) {
      emit(section, geometries[0], material, ranges[0], pose)
      continue
    }
    const merged = new T.BufferGeometry()
    for (const name of Object.keys(geometries[0].attributes))
      merged.setAttribute(name, mergeAttributes(geometries.map(g => g.attributes[name])))
    // Each batch already has a homogeneous layout. Write the merged index
    // directly to its final typed buffer, avoiding a second large JS array.
    if (geometries[0].index) {
      const Index = merged.attributes.position.count > 65535 ? Uint32Array : Uint16Array
      const length = geometries.reduce((total, g) => total + g.index.count, 0)
      merged.setIndex(new T.BufferAttribute(new Index(length), 1))
    }
    merged.userData.indexedSource = geometries.every(g => g.userData.indexedSource)
    const pieces = []
    let vertex = 0, index = 0
    for (let i = 0; i < geometries.length; i++) {
      const g = geometries[i]
      if (g.index) {
        const from = g.index.array, to = merged.index.array
        for (let j = 0; j < from.length; j++) to[index + j] = vertex + from[j]
      }
      for (const p of ranges[i]) {
        p.first += vertex
        p.end += vertex
        p.indexStart += index
        p.until += index
        pieces.push(p)
      }
      vertex += g.attributes.position.count
      index += g.index?.count ?? g.attributes.position.count
      g.dispose()
    }
    emit(section, merged, material, pieces, pose)
    yield
  }
}

function* copyBody(parts, equipment, output, trail, cache, trimSources) {
  const sources = bodySources(parts, equipment, trimSources)
  // Only Sport changes panel motions. Accessory meshes stay out of cache.
  if (!cache || trail?.sport || trail?.inspectionRoots?.length || equipment.size) {
    cache?.clear()
    return yield* buildPanels(sources, output, trail)
  }
  yield* cachedBody(sources, cache, output, buildPanels)
}

// The garage drives this generator in short idle slices. A cancelled warm-up
// leaves only complete finishes for the next inspection to consume.
export function* warmBody(parts, cache, trimSources = []) {
  yield* copyBody(parts, new Set(), null, null, cache, trimSources)
}

export function makeExploded(...args) {
  return finishBuild(assembleExploded(...args))
}

export function* assembleExploded(parts, wheels, trail = null, trailerRoots = null, paintTint = null, tentRoots = [], { animated = false, prepared, bodyCache, glassFade } = {}) {
  const root = new T.Group(),
    batches = [],
    visible = [],
    extras = new Set()
  let rangeCount = 0
  root.name = 'Exploded view'
  const veil = new T.MeshPhongMaterial({color:0x7791b0,transparent:true,opacity:.045,
    depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
  const power = new Set(['engine',...systems.hybrid])
  const inspection = selectionFinishes()
  const glassShell = glassMaterial(.38, 1, glassFade)
  const glassTires = glassMaterial(1.12, .48, glassFade)
  const glassParts = glassMaterial(.85, .47, glassFade)
  const ownedMaterials = new Set([veil, glassShell, glassTires, glassParts])
  const point = vec(),
    direction = vec()
  function output(section, g, mat, pieces, transform, rigidBody = false) {
    const rigid = prepareMotionBounds(section, g, pieces, transform, rigidBody)
    // Keep smoked lenses legible under the inspection lights even when
    // entering the viewer with the car switched off or reversing.
    if (section === 'rearLampLeft' || section === 'rearLampRight') {
      mat = mat.clone()
      ownedMaterials.add(mat)
      mat.color.multiplyScalar(1.5)
      if (mat.isMeshStandardMaterial) mat.envMapIntensity *= 1.6
      if (mat.userData.runningIntensity) mat.emissiveIntensity = mat.userData.runningIntensity * 0.16
      if (mat.name === 'reverse-lamp') mat.emissiveIntensity = 0
    }
    const mesh = new T.Mesh(g, mat)
    if (transform) mesh.applyMatrix4(transform)
    mesh.name = section
    mesh.userData.assemblyKey = assemblyKey(section, pieces[0])
    mesh.userData.support = supportBatch(section, pieces[0].name, pieces[0].offset)
    mesh.userData.moviePanel = moviePanel(mesh.userData.assemblyKey)
    mesh.userData.separation = separationPath(mesh.userData.assemblyKey, pieces[0].offset)
    mesh.userData.finish = mat
    mesh.userData.origin = mesh.position.clone()
    mesh.userData.travel = vec()
    mesh.userData.rigid = rigid
    mesh.userData.ranges = pieces
    mesh.matrixAutoUpdate = false
    mesh.userData.cargo = cargoSections.includes(section)
    if (section === 'cargoDeck') {
      for (const p of pieces) p.closed = p.bounds.clone()
    }
    batches.push(mesh)
    rangeCount += pieces.length
    root.add(mesh)
    return mesh
  }
  let selected, built = false
  try {
    // Keep the subframes, suspension, cooling, fuel and exhaust in the
    // cutaway. Only the animated powertrain has its own moving replacement.
    yield* mechanicalBatches((section, geometry, material, pieces, internal) => {
      ownedMaterials.add(material)
      output(section, geometry, material, pieces).userData.internal = internal
    }, paintTint, trail?.guard, animated, prepared)
    yield 'panels'
    // Some accessories travel with a hinged body panel. Collect them once
    // and keep their hardware and light effects out of the painted shell.
    const equipment = new Set()
    for (const assembly of [...(trail?.inspectionRoots ?? []), ...tentRoots]) {
      assembly.traverseVisible((mesh) => {
        if (mesh.isMesh) equipment.add(mesh)
      })
    }
    finishBuild(copyBody(parts, equipment, output, trail, bodyCache))
    yield 'equipment'
    wheels.traverseVisible((mesh) => {
      if (mesh.isMesh && !mesh.userData.rearSuspension) copyAssembly(mesh, 'wheel', output, trail)
    })
    // The wheel close-up still isolates the original single SE corner.
    // The hydraulic view uses the four fitted calipers as pipe destinations.
    const corners = batches.filter(m => m.name === 'brakes').flatMap(m =>
      m.userData.ranges.filter(p => /^(Blue brake caliper|Caliper)$/.test(p.name)).map(p => {
        const clamp = p.bounds.getCenter(vec())
        return {x: Math.sign(clamp.x)*1.345, y: .364, z: Math.sign(clamp.z)*.805, clamp: clamp.toArray()}
      }))
    if (!animated && corners.length === 4) {
      const controls = []
      brakeHydraulics((name,section,offset) => {
        const group = new T.Group()
        controls.push({name,offset,group})
        return group
      }, corners, 'rav4')
      for (const {name,offset,group} of controls) {
        const {geometry:g,material} = group.children[0]
        ownedMaterials.add(material)
        g.computeBoundingBox()
        const range = {name,offset,bounds:g.boundingBox.clone(),first:0,end:g.attributes.position.count,indexStart:0,until:g.index.count}
        const mesh=output(group.userData.inspection ?? 'hydraulics',g,material,[range],null,true)
        mesh.userData.internal = true
        mesh.userData.brakePath = group.userData.brakePath
        mesh.userData.brakeFlex = group.userData.brakeFlex
      }
    }
    for (const mesh of equipment) {
      if (mesh.userData.sportPart || mesh.userData.trailPart || mesh.geometry.userData.pieces)
        copyAssembly(mesh, 'accessory', output)
    }
    if (trailerRoots) {
      forEachTrailerPart(trailerRoots, (mesh) => copyAssembly(mesh, 'trailer', output, trail))
    }
    yield 'draw'
    built = true
  } finally {
    // Done or Back can cancel a partially constructed inspection.
    if (!built) dispose()
  }
  function accessories(children) {
    for (const obj of children) {
      const kind = obj.name === 'Trek Madone road bike' ? obj.userData.station : accessoryTypes[obj.name]
      if (!kind || extras.has(obj) || !obj.visible) continue
      extras.add(obj)
      obj.traverseVisible((mesh) => {
        if (mesh.isMesh) copyAssembly(mesh, kind, output)
      })
    }
  }
  selected = new T.Mesh(
    new T.BufferGeometry(),
    new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: .4, metalness: .28,
      opacity: 0.63,
      transparent: true,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  )
  const board = new T.Matrix4()
  const overlay=selected.material
  selected.material=inspection.get(overlay)
  overlay.dispose()
  selected.visible = false
  root.add(selected)
  // Keep the CPU picking surface, projected bounds and the GPU morph
  // in the same space. Lift the bikes off the cradles before disassembly.
  function spread(mesh, amount, mode, film) {
    const whole = mode === 'all' && !film
    if (mesh.userData.separation) {
      if (whole && amount > 0) return separateAssembly(mesh, amount)
      // Clear the assembly translation before borrowing the original
      // service morph or the assembled body for a documentary shot.
      mesh.userData.travel.set(0, 0, 0)
      mesh.position.copy(mesh.userData.origin)
    }
    if (towSections.includes(mesh.name)) return spreadTrailer(mesh, amount, mode)
    const base = stations[mesh.name]
    const delta = mesh.userData.travel
    if (mesh.userData.rigid) {
      const { offset, nuts } = mesh.userData.ranges[0]
      delta.fromArray(offset).multiplyScalar(amount)
      // Unseat the lug nuts before the rim without leaving the hub axis.
      if (nuts) delta.z += Math.sign(offset[2]) * 0.085 * (T.MathUtils.smoothstep(amount, 0, 0.13) - amount)
      mesh.position.copy(mesh.userData.origin).add(delta)
      return
    }
    const weight = base ? T.MathUtils.smoothstep(amount, 0.28, 1) : amount
    if (mesh.userData.cargo) {
      // Keep the spare directly over its well, clear of the rear lamps.
      cargoPose(mesh.name, whole ? moduleSpread(amount) : amount, delta, board, whole)
      if (mesh.name === 'cargoDeck') {
        board.decompose(mesh.position, mesh.quaternion, mesh.scale)
        for (const p of mesh.userData.ranges) p.bounds.copy(p.closed).applyMatrix4(board)
      } else {
        mesh.position.copy(mesh.userData.origin).add(delta)
      }
    } else if (mesh.name === 'trailCarrier') {
      // Follow the CURT beam until the transverse pin clears the receiver.
      // The complete carrier slides out before the arm and spare separate.
      const release = T.MathUtils.smoothstep(amount, 0, 0.16)
      const slide = T.MathUtils.smoothstep(amount, 0.16, 0.56)
      const unpack = T.MathUtils.smoothstep(amount, 0.34, 1)
      const { pin, offset } = mesh.userData.ranges[0]
      delta.set(
        0.8 * (amount - unpack) + 0.52 * (slide - unpack),
        -0.52 * (amount - unpack),
        pin ? offset[2] * (release - unpack) : 0,
      )
      mesh.position.copy(mesh.userData.origin).add(delta)
      mesh.morphTargetInfluences[0] = unpack
      return
    } else if (base) {
      const release = T.MathUtils.smoothstep(amount, 0, 0.76)
      delta.copy(base).multiplyScalar(release - weight)
      delta.x += 1.77 * (amount - release)
      delta.y += 0.26 * Math.sin(Math.PI * release)
      mesh.position.copy(mesh.userData.origin).add(delta)
    }
    mesh.morphTargetInfluences[0] = weight
  }
  const shift = (mesh, p) =>
    direction
      .fromArray(p.offset)
      .multiplyScalar(mesh.userData.rigid ? 0 : mesh.morphTargetInfluences[0])
      .add(mesh.userData.travel)
  const ray = new T.Raycaster(),
    pointer = new T.Vector2(),
    localRay = new T.Ray(),
    inverseRoot = new T.Matrix4(),
    pickBounds = new T.Box3(),
    hits = [],
    focus = vec(),
    home = vec()
  let selection
  // Cull against each posed part before testing triangles. Narrow the
  // private wrapper's draw range for the raycast to preserve face indices.
  function nearestHit(camera, x, y) {
    ray.setFromCamera(pointer.set(x, y), camera)
    localRay.copy(ray.ray).applyMatrix4(inverseRoot.copy(root.matrixWorld).invert())
    let cursor = 0, nearest
    for (const mesh of visible) {
      const g = mesh.geometry
      const { start, count } = g.drawRange
      try {
        for (const p of mesh.userData.viewRanges) {
          pickBounds.min.fromArray(posed, cursor)
          pickBounds.max.fromArray(posed, cursor + 3)
          cursor += 6
          if (!mesh.userData.pickThrough && localRay.intersectsBox(pickBounds.expandByScalar(1e-5))) {
            g.setDrawRange(p.indexStart, p.until - p.indexStart)
            mesh.raycast(ray, hits)
            for (const hit of hits) {
              if (!nearest || hit.distance < nearest.distance) nearest = hit
            }
            hits.length = 0
          }
        }
      } finally {
        g.setDrawRange(start, count)
      }
    }
    return nearest
  }
  function pick(camera, x, y) {
    selection = null
    selected.visible = false
    const hit = nearestHit(camera, x, y)
    if (!hit) return null
    const { object, faceIndex } = hit
    const part = object.userData.ranges.find((p) => p.until > faceIndex * 3)
    if (!part) return null
    selection = { object, part, mode: previousMode, picked: hit.point.clone() }
    focus.copy(hit.point)
    // Return the hit and overlay to the closed panel frame. The user can
    // select a moving door or explode the assembly without losing the pick.
    const inversePanel = panelTransforms.get(object)?.clone().invert()
    if (inversePanel) selection.picked.applyMatrix4(inversePanel)
    home.copy(selection.picked)
    if (part.closed) {
      selection.inverse = board.clone().invert()
      home.applyMatrix4(selection.inverse)
    } else home.sub(shift(object, part))
    selected.position.set(0, 0, 0)
    selected.quaternion.identity()
    // A service part may span several finishes. Follow the entire rigid
    // part but keep any identically named pieces on other layers separate.
    const groupByName =
      (!wheelSections.has(object.name) && bodySections.has(object.name)) ||
      (object.name === 'battery' && /^Li-ion cell C\d{3}$/.test(part.name))
    const spans = []
    let count = 0
    for (const mesh of groupByName ? visible : [object]) {
      if (mesh.name !== object.name) continue
      for (const range of mesh.userData.ranges) {
        const samePart = groupByName
          ? range.name === part.name && range.offset.every((v, i) => v === part.offset[i])
          : range === part
        if (samePart) {
          spans.push({ mesh, start: range.indexStart, end: range.until })
          count += range.until - range.indexStart
        }
      }
    }
    const vertices = new Float32Array(3 * count)
    const colors = new Float32Array(3 * count)
    const tint = new T.Color()
    let next = 0
    for (const { mesh, start, end } of spans) {
      const { index, attributes } = mesh.geometry
      const finish = mesh.userData.finish
      for (let i = start; i < end; i++) {
        const id = index ? index.getX(i) : i
        if (finish.vertexColors && attributes.color) tint.fromBufferAttribute(attributes.color, id)
        else tint.setHex(0xffffff)
        if (finish.color) tint.multiply(finish.color)
        tint.toArray(colors, next * 3)
        mesh.getVertexPosition(id, point)
        point.applyMatrix4(mesh.matrixWorld).toArray(vertices, 3 * next++)
      }
    }
    selected.geometry.dispose()
    selected.geometry = new T.BufferGeometry().setAttribute(
      'position',
      new T.BufferAttribute(vertices, 3),
    )
    selected.geometry.setAttribute('color',new T.BufferAttribute(colors,3))
    if (inversePanel) selected.geometry.applyMatrix4(inversePanel)
    selected.geometry.computeVertexNormals()
    selected.geometry.computeBoundingSphere()
    selected.visible = true
    return part.name
  }
  const center = vec(), guideStart = vec(),
    out = vec(), right = vec(), top = vec(), normal = vec(), lastUp = vec(),
    extents = new T.Box3(), assembled = new T.Box3()
  let previousMode, previousEquipment, previousCount, previousAmount, previousHighlight, previousFrame
  let lastAngle, lastElevation, lastAspect, radius
  // Six world-aligned extrema per visible range. Keep double precision to
  // match the original Box3 framing, even for portrait trailer views.
  let posed = new Float64Array(0), used = 0
  // Build the whole-car box from runs of nearby ranges. Keeping each
  // subtotal lets camera fitting skip enclosed runs even during a slide.
  const blockSize = 24 * 6
  const block = new T.Box3()
  let blocks = new Float64Array(0)
  function closeBlock(offset) {
    block.min.toArray(blocks, offset)
    block.max.toArray(blocks, offset + 3)
    extents.union(block)
    block.makeEmpty()
  }
  function filter(mode, bike, box, tent, film, xray, highlight, context, exterior) {
    const wheel = mode === 'frontWheel' || mode === 'rearWheel'
    const brake = mode === 'frontBrake' || mode === 'rearBrake'
    const front = mode.startsWith('front')
    visible.length = 0
    assembled.makeEmpty()
    for (const mesh of batches) {
      const { name } = mesh
      const data = mesh.userData
      if (data.viewRanges && data.viewRanges !== data.ranges) mesh.geometry.setDrawRange(0, Infinity)
      data.viewRanges = data.ranges
      if ((film && data.internal) || (exterior && (enclosed.has(name) || (name === 'battery' && !data.internal)))) {
        mesh.visible = false
        continue
      }
      if (exterior && data.internal) {
        data.exteriorRanges ??= exteriorRanges(mesh)
        data.viewRanges = data.exteriorRanges
        if (data.viewRanges !== data.ranges) {
          const start = data.viewRanges[0].indexStart
          mesh.geometry.setDrawRange(start, data.viewRanges.at(-1).until - start)
        }
      }
      const first = mesh.userData.ranges[0]
      const hiddenCase = casing.test(first.name) || (name === 'engine' && !mesh.userData.internal)
      mesh.material = xray && (hiddenCase || ((mode === 'all'||mode === 'engine') && !power.has(name)))
        ? veil : mesh.userData.finish
      const installed = name === 'rack' || name === 'inner' || name === 'outer' ? bike
        : name === 'bars' || name === 'roofkit' ? box
        : name === 'tentkit' ? tent : true
      const onCar = installed && name !== 'roofWiring' && name !== 'wiring'
      if (wheel || brake) {
        mesh.visible = (name === 'brakes' || (wheel && wheelSections.has(name))) &&
          first.bounds.min.z > 0 && (first.bounds.min.x < 0) === front
      } else {
        mesh.visible = !!installed && (mode === 'all'
          ? onCar
          : systems[mode].includes(name) ||
            (mode === 'sport' && first.sportFinish === true) ||
            (mode === 'trail' && !!trail?.carrierEye && name === 'hitch'))
      }
      mesh.userData.pickThrough = mesh.material === veil
      mesh.userData.parked = false
      if (context && onCar && (!mesh.visible || mode === 'all')) {
        mesh.material = wheelSections.has(name) ? glassTires : landmarks.has(name) ? glassShell : glassParts
        if (!mesh.visible) {
          // Park nonmatching systems at their mounts. Exclude them from
          // the active assembly's camera fit, picking and separation.
          mesh.visible = true
          spread(mesh, 0, 'all')
          mesh.updateMatrix()
          continue
        }
        // Direct picks use a separate solid overlay. Keep the full-car
        // batches selectable and moving with the separation slider.
      } else if (highlight) {
        // Keep the actual body and wheels as landmarks, outside the picking surface.
        mesh.material = mesh.visible ? inspection.get(mesh.userData.finish) : veil
        mesh.userData.pickThrough = mesh.material === veil
        if (!mesh.visible && landmarks.has(name)) {
          mesh.visible = true
          mesh.userData.parked = true
        }
      }
      if (!mesh.visible) continue
      visible.push(mesh)
      for (const p of mesh.userData.viewRanges) assembled.union(p.closed ?? p.bounds)
    }
  }
  // Bind after the imported shell's hardware has been seated. Bounds are
  // already in vehicle coordinates, so they only need the hinge delta.
  const panelTransforms = new Map(), panelBounds = new T.Box3()
  let hinges, lastDoors
  function pose(amount, mode, film, doors, keepFrame) {
    if (posed.length < 6 * rangeCount) {
      posed = new Float64Array(6 * rangeCount)
      blocks = new Float64Array(Math.ceil(posed.length / blockSize) * 6)
    }
    let blockOffset = 0, end = blockSize
    used = 0
    extents.makeEmpty()
    hinges?.restore()
    panelTransforms.clear()
    for (const mesh of visible) {
      spread(mesh, mesh.userData.parked ? 0 : amount, mode, film)
      mesh.updateMatrix()
    }
    if (doors) {
      hinges ??= createPanelMotion(root)
      hinges.set(doors, panelTransforms)
    }
    // Retain the installed silhouette in the fit without adding ghost meshes
    // to the active system's picking or disassembly lists.
    for (const mesh of keepFrame ? batches : visible) {
      if (!mesh.visible) continue
      const { travel, rigid, viewRanges } = mesh.userData
      const weight = rigid ? 0 : mesh.morphTargetInfluences[0]
      const transform = doors && panelTransforms.get(mesh)
      for (const { bounds:rest, offset } of viewRanges) {
        const bounds = transform ? panelBounds.copy(rest).applyMatrix4(transform) : rest
        const x = offset[0] * weight + travel.x
        const y = offset[1] * weight + travel.y
        const z = offset[2] * weight + travel.z
        posed[used++] = point.x = bounds.min.x + x
        posed[used++] = point.y = bounds.min.y + y
        posed[used++] = point.z = bounds.min.z + z
        block.min.min(point)
        posed[used++] = point.x = bounds.max.x + x
        posed[used++] = point.y = bounds.max.y + y
        posed[used++] = point.z = bounds.max.z + z
        block.max.max(point)
        if (used === end) {
          closeBlock(blockOffset)
          blockOffset += 6
          end += blockSize
        }
      }
    }
    if (!block.isEmpty()) closeBlock(blockOffset)
  }
  function fit(camera, a, e) {
    out.set(-Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e))
    right.crossVectors(camera.up, out).normalize()
    top.crossVectors(out, right)
    radius = 1
    const slope = Math.tan((camera.fov * Math.PI) / 360) * 0.91
    // Fit against the four planes of the original projection. Pose and
    // bounds are invariant under orbit, and zoom changes neither.
    for (let plane = 0; plane < 4; plane++) {
      const axis = plane < 2 ? top : right
      const sign = plane % 2 ? 1 : -1
      normal.copy(axis).multiplyScalar(sign / (slope * (axis === top ? 1 : camera.aspect))).add(out)
      const ix = normal.x < 0 ? 0 : 3
      const iy = normal.y < 0 ? 1 : 4
      const iz = normal.z < 0 ? 2 : 5
      for (let first = 0, k = 0; first < used; first += blockSize, k += 6) {
        // The same support corner of the enclosing box is an exact upper
        // bound. Skip only runs that cannot change this plane's distance.
        if ((blocks[k + ix] - center.x) * normal.x +
          (blocks[k + iy] - center.y) * normal.y +
          (blocks[k + iz] - center.z) * normal.z <= radius) continue
        const end = Math.min(used, first + blockSize)
        for (let i = first; i < end; i += 6) {
          const d = (posed[i + ix] - center.x) * normal.x +
            (posed[i + iy] - center.y) * normal.y + (posed[i + iz] - center.z) * normal.z
          if (d > radius) radius = d
        }
      }
    }
    lastAngle = a
    lastElevation = e
    lastAspect = camera.aspect
    lastUp.copy(camera.up)
  }
  const fadeCutaway = wholeCarFade(veil)
  function frame(camera, a, e, zoom, state, bike, roof, kind = 'box') {
    const { mode, amount, part, film, xray, highlight = false, context = false } = state
    fadeCutaway(state)
    const box = roof && kind === 'box'
    const tent = roof && kind === 'tent'
    // Tours and painted previews borrow the mesh without losing the exact pick.
    const showSelection = !film && state.transparency !== 0
    if (showSelection && selection && (part !== selection.part.name || mode !== selection.mode)) selection = null
    const glass = !film && context && (mode !== 'all' || !!selection)
    // Restore everything before the first frame exposing the underbody,
    // opening a panel, separating assemblies or borrowing the film rig.
    const exterior = state.lowExterior && mode === 'all' && !film && !xray && !context && !highlight &&
      !part && !amount && !state.doors && e >= 8 * Math.PI / 180
    const equipmentMask = (bike ? 1 : 0) | (box ? 2 : 0) | (tent ? 4 : 0) | (film ? 8 : 0) |
      (xray ? 16 : 0) | (glass ? 32 : 0) | (exterior ? 64 : 0)
    const changed = mode !== previousMode || highlight !== previousHighlight || previousEquipment !== equipmentMask ||
      previousCount !== batches.length
    if (changed) {
      filter(mode, bike, box, tent, film, xray, highlight, glass, exterior)
      const solid = glass && mode === 'all'
      selected.material.transparent = !solid
      selected.material.depthWrite = solid
      selected.material.opacity = solid ? 1 : .63
      previousHighlight = highlight
      if (showSelection && selection && !selection.object.visible) selection = null
      previousMode = mode
      previousEquipment = equipmentMask
      previousCount = batches.length
    }
    selected.visible = showSelection && !!selection
    const doors = (!film && mode === 'all' && !amount && !xray && state.doors) || null
    // The clock mutates state.doors in place. Cache the individual travels
    // so rotating the camera around an open car reuses the posed bounds.
    const moved = changed || amount !== previousAmount || state.keepFrame !== previousFrame ||
      doors?.front !== lastDoors?.front || doors?.rear !== lastDoors?.rear ||
      doors?.hatch !== lastDoors?.hatch || doors?.hood !== lastDoors?.hood
    if (moved) {
      pose(amount, mode, film, doors, state.keepFrame)
      previousFrame = state.keepFrame
      lastDoors = doors && {...doors}
      previousAmount = amount
    }
    extents.getCenter(center)
    camera.fov = 18
    camera.near = 0.02
    camera.far = 140
    camera.zoom = zoom
    if (moved || lastAngle !== a || lastElevation !== e || lastAspect !== camera.aspect ||
        !lastUp.equals(camera.up)) fit(camera, a, e)
    if (trailerRoots && (mode === 'all' || mode === 'trailer')) {
      // Preserve depth precision when framing a long rig in portrait.
      camera.near = Math.max(0.02, (radius - 12) * 0.12)
      camera.far = Math.max(140, radius + 24)
    }
    if (selected.visible) {
      // The fit camera recenters an isolated system as it leaves the car.
      // Trace local travel within that system, cancelling the camera pan.
      guideStart.copy(home).add(center).sub(assembled.getCenter(point))
      const transform = panelTransforms.get(selection.object)
      if (transform) {
        focus.copy(home).applyMatrix4(transform)
        transform.decompose(selected.position, selected.quaternion, selected.scale)
      } else if (selection.inverse) {
        focus.copy(home).applyMatrix4(board)
        selected.matrix.multiplyMatrices(board, selection.inverse)
        selected.matrix.decompose(selected.position, selected.quaternion, selected.scale)
      } else {
        focus.copy(home).add(shift(selection.object, selection.part))
        selected.position.copy(focus).sub(selection.picked)
        selected.quaternion.identity()
        selected.scale.setScalar(1)
      }
      center.lerp(focus, T.MathUtils.smoothstep(zoom, 1, 2.5))
    }
    camera.position.copy(center).addScaledVector(out, radius)
    camera.lookAt(center)
    camera.updateProjectionMatrix()
    return radius
  }
  // Screen-space witness line from the assembled mounting point to the
  // exact spot touched. Project it again after each orbit and separation.
  function project(svg, world, camera, width, height, i) {
    const line = svg.children[0]
    const circle = svg.children[i]
    point.copy(world).project(camera)
    const x = ((1 + point.x) * width) / 2
    const y = ((1 - point.y) * height) / 2
    circle.setAttribute('cx', x)
    circle.setAttribute('cy', y)
    line.setAttribute(i === 1 ? 'x1' : 'x2', x)
    line.setAttribute(i === 1 ? 'y1' : 'y2', y)
  }
  function guide(svg, camera, width, height) {
    if (!svg) return
    const visibility = selection ? 'visible' : 'hidden'
    if (svg.style.visibility !== visibility) svg.style.visibility = visibility
    if (!selection) return
    project(svg, guideStart, camera, width, height, 1)
    project(svg, focus, camera, width, height, 2)
  }
  // A wheel change invalidates the cached inspection. Only dispose the
  // copies and inspection finishes. Park still owns the original materials.
  function dispose() {
    root.removeFromParent()
    for (const { geometry } of batches) {
      // WebGLGeometries drops GPU buffers by attribute identity on
      // dispose. Keep the borrowed Park buffers and release the morph.
      if (geometry.userData.borrowed) {
        geometry.setIndex(null)
        for (const name in geometry.attributes) geometry.deleteAttribute(name)
      }
      geometry.dispose()
    }
    for (const material of ownedMaterials) material.dispose()
    selected?.geometry.dispose()
    inspection.dispose()
  }
  // The current filter retains only the chosen system in 'visible'. Bind
  // the pin to a real range, including its morph travel during separation.
  let pin
  function inspectionTarget({selected:pick,mode,operation}) {
    if (pick && selection) return {target:focus, span:.7}
    const step = operation?.step
    if (pin?.mode === mode && pin.step === step) {
      const {batch,range,span} = pin
      return {target:range.bounds.getCenter(point).add(shift(batch,range)),span}
    }
    const prefer = step === 'Pedal' ? /pedal/i : step === 'Hydraulics' ? /cylinder|hydraulic/i : null
    let range, batch, largest = -1
    for (const mesh of visible) {
      for (const p of mesh.userData.viewRanges) {
        const priority = prefer?.test(p.name) || mesh.name === mode ? 100 : 0
        const size = priority + p.bounds.getSize(point).length()
        if (size <= largest) continue
        largest = size
        range = p
        batch = mesh
      }
    }
    if (!range) return
    const span = T.MathUtils.clamp(range.bounds.getSize(point).length()*1.45,.62,3)
    pin = {mode,step,batch,range,span}
    return {target:range.bounds.getCenter(point).add(shift(batch,range)),span}
  }
  return { root, frame, accessories, pick, guide, inspectionTarget, trail, tentMounted: tentRoots.length > 0, dispose }
}
