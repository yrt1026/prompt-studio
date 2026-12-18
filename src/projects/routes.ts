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

export const projects = [atlas, forma]

export function readRoute() {
  const { hash } = location
  if (hash === '#references' || hash === '#ref' || hash.startsWith('#ref/')) {
    return { view: 'library' as const, hash }
  }
  for (const project of projects) {
    const view = views.find(key => project.links[key] === hash)
    if (view) return { project, view }
  }
  return null
}
