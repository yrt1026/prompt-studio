import { lazy, Suspense } from 'react'
import { ArrowUpRight } from 'lucide-react'
import StudioBrand from '../components/StudioBrand'
import ProductArtwork from '../components/ProductArtwork'
import { atlas, projects, vela } from './routes'
import { works } from './muse/collection'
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

function MuseCover() {
  return (
    <article className="ps-entry muse-plate" aria-labelledby="project-04">
      <div className="muse-plate-print" aria-hidden="true">
        {works.slice(0, 3).map(work => <img key={work.id} src={work.src} alt="" />)}
      </div>
      <div className="muse-plate-type">
        <div className="muse-plate-no"><span>04</span> 私人美术馆</div>
        <h2 id="project-04"><span lang="en">MUSE</span>三幅成展</h2>
        <p>挑三幅喜欢的画，办一场自己的展。</p>
      </div>
      <nav aria-label="MUSE" className="muse-plate-links">
        <a href="#muse/walk">漫游 <ArrowUpRight size={18} aria-hidden="true" /></a>
        <a href="#muse/wall">画墙</a>
        <a href="#muse/pair">二选一</a>
      </nav>
    </article>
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
          <MuseCover />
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
