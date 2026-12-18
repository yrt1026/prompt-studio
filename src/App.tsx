import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import PreviewDock from './components/PreviewDock'
import type { State as AtlasState } from './projects/atlas/history'
import FormaProject from './projects/forma/FormaProject'
import ProjectArchive from './projects/ProjectArchive'
import { atlas, readRoute, vela } from './projects/routes'
import type { DEFAULT_SETTINGS } from './studio-settings'
import type { VelaState } from './projects/vela/model'
import '@fontsource-variable/manrope/index.css'
import '@fontsource-variable/newsreader/index.css'
import './styles.css'

const AtlasProject = lazy(() => import('./projects/atlas/AtlasProject'))
const VelaProject = lazy(() => import('./projects/vela/VelaProject'))
const ReferenceLibrary = lazy(() => import('./references/ReferenceLibrary'))

function pageTitle(route: ReturnType<typeof readRoute>) {
  if (!route) return '项目档案 — Prompt Studio'
  if (route.view === 'library') return '参考库 — Prompt Studio'
  if (route.view === 'preview') return route.project.previewTitle
  const title = route.view === 'map' ? '提示词爆炸图' : '工作台'
  const project = route.project === atlas ? 'ATLAS · ' : route.project === vela ? 'VELA GT · ' : ''
  return `${project}${title} — Prompt Studio`
}

export default function App() {
  const [{ route, visit }, setNavigation] = useState(() => ({ route: readRoute(), visit: 0 }))
  // Only failed writes need to outlive the active project. Never share drafts across App instances.
  const formaDraft = useRef<typeof DEFAULT_SETTINGS | null>(null)
  const atlasDraft = useRef<AtlasState | null>(null)
  const velaDraft = useRef<VelaState | null>(null)
  useEffect(() => {
    let onShelf = false
    const navigate = (event?: HashChangeEvent) => {
      const next = readRoute()
      onShelf = location.hash === '#references'
      if (!next && location.hash !== '#projects') history.replaceState(history.state, '', '#projects')
      document.title = pageTitle(next)
      // A contextual map selection replaces the hash without leaving the current page.
      const sameMap = next?.view === 'map' && next.focus && event?.oldURL.includes(`${vela.links.map}/`)
      if (!sameMap) document.documentElement.scrollTop = 0
      // An edited reference uses replaceState, so another visit can have the same initial hash.
      setNavigation(previous => ({ route: next, visit: previous.visit + 1 }))
    }
    // A jump between two shelf entries has no hashchange. Leave all other
    // traversals to hashchange, which also supplies the map's old URL.
    const revisitShelf = () => {
      if (onShelf && location.hash === '#references') navigate()
    }
    navigate()
    window.addEventListener('hashchange', navigate)
    window.addEventListener('popstate', revisitShelf)
    return () => {
      window.removeEventListener('hashchange', navigate)
      window.removeEventListener('popstate', revisitShelf)
    }
  }, [])

  if (!route) return <ProjectArchive />
  if (route.view === 'library') {
    return (
      <Suspense fallback={<p className="ps-loading" role="status">正在载入参考库…</p>}>
        <ReferenceLibrary hash={route.hash} visit={visit} />
      </Suspense>
    )
  }
  if (route.project === vela) {
    const preview = route.view === 'preview'
    return (
      <div className={preview ? 'ps-site ps-vela-preview' : undefined}>
        {preview && <PreviewDock links={vela.links} />}
        <Suspense fallback={<p className="ps-loading" role="status">正在载入 VELA GT…</p>}>
          <VelaProject view={route.view} draft={velaDraft} {...(route.focus ? { focus: route.focus } : {})} />
        </Suspense>
      </div>
    )
  }
  if (route.project !== atlas) return <FormaProject view={route.view} draft={formaDraft} />

  // Keep the project mounted across all three views, including a return from fullscreen.
  const preview = route.view === 'preview'
  return (
    <div className={preview ? 'ps-site ps-atlas-preview' : undefined}>
      {preview && <PreviewDock links={atlas.links} />}
      <Suspense fallback={<p className="ps-loading" role="status">正在载入 ATLAS…</p>}>
        <AtlasProject view={route.view} draft={atlasDraft} />
      </Suspense>
    </div>
  )
}
