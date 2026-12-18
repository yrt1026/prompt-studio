import { parts, type Part } from './vela/model'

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

export type Route =
  | { view: 'library'; hash: string }
  | { project: typeof atlas | typeof forma | typeof vela; view: View; focus?: Part }

export function readRoute(): Route | null {
  const { hash } = location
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
