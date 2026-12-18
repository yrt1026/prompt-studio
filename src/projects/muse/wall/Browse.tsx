import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowLeftRight, ArrowRight, ArrowUpRight, Check, ChevronDown, Columns2, Pin, Plus, Proportions, X, ZoomIn, ZoomOut } from 'lucide-react'
import './browse.css'

type Art = {
  id: string; title: string; original: string; artist: string; year: string; note: string
  src: string; width: number; height: number; genre: string; source: string
}
type Props = {
  works: readonly Art[]; selected: readonly string[]; onToggle: (id: string) => void; onArrange: () => void
  focusId: string; onFocus: (id: string) => void; detailId: string | null; onDetail: (id: string | null) => void
}

const shapes = { wide: '横幅', tall: '竖幅', square: '近方形' }

function shape(art: Art) {
  const ratio = art.width / art.height
  return ratio > 1.1 ? 'wide' : ratio < 1 / 1.1 ? 'tall' : 'square'
}

function Label({ art }: { art: Art }) {
  return <span className="proof-label">
    <strong>{art.title}</strong>
    <span>{art.artist} · {art.year}</span>
  </span>
}

function SelectArt({ art, selected, onToggle, large }: Pick<Props, 'selected' | 'onToggle'> & { art: Art; large?: boolean }) {
  const picked = selected.includes(art.id)
  const full = !picked && selected.length >= 3
  const label = `${picked ? '移出' : '选入'}《${art.title}》`
  return <button type="button" className={large ? 'proof-pick proof-large' : 'proof-pick'}
    title={full ? '已选满，请先撤下一幅' : label} aria-label={label} aria-pressed={picked}
    disabled={full} onClick={() => onToggle(art.id)}>
    {picked ? <Check size={18} /> : <Plus size={18} />}
    {large && (picked ? '已选入 · 移出' : full ? '已选满' : '选入展览')}
  </button>
}

function Tray({ works, selected, onToggle, onArrange }: Pick<Props, 'works' | 'selected' | 'onToggle' | 'onArrange'>) {
  return <section className="proof-tray" aria-label="入选作品">
    <div className="proof-count" aria-live="polite"><span>已选</span> <span><b>{selected.length}</b> / 3</span></div>
    <ol>
      {[0, 1, 2].map(index => {
        const art = works.find(item => item.id === selected[index])
        return <li key={index}>
          {art ? <button type="button" aria-label={`撤下《${art.title}》`} title={`撤下《${art.title}》`}
            onClick={() => onToggle(art.id)}>
            <img src={art.src} alt="" /><span>{art.title}</span><X size={15} />
          </button> : <i>0{index + 1}</i>}
        </li>
      })}
    </ol>
    <button type="button" className="proof-arrange" disabled={selected.length !== 3} onClick={onArrange}>
      去布展 <ArrowRight size={18} />
    </button>
  </section>
}

function Reel({ works, selected, current, choose }: Pick<Props, 'works' | 'selected'> & {
  current: string[]; choose: (art: Art) => void
}) {
  const strip = useRef<HTMLDivElement>(null)
  const active = current[0]
  useLayoutEffect(() => {
    const row = strip.current
    const thumb = row?.querySelector<HTMLElement>('[aria-current]')
    if (row && thumb) row.scrollLeft = thumb.offsetLeft + (thumb.offsetWidth - row.clientWidth) / 2
  }, [active])
  return <div className="proof-reel" ref={strip} role="group" aria-label="全部馆藏">
    {works.map(art => <button key={art.id} type="button" title={art.title}
      aria-label={`查看《${art.title}》`} aria-current={art.id === active || undefined}
      data-marked={current.includes(art.id)} onClick={() => choose(art)}>
      <img src={art.src} alt="" />
      {selected.includes(art.id) && <Check size={13} />}
    </button>)}
  </div>
}

function Original({ art, large, toggle }: { art: Art; large: boolean; toggle: () => void }) {
  const pane = useRef<HTMLDivElement>(null)
  const centre = useRef([0.5, 0.5])
  useLayoutEffect(() => {
    const view = pane.current
    if (!view || !large) return
    view.scrollLeft = view.scrollWidth * centre.current[0] - view.clientWidth / 2
    view.scrollTop = view.scrollHeight * centre.current[1] - view.clientHeight / 2
    centre.current = [0.5, 0.5]
  }, [large])

  const size = large ? 235 : 100
  return <div className="proof-original" data-zoom={large} ref={pane}
    onPointerMove={event => {
      if (!large || event.pointerType !== 'mouse') return
      const view = event.currentTarget
      const rect = view.getBoundingClientRect()
      view.scrollLeft = (view.scrollWidth - view.clientWidth) * (event.clientX - rect.left) / rect.width
      view.scrollTop = (view.scrollHeight - view.clientHeight) * (event.clientY - rect.top) / rect.height
    }}>
    <button type="button" aria-label={`${large ? '还原' : '放大'}《${art.title}》`}
      style={{ width: `min(${size}cqw, ${size * art.width / art.height}cqh)` }}
      onClick={event => {
        if (!large && event.detail) {
          const rect = event.currentTarget.getBoundingClientRect()
          centre.current = [(event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height]
        }
        toggle()
      }}>
      <img src={art.src} alt={art.title} width={art.width} height={art.height} draggable={false} />
    </button>
  </div>
}

function Detail({ art, works, selected, onToggle, choose, close, compare }: Pick<Props, 'works' | 'selected' | 'onToggle'> & {
  art: Art; choose: (art: Art) => void; close: () => void; compare?: () => void
}) {
  const [zoomId, zoom] = useState<string | null>(null)
  const large = zoomId === art.id
  const toggle = () => zoom(large ? null : art.id)
  const position = works.indexOf(art)
  function move(next: Art) {
    zoom(null)
    choose(next)
  }
  const step = (by: number) => move(works[(position + by + works.length) % works.length])
  const back = useRef<HTMLButtonElement>(null)
  const body = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => { back.current?.focus({ preventScroll: true }) }, [])
  useLayoutEffect(() => { if (body.current) body.current.scrollTop = 0 }, [art.id])

  return <section className="proof-study" aria-label="细看作品" onKeyDown={event => {
    if (large && event.key === 'Escape') {
      event.stopPropagation()
      zoom(null)
    }
    if (!large && !event.altKey && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
      event.preventDefault()
      step(event.key === 'ArrowLeft' ? -1 : 1)
    }
  }}>
    <header className="proof-brow">
      <button type="button" className="proof-back" ref={back} onClick={close}><ArrowLeft size={18} />{compare ? '返回选画桌' : '返回比较'}</button>
      <div className="proof-step">
        <button type="button" aria-label="上一幅" onClick={() => step(-1)}><ArrowLeft size={17} /></button>
        {position + 1} / {works.length}
        <button type="button" aria-label="下一幅" onClick={() => step(1)}><ArrowRight size={17} /></button>
      </div>
      <button type="button" className="proof-zoom" onClick={toggle} aria-label={large ? '还原原作' : '放大原作'}>
        {large ? <ZoomOut size={18} /> : <ZoomIn size={18} />}{large ? '还原' : '放大'}
      </button>
    </header>
    <div className="proof-single" ref={body}>
      <Original art={art} large={large} toggle={toggle} />
      <div className="proof-caption" aria-live="polite">
        <small>{art.genre}　/　{art.year}</small>
        <h2>{art.title}</h2>
        <i>{art.original}</i>
        <strong>{art.artist}</strong>
        <SelectArt art={art} selected={selected} onToggle={onToggle} large />
        <p>{art.note}</p>
        <div className="proof-links">
          {compare && <button type="button" onClick={compare}><Columns2 size={16} />并排比较</button>}
          <a href={art.source} target="_blank" rel="noopener noreferrer">馆藏出处<ArrowUpRight size={14} /></a>
        </div>
      </div>
    </div>
    <Reel works={works} selected={selected} current={[art.id]} choose={move} />
  </section>
}

function Pair({ works, selected, onFocus, onToggle, initial, hidden, inspect, close }:
  Pick<Props, 'works' | 'selected' | 'onToggle' | 'onFocus'> & {
    initial: Art[]; hidden: boolean; inspect: (art: Art, button: HTMLButtonElement) => void; close: () => void
  }) {
  const [pair, setPair] = useState(initial)
  const [side, setSide] = useState(1)
  const back = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => { back.current?.focus({ preventScroll: true }) }, [])

  function replace(art: Art) {
    const at = pair.findIndex(item => item.id === art.id)
    if (at >= 0) setSide(at)
    else setPair(pair.map((old, index) => index === side ? art : old))
    onFocus(art.id)
  }

  return <section className="proof-study" aria-label="并排比较" hidden={hidden}>
    <header className="proof-brow">
      <button type="button" className="proof-back" ref={back} onClick={close}><ArrowLeft size={18} />返回选画桌</button>
      <h2>并排比较</h2>
      <button type="button" className="proof-swap" onClick={() => setPair([pair[1], pair[0]])}>
        <ArrowLeftRight size={17} />交换位置
      </button>
    </header>
    <div className="proof-twins" style={{
      gridTemplateColumns: pair.map(art => `minmax(min(39%, 200px), ${art.width / art.height}fr)`).join(' '),
    }}>
      {pair.map((art, index) => <article key={art.id} data-current={side === index}>
        <button type="button" className="proof-read" aria-label={`细看《${art.title}》`}
          onClick={event => inspect(art, event.currentTarget)}>
          <img src={art.src} alt={art.title} />
        </button>
        <div className="proof-pair-tag">
          <Label art={art} />
          <SelectArt art={art} selected={selected} onToggle={onToggle} />
        </div>
        <p className="proof-pair-note">{art.note}</p>
      </article>)}
    </div>
    <div className="proof-replace">
      <div role="group" aria-label="替换位置" className="proof-sides">
        {['换左图', '换右图'].map((name, i) => <button key={name} type="button" aria-pressed={i === side}
          onClick={() => setSide(i)}>{name}</button>)}
      </div>
      <Reel works={works} selected={selected} current={[pair[side].id, pair[1 - side].id]} choose={replace} />
    </div>
  </section>
}

export default function Browse(props: Props) {
  const { works, onDetail, onFocus, selected, onToggle } = props
  const [genre, setGenre] = useState('')
  const [format, setFormat] = useState('')
  const table = useRef<HTMLDivElement>(null)
  const [pins, pin] = useState<Art[] | null>(null)
  const paired = pins?.length === 2
  const pairOrigin = useRef<HTMLButtonElement | null>(null)
  const detail = works.find(art => art.id === props.detailId)
  const opener = useRef<{ target: HTMLButtonElement; preventScroll: boolean } | null>(null)
  const startAt = useRef(props.detailId ?? props.focusId)
  const firstCard = useRef<HTMLButtonElement>(null)
  const hasDetail = !!detail
  useLayoutEffect(() => {
    if (hasDetail) {
      // A direct visit has no scroll position to preserve; reveal its print on return.
      if (firstCard.current) opener.current ??= { target: firstCard.current, preventScroll: false }
    } else if (opener.current) {
      opener.current.target.focus({ preventScroll: opener.current.preventScroll })
      opener.current = null
    } else {
      const view = table.current
      const card = firstCard.current
      if (view && card && card.getBoundingClientRect().top > view.getBoundingClientRect().bottom) {
        view.scrollTop += card.getBoundingClientRect().top - view.getBoundingClientRect().top - 20
      }
    }
  }, [hasDetail])
  useLayoutEffect(() => {
    if (!paired && pairOrigin.current) {
      pairOrigin.current.focus({ preventScroll: true })
      pairOrigin.current = null
    }
  }, [paired])
  const visible = works.filter(art => (!genre || art.genre === genre) && (!format || shape(art) === format))
  const genres = ['', ...new Set(works.map(art => art.genre))]
  const formats = Object.entries(shapes).filter(([key]) => works.some(art => shape(art) === key))

  function filter(topic: string, size: string) {
    setGenre(topic)
    setFormat(size)
    if (table.current) table.current.scrollTop = 0
  }

  function chooseForShow(id: string) {
    onFocus(id)
    onToggle(id)
  }

  function inspect(art: Art) {
    onFocus(art.id)
    onDetail(art.id)
  }

  function open(art: Art, button: HTMLButtonElement) {
    if (pins && !paired) {
      onFocus(art.id)
      if (pins[0]?.id === art.id) pin([])
      else {
        if (pins.length) pairOrigin.current = button
        pin([...pins, art])
      }
    } else {
      opener.current = { target: button, preventScroll: true }
      inspect(art)
    }
  }

  return <div className="proof-desk" lang="zh-CN" onKeyDown={event => {
    if (event.key === 'Escape' && (detail || pins)) {
      event.stopPropagation()
      if (detail) onDetail(null)
      else pin(null)
    }
  }}>
    <section className="proof-board" aria-label="选画桌" hidden={hasDetail || paired}>
      <header className="proof-brow">
        <h1>馆藏<sup aria-live="polite">{visible.length}</sup></h1>
        <div className="proof-topics" role="group" aria-label="按题材筛选">
          {genres.map(topic => <button key={topic} type="button" aria-pressed={genre === topic}
            onClick={() => filter(topic, format)}>{topic || '全部'}</button>)}
        </div>
        <div className="proof-tools">
          {formats.length > 1 && <label className="proof-format">
            <Proportions size={17} />{shapes[format as keyof typeof shapes] ?? '画幅'}<ChevronDown size={14} />
            <select aria-label="画幅" value={format} onChange={event => filter(genre, event.target.value)}>
              <option value="">全部画幅</option>
              {formats.map(([key, name]) => <option key={key} value={key}>{name}</option>)}
            </select>
          </label>}
          <div className="proof-compare">
            {pins && <span role="status">
              {pins[0] && <img src={pins[0].src} alt={pins[0].title} />}
              {pins[0] ? '再点一幅画' : '点第一幅画'}
            </span>}
            <button type="button" aria-pressed={!!pins} aria-label={pins ? '取消比较' : '并排比较'}
              onClick={() => pin(pins ? null : [])}>
              {pins ? <X size={18} /> : <><Columns2 size={17} />并排比较</>}
            </button>
          </div>
        </div>
      </header>
      <div className="proof-scroll" role="region" aria-label="馆藏作品" ref={table}>
        <div className="proof-prints">
          {visible.map(art => <article className="proof-print" key={art.id} data-picked={selected.includes(art.id)}>
            <button type="button" className="proof-open" ref={startAt.current === art.id ? firstCard : null}
              aria-label={`${pins ? '比较' : '细看'}《${art.title}》`} aria-pressed={pins ? pins[0]?.id === art.id : undefined}
              onClick={event => open(art, event.currentTarget)}>
              <img src={art.src} alt={art.title} width={art.width} height={art.height} />
              <span className="proof-peek">{pins
                ? pins[0]?.id === art.id ? <><Pin size={15} />第一幅<X size={13} /></> : <><Columns2 size={16} />比较</>
                : <><ZoomIn size={16} />细看</>}</span>
              <Label art={art} />
            </button>
            <SelectArt art={art} selected={selected} onToggle={chooseForShow} />
          </article>)}
        </div>
        {!visible.length && <div className="proof-empty">
          <p>没有符合这些线索的馆藏</p>
          <button type="button" onClick={() => filter('', '')}>显示全部馆藏</button>
        </div>}
      </div>
    </section>
    {paired && <Pair {...props} onToggle={chooseForShow} initial={pins} hidden={hasDetail} inspect={open} close={() => pin(null)} />}
    {detail && <Detail {...props} onToggle={chooseForShow} art={detail} choose={inspect} close={() => onDetail(null)}
      compare={paired ? undefined : () => {
        pin([detail])
        onFocus(detail.id)
        onDetail(null)
      }} />}
    <Tray {...props} />
  </div>
}