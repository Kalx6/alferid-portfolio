import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import Container from '../components/ui/Container'
import Button from '../components/ui/Button'
import ProjectPager from '../components/ui/ProjectPager'
import NotFound from './NotFound'
import { usePageTitle } from '../hooks/usePageTitle'
import { useProjects } from '../hooks/useProjects'
import { imageProps } from '../lib/images'

const COVER_SIZES = '(min-width: 1440px) 1328px, 100vw'
const GALLERY_SIZES = '(min-width: 1440px) 652px, (min-width: 768px) 50vw, 100vw'

function Artwork({ image, sizes, eager = false }) {
  return (
    <figure className={image.tone === 'light' ? 'bg-white' : 'bg-surface-raised'}>
      <img
        {...imageProps(image.src, sizes)}
        alt={image.alt}
        loading={eager ? 'eager' : 'lazy'}
        fetchPriority={eager ? 'high' : undefined}
        decoding="async"
        style={{ aspectRatio: image.ratio }}
        className="mx-auto max-h-[85vh] w-full object-contain"
      />
    </figure>
  )
}

export default function ProjectDetail() {
  const { slug } = useParams()
  const { status, projects, retry } = useProjects()
  const index = projects.findIndex((p) => p.slug === slug)
  const project = projects[index]

  const title = project
    ? `${project.title} \u2014 Alferid Meded`
    : status === 'ready'
      ? 'Project not found \u2014 Alferid Meded'
      : 'Alferid Meded'
  usePageTitle(title, project?.shortDescription)

  if (status === 'loading') {
    return (
      <main className="grid min-h-[60vh] place-items-center">
        <p role="status" className="text-muted">
          Loading project&hellip;
        </p>
      </main>
    )
  }

  if (status === 'error') {
    return (
      <main className="py-24">
        <Container>
          <div role="alert" className="border border-line bg-surface/40 p-8">
            <p className="max-w-md leading-relaxed text-muted">
              This project couldn&rsquo;t be loaded right now. The server may be waking up, so give it
              a minute and try again.
            </p>
            <div className="mt-6 flex flex-wrap gap-4">
              <Button onClick={retry}>Try again</Button>
              <Button to="/#work" variant="link">
                Back to work
              </Button>
            </div>
          </div>
        </Container>
      </main>
    )
  }

  if (!project) return <NotFound />

  const { cover, gallery = [], deliverables = [] } = project
  const facts = [
    ['Year', project.year],
    ['Client', project.client],
    ['Role', project.role],
  ].filter(([, value]) => value)

  const previous = projects[(index - 1 + projects.length) % projects.length]
  const next = projects[(index + 1) % projects.length]

  return (
    <main className="pt-16 lg:pt-24">
      <Container>
        <Link
          to="/#work"
          className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-muted transition-colors hover:text-foreground"
        >
          <ArrowLeft size={14} aria-hidden="true" /> Back to work
        </Link>

        <header className="mt-10">
          <p className="text-[11px] uppercase tracking-[0.14em] text-muted">Project {project.id}</p>
          <h1 className="mt-3 font-serif text-5xl leading-[1.02] tracking-[-0.02em] lg:text-7xl">
            {project.title}
          </h1>
          <p className="mt-5 text-[11px] font-medium uppercase tracking-[0.14em] text-label">
            {project.category}
          </p>
        </header>

        <div className="mt-12">
          <Artwork image={cover} sizes={COVER_SIZES} eager />
        </div>

        <div className="mt-16 grid gap-12 lg:grid-cols-12 lg:gap-10">
          <section aria-labelledby="about-project" className="lg:col-span-7">
            <h2
              id="about-project"
              className="text-[10px] font-normal uppercase tracking-[0.18em] text-label"
            >
              About this project
            </h2>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-foreground/90">
              {project.description}
            </p>
          </section>

          <aside className="space-y-10 lg:col-span-4 lg:col-start-9">
            {deliverables.length > 0 && (
              <section aria-labelledby="deliverables">
                <h2
                  id="deliverables"
                  className="text-[10px] font-normal uppercase tracking-[0.18em] text-label"
                >
                  Key Deliverables
                </h2>
                <ul className="mt-5 space-y-3 text-sm text-foreground/90">
                  {deliverables.map((item) => (
                    <li key={item} className="flex items-center gap-3">
                      <span aria-hidden="true" className="size-1.5 shrink-0 bg-label" />
                      {item}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {facts.length > 0 && (
              <dl className="space-y-4 border-t border-line pt-8">
                {facts.map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-[10px] uppercase tracking-[0.14em] text-muted">{label}</dt>
                    <dd className="mt-1 text-sm">{value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </aside>
        </div>

        {gallery.length > 0 && (
          <section aria-label="More images" className="mt-20 grid gap-6 md:grid-cols-2">
            {gallery.map((image, index) => (
              <div key={image.src} className={gallery.length % 2 === 1 ? 'first:md:col-span-2' : ''}>
                <Artwork image={image} sizes={gallery.length % 2 === 1 && index === 0 ? COVER_SIZES : GALLERY_SIZES} />
              </div>
            ))}
          </section>
        )}

        <div className="mt-24 lg:mt-32">
          <ProjectPager previous={previous} next={next} />
        </div>

        <section aria-labelledby="cta-heading" className="py-20 text-center lg:py-28">
          <h2 id="cta-heading" className="font-serif text-4xl tracking-[-0.02em] lg:text-5xl">
            Like what you see?
          </h2>
          <p className="mx-auto mt-4 max-w-md text-muted">
            Tell me about your project and let&rsquo;s see how I can help.
          </p>
          <Button to="/#contact" variant="solid" className="mt-8">
            Start a project
          </Button>
        </section>
      </Container>
    </main>
  )
}

