import { memo, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, ScanSearch, SlidersHorizontal } from 'lucide-react'
import { presets, type AtlasTarget } from './model'
import Dashboard from './Dashboard'
import { instruction, parts, targets, type Design } from './prompts'
import { Branch, observeSize, Sample, type Focus } from './Sample'
import { PromptSheet } from './PromptSheet'

// Label side and edge fallback for targets without SVG geometry.
const anchors: Record<AtlasTarget, ['left' | 'right', number]> = {
  navigation: ['left', 0.06], metrics: ['right', 0.32], sparkline: ['left', 0.5],
  trend: ['left', 0.11], curve: ['left', 0.42], grid: ['left', 0.75],
  channels: ['right', 0.12], ring: ['right', 0.5],
  orders: ['right', 0.07], row: ['left', 0.5], status: ['right', 0.5],
}

// The chart's CTM includes both its viewBox and the sample's CSS scale.
function chartPoint(target: Element) {
  const path = target.querySelector<SVGPathElement>('path[data-atlas-trace], path[data-atlas-centroid]')
  const matrix = path?.getScreenCTM?.()
  if (!path || !matrix) return
  const centroid = path.dataset.atlasCentroid?.split(' ').map(Number)
  const { x, y } = centroid ? { x: centroid[0], y: centroid[1] } : path.getPointAtLength(path.getTotalLength() * .15)
  // Chromium also returns legacy SVGMatrix objects without transformPoint.
  const { a, b, c, d, e, f } = matrix
  return { x: a * x + c * y + e, y: b * x + d * y + f }
}

function project(drawing: HTMLElement) {
  const plate = drawing.getBoundingClientRect()
  const page = drawing.querySelector('.atw-print')!.getBoundingClientRect()
  const halo = Math.min(7, page.width / 110)
  const nav = drawing.querySelector('.at-nav')?.getBoundingClientRect()
  const metrics = drawing.querySelector('.at-metrics')?.getBoundingClientRect()
  const rows = [...drawing.querySelectorAll('.at-nav-item, .at-nav-title')].map(item => item.getBoundingClientRect())
  const halfGap = rows.length > 1 ? (rows[1].top - rows[0].bottom) / 2 : 0
  const ticks = [...drawing.querySelectorAll('.at-axis span')].map(item => item.getBoundingClientRect())
  const pins = targets.flatMap(id => {
    const [edge, ratio] = anchors[id]
    const target = drawing.querySelector(`[data-atlas-target="${id}"]`)
    const part = target?.getBoundingClientRect()
    const note = drawing.querySelector(`[data-atlas-note="${id}"]`)
    const label = note?.getBoundingClientRect()
    if (!target || !part?.width || !label?.width) return []
    const badge = note?.querySelector('span')?.getBoundingClientRect()
    const start = (badge?.width ? badge : label)[edge === 'left' ? 'right' : 'left'] - plate.left
    const point = parts[id].parent ? chartPoint(target) : undefined
    const clearance = id === 'grid' ? -halo - 3 : id === 'status' ? halo + 3 : 0
    const x = (point?.x ?? part[edge]) - plate.left + clearance
    const y = (point?.y ?? part.top + part.height * ratio) - plate.top

    // Approach the spark below its comparison and the curve between ticks.
    // Change lanes only in the whitespace between the sidebar and the cards.
    let lane = y + plate.top
    if (id === 'sparkline' && metrics) lane = (part.bottom + metrics.bottom) / 2
    if (id === 'curve' && ticks.length > 2) lane = (ticks[1].bottom + ticks[2].top) / 2
    const row = edge === 'left' && id !== 'navigation' && rows.find(r => r.top < lane && lane < r.bottom)
    let entry = lane - plate.top
    let turn = ''
    if (row && nav && metrics) {
      entry = (lane - row.top < row.bottom - lane ? row.top - halfGap : row.bottom + halfGap) - plate.top
      const gutter = (nav.right + metrics.left) / 2 - plate.left
      turn = ` H${Math.min(gutter, x)} V${lane - plate.top}`
    }
    return [{ id, x, y, start, top: entry, entry, turn, edge, height: label.height, halo }]
  })

  // Displace only the labels, never their landing points. Pack each margin in
  // both directions so touch targets stay apart even on a phone-width print.
  for (const edge of ['left', 'right']) {
    const column = pins.filter(pin => pin.edge === edge).sort((a, b) => a.entry - b.entry)
    let limit = 0
    for (const pin of column) {
      pin.top = Math.max(pin.entry, limit + pin.height / 2)
      limit = pin.top + pin.height / 2
    }
    limit = plate.height
    for (const pin of column.reverse()) {
      pin.top = Math.min(pin.top, limit - pin.height / 2)
      limit = pin.top - pin.height / 2
    }
  }
  return pins.map(pin => {
    const { top, x, y, start, edge, entry, turn } = pin
    const bend = (page[edge] - plate.left - start) * 0.22
    const path = `M${start} ${top} H${start + bend} L${start + 3.5 * bend} ${entry}${turn} H${x} V${y}`
    return { ...pin, path }
  })
}

// A live detail cut, in the original 1280 px coordinate system. Measure the
// marked copy so the detail itself never has duplicate selection targets.
const Detail = memo(function Detail({ design }: { design: Design }) {
  return <div className="atw-layout" style={{ width: 1280 }}><Dashboard config={design.config} readOnly /></div>
})

function frameDetail(drawing: HTMLElement, frame: HTMLElement, id: AtlasTarget) {
  const width = frame.clientWidth
  const height = frame.clientHeight
  const page = drawing.querySelector<HTMLElement>('.atw-layout')!
  const bounds = page.getBoundingClientRect()
  if (!width || !height || !bounds.width) return
  const target = drawing.querySelector(`[data-atlas-target="${id}"]`)!
  const subject = target.querySelector('.at-metric, .at-plot, .at-ring') ?? target
  const box = subject.getBoundingClientRect()
  const ratio = page.offsetWidth / bounds.width
  const zoom = id === 'sparkline' || id === 'status' ? 2 : 1
  const w = width / zoom
  const h = height / zoom
  // Show the first columns of a table, the peak neighbourhood of a trace,
  // or the centre of small features. Keep the crop within the source page.
  const x = (box.left - bounds.left) * ratio + (id === 'grid' || id === 'orders' || id === 'row' ? -10
    : box.width * ratio * (id === 'trend' || id === 'curve' ? .56 : .5) - w / 2)
  const peak = subject.querySelector('[data-atlas-trace]')?.getBoundingClientRect().top
  let y = (box.top - bounds.top) * ratio
  if (id !== 'navigation' && id !== 'orders') y += (box.height * ratio - h) / 2
  if (peak && (id === 'trend' || id === 'curve')) y = Math.min(y, (peak - bounds.top) * ratio - 12)
  const left = Math.max(0, Math.min(x, page.offsetWidth - w))
  const top = Math.max(0, Math.min(y, page.offsetHeight - h))
  frame.style.setProperty('--aw-crop', `scale(${zoom}) translate(${-left}px, ${-top}px)`)
}

export function Plate({ design, selected, onSelect, children }: Focus & { design: Design; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null)
  const detail = useRef<HTMLDivElement>(null)
  const [pins, setPins] = useState<ReturnType<typeof project>>([])
  const [isolate, setIsolate] = useState(false)
  const part = parts[selected]
  const index = targets.indexOf(selected)
  const group = part.parent ?? selected
  const inBranch = (id: AtlasTarget) => (parts[id].parent ?? id) === group
  const labels = isolate ? targets.filter(inBranch) : targets
  useLayoutEffect(() => {
    const drawing = root.current!
    const frame = detail.current!
    return observeSize([frame, drawing.querySelector('.atw-print')!], () => frameDetail(drawing, frame, selected))
  }, [design, selected])
  useLayoutEffect(() => {
    const drawing = root.current!
    // Fit through the last annotation, not the entire order ledger. The ratio
    // is independent of sample scale, so a resize never writes back to its observer.
    const sample = drawing.querySelector('.atw-layout')!.getBoundingClientRect()
    const row = drawing.querySelector('[data-atlas-target="row"]')?.getBoundingClientRect()
    if (row && row.top > sample.top) {
      drawing.style.setProperty('--aw-to-row', String(sample.width / (row.top + row.height / 2 - sample.top)))
    }
    const nodes = drawing.querySelectorAll('.atw-print, [data-atlas-target], [data-atlas-note]')
    return observeSize([drawing, ...nodes], () => setPins(project(drawing)))
  }, [design, isolate, group])

  useLayoutEffect(() => {
    const drawing = root.current!
    const viewport = drawing.parentElement!
    const label = drawing.querySelector(`[data-atlas-note="${selected}"]`)!.getBoundingClientRect()
    const bounds = viewport.getBoundingClientRect()
    if (label.top < bounds.top || label.bottom > bounds.bottom) {
      viewport.scrollTop += label.top - bounds.top - (bounds.height - label.height) / 2
    }
  }, [selected, pins])

  return (
    <main className="atw-plate">
      <div className="atw-title">
        <h1>提示词爆炸图</h1>
        <span>点选画面或编号，查看对应指令</span>
        <div role="group" className="atw-options" aria-label="标注范围">
          <button type="button" aria-pressed={!isolate} onClick={() => setIsolate(false)}>全部标注</button>
          <button type="button" aria-pressed={isolate} onClick={() => setIsolate(true)}>仅看本组</button>
        </div>
      </div>
      <figure aria-label="经营看板标注图">
        <div className="atw-scroll" tabIndex={0} aria-label="滚动查看完整标注图">
          <div className="atw-drawing" ref={root}>
            <Sample>{children}</Sample>
            <svg className="atw-wires" aria-hidden="true" focusable="false">
              {pins.map(({ id, path, x, y, halo }) => (
                <g key={id} data-atlas-leader={id} data-current={id === selected} data-branch={inBranch(id)} onClick={() => onSelect(id)}>
                  <path d={path} />
                  <circle cx={x} cy={y} r={Math.max(1.2, halo * .46)} />
                  {id === selected && <circle cx={x} cy={y} r={halo} />}
                </g>
              ))}
            </svg>
            {labels.map(id => (
              <button key={id} type="button" className="atw-note" data-atlas-note={id} data-side={anchors[id][0]}
                data-child={Boolean(parts[id].parent)} data-branch={inBranch(id)} style={{ top: pins.find(pin => pin.id === id)?.top }}
                aria-pressed={selected === id} aria-label={`标注：${parts[id].title}`} onClick={() => onSelect(id)}>
                <span>{parts[id].code}</span><strong>{parts[id].title}</strong>
              </button>
            ))}
          </div>
          <nav className="atw-register" aria-label="标注目录">
            {targets.filter(id => !parts[id].parent).map(parent => (
              <div key={parent}>
                {targets.filter(id => id === parent || parts[id].parent === parent).map(id => (
                  <button key={id} type="button" aria-label={`目录：${parts[id].title}`} data-branch={inBranch(id)}
                    aria-pressed={selected === id} onClick={() => onSelect(id)}>
                    <span>{parts[id].code}</span>{parts[id].title}
                  </button>
                ))}
              </div>
            ))}
          </nav>
        </div>
        <figcaption className="atw-caption">
          <div className="atw-step">
            <span style={{ background: design.config.accent }} />{presets[design.config.theme].name}
            <button type="button" className="atw-icon" aria-label="上一处标注" disabled={!index}
              onClick={() => onSelect(targets[index - 1])}><ChevronLeft size={17} /></button>
            <span>{index + 1} / {targets.length}</span>
            <button type="button" className="atw-icon" aria-label="下一处标注" disabled={index === targets.length - 1}
              onClick={() => onSelect(targets[index + 1])}><ChevronRight size={17} /></button>
          </div>
          <div className="atw-subject">
            <h2><span>{part.code}</span>{part.title}</h2>
            <div><Branch selected={selected} onSelect={onSelect} /></div>
          </div>
          <div className="atw-cut" aria-hidden="true" data-part={group}>
            <small><ScanSearch size={14} />局部特写</small>
            <div className="atw-detail" ref={detail} inert style={{ width: selected === 'navigation' ? design.config.navWidth : undefined }}>
              <Detail design={design} />
            </div>
          </div>
          <div className="atw-explanation" aria-live="polite" aria-atomic="true">
            <p><b>指令</b><span>{instruction(design, selected)}{design.edits[selected] && <em>文案已修正</em>}</span></p>
            <p><b>作用</b><span>{part.effect(design.config)}</span></p>
          </div>
          <div className="atw-actions">
            <PromptSheet design={design} selected={selected} />
            <a className="atw-primary" href="#atlas/studio"><SlidersHorizontal size={16} />工作台</a>
          </div>
        </figcaption>
      </figure>
    </main>
  )
}
