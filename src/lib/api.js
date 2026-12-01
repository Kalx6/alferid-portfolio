export class ApiError extends Error {
  constructor(status, body) {
    super(body?.error ?? `Request failed (${status})`)
    this.status = status
    this.body = body
  }
}

// Same-origin fetch to the API. The custom header is required by the server on every write.
export async function api(path, { method = 'GET', body } = {}) {
  const options = {
    method,
    credentials: 'same-origin',
    headers: { 'X-Requested-With': 'fetch' },
  }

  if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json'
    options.body = JSON.stringify(body)
  }

  const res = await fetch(`/api${path}`, options)
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new ApiError(res.status, data)
  return data
}
