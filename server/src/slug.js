import { randomBytes } from 'node:crypto'
import { prisma } from './db.js'

export function slugify(text) {
  const slug = text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '')

  // Titles with no Latin letters (for example Amharic) still get a working address.
  return slug || `project-${randomBytes(3).toString('hex')}`
}

export async function uniqueSlug(base) {
  let slug = base
  let counter = 2
  while (await prisma.project.findUnique({ where: { slug }, select: { id: true } })) {
    slug = `${base}-${counter++}`
  }
  return slug
}
