import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowUpRight, ChevronDown, Search } from 'lucide-react'
import { IndexHeader } from '../projects/ProjectArchive'
import { presets } from '../projects/atlas/model'
import { STYLE_PRESETS } from '../prompt-engine'
import { defaultSample, entries, parseRef, refHash, type Entry, type RefKey, type Sample } from './catalog'
import ReferenceDetail from './ReferenceDetail'
import Specimen from './Specimen'
import './library.css'

// Interleave projects like facing pages, with one opening plate for each.
const sequence: RefKey[] = [
  'trend', 'visual', 'metrics', 'channels', 'content', 'orders', 'action', 'palette',
  'hero', 'navigation', 'drawer', 'linkage', 'details',
]
const plates = [...entries].sort((a, b) => sequence.indexOf(a.key) - sequence.indexOf(b.key))
const categories = [...new Set(entries.map(entry => entry.category))]
const initial = { project: '', category: '', query: '' }

function variant(sample: Sample) {
  return sample.project === 'atlas' ? presets[sample.config.theme].name : STYLE_PRESETS[sample.presetId].name
}

function Plate({ entry, featured, remember }: { entry: Entry; featured: boolean; remember: () => void }) {
  const sample = defaultSample(entry)
  return (
    <article className={`rl-plate${featured ? ' rl-feature' : ''}`} data-key={entry.key} aria-labelledby={entry.id}>
      <div className="rl-mini" inert aria-hidden="true">
        <Specimen entry={entry} sample={sample} compact />
      </div>
      <div className="rl-caption">
        <div className="rl-credit">
          <span lang="en">{entry.project.toUpperCase()}</span>
          <span>{entry.category}</span>
          <span>{variant(sample)}</span>
        </div>
        <h2 id={entry.id}>
          <a href={refHash(entry)} onClick={remember}>{entry.title}<ArrowUpRight size={20} aria-hidden="true" /></a>
        </h2>
        {featured && <p>{entry.summary}</p>}
        {featured && <span className="rl-code">{entry.id}</span>}
      </div>
    </article>
  )
}

interface IndexProps {
  filters: typeof initial
  change: (filters: typeof initial) => void
  remember: (entry: Entry) => void
}

function LibraryIndex({ filters, change, remember }: IndexProps) {
  const search = useRef<HTMLInputElement>(null)
  const { project, category, query } = filters
  const words = query.trim().toLowerCase().split(/\s+/)
  const results = plates.filter(entry => {
    if ((project && entry.project !== project) || (category && entry.category !== category)) return false
    const text = [entry.id, entry.project, entry.title, entry.category, ...entry.tags, variant(defaultSample(entry)), entry.summary].join(' ').toLowerCase()
    return words.every(word => text.includes(word))
  })
  const curated = !project && !category && !query.trim()

  return (
    <>
      <div className="rl-heading">
        <div className="ps-archive-heading">
          <h1>参考库</h1>
          <span lang="en">Reference Library</span>
        </div>
        <label className="rl-search">
          <Search size={19} aria-hidden="true" />
          <input ref={search} type="search" aria-label="搜索参考" placeholder="搜索名称、标签或编号"
            value={query} onChange={event => change({ ...filters, query: event.target.value })} />
        </label>
      </div>
      <div className="rl-filters">
        <div role="group" aria-label="来源项目">
          {['', 'atlas', 'forma'].map(id => (
            <button type="button" key={id} aria-pressed={project === id} onClick={() => change({ ...filters, project: id })}>
              {id ? id.toUpperCase() : '全部'}
            </button>
          ))}
        </div>
        <label>
          <select aria-label="参考类型" value={category} onChange={event => change({ ...filters, category: event.target.value })}>
            <option value="">全部类型</option>
            {categories.map(name => <option value={name} key={name}>{name}</option>)}
          </select>
          <ChevronDown aria-hidden="true" size={15} />
        </label>
        <span role="status">{results.length} 条参考</span>
      </div>
      {results.length ? (
        <div className="rl-grid">
          {results.map(entry => <Plate key={entry.id} entry={entry} remember={() => remember(entry)}
            featured={curated && (entry.key === 'trend' || entry.key === 'hero')} />)}
        </div>
      ) : (
        <div className="rl-empty">
          <h2>没有匹配的参考</h2>
          <p>试试“折线图”“配色”或“按钮”，也可以换个项目。</p>
          <button type="button" onClick={() => { change(initial); search.current?.focus() }}>清除筛选</button>
        </div>
      )}
    </>
  )
}

function MissingReference() {
  return (
    <div className="rl-empty">
      <h1>无法打开这条参考</h1>
      <p>链接可能不完整，或使用了不支持的版本。请在参考库中按编号查找。</p>
      <a href="#references"><ArrowLeft size={16} aria-hidden="true" />返回参考库</a>
    </div>
  )
}

export default function ReferenceLibrary({ hash, visit = 0 }: { hash: string; visit?: number }) {
  const [filters, change] = useState(initial)
  const last = useRef<{ id: string; top: number } | null>(null)
  const detail = parseRef(hash)
  useLayoutEffect(() => {
    if (hash !== '#references' || !last.current) return
    const { id, top } = last.current
    document.documentElement.scrollTop = top
    document.getElementById(id)?.querySelector('a')?.focus({ preventScroll: true })
  }, [hash])

  return (
    <div className="ps-archive rl-library">
      <IndexHeader library />
      <main>
        {hash === '#references' ? (
          <LibraryIndex filters={filters} change={change}
            remember={entry => { last.current = { id: entry.id, top: document.documentElement.scrollTop } }} />
        ) : detail ? <ReferenceDetail key={`${visit}:${hash}`} {...detail} /> : <MissingReference />}
      </main>
    </div>
  )
}
