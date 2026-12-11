import { z } from 'zod'

const sectionTypes = ['about', 'highlights', 'schedule', 'speakers', 'sponsors', 'venue', 'faqs', 'contact']
const fontFamilies = ['Inter', 'Arial', 'Georgia', 'Trebuchet MS']

const itemSchema = z.object({
  title: z.string().trim().max(160),
  detail: z.string().trim().max(1200),
}).strict()

const sectionSchema = z.object({
  id: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  type: z.enum(sectionTypes),
  heading: z.string().trim().min(1).max(120),
  enabled: z.boolean(),
  order: z.number().int().min(0).max(19),
  content: z.object({
    text: z.string().trim().max(5000),
    items: z.array(itemSchema).max(20),
  }).strict(),
}).strict()

function isHttpUrl(value) {
  if (!value) return true
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol)
  } catch {
    return false
  }
}

export const landingPageConfigSchema = z.object({
  sections: z.array(sectionSchema).max(20),
  theme: z.object({
    primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    backgroundColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    fontFamily: z.enum(fontFamilies),
    bannerUrl: z.string().trim().max(2048).refine(isHttpUrl, 'Banner must use an HTTP or HTTPS URL'),
  }).strict(),
}).strict().superRefine((config, context) => {
  const ids = new Set()
  const orders = config.sections.map((section) => section.order).sort((left, right) => left - right)

  config.sections.forEach((section, index) => {
    if (ids.has(section.id)) {
      context.addIssue({ code: 'custom', path: ['sections', index, 'id'], message: 'Section IDs must be unique' })
    }
    ids.add(section.id)
  })

  orders.forEach((order, index) => {
    if (order !== index) {
      context.addIssue({ code: 'custom', path: ['sections'], message: 'Section order must be continuous starting at zero' })
    }
  })
})
