import { z } from 'zod'

export const ticketInputSchema = z.object({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().max(1000).default(''),
  price: z.number().finite().min(0),
  capacity: z.number().int().min(1).max(1000000),
  salesStartDate: z.coerce.date(),
  salesEndDate: z.coerce.date(),
  active: z.boolean().default(true),
}).strict().refine((ticket) => ticket.salesEndDate > ticket.salesStartDate, { path: ['salesEndDate'], message: 'Sales end date must be after sales start date' })
