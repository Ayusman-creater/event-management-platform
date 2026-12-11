import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import AuthShell from '@/components/auth/AuthShell'
import FormField, { inputClassName } from '@/components/auth/FormField'
import { useAuth } from '@/context/AuthContext'

const registrationSchema = z.object({
  organizationName: z.string().trim().min(2, 'Enter at least 2 characters').max(120),
  email: z.string().trim().email('Enter a valid email address').transform((value) => value.toLowerCase()),
  phone: z.string().trim().min(5, 'Enter a valid phone number').max(30),
  password: z.string().min(8, 'Use at least 8 characters').max(72, 'Use no more than 72 characters'),
  logo: z.union([z.literal(''), z.url({ protocol: /^https?$/ }).max(2048)]).optional().default(''),
  description: z.string().trim().max(1000, 'Use no more than 1,000 characters').optional().default(''),
})

function showApiError(error, setError) {
  const response = error.response?.data
  response?.errors?.forEach(({ field, message }) => {
    if (field) setError(field, { type: 'server', message })
  })
  setError('root.server', {
    type: 'server',
    message: response?.errors?.length ? 'Please review the fields above.' : response?.message || 'Could not create your account. Please try again.',
  })
}

export default function RegisterPage() {
  const { register: createAccount } = useAuth()
  const navigate = useNavigate()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(registrationSchema), defaultValues: { logo: '', description: '' } })

  async function onSubmit(values) {
    try {
      await createAccount(values)
      navigate('/dashboard', { replace: true })
    } catch (error) {
      showApiError(error, setError)
    }
  }

  return (
    <AuthShell
      title="Create your organization"
      description="Set up your organization profile to get started."
      footer={<>Already registered? <Link className="font-semibold text-indigo-600 hover:text-indigo-700" to="/login">Sign in</Link></>}
    >
      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="organizationName" label="Organization name" error={errors.organizationName?.message}>
            <input id="organizationName" autoComplete="organization" placeholder="Northstar Events" className={inputClassName} {...register('organizationName')} aria-invalid={Boolean(errors.organizationName)} />
          </FormField>
          <FormField id="phone" label="Phone number" error={errors.phone?.message}>
            <input id="phone" type="tel" autoComplete="tel" placeholder="+1 555 010 0123" className={inputClassName} {...register('phone')} aria-invalid={Boolean(errors.phone)} />
          </FormField>
        </div>

        <FormField id="email" label="Work email" error={errors.email?.message}>
          <input id="email" type="email" autoComplete="email" placeholder="you@organization.com" className={inputClassName} {...register('email')} aria-invalid={Boolean(errors.email)} />
        </FormField>

        <FormField id="password" label="Password" error={errors.password?.message} help="Use at least 8 characters.">
          <input id="password" type="password" autoComplete="new-password" placeholder="Create a password" className={inputClassName} {...register('password')} aria-invalid={Boolean(errors.password)} />
        </FormField>

        <FormField id="logo" label="Logo URL (optional)" error={errors.logo?.message} help="Paste a publicly accessible image URL. Hosted uploads can be added after Cloudinary is configured.">
          <input id="logo" type="url" placeholder="https://example.com/logo.png" className={inputClassName} {...register('logo')} aria-invalid={Boolean(errors.logo)} />
        </FormField>

        <FormField id="description" label="Organization description (optional)" error={errors.description?.message}>
          <textarea id="description" rows="3" placeholder="Tell us a little about your organization" className={`${inputClassName} resize-y`} {...register('description')} aria-invalid={Boolean(errors.description)} />
        </FormField>

        {errors.root?.server?.message && <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">{errors.root.server.message}</p>}

        <button type="submit" disabled={isSubmitting} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-200 disabled:cursor-not-allowed disabled:opacity-60">
          {isSubmitting ? 'Creating account…' : 'Create account'}
          {!isSubmitting && <ArrowRight size={16} />}
        </button>
      </form>
    </AuthShell>
  )
}
