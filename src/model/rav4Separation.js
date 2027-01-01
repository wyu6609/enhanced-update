import { MathUtils, Vector3 } from 'three'

const doors = new Set(['frontLeft', 'frontRight', 'rearLeft', 'rearRight'])
const roof = new Set(['roofSkin', 'moonroof', 'roofRailLeft', 'roofRailRight'])

// Keep the fixed jamb and gate mounts out of the moving panel batches.
// Both the worker-built hardware and the painted body use this partition.
export function fixedMount(section, name, offset) {
  if (doors.has(section)) return /(?:Body hinge bracket|Lock striker|Hinge bolt)$/.test(name)
  return section === 'liftgate' && (
    name === 'Roof hinge leaf' || name === 'Support socket' ||
    name === 'Liftgate opening weatherstrip' || name === 'Weatherstrip retaining lip' ||
    (name.startsWith('Hinge bolt') && offset[0] === 0.91)
  )
}

export function assemblyKey(section, { name, offset, onGate, overview }) {
  if (overview) return overview
  if (fixedMount(section, name, offset)) return 'mount'
  if (section === 'chassis' && /pillar|side roof inner rail/i.test(name))
    return offset[2] > 0 ? 'innerFrameLeft' : 'innerFrameRight'
  if (onGate) return section + 'Gate'
  if (section === 'backupCamera') return 'liftgate'
  if (section === 'frontBumper') {
    if (name === 'Lower bumper cover' || name.startsWith('Lower spoiler ')) return 'frontValance'
    if (name.endsWith('Bumper side grille') || name.endsWith('Bumper side retainer'))
      return offset[2] > 0 ? 'frontInsertLeft' : 'frontInsertRight'
    if (name === 'Front bumper reinforcement') return 'frontBeam'
    if (name.endsWith('Reinforcement bolt')) return 'frontBeamBolt'
  }
  if (section === 'liftgate' && name === 'Liftgate glass and defogger') return 'liftgateGlass'
  if (doors.has(section) && /(?:Sliding window glass|Fixed door glass)$/.test(name)) return section + 'Glass'
  if (section === 'shell') {
    const side = offset[2] > 0 ? 'Left' : 'Right'
    if (name === 'Front fender') return 'fender' + side
    if (name === 'A-pillar trim') return 'sideCage' + side
    if (name === 'Hood and insulation') return 'hood'
    if (name === 'Rear seat') return 'rearSeat'
    if (name === 'Front seat') return 'frontSeat'
    if (name === 'Windshield and mirror' || name === 'Windshield and cowl') return 'windscreen'
  }
  return section
}

export function moviePanel(key) {
  if (roof.has(key)) return 'roof'
  if (key === 'liftgateGlass' || key.endsWith('Gate')) return 'liftgate'
  if (key.endsWith('Glass') && doors.has(key.slice(0, -5))) return key.slice(0, -5)
  if (doors.has(key) || key === 'hood' || key === 'liftgate' || key === 'rearSeat') return key
}

// Local axes in metres: -X nose, +Y roof, +Z driver's side. At the centre
// detent every assembly is still intact. Past it, fan out the components
// around a shared mount using a fraction of the original service offsets.
// The isolated system views retain the full, unscaled service trajectories.
const zero = [0, 0, 0]
const path = (start, guide, full, detail = 0, mount = zero) => ({
  start, guide: new Vector3(...guide), full: new Vector3(...full),
  detail, mount: new Vector3(...mount),
})
const fixed = path(0, zero, zero)
const canopy = path(0, [0, 0.48, 0], [0, 1.76, 0])
const glass = path(0.09, [-0.1, 0.28, 0], [-0.85, 1.92, 0])
const gateGuide = [0.39, 0.24, 0]
// Keep the front clip intact through the first stop. Use the complete
// service offsets after that so each layer clears the reinforcement.
const frontStack = (x, y, z = 0) => path(0.06, [-0.38, 0, 0], [x, y, z], 1, [-1.05, 0.73, 0])
const nose = frontStack(-2.24, 0)
const tail = path(0.06, [0.38, 0, 0], [0.86, 0, 0], 0.24, [0.92, 0.62, 0])
// Extract the power unit together, then move the electronics to either
// side and lift the intake and harness above the castings.
const engineBay = (y, z, detail, mount) => path(0.23, [-0.03, 0.15, 0], [-0.59, y, z], detail, mount)
const gearbox = engineBay(0.89, 0.15, 0.2, [0.23, -0.62, 0.53])
const axleDrop = -0.74
const rail = path(0, [0, 0.48, 0], [0, 2.08, 0])
const kit = path(0, [0, 0.48, 0], [0, 2.31, 0])
const paths = {
  shell: fixed, mount: fixed, chassis: fixed, distribution: fixed,
  dashboard: path(0.18, zero, [-0.66, 1.34, 0]),
  cabinLiner: path(0.18, zero, [0.18, 0.65, 0]),
  hood: path(0, [-0.26, 0.59, 0], [-1.63, 2.06, 0]),
  roofSkin: canopy, moonroof: path(0, [0, 0.48, 0], [0, 2.02, 0]),
  windscreen: glass, forwardCamera: glass,
  rearSeat: path(0.2, [0, 0.14, 0], [0, 1.47, 0]),
  frontSeat: path(0.2, [0, 0.09, 0], [-0.1, 1.34, 0]),
  liftgate: path(0, gateGuide, [0.89, 0.64, 0], 0.26, [1.2, 1.55, 0]),
  liftgateGlass: path(0, gateGuide, [0.96, 1.1, 0]),
  frontBumper: nose, sportFront: nose, trailGrille: nose, trailGuard: nose,
  frontRadar: frontStack(-2.24, 0.45), frontValance: frontStack(-1.74, -1.35),
  frontBeam: frontStack(-2.12, -0.18), frontBeamBolt: frontStack(-2.20, -0.18),
  frontInsertLeft: frontStack(-2.24, 0, 0.28), frontInsertRight: frontStack(-2.24, 0, -0.28),
  rearBumper: tail, leftRadar: tail, rightRadar: tail, sportRear: tail,
  engine: engineBay(0.65, -0.1, 0.16, [-0.1, -0.64, -0.44]),
  engineWiring: engineBay(1.86, 0),
  engineHardware: engineBay(0.7, -1.32),
  bay: engineBay(1.23, 0),
  inverter: engineBay(0.75, 1.2, 0.17, [0, 0, 0.33]),
  MG1: gearbox, MG2: gearbox, transaxle: gearbox, powerSplit: gearbox,
  cooling: path(0.23, [-0.09, 0, 0], [-0.96, -0.03, 0], 0.13, [-0.5, 0, 0]),
  manifold: path(0.23, [0, 0.08, 0], [-0.59, 0.12, -0.64]),
  fuel: path(0.24, [0, -0.03, 0], [-0.54, -0.42, 0], 0.12),
  battery: path(0.24, [0, 0, 0], [0, -0.54, 0], 0.17, [-0.2, -0.55, 0]),
  rear: path(0.24, [0, -0.09, 0], [0.58, -0.67, 0], 0.21, [0, -0.58, 0]),
  cables: path(0.24, [0, -0.04, 0], [0, -1.39, 0]),
  suspension: path(0.16, [0, -0.09, 0], [0, axleDrop, 0], 0.15, [0, -0.6, 0]),
  exhaust: path(0.14, [0, -0.15, 0], [0, -1.76, 0]),
  floor: path(0.14, [0, -0.19, 0], [0, -2.24, 0], 0.21, [0, -1.39, 0]),
  underCover: path(0.14, [0, -0.19, 0], [0, -2.4, 0], 0.21, [0, -1.73, 0]),
  brakeControls: path(0.16, [0, 0, 0.1], [-0.37, 0.74, 0.71]),
  hydraulics: path(0.16, [0, -0.09, 0], [0, -0.37, 0]),
  bars: rail, trailRoof: rail, trailLights: rail, roofkit: kit, tentkit: kit,
}
for (const [side, sign] of [['Left', 1], ['Right', -1]]) {
  for (const end of ['front', 'rear']) {
    const x = end === 'front' ? -1 : 1
    const guide = [0.09 * x, 0.09, 0.53 * sign]
    const mount = [x < 0 ? -0.26 : 0.31, 1.02, 1.1 * sign]
    // The center stop shows intact doors. At full travel use the original
    // service spacing between the card, regulator, impact beam and skin.
    paths[end + side] = path(0.04, guide, [0.55 * x, 0.68, 2.44 * sign], 1, mount)
    paths[end + side + 'Glass'] = path(0.04, guide, [0.59 * x, 1.62, 2.58 * sign])
  }
  paths['sideCage' + side] = path(0.16, zero, [0, 1.13, 1.05 * sign])
  paths['innerFrame' + side] = path(0.16, zero, [0.1, 0.42, 0.27 * sign])
  paths['quarterGlass' + side] = path(0.16, zero, [0.73, 1.56, 1.35 * sign])
  paths['rearQuarter' + side] = path(0.16, zero, [0.98, 0.91, 1.18 * sign])
  paths['fender' + side] = path(0.16, zero, [-1.18, 0.94, 1.38 * sign])
  paths['roofRail' + side] = path(0, [0, 0.48, 0], [0, 1.91, 0.16 * sign], 0.4, [0, 2.16, 0.3 * sign])
  paths['lamp' + side] = path(0.06, [-0.33, 0.1, 0.15 * sign], [-2.35, 1.3, 0.5 * sign])
  paths['rearLamp' + side] = path(0.06, [0.33, 0.1, 0.15 * sign], [1.76, 0.66, 0.55 * sign])
  paths['rearLamp' + side + 'Gate'] = path(0, gateGuide, [1.60, 1.03, 0.22 * sign])
  paths[side.toLowerCase() + 'Trim'] = path(0.12, [0, 0, 0.07 * sign], [0, 0.19, 0.62 * sign])
  // Keep each tire, rim and lug set coaxial with its rotor and hub.
  paths['strut' + side] = path(0.16, [0, -0.09, 0], [0, axleDrop, 0.4 * sign])
  paths['brakes' + side] = path(0.16, [0, -0.09, 0.09 * sign],
    [0, axleDrop, 0.56 * sign], 0.24, [0, -0.532, 0.68 * sign])
  paths['wheel' + side] = path(0.16, [0, -0.09, 0.34 * sign],
    [0, axleDrop, 0.9 * sign], 0.64, [0, -0.49, 1.24 * sign])
  paths['wide' + side] = path(0.16, [0, -0.09, 0.34 * sign],
    [0, axleDrop, 0.9 * sign], 0.64, [0, -0.532, 1.395 * sign])
}

export function separationPath(key, offset) {
  const side = offset[2] > 0 ? 'Left' : 'Right'
  if (key === 'wheels') return paths['wheel' + side]
  if (key === 'trailWheels' || key === 'sportWheels') return paths['wide' + side]
  if (key === 'brakes' || key === 'strut') return paths[key + side]
  return paths[key]
}

// From the middle detent, clear the larger shells first. The smaller
// service details can keep separating smoothly right up to the stop.
export function moduleSpread(amount) {
  // Keep the guide moving through 50%, but let the layers clear each
  // other early enough for inspection at 75% (7/8 of full spread).
  const t = MathUtils.smoothstep(amount, 0.5, 1)
  return 1 - (1 - t) ** 3
}

export function separateAssembly(mesh, amount) {
  const { separation, rigid, ranges, travel, origin } = mesh.userData
  const { guide, full, start, detail, mount } = separation
  // Continue along the guide through the manual detent. Fade its
  // velocity as the second stage takes over, without moving the stop.
  const elapsed = Math.max(0, amount - start)
  const ramp = start ? 0.04 : 0
  const span = 0.5 - start - ramp / 2
  const t = MathUtils.clamp((amount - 0.5) / 0.05, 0, 1)
  const open = amount > 0.5
    ? 1 + 0.05 * t * (1 - t) ** 2 / span
    : (elapsed < ramp ? elapsed * elapsed / (2 * ramp) : elapsed - ramp / 2) / span
  // Clear the fixed cargo side trim before the final hardware separates.
  const spread = separation === paths.cabinLiner ? MathUtils.smoothstep(amount, 0.5, 0.75) : moduleSpread(amount)
  const weight = detail === 1 ? spread : detail * MathUtils.smoothstep(amount, 0.5 + start, 1)
  travel.copy(guide).multiplyScalar(open).lerp(full, spread).addScaledVector(mount, -weight)
  if (rigid) {
    const [x, y, z] = ranges[0].offset
    travel.x += x * weight
    travel.y += y * weight
    travel.z += z * weight
  } else mesh.morphTargetInfluences[0] = weight
  mesh.position.copy(origin).add(travel)
}
