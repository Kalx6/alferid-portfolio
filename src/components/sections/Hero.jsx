import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import Container from '../ui/Container'
import Button from '../ui/Button'
import { site } from '../../data/site'
import { useProjects } from '../../hooks/useProjects'
import { imageProps } from '../../lib/images'

// Shows the project at the top of the admin list. Hidden if there is nothing live to show.
function FeaturedCard() {
  const { status, projects } = useProjects()
  const project = projects[0]

  if (status === 'loading') {
    return (
      <aside aria-hidden="true" className="lg:col-span-5">
        <div className="aspect-[4/5] w-full border border-line bg-surface" />
      </aside>
    )
  }

  if (!project) return null

  const { cover } = project

  return (
    <aside className="lg:col-span-5">
      <Link
        to={`/work/${project.slug}`}
        className="group block border border-line bg-surface p-2 transition-colors duration-200 hover:border-highlight/40"
      >
        <div className={cover.tone === 'light' ? 'bg-white' : 'bg-surface-raised'}>
          <img
            {...imageProps(cover.src, '(min-width: 1440px) 560px, (min-width: 1024px) 40vw, 100vw')}
            alt={cover.alt}
            fetchPriority="high"
            decoding="async"
            style={{ aspectRatio: cover.ratio }}
            className="max-h-[40rem] w-full object-contain"
          />
        </div>
        <div className="flex items-center justify-between gap-4 px-3 py-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.18em] text-foreground">
              Featured project // {project.title}
            </p>
            <p className="mt-1 text-[10px] uppercase tracking-[0.14em] text-muted">
              {project.category}
            </p>
          </div>
          <span className="grid size-8 shrink-0 place-items-center border border-line text-muted transition-colors group-hover:text-foreground">
            <ArrowUpRight size={14} aria-hidden="true" />
          </span>
        </div>
      </Link>
    </aside>
  )
}

export default function Hero() {
  const { hero } = site

  return (
    <section
      id="hero"
      aria-labelledby="hero-heading"
      className="pb-16 pt-12 md:pt-16 lg:pb-32 lg:pt-20"
    >
      <Container className="grid items-start gap-14 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-7">
          <p className="inline-flex items-center gap-2.5 border border-line bg-surface px-3 py-1.5 text-[10px] uppercase tracking-[0.18em] text-muted">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
            {hero.availability}
          </p>

          <h1 id="hero-heading" className="mt-6">
            <span className="block font-serif text-[3rem] italic leading-[0.95] tracking-[-0.03em] text-highlight sm:text-7xl xl:text-[6.5rem]">
              {site.name}
            </span>
            <span className="sr-only"> &mdash; </span>
            <span aria-hidden="true" className="mt-6 block h-px w-16 bg-accent" />
            <span className="mt-6 block max-w-2xl font-serif text-2xl font-light leading-snug tracking-[-0.01em] text-foreground/85 sm:text-3xl xl:text-[2.5rem]">
              {hero.headline}
            </span>
          </h1>

          <div className="mt-12 grid max-w-2xl gap-8 sm:grid-cols-[11rem_1fr]">
            <div>
              <p className="text-[10px] uppercase tracking-[0.18em] text-label">
                Core Disciplines
              </p>
              <ul className="mt-3 space-y-1 text-sm text-muted">
                {hero.disciplines.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-muted">{hero.intro}</p>
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-5">
            <Button to="/#work" variant="solid">
              Explore Selected Work
            </Button>
            <Button to="/#contact" variant="link">
              Initiate Dialogue <ArrowRight size={14} aria-hidden="true" />
            </Button>
          </div>
        </div>

        <FeaturedCard />
      </Container>
    </section>
  )
}
