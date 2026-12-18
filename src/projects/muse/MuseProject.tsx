import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { ArrowLeft, Columns2, GalleryHorizontal, LayoutGrid, TextQuote } from 'lucide-react'
import { browseLink, showLink, type MuseRoute } from '../routes'
import { works } from './collection'
import Walk from './walk/Browse'
import Wall from './wall/Browse'
import Pair from './pair/Browse'
import Lens from './Lens'
import Arrange from './Arrange'
import Exhibition from './Exhibition'
import { freshDraft, readStoredDraft, readStoredDraftState, saveDraft, type MuseDraft } from './state'
import './muse.css'

const modes = [
  { id: 'walk', label: '漫游', Icon: GalleryHorizontal },
  { id: 'wall', label: '画墙', Icon: LayoutGrid },
  { id: 'pair', label: '二选一', Icon: Columns2 },
] as const
const surfaces = { walk: Walk, wall: Wall, pair: Pair }

type Props = { route: MuseRoute; draft: RefObject<MuseDraft | null> }

function sameSelection(left: readonly string[], right: readonly string[]) {
  return left.length === right.length && left.every((id, index) => id === right[index])
}

export default function MuseProject({ route, draft }: Props) {
  const { mode } = route
  const detailId = route.page === 'browse' ? route.detailId : null
  const [lens, setLens] = useState(false)
  const [data, setData] = useState(() => readStoredDraftState().draft ?? draft.current ?? freshDraft())
  const lastSaved = useRef<MuseDraft | null>(null)
  const [full, setFull] = useState(false)
  const [stored, setStored] = useState(true)
  const { selected, focusId } = data
  const Browse = surfaces[mode]
  const arrange = `${browseLink(mode)}/arrange`
  const incomplete = route.page === 'show' && selected.length !== 3
  const page = incomplete ? 'arrange' : route.page
  const index = route.page === 'show' ? route.index : 0
  const currentId = page === 'show' ? selected[index] : detailId

  const setFocus = useCallback((id: string) => {
    if (works.some(work => work.id === id)) {
      setData(prev => prev.focusId === id ? prev : { ...prev, focusId: id })
    }
  }, [])

  useEffect(() => {
    const previous = lastSaved.current
    const focusOnly = previous !== null
      && previous.title === data.title
      && sameSelection(previous.selected, data.selected)
    const latest = focusOnly ? readStoredDraft() : null
    const next = latest ? { ...latest, focusId: data.focusId } : data
    if (latest && (latest.title !== data.title || !sameSelection(latest.selected, data.selected))) {
      setData(next)
    }
    const saved = saveDraft(next)
    if (saved) lastSaved.current = next
    draft.current = saved ? null : next
    setStored(saved)
  }, [data, draft])

  useEffect(() => {
    setLens(false)
    setFull(false)
    if (currentId) setFocus(currentId)
    if (incomplete && location.hash === showLink(mode, index)) history.replaceState(history.state, '', arrange)
  }, [mode, page, currentId, setFocus, incomplete, arrange, index])

  useEffect(() => {
    if (!full) return
    const timer = window.setTimeout(() => setFull(false), 3200)
    return () => window.clearTimeout(timer)
  }, [full])

  function toggle(id: string, restoreAt?: number) {
    if (!works.some(work => work.id === id)) return
    const removing = selected.includes(id)
    const atLimit = !removing && selected.length === 3
    setFull(atLimit)
    if (atLimit) return
    setData(prev => {
      if (removing) return { ...prev, selected: prev.selected.filter(item => item !== id) }
      const insertAt = restoreAt === undefined ? prev.selected.length : Math.min(restoreAt, prev.selected.length)
      return {
        ...prev,
        selected: [...prev.selected.slice(0, insertAt), id, ...prev.selected.slice(insertAt)],
      }
    })
  }

  const pieces = selected.map(id => works.find(work => work.id === id)!)
  return (
    <div className="muse-house">
      <header className="muse-bar">
        <a className="muse-brand" href="#projects" title="返回项目档案" aria-label="MUSE · 返回项目档案">
          <ArrowLeft size={16} aria-hidden="true" /> <span lang="en">MUSE</span>
        </a>
        <nav aria-label="选画方式">
          {modes.map(({ id, label, Icon }) => (
            <a key={id} href={browseLink(id, detailId)} aria-current={page === 'browse' && id === mode ? 'page' : undefined}>
              <Icon size={16} aria-hidden="true" />{label}
            </a>
          ))}
        </nav>
        <div className="muse-tools">
          <button aria-haspopup="dialog" onClick={() => setLens(true)}>
            <TextQuote size={16} aria-hidden="true" />看提示词
          </button>
          <a href={arrange} aria-current={page === 'arrange' ? 'page' : undefined}>布展 <span>{selected.length}/3</span></a>
        </div>
      </header>
      {full && <div className="muse-limit" role="status">已选满 3 幅，可在布展时移除一幅再选。</div>}
      <div className="muse-floor">
        {page === 'show' ? (
          <Exhibition mode={mode} pieces={pieces} title={data.title} index={index} onRestart={() => {
            location.hash = browseLink(mode)
            setData(freshDraft())
          }} />
        ) : page === 'arrange' ? (
          <Arrange mode={mode} pieces={pieces} title={data.title} stored={stored}
            onTitle={title => setData(prev => ({ ...prev, title }))} onRemove={toggle}
            onReorder={ids => setData(prev => ({ ...prev, selected: ids }))}
            onOpen={() => { location.hash = showLink(mode, 0) }} />
        ) : (
          <Browse works={works} selected={selected} focusId={detailId ?? focusId} detailId={detailId}
            onFocus={setFocus} onToggle={toggle} onArrange={() => { location.hash = arrange }}
            onDetail={id => { location.hash = browseLink(mode, id) }} />
        )}
      </div>
      {lens && <Lens mode={mode} onClose={() => setLens(false)} onSwitch={next => {
        setLens(false)
        location.hash = browseLink(next, detailId)
      }} />}
    </div>
  )
}
