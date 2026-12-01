// Turns a zod error into { "cover.alt": "message", ... }, keeping the first message per field.
export function fieldErrors(zodError) {
  const fields = {}
  for (const issue of zodError.issues) {
    const key = issue.path.join('.') || '_'
    if (!fields[key]) fields[key] = issue.message
  }
  return fields
}

export function parseId(value) {
  const id = Number(value)
  return Number.isInteger(id) && id > 0 ? id : null
}
