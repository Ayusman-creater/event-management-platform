import { z } from 'zod'

const fieldSchema = z.object({
  id: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  label: z.string().trim().min(1).max(120),
  type: z.enum(['text', 'email', 'phone', 'textarea', 'select', 'checkbox']),
  required: z.boolean(),
  options: z.array(z.string().trim().min(1).max(120)).max(30),
  order: z.number().int().min(0).max(29),
}).strict()

export const registrationFormSchema = z.object({ fields: z.array(fieldSchema).max(30) }).strict().superRefine(({ fields }, context) => {
  const ids = new Set()
  fields.forEach((field, index) => {
    if (ids.has(field.id)) context.addIssue({ code: 'custom', path: ['fields', index, 'id'], message: 'Field IDs must be unique' })
    ids.add(field.id)
    if (field.type === 'select' && field.options.length < 2) context.addIssue({ code: 'custom', path: ['fields', index, 'options'], message: 'Select fields need at least two options' })
    if (field.type !== 'select' && field.options.length) context.addIssue({ code: 'custom', path: ['fields', index, 'options'], message: 'Only select fields can have options' })
  })
  fields.map((field) => field.order).sort((a, b) => a - b).forEach((order, index) => {
    if (order !== index) context.addIssue({ code: 'custom', path: ['fields'], message: 'Field order must be continuous starting at zero' })
  })
})
