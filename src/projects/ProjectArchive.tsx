import { lazy, Suspense } from 'react'
import { ArrowUpRight } from 'lucide-react'
import StudioBrand from '../components/StudioBrand'
import ProductArtwork from '../components/ProductArtwork'
import { atlas, projects, vela } from './routes'
import './archive.css'

const AtlasCover = lazy(() => import('./AtlasCover'))

export function IndexHeader({ library = false }: { library?: boolean }) {
  return (
    <header className="ps-masthead">
      <StudioBrand />
      <nav className="ps-views" aria-label="浏览">
        <a href="#projects" aria-current={library ? undefined : 'page'}>项目档案</a>
        <a href="#references" aria-current={library ? 'page' : undefined}>参考库</a>
      </nav>
    </header>
  )
}

export default function ProjectArchive() {
  return (
    <div className="ps-archive">
      <IndexHeader />
      <main>
        <div className="ps-archive-heading">
          <h1>项目档案</h1>
          <span lang="en">Project Index</span>
        </div>
        <div className="ps-shelf">
          {projects.map(project => (
            <article className="ps-entry" data-featured={project === atlas} data-vela={project === vela || undefined}
              key={project.number} aria-labelledby={`project-${project.number}`}>
              <div className="ps-cover" inert aria-hidden="true">
                {project === vela ? (
                  <div className="ps-vela-cover">
                    <img src="/vela/front.webp" alt="" />
                    <div className="ps-vela-cover-copy">
                      <span>03 / ELECTRIC GRAND TOURER</span>
                      <strong>VELA <i>GT</i></strong>
                      <small>光线、比例与路面的相遇</small>
                    </div>
                  </div>
                ) : project === atlas ? (
                  <Suspense fallback={null}><AtlasCover /></Suspense>
                ) : (
                  <div className="ps-earbuds forma">
                    <ProductArtwork presetId="editorial" interactive={false} />
                  </div>
                )}
              </div>
              <div className="ps-caption">
                <div className="ps-caption-title">
                  <span className="ps-serial">{project.number}</span>
                  <h2 id={`project-${project.number}`} lang="en">{project.name}</h2>
                  <span className="ps-category">{project.category}</span>
                </div>
                <nav className="ps-actions" aria-label={project.name}>
                  <a className="ps-open" href={project.links.preview}>
                    成品预览 <ArrowUpRight size={19} aria-hidden="true" />
                  </a>
                  <a href={project.links.map}>爆炸图</a>
                  <a href={project.links.studio}>工作台</a>
                </nav>
              </div>
            </article>
          ))}
        </div>
      </main>
    </div>
  )
}
