import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowUpRight, ChevronDown, Search } from 'lucide-react'
import { IndexHeader } from '../projects/ProjectArchive'
import { presets } from '../projects/atlas/model'
import { STYLE_PRESETS } from '../prompt-engine'
import { defaultSample, entries, parseRef, refHash, type Entry, type RefKey, type Sample } from './catalog'
import ReferenceDetail from './ReferenceDetail'
import Specimen from './Specimen'
import VelaReferenceShelf, { isSameTab, matchVelaTerms, velaCategories, type VelaTerm } from './VelaReferenceShelf'
import './library.css'

// Interleave projects like facing pages, with one opening plate for each.
const sequence: RefKey[] = [
  'trend', 'visual', 'metrics', 'channels', 'content', 'orders', 'action', 'palette',
  'hero', 'navigation', 'drawer', 'linkage', 'details',
]
const plates = [...entries].sort((a, b) => sequence.indexOf(a.key) - sequence.indexOf(b.key))
const categories = [...new Set([...entries.map(entry => entry.category), ...velaCategories])]
const initial = { project: '', category: '', query: '' }
const queryLimit = 1000
type ShelfCard = { part: VelaTerm['part'] } | { id: string }
interface ShelfState {
  filters: typeof initial
  target: ShelfCard | null
  top: number
}
const initialShelf: ShelfState = { filters: initial, target: null, top: 0 }

interface LibraryMemory {
  visits: Map<string, ShelfState>
  handoff: ShelfState | null
}

// Keep live state for the lifetime of this document, including while another
// route temporarily unmounts the library. Persist only the bounded return card.
const libraryMemory: LibraryMemory = { visits: new Map(), handoff: null }
const maxLiveVisits = 64
const ephemeralEntryKeys = new WeakMap<object, string>()

function rememberVisit(key: string, state: ShelfState) {
  libraryMemory.visits.delete(key)
  libraryMemory.visits.set(key, state)
  if (libraryMemory.visits.size > maxLiveVisits) {
    const oldest = libraryMemory.visits.keys().next().value
    if (oldest) libraryMemory.visits.delete(oldest)
  }
}

// A throttled history write can still use the Navigation API's entry identity
// for Back/Forward in this document. Never reuse a search by URL alone.
const unsaved = new WeakMap<NavigationHistoryEntry, unknown>()
function currentEntry() {
  return (window as Window & { navigation?: { currentEntry: NavigationHistoryEntry | null } }).navigation?.currentEntry
}

// Navigation keys survive replaceState. Older browsers need an opaque key on
// the entry instead; live filter edits themselves never go into history.
function visitKey(): string | undefined {
  const entry = currentEntry()
  if (typeof entry?.key === 'string') return entry.key
  if (entry) {
    let key = ephemeralEntryKeys.get(entry)
    if (!key) {
      key = newKey()
      ephemeralEntryKeys.set(entry, key)
    }
    return key
  }
  return history.state?.referenceVisit
}

function newKey() {
  return crypto.getRandomValues(new Uint32Array(2)).join('-')
}

// Each same-tab activation supersedes the return point on this shelf entry.
function rememberShelf(filters: typeof initial, target: ShelfCard, top: number) {
  if (location.hash !== '#references') return
  const bounded = { ...filters, query: filters.query.slice(0, queryLimit) }
  const referenceShelf = { ...bounded, ...target, top }
  const entry = currentEntry()
  try {
    const previous = history.state
    const next = { ...previous, referenceShelf }
    if ('id' in target && !visitKey()) next.referenceVisit = newKey()
    history.replaceState(next, '')
    if (history.state !== previous) {
      if (entry) unsaved.delete(entry)
      const key = visitKey()
      if (key) rememberVisit(key, { filters: bounded, target, top })
      return
    }
  } catch {
    // The native anchor must still navigate if the browser refuses the write.
  }
  if (entry) unsaved.set(entry, referenceShelf)
  const key = visitKey()
  if (key) rememberVisit(key, { filters: bounded, target, top })
}

function readShelf(): ShelfState | null {
  if (location.hash !== '#references') return null
  const entry = currentEntry()
  const saved: unknown = (entry && unsaved.get(entry)) ?? history.state?.referenceShelf
  if (!saved || typeof saved !== 'object') return null
  const { project, category, query, part, id, top } = saved as Record<string, unknown>
  if (typeof project !== 'string' || typeof category !== 'string' || typeof query !== 'string' || query.length > queryLimit
    || typeof top !== 'number' || !Number.isFinite(top) || top < 0) return null
  // Only restore a known card that is visible under these exact filters.
  const filters = { project, category, query }
  if (id !== undefined) {
    const plate = part === undefined && matchPlates(filters).find(item => item.id === id)
    return plate ? { filters, target: { id: plate.id }, top } : null
  }
  const term = matchVelaTerms(project, category, query).find(item => item.part === part)
  return term ? { filters, target: { part: term.part }, top } : null
}

function variant(sample: Sample) {
  return sample.project === 'atlas' ? presets[sample.config.theme].name : STYLE_PRESETS[sample.presetId].name
}

function matchPlates({ project, category, query }: typeof initial) {
  const words = query.trim().toLowerCase().split(/\s+/)
  return plates.filter(entry => {
    if ((project && entry.project !== project) || (category && entry.category !== category)) return false
    const text = [entry.id, entry.project, entry.title, entry.category, ...entry.tags, variant(defaultSample(entry)), entry.summary].join(' ').toLowerCase()
    return words.every(word => text.includes(word))
  })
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
          <a href={refHash(entry)} onClick={event => { if (isSameTab(event)) remember() }}>
            {entry.title}<ArrowUpRight size={20} aria-hidden="true" />
          </a>
        </h2>
        {featured && <p>{entry.summary}</p>}
        {featured && <span className="rl-code">{entry.id}</span>}
      </div>
    </article>
  )
}

function LibraryIndex({ memory }: { memory: LibraryMemory }) {
  const [origin] = useState(() => {
    const key = visitKey()
    const draft = key ? memory.visits.get(key) : undefined
    return draft ?? readShelf() ?? memory.handoff ?? initialShelf
  })
  const [filters, setFilters] = useState(origin.filters)
  function change(next: typeof initial) {
    const key = visitKey()
    if (key) rememberVisit(key, { filters: next, target: null, top: document.documentElement.scrollTop })
    setFilters(next)
  }
  function open(target: ShelfCard) {
    const key = visitKey()
    const top = document.documentElement.scrollTop
    if (key) memory.visits.delete(key)
    rememberShelf(filters, target, top)
    if ('id' in target) memory.handoff = { filters, target, top }
  }
  const search = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const key = visitKey()
    if (!key || location.hash !== '#references') return
    // popstate exposes the destination key but still has the outgoing scroll.
    // Capture it for this visit before the router resets even a same-hash jump.
    const leave = () => {
      const shelf = memory.visits.get(key) ?? origin
      rememberVisit(key, { ...shelf, top: document.documentElement.scrollTop })
    }
    window.addEventListener('popstate', leave, true)
    return () => window.removeEventListener('popstate', leave, true)
  }, [memory, origin])
  useLayoutEffect(() => {
    const { target, top } = origin
    const root = document.documentElement
    root.scrollTop = top
    if (!target) return
    const card = 'id' in target ? document.getElementById(target.id)
      : document.querySelector(`[data-vela-term="${target.part}"]`)
    const link = card?.querySelector('a')
    if (!link) return
    link.focus({ preventScroll: true })
    // A cold font swap can move the bottom card by a couple of pixels.
    // Correct that shift only if the user hasn't scrolled or moved on.
    if ('part' in target && document.fonts?.status === 'loading') {
      void document.fonts.ready.then(() => {
        if (location.hash === '#references' && document.activeElement === link && Math.abs(root.scrollTop - top) <= 2) {
          root.scrollTop = top
        }
      })
    }
  }, [origin])

  const { project, category, query } = filters
  const results = matchPlates(filters)
  const velaResults = matchVelaTerms(project, category, query)
  const resultCount = results.length + velaResults.length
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
          <input ref={search} type="search" aria-label="搜索参考" placeholder="搜索名称、标签或编号" maxLength={queryLimit}
            value={query} onChange={event => change({ ...filters, query: event.target.value })} />
        </label>
      </div>
      <div className="rl-filters">
        <div role="group" aria-label="来源项目">
          {['', 'atlas', 'forma', 'vela'].map(id => (
            <button type="button" key={id} aria-pressed={project === id} onClick={() => change({ ...filters, project: id })}>
              {id === 'vela' ? 'VELA' : id ? id.toUpperCase() : '全部'}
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
        <span role="status">{resultCount} 条参考</span>
      </div>
      {resultCount ? (
        <>
          <VelaReferenceShelf terms={velaResults} remember={part => open({ part })} />
          {results.length > 0 && <div className="rl-grid">
            {results.map(entry => <Plate key={entry.id} entry={entry}
              remember={() => open({ id: entry.id })}
              featured={curated && (entry.key === 'trend' || entry.key === 'hero')} />)}
          </div>}
        </>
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
  const memory = libraryMemory
  const detail = parseRef(hash)
  useLayoutEffect(() => {
    if (hash !== '#references' || location.hash !== hash || currentEntry() || history.state?.referenceVisit) return
    try {
      history.replaceState({ ...history.state, referenceVisit: newKey() }, '')
    } catch {
      // Without an entry identity, prefer losing a live draft to sharing it.
    }
  }, [hash, visit])
  // A same-tab specimen or 返回参考库 link creates a new entry. Give it a
  // copy of the source shelf, not a fallback shared by future traversals.
  useLayoutEffect(() => {
    if (!memory.handoff || location.hash !== hash) return
    const shelf = memory.handoff
    memory.handoff = null
    if (!visitKey()) {
      try {
        history.replaceState({ ...history.state, referenceVisit: newKey() }, '')
      } catch {
        // Without an entry identity, prefer losing a draft to sharing it.
      }
    }
    const key = visitKey()
    if (key) rememberVisit(key, shelf)
  }, [hash, visit, memory])

  return (
    <div className="ps-archive rl-library" onClick={event => {
      if (!detail || !(event.target instanceof Element)) return
      const link = event.target.closest<HTMLAnchorElement>('a[href="#references"]')
      if (!link || !isSameTab(event, link)) return
      const key = visitKey()
      memory.handoff = (key && memory.visits.get(key)) || initialShelf
    }}>
      <IndexHeader library />
      <main>
        {hash === '#references' ? (
          <LibraryIndex key={visit} memory={memory} />
        ) : detail ? <ReferenceDetail key={`${visit}:${hash}`} {...detail} /> : <MissingReference />}
      </main>
    </div>
  )
}
