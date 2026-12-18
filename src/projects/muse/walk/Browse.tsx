import { type CSSProperties, type PointerEvent, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Bookmark, Check, ListFilter, Minus, PanelRight, Plus, Scan, X, ZoomIn, ArrowUpRight } from 'lucide-react'
import './browse.css'

type Art = {
  id: string; title: string; original: string; artist: string; year: string; note: string
  src: string; width: number; height: number; genre: string; source: string
}

type Props = {
  works: readonly Art[]
  selected: readonly string[]
  onToggle: (id: string) => void
  onArrange: () => void
  focusId: string
  onFocus: (id: string) => void
  detailId: string | null
  onDetail: (id: string | null) => void
}

const folio = (n: number) => String(n).padStart(2, '0')

function Dial({ works, selected, onFocus, index }: Pick<Props, 'works' | 'selected' | 'onFocus'> & { index: number }) {
  const dial = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    if (dial.current?.contains(document.activeElement)) {
      dial.current.querySelector<HTMLButtonElement>('[aria-current]')?.focus({ preventScroll: true })
    }
  }, [index])

  return (
    <nav ref={dial} className="vesper-dial" aria-label={`第 ${index + 1} 幅，共 ${works.length} 幅`}>
      <span>{folio(index + 1)}</span>
      <div className="vesper-stops">
        {works.map(({ id, title }, i) => {
          const picked = selected.includes(id)
          return (
            <button type="button" key={id} tabIndex={i === index ? 0 : -1} onClick={() => onFocus(id)}
              aria-label={`第 ${i + 1} 幅，${title}${picked ? '，已选' : ''}`}
              aria-current={i === index ? 'step' : undefined} data-picked={picked}>
              <span>{title}</span>
            </button>
          )
        })}
      </div>
      <span>{folio(works.length)}</span>
    </nav>
  )
}

function Choice({ work, works, selected, onToggle, onArrange }: Props & { work: Art }) {
  const picked = selected.includes(work.id)
  const full = selected.length === 3
  const adjust = full && !picked
  const dialog = useRef<HTMLDialogElement>(null)
  const action = useRef<HTMLButtonElement>(null)
  const [review, setReview] = useState(false)

  useLayoutEffect(() => {
    const box = dialog.current
    if (!review || !box) return
    if (box.showModal) box.showModal()
    else box.open = true
    return () => {
      box.close?.()
      action.current?.focus({ preventScroll: true })
    }
  }, [review])

  return (
    <>
      <button ref={action} type="button" className="vesper-pick" aria-pressed={adjust ? undefined : picked}
        aria-label={picked ? '已选入，移出展览' : undefined} title={picked ? '移出展览' : undefined}
        onClick={() => adjust ? setReview(true) : onToggle(work.id)}>
        {adjust ? <><ListFilter />调整已选</> : picked ? <><Check />已选入</> : <><Bookmark />选入展览</>}
      </button>
      {full && <button type="button" className="vesper-go" onClick={onArrange}>去布展<ArrowRight /></button>}
      {review && (
        <dialog ref={dialog} className="vesper-review" aria-label="已选满三幅"
          onCancel={event => { event.preventDefault(); setReview(false) }}
          onKeyDown={event => {
            if (event.key === 'Escape') {
              event.preventDefault()
              setReview(false)
            }
          }}>
          <div>
            <h3>已选满三幅</h3>
            <button type="button" onClick={() => setReview(false)} aria-label="关闭"><X /></button>
          </div>
          <ol>
            {selected.map((id, i) => {
              const item = works.find(art => art.id === id)
              return item && (
                <li key={id}>
                  <span>{folio(i + 1)}</span>
                  <p>{item.title}<small>{item.artist}</small></p>
                  <button type="button" aria-label={`移除${item.title}`}
                    onClick={() => { setReview(false); onToggle(id) }}>移除</button>
                </li>
              )
            })}
          </ol>
        </dialog>
      )}
    </>
  )
}

type Point = { x: number; y: number }
type View = Point & { scale: number }
const whole: View = { x: 0, y: 0, scale: 1 }
const maxScale = 5

function fit(box: HTMLElement, work: Art) {
  const ratio = Math.min(box.clientWidth / work.width, box.clientHeight / work.height)
  return { width: work.width * ratio, height: work.height * ratio }
}

// Don't let the picture drift beyond the edge, including when the label or viewport changes.
function bound(box: HTMLElement, work: Art, view: View) {
  const size = fit(box, work)
  const limit = (offset: number, overflow: number) => {
    const end = Math.max(0, overflow / 2)
    return Math.min(end, Math.max(-end, offset))
  }
  return {
    scale: view.scale,
    x: limit(view.x, size.width * view.scale - box.clientWidth),
    y: limit(view.y, size.height * view.scale - box.clientHeight),
  }
}

function Lens({ work, spot }: { work: Art; spot: Point | null }) {
  const canvas = useRef<HTMLButtonElement>(null)
  const touches = useRef(new Map<number, Point>())
  const dragged = useRef(false)
  const [view, setView] = useState(whole)
  const { x, y, scale } = view

  function move(dx: number, dy: number) {
    const box = canvas.current!
    setView(prev => bound(box, work, { ...prev, x: prev.x + dx, y: prev.y + dy }))
  }

  function zoom(step: number, point: Point = whole, factor = 1) {
    const box = canvas.current!
    setView(prev => {
      const scale = Math.min(maxScale, Math.max(1, prev.scale * factor + step))
      return bound(box, work, {
        scale,
        x: point.x + (prev.x - point.x) * scale / prev.scale,
        y: point.y + (prev.y - point.y) * scale / prev.scale,
      })
    })
  }

  function relative(e: { clientX: number; clientY: number }) {
    const rect = canvas.current!.getBoundingClientRect()
    return { x: e.clientX - rect.left - rect.width / 2, y: e.clientY - rect.top - rect.height / 2 }
  }

  function drag(event: PointerEvent<HTMLButtonElement>) {
    const points = touches.current
    const last = points.get(event.pointerId)
    if (!last) return
    const next = relative(event)
    const dx = next.x - last.x
    const dy = next.y - last.y
    if (!dragged.current && Math.hypot(dx, dy) < 4) return
    dragged.current = true
    points.set(event.pointerId, next)
    if (points.size === 1) return move(dx, dy)
    const other = Array.from(points.values()).find(point => point !== next)!
    const before = Math.hypot(last.x - other.x, last.y - other.y)
    const after = Math.hypot(next.x - other.x, next.y - other.y)
    if (before > 0) zoom(0, other, after / before)
  }

  useLayoutEffect(() => {
    if (!spot) return
    const box = canvas.current!
    const size = fit(box, work)
    setView(bound(box, work, { x: -2 * spot.x * size.width, y: -2 * spot.y * size.height, scale: 2 }))
  }, [spot, work.width, work.height])

  useEffect(() => {
    const box = canvas.current!
    function wheel(event: WheelEvent) {
      if (event.ctrlKey || event.metaKey || !event.deltaY) return
      event.preventDefault()
      zoom(Math.min(.5, Math.max(-.5, -event.deltaY * (event.deltaMode === 0 ? .005 : .1))), relative(event))
    }
    box.addEventListener('wheel', wheel, { passive: false })
    return () => box.removeEventListener('wheel', wheel)
  }, [work])

  useLayoutEffect(() => {
    if (typeof ResizeObserver === 'undefined') return
    const box = canvas.current!
    const observer = new ResizeObserver(() => setView(prev => bound(box, work, prev)))
    observer.observe(box)
    return () => observer.disconnect()
  }, [work])

  useEffect(() => {
    function key(event: KeyboardEvent) {
      if (event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey ||
          (event.target instanceof Element && event.target !== document.body && !event.target.closest('.vesper-close > :not(dialog)')) ||
          (event.target instanceof Element && event.target.closest('dialog'))) return
      switch (event.key) {
        case '+': case '=': zoom(.5); break
        case '-': zoom(-.5); break
        case '0': setView(whole); break
        case 'ArrowLeft': move(60, 0); break
        case 'ArrowRight': move(-60, 0); break
        case 'ArrowUp': move(0, 60); break
        case 'ArrowDown': move(0, -60); break
        default: return
      }
      event.preventDefault()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })

  return (
    <div className="vesper-lens">
      <button type="button" className="vesper-canvas" ref={canvas} data-near={scale > 1}
        aria-label={scale > 1 ? `看全画${work.title}` : `放大${work.title}`}
        onPointerDown={event => {
          if (event.button !== 0) return
          event.currentTarget.setPointerCapture?.(event.pointerId)
          dragged.current = touches.current.size > 0
          touches.current.set(event.pointerId, relative(event))
        }}
        onPointerMove={drag}
        onPointerUp={event => touches.current.delete(event.pointerId)}
        onLostPointerCapture={event => touches.current.delete(event.pointerId)}
        onPointerCancel={event => touches.current.delete(event.pointerId)}
        onClick={event => {
          if (dragged.current && event.detail) return
          if (scale > 1) setView(whole)
          else zoom(1, event.detail ? relative(event) : whole)
        }}>
        <img src={work.src} width={work.width} height={work.height} alt={work.title} draggable={false}
          style={{ transform: `translate(${x}px, ${y}px) scale(${scale})` }} />
      </button>
      <div className="vesper-zoom">
        <button type="button" disabled={scale <= 1} aria-label="缩小" onClick={() => zoom(-.5)}><Minus /></button>
        <output>{scale.toFixed(1)}×</output>
        <button type="button" disabled={scale >= maxScale} aria-label="放大" onClick={() => zoom(.5)}><Plus /></button>
        <button type="button" className="vesper-reset" disabled={scale <= 1} onClick={() => setView(whole)}><Scan />全画</button>
      </div>
    </div>
  )
}

function Detail(props: Props & { work: Art; spot: Point | null }) {
  const { work, onDetail } = props
  const back = useRef<HTMLButtonElement>(null)
  const [label, setLabel] = useState(!props.spot)

  useLayoutEffect(() => {
    back.current?.focus({ preventScroll: true })
  }, [])

  return (
    <section className="vesper-close" aria-label={`细看${work.title}`}>
      <div className="vesper-tools">
        <button type="button" ref={back} onClick={() => onDetail(null)} aria-label="返回展厅">
          <ArrowLeft /><span>返回展厅</span>
        </button>
        <div className="vesper-actions">
          <button type="button" className="vesper-notes" aria-expanded={label} aria-label="画签" onClick={() => setLabel(!label)}>
            <PanelRight /><span>画签</span>
          </button>
          <Choice {...props} />
        </div>
      </div>
      <div className="vesper-room">
        <Lens work={work} spot={props.spot} />
        {label && (
          <aside className="vesper-card" aria-label="作品画签">
            <h2>{work.title}</h2>
            <p className="vesper-original">{work.original}</p>
            <p className="vesper-credit">{work.artist}<span>·</span>{work.year}</p>
            <p className="vesper-note">{work.note}</p>
            <a href={work.source} target="_blank" rel="noopener noreferrer">馆藏出处<ArrowUpRight /></a>
          </aside>
        )}
      </div>
    </section>
  )
}

export default function Browse(props: Props) {
  const { works, focusId, onFocus } = props
  const index = Math.max(0, works.findIndex(work => work.id === focusId))
  const work = works[index]
  const detail = works.find(art => art.id === props.detailId)
  const [spot, setSpot] = useState<Point | null>(null)
  const opener = useRef<HTMLButtonElement | null>(null)
  const swipe = useRef<Point | null>(null)
  const root = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    if (!detail && opener.current) {
      opener.current.focus({ preventScroll: true })
      opener.current = null
      setSpot(null)
    }
  }, [detail])

  function walk(step: number) {
    onFocus(works[(index + step + works.length) % works.length].id)
  }

  useEffect(() => {
    function navigate(event: KeyboardEvent) {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey ||
          (event.target instanceof Element && event.target !== document.body &&
            (!root.current?.contains(event.target) || event.target.closest('dialog')))) return
      if (detail) {
        if (event.key === 'Escape') props.onDetail(null)
        return
      }
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault()
        walk(event.key === 'ArrowRight' ? 1 : -1)
      }
    }
    window.addEventListener('keydown', navigate)
    return () => window.removeEventListener('keydown', navigate)
  })

  return (
    <section ref={root} className="vesper" aria-label="展厅">
      <div className="vesper-hall" aria-hidden={!!detail} inert={!!detail}>
        <div className="vesper-wall"
          onTouchStart={({ touches }) => {
            swipe.current = touches.length === 1 ? { x: touches[0].clientX, y: touches[0].clientY } : null
          }}
          onTouchEnd={event => {
            if (!swipe.current) return
            const touch = event.changedTouches[0]
            const dx = touch.clientX - swipe.current.x
            const dy = touch.clientY - swipe.current.y
            swipe.current = null
            if (Math.abs(dx) > Math.max(48, Math.abs(dy) * 1.3)) {
              event.preventDefault()
              walk(dx < 0 ? 1 : -1)
            }
          }}>
          <div className="vesper-field">
            <button type="button" className="vesper-piece" aria-label={`靠近看${work.title}`}
              style={{ '--vesper-ratio': work.width / work.height } as CSSProperties}
              onClick={event => {
                opener.current = event.currentTarget
                const rect = event.currentTarget.getBoundingClientRect()
                setSpot(event.detail && rect.width ? {
                  x: (event.clientX - rect.left) / rect.width - .5,
                  y: (event.clientY - rect.top) / rect.height - .5,
                } : whole)
                props.onDetail(work.id)
              }}>
              <span key={work.id} className="vesper-frame">
                <img src={work.src} width={work.width} height={work.height} alt={work.title} draggable={false} />
              </span>
            </button>
          </div>
        </div>
        <button className="vesper-step vesper-prev" type="button" onClick={() => walk(-1)} aria-label="上一幅">
          <ArrowLeft />
        </button>
        <button className="vesper-step vesper-next" type="button" onClick={() => walk(1)} aria-label="下一幅">
          <ArrowRight />
        </button>
        <Dial {...props} index={index} />
        <div className="vesper-label" aria-live="polite" aria-atomic="true">
          <h2>{work.title}</h2>
          <p>{work.artist}<span>·</span>{work.year}</p>
        </div>
        <div className="vesper-actions">
          <button type="button" className="vesper-inspect" onClick={event => {
            opener.current = event.currentTarget
            props.onDetail(work.id)
          }}><ZoomIn />细看</button>
          <Choice {...props} work={work} />
        </div>
      </div>
      {detail && <Detail key={detail.id} {...props} work={detail} spot={detail.id === work.id ? spot : null} />}
    </section>
  )
}
