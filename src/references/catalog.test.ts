import { expect, it } from 'vitest'
import { DEFAULT_ATLAS, presets, type AtlasTarget } from '../projects/atlas/model'
import { DEFAULT_CONFIG, MAP_ELEMENTS } from '../prompt-engine'
import { atlasRef, defaultSample, describe, entries, formaRef, parseRef, refHash, type Sample } from './catalog'

it('opens a distinct, versioned reference for every library entry, starting with precision white', () => {
  expect(entries.map(entry => entry.key)).toEqual([
    'trend', 'channels', 'metrics', 'orders', 'navigation', 'drawer', 'palette', 'linkage',
    'hero', 'visual', 'content', 'action', 'details',
  ])
  expect(entries.filter(e => e.project === 'atlas')).toHaveLength(8)
  expect(new Set(entries.map(e => e.id)).size).toBe(13)
  expect(new Set(entries.map(e => e.summary)).size).toBe(13)
  expect(refHash(entries[0])).toBe('#ref/PS-ATLAS-CHART-001/v1')
  expect(defaultSample(entries[0])).toEqual({ project: 'atlas', config: { ...DEFAULT_ATLAS, ...presets.precision.settings } })
  for (const entry of entries) {
    expect(entry.id).toMatch(new RegExp(`^PS-${entry.project.toUpperCase()}-[A-Z]+-\\d{3}$`))
    expect(entry.tags.length).toBeGreaterThan(1)
    const sample = defaultSample(entry)
    expect(sample.project).toBe(entry.project)
    expect(sample.config).not.toBe(defaultSample(entry).config)
    const url = `#ref/${entry.id}/v1`
    expect(refHash(entry, sample)).toBe(url)
    expect(parseRef(url)).toEqual({ entry, sample })
  }
})

const atlas: Sample = { project: 'atlas', config: {
  ...DEFAULT_ATLAS, ...presets.editorial.settings, accent: '#aBCd11', density: 'regular', radius: 23,
  fontSize: 16, headingSize: 35, metricSize: 26, navWidth: 180, sparkWidth: 1, lineWidth: 5,
  curve: 'step', fill: 0, grid: 'off', compare: false, ringWidth: 30, rowHeight: 68,
  striped: true, status: 'badge', trendRadius: 0, trendAccent: '#012345',
} }
const forma: Sample = { project: 'forma', presetId: 'technical', config: {
  ...DEFAULT_CONFIG, heroAlignment: 'right', titleSize: 69, bodySize: 15, density: 'airy',
  typography: 'editorial', primaryColor: '#7741Ea', cornerRadius: 26, shadow: 'deep',
} }

it('round-trips every design setting across projects without needing the originating browser', () => {
  for (const entry of entries) {
    const sample = entry.project === 'atlas' ? atlas : forma
    const link = refHash(entry, sample)
    expect(link.startsWith(refHash(entry) + '?')).toBe(true)
    expect(link.length).toBeLessThan(512)
    const hash = new URL(link, 'https://example.org/other/').hash
    expect(parseRef(hash)).toEqual({ entry, sample })
  }
})

it('maps nested workbench selections to their parent reference and drops the device frame', () => {
  const atlasRoutes: Record<AtlasTarget, string> = {
    navigation: 'navigation', metrics: 'metrics', sparkline: 'metrics', trend: 'trend', curve: 'trend',
    grid: 'trend', ring: 'channels', channels: 'channels', orders: 'orders', row: 'orders', status: 'orders',
  }
  for (const target of Object.keys(atlasRoutes) as AtlasTarget[]) {
    const ref = parseRef(atlasRef(target, atlas.config))
    expect(ref?.entry.key).toBe(atlasRoutes[target])
    expect(ref?.sample).toEqual(atlas)
  }
  for (const { elementId } of MAP_ELEMENTS) {
    const link = formaRef(elementId, forma.presetId, { ...forma.config, deviceFrame: 'iphone' })
    expect(link).not.toMatch(/iphone|deviceFrame|browser/)
    expect(parseRef(link)?.entry.key).toBe(elementId === 'description' ? 'content' : elementId)
    expect(parseRef(link)?.sample).toEqual(forma)
  }
})

it('keeps v1 tuple order stable and accepts only complete, canonical designs', () => {
  const root = refHash(entries[0])
  const formaRoot = refHash(entries.find(e => e.key === 'hero')!)
  const values = ['editorial', '#aBCd11', 23, 'regular', 16, 35, 26, 180, 1, 5, 'step', 0, 'off', false, 30, 68, true, 'badge', 0, '#012345']
  const formaValues = ['technical', '#7741Ea', 'editorial', 69, 15, 'airy', 26, 'deep', 'right']
  const pack = (data: unknown) => '?d=' + encodeURIComponent(JSON.stringify(data))
  expect(refHash(entries[0], atlas)).toBe(root + pack(values))
  expect(formaRef('hero', forma.presetId, forma.config)).toBe(formaRoot + pack(formaValues))
  const malformed = [
    '', '#references', '#ref/__proto__/v1', '#ref/TEST/v1', root.replace('v1', 'v2'), root.toLowerCase(),
    root + '/', root + '?', root + '?d=', root + '?d=%', root + '?d=%zz', root + '?d=' + 'a'.repeat(10000),
    root + pack(values) + pack(values), root + pack(values) + '&d=1', root + pack(values) + '&comment=note',
    root + pack(values.slice(1)), root + pack(values.slice(0, -1)), root + pack([...values, 'extra']),
    root + pack({ ...atlas.config, constructor: 'bad' }), root + pack(formaValues), formaRoot + pack(values),
    formaRoot + pack(formaValues.slice(0, -1)), formaRoot + pack([...formaValues, 'pixel']),
  ]
  for (const [index, value] of [[0, '__proto__'], [1, '#abc'], [2, 25], [10, 'constructor'], [13, 1], [18, -1]] as const) {
    const changed = [...values]
    changed[index] = value
    malformed.push(root + pack(changed))
  }
  for (const [index, value] of [[0, 'toString'], [1, 'blue'], [2, 'unknown'], [6, 5], [8, 'left\n']] as const) {
    const changed = [...formaValues]
    changed[index] = value
    malformed.push(formaRoot + pack(changed))
  }
  for (const hash of malformed) expect(parseRef(hash), hash.slice(0, 100)).toBeNull()
})

it('only appends a distinct, validated finish to v1 artwork references', () => {
  const values = ['technical', '#7741Ea', 'editorial', 69, 15, 'airy', 26, 'deep', 'right']
  const painted = { ...forma, finish: 'editorial' } as const
  for (const entry of entries.filter(item => item.project === 'forma')) {
    const url = (...extra: unknown[]) => `${refHash(entry)}?d=${encodeURIComponent(JSON.stringify([...values, ...extra]))}`
    expect(parseRef(url())?.sample).toEqual(forma)
    if (entry.key === 'hero' || entry.key === 'visual') {
      expect(refHash(entry, painted)).toBe(url('editorial'))
      expect(parseRef(url('editorial'))?.sample).toEqual(painted)
      expect(refHash(entry, { ...forma, finish: forma.presetId })).toBe(url())
      expect(describe(entry, { ...forma, finish: forma.presetId })).toEqual(describe(entry, forma))
    } else {
      expect(refHash(entry, painted)).toBe('#references')
      expect(parseRef(url('editorial'))).toBeNull()
      expect(() => describe(entry, painted)).toThrow(TypeError)
    }
    for (const invalid of ['constructor', '__proto__', 'pixel', '', null, ['neutral'], 1]) {
      expect(parseRef(url(invalid))).toBeNull()
      expect(refHash(entry, { ...forma, finish: invalid as never })).toBe('#references')
    }
    expect(parseRef(url('technical'))).toBeNull()
    expect(parseRef(url('editorial', 'neutral'))).toBeNull()
  }
})

it('does not forward foreign metadata, invalid selections or unchecked config into a link or handoff', () => {
  const entry = entries[0]
  const text = 'private-edit'
  const forged = { ...entry, title: text, summary: text }
  const unsafe = { ...atlas, config: { ...atlas.config, accent: text } }
  const withEdits = { ...atlas, edits: { curve: text } }
  expect(describe(forged, withEdits)).toEqual(describe(entry, atlas))
  expect(refHash(entry, withEdits)).toBe(refHash(entry, atlas))
  expect(refHash(entry, unsafe)).not.toContain(text)
  expect(parseRef(refHash(entry, unsafe))).toBeNull()
  expect(parseRef(refHash({ ...entry, id: 'PS-ATLAS-FAKE-100' }, atlas))).toBeNull()
  expect(parseRef(refHash(entry, forma))).toBeNull()
  expect(parseRef(atlasRef('unknown' as AtlasTarget, atlas.config))).toBeNull()
  expect(parseRef(formaRef('action', 'constructor' as never, forma.config))).toBeNull()
  expect(() => describe(entry, unsafe)).toThrow(TypeError)
  expect(() => describe(entry, forma)).toThrow(TypeError)
  expect(() => defaultSample({ ...entry, id: '__proto__' })).toThrow(TypeError)
})
