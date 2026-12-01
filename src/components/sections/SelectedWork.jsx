import { useState } from 'react'
import Container from '../ui/Container'
import Button from '../ui/Button'
import ProjectCard from '../ui/ProjectCard'
import { useProjects } from '../../hooks/useProjects'
import { filters } from '../../data/projects'

// After the featured card, rows alternate 7/5 then 5/7.
const rowSpans = ['lg:col-span-7', 'lg:col-span-5', 'lg:col-span-5', 'lg:col-span-7']

const FILTERED_SIZES = '(min-width: 1440px) 650px, (min-width: 768px) 50vw, 100vw'

export default function SelectedWork() {
  const { status, projects, retry } = useProjects()
  const [active, setActive] = useState('all')
  const showAll = active === 'all'
  const visible = showAll ? projects : projects.filter((p) => p.filter === active)

  // An even count would leave one card alone in the last row, so it becomes full width.
  const lastIsFeatured = showAll && visible.length > 2 && visible.length % 2 === 0

  return (
    <section id="work" aria-labelledby="work-heading" className="py-24 lg:py-40">
      <Container>
        <div className="flex flex-col gap-8 border-b border-line pb-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-[10px] uppercase tracking-[0.18em] text-label">My Work</p>
            <h2 id="work-heading" className="mt-2 font-serif text-5xl tracking-[-0.02em] lg:text-6xl">
              Selected Work
            </h2>
          </div>

          <div role="group" aria-label="Filter projects" className="flex flex-wrap gap-2">
            {filters.map(({ id, label }) => {
              const isActive = active === id
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setActive(id)}
                  className={`border px-3 py-2 text-[11px] tracking-wide transition-colors duration-200 ${
                    isActive
                      ? 'border-accent bg-accent/75 text-foreground'
                      : 'border-line text-muted hover:border-foreground/30 hover:text-foreground'
                  }`}
                >
                  {label}
                </button>
              )
            })}
          </div>
        </div>

        {status === 'loading' && (
          <p role="status" className="mt-10 min-h-[24rem] text-muted">
            Loading projects&hellip;
          </p>
        )}

        {status === 'error' && (
          <div role="alert" className="mt-10 border border-line bg-surface/40 p-8">
            <p className="max-w-md leading-relaxed text-muted">
              The projects couldn&rsquo;t be loaded right now. The server may be waking up, so give it
              a minute and try again.
            </p>
            <Button onClick={retry} className="mt-6">
              Try again
            </Button>
          </div>
        )}

        {status === 'ready' && visible.length === 0 && (
          <p className="mt-10 text-muted">No projects here yet.</p>
        )}

        {status === 'ready' && visible.length > 0 && (
          <div
            aria-live="polite"
            className={
              showAll
                ? 'mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8'
                : 'mt-10 grid gap-6 md:grid-cols-2 lg:gap-8'
            }
          >
            {visible.map((project, index) => {
              const isFeatured =
                showAll && (index === 0 || (lastIsFeatured && index === visible.length - 1))
              return (
                <ProjectCard
                  key={project.slug}
                  project={project}
                  variant={isFeatured ? 'featured' : 'standard'}
                  sizes={showAll ? undefined : FILTERED_SIZES}
                  className={showAll ? (isFeatured ? 'lg:col-span-12' : rowSpans[(index - 1) % 4]) : ''}
                />
              )
            })}
          </div>
        )}
      </Container>
    </section>
  )
}

