import { describe, expect, it } from 'vitest'
import { works } from './collection'

describe('MUSE 馆藏', () => {
  it('为每幅画提供唯一的链接、本地图像和中文导览', () => {
    const files = import.meta.glob('/public/muse/*.webp')
    expect(new Set(works.map(work => work.id)).size).toBe(works.length)
    expect(new Set(works.map(work => work.source)).size).toBe(works.length)
    for (const work of works) {
      expect(work.id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      expect(work.src).toBe(`/muse/${work.id}.webp`)
      expect(files[`/public${work.src}`]).toBeDefined()
      expect(work.source).toMatch(/^https:\/\/www\.metmuseum\.org\/art\/collection\/search\/\d+$/)
      expect(work.title).toMatch(/\p{Script=Han}/u)
      expect(work.artist).toMatch(/\p{Script=Han}/u)
      expect(work.original.trim()).not.toBe('')
      expect(work.year).toMatch(/\d{4}/)
      expect(work.note).toMatch(/\p{Script=Han}/u)
      expect(Math.min(work.width, work.height)).toBeGreaterThan(0)
    }
  })

  it('以一幅横向作品开场，保留竖幅和多幅同题作品', () => {
    expect(works.length).toBeGreaterThanOrEqual(9)
    expect(works.length).toBeLessThanOrEqual(12)
    expect(works[0].width).toBeGreaterThan(works[0].height)
    expect(works.some(work => work.height > work.width)).toBe(true)
    const genres = new Set(works.map(work => work.genre))
    expect(genres.size).toBeGreaterThanOrEqual(3)
    expect(genres.size).toBeLessThanOrEqual(4)
    for (const genre of genres) {
      expect(genre).toMatch(/^\p{Script=Han}+$/u)
      expect(works.filter(work => work.genre === genre).length).toBeGreaterThan(1)
    }
  })
})
