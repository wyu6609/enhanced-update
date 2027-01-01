// The play/pause choice outlives gestures. All motion uses the viewer's RAF.
export function interruptOrbit(s) {
  s.glide = s.coast = s.returning = null
}

export function returnToOrbit(s, now, home, delay = 0, velocity = 0) {
  if (!s.spin || s.film || s.look || s.handling) return
  const {pitch, zoom} = s.orbit
  const duration = s.reducedMotion?.matches ? 0 : 740
  s.returning = {start: now + delay, duration, pitch, zoom, home, velocity}
}

const ease = t => t * t * (3 - 2 * t)
const clamp = t => Math.max(0, Math.min(1, t))

export function advanceOrbit(s, now, gap, home) {
  if (s.look || s.film || s.handling) return false
  if (s.glide) {
    const {from, to, start, duration} = s.glide
    const p = s.reducedMotion.matches ? 1 : clamp((now - start) / duration)
    for (const k of ['yaw', 'pitch', 'zoom']) s.orbit[k] = from[k] + (to[k] - from[k]) * ease(p)
    if (p === 1) {
      s.glide = null
      returnToOrbit(s, now, home, 1400)
    }
    return true
  }
  if (s.coast) {
    const {from, speed, start} = s.coast
    const elapsed = Math.max(0, now - start)
    s.orbit.yaw = from + speed * 140 * (1 - Math.exp(-elapsed / 140))
    if (elapsed > 620 || s.reducedMotion.matches) s.coast = null
    return true
  }
  if (!s.spin) return false

  // Keep the user's azimuth. Ease back to the turntable elevation and
  // distance while blending the release speed into the steady automatic orbit.
  let speed = 360 / 30 // One revolution every 30 seconds; manual gestures and tours keep their rates.
  const ret = s.returning
  if (ret) {
    const elapsed = now - ret.start
    if (elapsed < 0) return true
    gap = Math.min(gap, elapsed / 1000)
    const p = ret.duration ? clamp(elapsed / ret.duration) : 1
    s.orbit.pitch = ret.pitch + (ret.home.pitch - ret.pitch) * ease(p)
    s.orbit.zoom = ret.zoom + (ret.home.zoom - ret.zoom) * ease(p)
    speed = ret.velocity * Math.exp(-elapsed / 135) + speed * ease(clamp(p * 1.8))
    if (p === 1) s.returning = null
  }
  s.orbit.yaw = (s.orbit.yaw + Math.max(0, Math.min(.15, gap)) * speed) % 360
  return true
}
