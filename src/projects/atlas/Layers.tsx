import { useLayoutEffect, useRef, type KeyboardEvent } from 'react'
import {
  Activity, ChartLine, ChartPie, ChartSpline, CircleDot, Grid2x2, PanelLeft,
  RectangleHorizontal, ScanLine, Table2, Tags,
} from 'lucide-react'
import type { AtlasTarget } from './model'
import { parts, targets } from './prompts'
import type { Focus } from './Sample'

const icons = {
  navigation: PanelLeft, metrics: RectangleHorizontal, sparkline: Activity,
  trend: ChartLine, curve: ChartSpline, grid: Grid2x2, channels: ChartPie,
  ring: CircleDot, orders: Table2, row: ScanLine, status: Tags,
}

export function Layers({ selected, onSelect }: Focus) {
  const nav = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const pane = nav.current!
    const current = pane.querySelector('[aria-pressed="true"]')!.getBoundingClientRect()
    const box = pane.getBoundingClientRect()
    if (current.top < box.top || current.bottom > box.bottom) pane.scrollTop += current.top - box.top - box.height / 2
  }, [selected])

  function move(event: KeyboardEvent, id: AtlasTarget) {
    const index = targets.indexOf(id)
    let next: AtlasTarget | undefined
    switch (event.key) {
      case 'ArrowDown': next = targets[index + 1]; break
      case 'ArrowUp': next = targets[index - 1]; break
      case 'Home': next = targets[0]; break
      case 'End': next = targets.at(-1); break
      case 'ArrowLeft': next = parts[id].parent; break
      case 'ArrowRight': next = targets.find(key => parts[key].parent === id); break
      default: return
    }
    event.preventDefault()
    if (next) nav.current?.querySelector<HTMLButtonElement>(`[data-layer="${next}"]`)?.focus()
  }

  function group(parent?: AtlasTarget) {
    const members = targets.filter(id => parts[id].parent === parent)
    if (!members.length) return null
    return <ul>{members.map(id => {
      const { code, title } = parts[id]
      const Icon = icons[id]
      return <li key={id}>
        <button type="button" data-layer={id} aria-label={`图层：${title}`} aria-pressed={selected === id}
          onKeyDown={event => move(event, id)} onClick={() => onSelect(id)}>
          <Icon size={16} />{title}<span>{code}</span>
        </button>
        {group(id)}
      </li>
    })}</ul>
  }
  return <nav ref={nav} aria-label="看板图层" className="atw-layers">{group()}</nav>
}
