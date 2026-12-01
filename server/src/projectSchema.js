import { z } from 'zod'
import { isAllowedImageSrc } from './images.js'

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

const optionalText = z
  .string()
  .trim()
  .max(100, 'Please keep this under 100 characters.')
  .transform((value) => value || null).nullish()

const image = z.object({
  src: z.string().trim().refine(isAllowedImageSrc, 'This image address is not allowed.'),
  alt: z.string().trim().min(1, 'Please describe the image.').max(200, 'Please keep this under 200 characters.'),
  ratio: z.string().regex(/^\d+(\.\d+)? \/ \d+(\.\d+)?$/, 'This image shape is not valid.'),
  tone: z.enum(['light', 'dark'], 'Choose light or dark.'),
  publicId: z.string().max(200).optional(),
})

const base = z.object({
  title: z.string().trim().min(1, 'Please enter a title.').max(120, 'Please keep the title under 120 characters.'),
  slug: z
    .string()
    .trim()
    .max(80, 'Please keep this under 80 characters.')
    .regex(slugPattern, 'Use lowercase letters, numbers, and dashes only.')
    .optional(),
  category: z.string().trim().min(1, 'Please enter a category.').max(100, 'Please keep this under 100 characters.'),
  filter: z.enum(['brand', 'social'], 'Choose a group.'),
  shortDescription: z
    .string()
    .trim()
    .min(1, 'Please enter a short description.')
    .max(300, 'Please keep this under 300 characters.'),
  description: z
    .string()
    .trim()
    .min(1, 'Please enter a description.')
    .max(5000, 'Please keep this under 5000 characters.'),
  deliverables: z
    .array(z.string().trim().min(1, 'Deliverables cannot be empty.').max(80, 'Please keep each one under 80 characters.'))
    .max(12, 'Please use 12 deliverables or fewer.'),
  cover: image,
  gallery: z.array(image).max(12, 'Please use 12 gallery images or fewer.'),
  year: optionalText,
  client: optionalText,
  role: optionalText,
})

// New projects start as drafts unless the owner says otherwise.
export const createSchema = base.extend({ published: z.boolean().default(false) })

// Any subset of fields can be updated.
export const updateSchema = base.extend({ published: z.boolean() }).partial()

