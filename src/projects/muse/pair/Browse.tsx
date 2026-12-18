import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Heart, Shuffle, Undo2, X, ZoomIn, ZoomOut } from 'lucide-react'
import './browse.css'

type Art = {
  id: string; title: string; original: string; artist: string; year: string; note: string
  src: string; width: number; height: number; genre: string; source: string
}

type Props = {
  works: readonly Art[]; selected: readonly string[]; onToggle: (id: string, restoreAt?: number) => void
  onArrange: () => void; focusId: string; onFocus: (id: string) => void
  detailId: string | null; onDetail: (id: string | null) => void
}

type Turn = { start: string; skips: number }
type Past = { id: string; turn: Turn; restoreAt?: number }

function sameSelection(left: readonly string[], right: readonly string[]) {
  return left.length === right.length && left.every((id, index) => id === right[index])
}

// Deal two at a time. Offset each new pass through an even deck by one
// so the same paintings won't always compete against one another.
function deal(works: readonly Art[], selected: readonly string[], turn: Turn) {
  const deck = works.filter(work => !selected.includes(work.id))
  const first = Math.max(0, deck.findIndex(work => work.id === turn.start))
  const step = turn.skips * 2
  const offset = deck.length % 2 ? 0 : Math.floor(step / deck.length)
  const index = (first + step + offset) % deck.length
  return [...deck.slice(index), ...deck.slice(0, index)]
}

export default function Browse({ works, selected, onToggle, onArrange, focusId, onFocus, detailId, onDetail }: Props) {
  const [turn, setTurn] = useState<Turn>({ start: detailId ?? focusId, skips: 0 })
  const [past, setPast] = useState<Past[]>([])
  const kept = selected.map(id => works.find(work => work.id === id)!)
  const full = kept.length === 3
  const deck = deal(works, selected, turn)
  const detail = works.find(work => work.id === detailId)
  const paper = useRef<HTMLElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const opener = useRef<HTMLButtonElement | null>(null)
  const back = useRef<HTMLButtonElement>(null)
  const changingRound = useRef(false)
  const previousSelection = useRef<string[] | null>(null)
  const expectedSelection = useRef<string[] | null>(null)

  useEffect(() => {
    const previous = previousSelection.current
    const expected = expectedSelection.current
    const localUpdate = expected !== null && sameSelection(expected, selected)
    if (previous && !sameSelection(previous, selected) && !localUpdate) {
      setPast([])
      setTurn({ start: focusId, skips: 0 })
    }
    if (localUpdate) expectedSelection.current = null
    previousSelection.current = [...selected]
  }, [selected])

  useLayoutEffect(() => {
    if (detailId) {
      back.current?.focus({ preventScroll: true })
    } else if (changingRound.current) {
      if (paper.current) paper.current.scrollTop = 0
      heading.current?.focus({ preventScroll: true })
      changingRound.current = false
    } else if (opener.current?.isConnected) {
      opener.current.focus({ preventScroll: true })
    }
    if (!detailId) opener.current = null
  }, [detailId, turn])

  function inspect(id: string, button: HTMLButtonElement) {
    opener.current = button
    onFocus(id)
    onDetail(id)
  }

  function changeGroup(delta: number) {
    const next = { ...turn, skips: turn.skips + delta }
    setTurn(next)
    onFocus(deal(works, selected, next)[0].id)
  }

  function toggle(id: string) {
    const removing = selected.includes(id)
    const next = removing ? deck[0] : deck.slice(2).find(work => work.id !== id)!
    const nextSelected = removing ? selected.filter(item => item !== id) : [...selected, id].slice(0, 3)
    expectedSelection.current = nextSelected
    changingRound.current = true
    setPast([...past, { id, turn, restoreAt: removing ? selected.indexOf(id) : undefined }])
    setTurn({ start: next.id, skips: 0 })
    onToggle(id)
    onFocus(!removing && kept.length === 2 ? id : next.id)
    if (detail) onDetail(null)
  }

  function voteByKey(event: KeyboardEvent<HTMLElement>) {
    if (full || detail || event.defaultPrevented || event.repeat || event.nativeEvent.isComposing) return
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const key = event.key.toLowerCase()
    if (key !== 'a' && key !== 'b') return
    event.preventDefault()
    toggle(deck[key === 'a' ? 0 : 1].id)
  }

  function undo() {
    if (turn.skips) return changeGroup(-1)
    const last = past.at(-1)
    const id = last?.id ?? selected.at(-1)
    if (!id) return
    changingRound.current = true
    const previous = last?.turn ?? { start: id, skips: 0 }
    const restoreAt = last?.restoreAt
    const insertAt = restoreAt === undefined ? selected.length : Math.min(restoreAt, selected.length)
    const restored = selected.includes(id)
      ? selected.filter(item => item !== id)
      : [...selected.slice(0, insertAt), id, ...selected.slice(insertAt)]
    expectedSelection.current = restored
    setPast(past.slice(0, -1))
    setTurn(previous)
    onToggle(id, restoreAt)
    onFocus(restored.length === 3 ? id : deal(works, restored, previous)[0].id)
  }

  return (
    <div className="duel">
      <section ref={paper} className="duel-paper" data-full={full} aria-label="直觉选画"
        inert={!!detail} aria-hidden={!!detail} onKeyDown={voteByKey}>
        <header className="duel-heading">
          <h1 ref={heading} tabIndex={-1}>
            {full ? '就这' : '更想'}
            <span>{full ? '三幅' : '留下'}
              <svg viewBox="0 0 160 18" aria-hidden="true" preserveAspectRatio="none">
                <path d="M2 10Q60 -3 159 3L156 8Q72 4 0 17ZM30 15Q85 7 139 11L144 14Q78 12 29 18Z" />
              </svg>
            </span>
            {full ? '。' : '哪幅？'}
          </h1>
          <span key={kept.length} className="duel-stamp">
            {full ? <Check strokeWidth={3} /> : <>第 <strong>0{kept.length + 1}</strong> 轮</>}
          </span>
        </header>
        {!full && (
          <div className="duel-tray">
            <span>已留下</span>
            {[0, 1, 2].map(index => {
              const work = kept[index]
              return work ? (
                <button key={`kept-${work.id}`} type="button" aria-label={`细看已选《${work.title}》`} onClick={event => inspect(work.id, event.currentTarget)}>
                  <img src={work.src} alt={work.title} />
                  <Check size={16} strokeWidth={3} />
                </button>
              ) : <span key={index}>0{index + 1}</span>
            })}
          </div>
        )}
        <div className={full ? 'duel-choices duel-final' : 'duel-choices'}>
          <span className="duel-sr" role="status">
            {full ? '三幅已选好' : `第${kept.length + 1}轮：${deck[0].title}，${deck[1].title}`}
          </span>
          {!full && <span className="duel-or" aria-hidden="true">or</span>}
          {(full ? kept : deck.slice(0, 2)).map((work, index) => (
            <article key={work.id} className="duel-print">
              <button type="button" className="duel-picture" onClick={event => inspect(work.id, event.currentTarget)}
                aria-label={`细看${full ? '已选' : ''}《${work.title}》`}>
                <img src={work.src} alt={work.title} width={work.width} height={work.height}
                  style={{ objectPosition: !full && work.width < work.height ? '50% 34%' : 'center' }} />
                <span><ZoomIn size={16} />细看</span>
              </button>
              <div className="duel-caption">
                <span className="duel-letter" aria-hidden="true">{full ? `0${index + 1}` : 'AB'[index]}</span>
                <div>
                  <h2>{work.title}</h2>
                  <p>{work.artist} · {work.year}</p>
                </div>
                {full ? (
                  <button className="duel-remove" type="button" onClick={() => toggle(work.id)} aria-label={`移出《${work.title}》`}>
                    <X size={17} /> 移出
                  </button>
                ) : (
                  <button className="duel-pick" type="button" onClick={() => toggle(work.id)}
                    aria-keyshortcuts={'AB'[index]} aria-label={`留下《${work.title}》`}>
                    <Heart size={19} /> 留下这幅
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
        <div className="duel-tools">
          <button type="button" onClick={undo} disabled={!turn.skips && !kept.length && !past.length}>
            <Undo2 size={19} />反悔
          </button>
          {full ? (
            <button type="button" className="duel-pick" onClick={onArrange}>去布展 <ArrowRight size={22} /></button>
          ) : (
            <button type="button" onClick={() => changeGroup(1)}><Shuffle size={19} />换一组</button>
          )}
        </div>
      </section>
      {detail && (
        <section key={detail.id} className="duel-detail" aria-label={`细看《${detail.title}》`}
          onKeyDown={event => { if (event.key === 'Escape') onDetail(null) }}>
          <button ref={back} type="button" className="duel-back" onClick={() => onDetail(null)}>
            <ArrowLeft size={21} /> 返回选画
          </button>
          <Original work={detail} />
          <div className="duel-label">
            <span>{detail.genre} · {detail.year}</span>
            <h2>{detail.title}</h2>
            <p>{detail.original}</p>
            <strong>{detail.artist}</strong>
            <p>{detail.note}</p>
            <a href={detail.source} target="_blank" rel="noreferrer">馆藏来源 <ArrowUpRight size={16} /></a>
            {selected.includes(detail.id) ? (
              <button type="button" className="duel-remove" aria-label={`移出《${detail.title}》`} onClick={() => toggle(detail.id)}>
                <X size={18} /> 移出已选
              </button>
            ) : full ? <strong>已选满三幅</strong> : (
              <button className="duel-pick" type="button" onClick={() => toggle(detail.id)} aria-label={`留下《${detail.title}》`}>
                <Heart size={19} /> 留下这幅
              </button>
            )}
          </div>
        </section>
      )}
    </div>
  )
}

function Original({ work }: { work: Art }) {
  const view = useRef<HTMLDivElement>(null)
  const [spot, setSpot] = useState<{ x: number; y: number } | null>(null)
  const drag = useRef({ x: 0, y: 0, moved: false })
  const action = spot ? '还原' : '放大'

  useLayoutEffect(() => {
    const pane = view.current!
    pane.scrollLeft = spot ? pane.scrollWidth * spot.x - pane.clientWidth / 2 : 0
    pane.scrollTop = spot ? pane.scrollHeight * spot.y - pane.clientHeight / 2 : 0
  }, [spot])

  return (
    <>
      <button type="button" className="duel-zoom" aria-pressed={!!spot}
        onClick={() => setSpot(spot ? null : { x: .5, y: .5 })}>
        {spot ? <ZoomOut size={19} /> : <ZoomIn size={19} />} {action}原作
      </button>
      <div className="duel-view" ref={view}>
        <button type="button" aria-label={`${action}《${work.title}》`} aria-pressed={!!spot}
          style={{ width: `min(${spot ? 240 : 100}cqw, ${(spot ? 240 : 100) * work.width / work.height}cqh)` }}
          onPointerDown={event => {
            drag.current = { x: event.clientX, y: event.clientY, moved: false }
            if (spot && event.pointerType === 'mouse') event.currentTarget.setPointerCapture(event.pointerId)
          }}
          onPointerMove={event => {
            if (event.pointerType !== 'mouse' || !event.currentTarget.hasPointerCapture(event.pointerId)) return
            const dx = drag.current.x - event.clientX
            const dy = drag.current.y - event.clientY
            if (!drag.current.moved && Math.hypot(dx, dy) < 4) return
            view.current!.scrollBy(dx, dy)
            drag.current = { x: event.clientX, y: event.clientY, moved: true }
          }}
          onClick={event => {
            if (event.detail && drag.current.moved) return
            const rect = event.currentTarget.getBoundingClientRect()
            setSpot(spot ? null : event.detail ? {
              x: (event.clientX - rect.left) / rect.width,
              y: (event.clientY - rect.top) / rect.height,
            } : { x: .5, y: .5 })
          }}>
          <img draggable="false" src={work.src} alt={work.title} width={work.width} height={work.height} />
        </button>
      </div>
    </>
  )
}
