import { useEffect, useReducer, useState, type RefObject } from 'react'
import { ArrowUpRight, BookOpen, DraftingCompass, LayoutGrid, ScanLine, SlidersHorizontal } from 'lucide-react'
import { atlasRef } from '../../references/catalog'
import Dashboard from './Dashboard'
import { load, reduce, save, type State } from './history'
import { Plate } from './Plate'
import { sectionTitle } from './prompts'
import { Workshop } from './Workshop'
import './workshop.css'
import './plate.css'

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
        <div className="atw-project">
          <a href="#projects" aria-label="返回项目库" title="返回项目库"><LayoutGrid size={17} /><span>项目库</span></a>
          <strong>ATLAS</strong>
        </div>
        <nav aria-label="ATLAS 视图">
          <a href="#atlas/map" aria-current={view === 'map' ? 'page' : undefined}><DraftingCompass size={16} />爆炸图</a>
          <a href="#atlas/studio" aria-current={view === 'studio' ? 'page' : undefined}><SlidersHorizontal size={16} />工作台</a>
          <a href="#atlas/preview">完整预览<ArrowUpRight size={15} /></a>
        </nav>
        <div className="atw-handoff">
          <a href="#references" aria-label="参考库" title="参考库"><BookOpen size={16} /><span>参考库</span></a>
          <a className="atw-primary" href={atlasRef(selected, present.config)} title={`提取参考：${sectionTitle(selected)}`}>
            <ScanLine size={16} />提取参考
          </a>
        </div>
      </header>
      {view === 'map' ? (
        <Plate design={present} {...focus}>
          <Dashboard config={present.config} {...focus} />
        </Plate>
      ) : <Workshop state={state} send={send} saved={saved} />}
    </div>
  )
}
