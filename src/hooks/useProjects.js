import { useCallback, useEffect, useState } from 'react'

let cache = null
let inflight = null

function load() {
  if (cache) return Promise.resolve(cache)
  if (!inflight) {
    inflight = fetch('/api/projects')
      .then((res) => {
        if (!res.ok) throw new Error(`Request failed (${res.status})`)
        return res.json()
      })
      .then((data) => {
        cache = data.projects
        return cache
      })
      .finally(() => {
        inflight = null
      })
  }
  return inflight
}

// Call after the admin changes projects, so the next view refetches.
export function clearProjectsCache() {
  cache = null
}

export function useProjects() {
  const [state, setState] = useState(() =>
    cache ? { status: 'ready', projects: cache } : { status: 'loading', projects: [] },
  )

  const fetchProjects = useCallback(() => {
    setState((current) => (current.status === 'ready' ? current : { status: 'loading', projects: [] }))
    load()
      .then((projects) => setState({ status: 'ready', projects }))
      .catch(() => setState({ status: 'error', projects: [] }))
  }, [])

  useEffect(() => {
    if (!cache) fetchProjects()
  }, [fetchProjects])

  return { ...state, retry: fetchProjects }
}
