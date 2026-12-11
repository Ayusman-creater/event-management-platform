import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import AuthShell from '@/components/auth/AuthShell'
import FormField, { inputClassName } from '@/components/auth/FormField'
import { useAuth } from '@/context/AuthContext'

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address').transform((value) => value.toLowerCase()),
  password: z.string().min(1, 'Enter your password'),
})

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(loginSchema) })

  async function onSubmit(values) {
    try {
      await login(values)
      navigate('/dashboard', { replace: true })
    } catch (error) {
      setError('root.server', {
        type: 'server',
        message: error.response?.data?.message || 'Could not sign in. Check your connection and try again.',
      })
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      description="Sign in with your organization account to continue."
      footer={<>New to Eventspace? <Link className="font-semibold text-indigo-600 hover:text-indigo-700" to="/register">Create an account</Link></>}
    >
      <form className="space-y-5" onSubmit={handleSubmit(onSubmit)} noValidate>
        <FormField id="email" label="Work email" error={errors.email?.message}>
          <input id="email" type="email" autoComplete="email" placeholder="you@organization.com" className={inputClassName} {...register('email')} aria-invalid={Boolean(errors.email)} />
        </FormField>
        <FormField id="password" label="Password" error={errors.password?.message}>
          <input id="password" type="password" autoComplete="current-password" placeholder="Your password" className={inputClassName} {...register('password')} aria-invalid={Boolean(errors.password)} />
        </FormField>

        {errors.root?.server?.message && <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">{errors.root.server.message}</p>}

        <button type="submit" disabled={isSubmitting} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-200 disabled:cursor-not-allowed disabled:opacity-60">
          {isSubmitting ? 'Signing in…' : 'Sign in'}
          {!isSubmitting && <ArrowRight size={16} />}
        </button>
      </form>
    </AuthShell>
  )
}
