import { z } from 'zod'

const email = z.string().trim().email('Enter a valid email address').max(254).transform((value) => value.toLowerCase())
const password = z.string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be no more than 72 characters')
  .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'Password must be no more than 72 bytes')

const logo = z.union([
  z.literal(''),
  z.url({ protocol: /^https?$/ }).max(2048),
]).optional().default('')

export const registerSchema = z.object({
  organizationName: z.string().trim().min(2, 'Organization name must be at least 2 characters').max(120),
  email,
  phone: z.string().trim().min(5, 'Enter a valid phone number').max(30),
  password,
  logo,
  description: z.string().trim().max(1000).optional().default(''),
}).strict()

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required'),
}).strict()
