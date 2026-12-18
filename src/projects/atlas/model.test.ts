import { describe, expect, it } from 'vitest'
import { DEFAULT_ATLAS, isConfig, presets } from './model'
import { assemble, diff, parts, targets, instruction } from './prompts'

describe('ATLAS design contract', () => {
  it('limits the three presets to global fields and validates every value at the boundary', () => {
    expect(DEFAULT_ATLAS).toMatchObject({ theme: 'obsidian', radius: 16, accent: '#60e5bb', trendAccent: null, trendRadius: null })
    expect(Object.keys(presets)).toEqual(['obsidian', 'precision', 'editorial'])
    for (const { settings } of Object.values(presets)) {
      expect(isConfig({ ...DEFAULT_ATLAS, ...settings })).toBe(true)
      expect(settings).not.toHaveProperty('trendAccent')
    }
    for (const field of Object.keys(DEFAULT_ATLAS)) {
      expect(isConfig({ ...DEFAULT_ATLAS, [field]: undefined })).toBe(false)
    }
    for (const change of [{ fill: 51 }, { radius: -1 }, { trendRadius: 25 }, { curve: 'toString' },
      { theme: '__proto__' }, { accent: '#abc' }, { unknown: 0 }, { trendAccent: 'red' }, { sparkWidth: 2.1 }]) {
      expect(isConfig({ ...DEFAULT_ATLAS, ...change })).toBe(false)
    }
    expect(isConfig({ ...DEFAULT_ATLAS, trendRadius: 0, trendAccent: '#ff8800', fill: 50 })).toBe(true)
  })

  it('maps independent hierarchical numbers and computes the real changed prompt sections', () => {
    expect(new Set(targets.map(t => parts[t].code)).size).toBe(11)
    expect(targets.filter(t => parts[t].parent === 'trend')).toEqual(['curve', 'grid'])
    const base = { config: DEFAULT_ATLAS, edits: {} }
    const changed = { config: { ...DEFAULT_ATLAS, trendAccent: '#e49244', trendRadius: 0, lineWidth: 5 }, edits: { curve: '只画一条主线' } }
    expect(diff(base, changed).map(row => row.id)).toEqual(['trend', 'curve'])
    expect(instruction(base, 'trend')).toContain('继承')
    expect(instruction(changed, 'trend')).toContain('0px')
    expect(instruction(changed, 'curve')).toContain('只画一条主线。')
    expect(instruction(changed, 'curve')).toContain('5px')
    expect(instruction(changed, 'curve')).toContain('#e49244')
    const another = { ...changed, config: { ...changed.config, accent: '#0e4834' } }
    expect(diff(changed, another).map(row => row.id)).toEqual(['global'])
    const full = assemble(another)
    for (const id of targets) expect(full).toContain(instruction(another, id))
    expect(full).toContain('#0e4834')
  })
})
