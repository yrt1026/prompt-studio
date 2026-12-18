import { useEffect, useReducer, useState, type RefObject } from 'react'
import { ArrowUpRight, LayoutGrid } from 'lucide-react'
import Dashboard from './Dashboard'
import { load, reduce, save, type State } from './history'
import { Plate } from './Plate'
import { Workshop } from './Workshop'
import './workshop.css'

interface AtlasProjectProps {
  view: 'map' | 'studio' | 'preview'
  draft?: RefObject<State | null>
}

export default function AtlasProject({ view, draft }: AtlasProjectProps) {
  const [state, send] = useReducer(reduce, draft, ref => ref?.current ?? load())
  const [saved, setSaved] = useState(true)
  const { present, selected } = state
  useEffect(() => {
    const persisted = save(state)
    if (draft) draft.current = persisted ? null : state
    setSaved(persisted)
  }, [state, draft])

  // The dashboard itself is the scrollIntoView target for the overview link.
  if (view === 'preview') return <div className="ps-atlas-scroll"><Dashboard config={present.config} /></div>

  const focus = { selected, onSelect: (id: typeof selected) => send({ type: 'select', id }) }
  return (
    <div className="atw" data-view={view}>
      <header className="atw-head">
        <a href="#projects" aria-label="返回项目库"><LayoutGrid size={16} /><span>项目库</span></a>
        <strong><span>02</span> ATLAS</strong>
        <nav aria-label="ATLAS 视图">
          <a href="#atlas/map" aria-current={view === 'map' ? 'page' : undefined}>爆炸图</a>
          <a href="#atlas/studio" aria-current={view === 'studio' ? 'page' : undefined}>工作台</a>
          <a href="#atlas/preview">完整预览<ArrowUpRight size={15} /></a>
        </nav>
      </header>
      {view === 'map' ? (
        <Plate design={present} {...focus}>
          <Dashboard config={present.config} {...focus} />
        </Plate>
      ) : <Workshop state={state} send={send} saved={saved} />}
    </div>
  )
}
