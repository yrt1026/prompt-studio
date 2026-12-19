import { parts, type Part } from './vela/model'
import { works } from './muse/collection'

const views = ['preview', 'map', 'studio'] as const
export type View = typeof views[number]
export type ProjectLinks = Record<View, string>

export const atlas = {
  name: 'ATLAS',
  number: '02',
  category: '电商经营看板',
  previewTitle: 'ATLAS · 经营概览',
  links: { preview: '#atlas/preview', map: '#atlas/map', studio: '#atlas/studio' },
}

export const forma = {
  name: 'FORMA AUDIO',
  number: '01',
  category: '无线耳机商品页',
  previewTitle: 'FORMA AUDIO · 静听一号',
  links: { preview: '#preview', map: '#map', studio: '#studio' },
}

export const vela = {
  name: 'VELA GT',
  number: '03',
  category: '纯电概念车',
  previewTitle: 'VELA GT · 纯电概念车',
  links: { preview: '#vela/preview', map: '#vela/map', studio: '#vela/studio' },
}

export const projects = [vela, atlas, forma]

export type MuseMode = 'walk' | 'wall' | 'pair'
export type MuseRoute = { view: 'muse'; mode: MuseMode } & (
  | { page: 'browse'; detailId: string | null }
  | { page: 'arrange' }
  | { page: 'show'; index: number }
)

export function browseLink(mode: MuseMode, id?: string | null) {
  return `#muse/${mode}` + (id ? `/art/${encodeURIComponent(id)}` : '')
}

export function showLink(mode: MuseMode, index: number) {
  return `${browseLink(mode)}/show` + (index ? `/${index + 1}` : '')
}

export type Route =
  | { view: 'poste' }
  | MuseRoute
  | { view: 'library'; hash: string }
  | { project: typeof atlas | typeof forma | typeof vela; view: View; focus?: Part }

export function readRoute(): Route | null {
  const { hash } = location
  if (hash === '#poste') return { view: 'poste' }
  if (hash === '#muse' || hash.startsWith('#muse/')) {
    const [, mode] = hash.split('/')
    if (mode !== 'walk' && mode !== 'wall' && mode !== 'pair') {
      return { view: 'muse', mode: 'walk', page: 'browse', detailId: null }
    }
    if (hash === `${browseLink(mode)}/arrange`) return { view: 'muse', mode, page: 'arrange' }
    const index = [0, 1, 2].find(i => hash === showLink(mode, i))
    if (index !== undefined) return { view: 'muse', mode, page: 'show', index }
    const art = works.find(work => hash === browseLink(mode, work.id))
    return { view: 'muse', mode, detailId: art?.id ?? null, page: 'browse' }
  }
  if (hash === '#references' || hash === '#ref' || hash.startsWith('#ref/')) {
    return { view: 'library' as const, hash }
  }
  const contextual = /^#vela\/map\/([^/]+)$/.exec(hash)
  if (contextual && parts.includes(contextual[1] as Part)) {
    return { project: vela, view: 'map', focus: contextual[1] as Part }
  }
  for (const project of projects) {
    const view = views.find(key => project.links[key] === hash)
    if (view) return { project, view }
  }
  return null
}
