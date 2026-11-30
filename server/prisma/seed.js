import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
import { projects } from './seedData.js'

const prisma = new PrismaClient()

async function main() {
  if ((await prisma.project.count()) > 0) {
    console.log('Projects already exist, skipping seed.')
    return
  }

  for (const [index, p] of projects.entries()) {
    await prisma.project.create({
      data: {
        slug: p.slug,
        title: p.title,
        category: p.category,
        filter: p.filter,
        shortDescription: p.shortDescription,
        description: p.description,
        deliverables: p.deliverables ?? [],
        cover: p.cover,
        gallery: p.gallery ?? [],
        year: p.year ?? null,
        client: p.client ?? null,
        role: p.role ?? null,
        sortOrder: index,
      },
    })
  }

  console.log(`Seeded ${projects.length} projects.`)
}

main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
