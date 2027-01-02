import {ids as cars,models} from './cars/models.js'
const languages = ['en', 'cmn', 'zh', 'hi', 'bn-BD']

// Return a project-relative directory. The current document may itself be
// several levels down, so callers resolve these paths against document.baseURI.
export function routePath(id, film, lang = null) {
  if (!cars.includes(id)) throw new RangeError('Unknown vehicle')
  if (!film) return id + '/exploded/'
  if (lang === null) return id + '/animation/'
  if (!languages.includes(lang)) throw new RangeError('Unknown narration language')
  return id + '/animation/' + lang + '/'
}

export function knollPath(id) {
  if (!cars.includes(id)) throw new RangeError('Unknown vehicle')
  return id + '/knolling/'
}

export function engineLink(id,film,params) {
  return !!models[id]?.part && !film && new URLSearchParams(params).get('part')===models[id].part
}

export const routeDirectories = cars.flatMap(id => [
  id + '/', routePath(id, false), knollPath(id), routePath(id, true),
  ...languages.map(lang => routePath(id, true, lang)),
])

export function parseRoute(pathname, basePath = '/') {
  if (typeof pathname !== 'string' || typeof basePath !== 'string') return null
  const root = basePath.endsWith('/') ? basePath : basePath + '/'
  if (!pathname.startsWith(root)) return null
  const relative = pathname.slice(root.length).replace(/\/index\.html$/, '/')
  const directory = relative.endsWith('/') ? relative : relative + '/'
  if (!routeDirectories.includes(directory)) return null
  const [id, mode, lang] = directory.split('/')
  if (mode === 'knolling') return {id, film:false, knoll:true, lang:null}
  return {id, film:mode === 'animation', lang:lang || null}
}
