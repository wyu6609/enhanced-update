const keys = {
  muted: 'enhanced-update-muted-v1',
  effects: 'enhanced-update-effects-v1',
  paint: 'enhanced-update-paint-v1',
  language: 'enhanced-update-language-v1',
  graphics: 'enhanced-update-graphics-v1',
  featuredVehicle: 'enhanced-update-featured-vehicle-v1',
}

export function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(keys[key])) ?? fallback
  } catch {
    return fallback
  }
}

export function persist(key, value) {
  try {
    localStorage.setItem(keys[key], JSON.stringify(value))
    return true
  } catch {
    return false
  }
}
