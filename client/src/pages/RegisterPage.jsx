import { useEffect, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight, CalendarDays, Check, Eye, EyeOff, Image, LoaderCircle, LockKeyhole, Mail, MapPin, Phone, UsersRound, Building2, AlignLeft } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { z } from 'zod'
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

function Field({ id, label, icon: Icon, error, help, children, className = '' }) {
  return <div className={className}>
    <label htmlFor={id} className="mb-1.5 block text-[13px] font-semibold text-[#25283a]">{label}</label>
    <div className={`relative rounded-[13px] border bg-white transition focus-within:border-[#8175f0] focus-within:ring-4 focus-within:ring-violet-100 ${error ? 'border-rose-300' : 'border-[#e6e8f0]'}`}>
      {Icon && <Icon aria-hidden="true" size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9298aa]"/>}
      {children}
    </div>
    {error ? <p id={`${id}-error`} className="mt-1.5 text-xs leading-4 text-[#dc4545]" role="alert">{error}</p> : help ? <p id={`${id}-help`} className="mt-1.5 text-[11px] leading-4 text-[#737b90]">{help}</p> : null}
  </div>
}

const inputClass = 'h-[50px] w-full rounded-[13px] bg-transparent px-3.5 text-sm text-[#171a2b] outline-none placeholder:text-[#a0a6b5]'

function RegistrationPreview() {
  return <div className="relative mx-auto w-full max-w-[470px]">
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#171125]/95 shadow-[0_28px_80px_-30px_rgba(0,0,0,.7)]">
      <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3"><div className="flex items-center gap-2.5"><span className="grid h-7 w-7 place-items-center rounded-lg bg-violet-600 text-white"><CalendarDays size={14}/></span><div><p className="text-[10px] font-semibold text-white">Event workspace</p><p className="text-[8px] text-violet-100/45">Overview</p></div></div><span className="rounded-full border border-white/10 px-2 py-1 text-[8px] text-violet-100/55">PREVIEW</span></div>
      <div className="grid grid-cols-2 gap-2.5 p-3.5"><div className="rounded-xl border border-white/[0.07] bg-white/[0.035] p-3"><p className="text-[9px] text-violet-100/50">Attendee activity</p><div className="mt-3 flex h-12 items-end gap-1">{[35,52,43,78,61,94,70,86].map((height,index)=><span key={index} className={`flex-1 rounded-t-sm ${index===5?'bg-violet-400':'bg-violet-500/35'}`} style={{height:`${height}%`}}/>)}</div></div><div className="rounded-xl border border-white/[0.07] bg-white/[0.035] p-3"><div className="flex items-center justify-between"><p className="text-[9px] text-violet-100/50">Upcoming</p><CalendarDays size={12} className="text-violet-300"/></div><p className="mt-2 text-[10px] font-semibold text-white">Your next event</p><p className="mt-1 text-[8px] text-violet-100/45">Schedule and venue details</p><div className="mt-2 h-1 rounded-full bg-violet-500/40"/></div>
        <div className="col-span-2 rounded-xl border border-white/[0.07] bg-white/[0.035] p-3"><div className="flex items-center justify-between"><div className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-lg bg-violet-400/10 text-violet-300"><UsersRound size={15}/></span><div><p className="text-[9px] font-semibold text-white">Attendee registrations</p><p className="mt-0.5 text-[8px] text-violet-100/45">Participant details stay together</p></div></div><span className="inline-flex items-center gap-1 text-[8px] text-emerald-300"><Check size={10}/>Organized</span></div><div className="mt-3 flex items-center gap-2 border-t border-white/[0.06] pt-2.5"><div className="flex -space-x-1.5"><span className="h-5 w-5 rounded-full border-2 border-[#21182f] bg-violet-300"/><span className="h-5 w-5 rounded-full border-2 border-[#21182f] bg-fuchsia-300"/><span className="h-5 w-5 rounded-full border-2 border-[#21182f] bg-sky-300"/></div><p className="text-[8px] text-violet-100/50">Registration, ticketing, and event details in one place</p></div></div>
      </div>
    </div>
  </div>
}

export default function RegisterPage() {
  const { register: createAccount } = useAuth()
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)
  const [logoPreviewError, setLogoPreviewError] = useState(false)
  const { register, handleSubmit, setError, watch, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(registrationSchema), defaultValues: { logo: '', description: '' } })
  const logoUrl = watch('logo')

  useEffect(() => setLogoPreviewError(false), [logoUrl])

  async function onSubmit(values) {
    try {
      await createAccount(values)
      navigate('/dashboard', { replace: true })
    } catch (error) {
      showApiError(error, setError)
    }
  }

  const previewableLogo = /^https?:\/\//i.test(logoUrl || '') && !logoPreviewError
  return <main className="min-h-screen overflow-x-hidden bg-[#f7f8fc] md:grid md:grid-cols-[.82fr_1.18fr] lg:h-dvh lg:min-h-0 lg:grid-cols-[42%_58%] lg:overflow-hidden">
    <aside className="relative hidden min-h-0 flex-col justify-between overflow-hidden bg-[radial-gradient(ellipse_at_25%_15%,#39216b_0%,#211638_48%,#12101f_100%)] px-8 py-8 text-white md:flex lg:h-dvh lg:px-9 lg:py-6 xl:px-14 xl:py-7">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[.08]" style={{backgroundImage:'linear-gradient(rgba(255,255,255,.18) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.18) 1px,transparent 1px)',backgroundSize:'42px 42px'}}/>
      <div className="relative z-10"><Link to="/" aria-label="Eventspace home" className="text-xl font-bold tracking-tight">Event<span className="text-violet-300">space</span></Link></div>
      <div className="relative z-10 mx-auto w-full max-w-[520px] py-4"><p className="text-[10px] font-bold uppercase tracking-[.2em] text-violet-300">Your organization workspace</p><h1 className="mt-3 max-w-lg text-3xl font-semibold leading-[1.12] tracking-[-.035em] lg:text-[2.2rem] xl:text-[2.45rem]">Bring every event together in one powerful workspace.</h1><p className="mt-3 max-w-lg text-sm leading-6 text-violet-100/70">Create your organization account and start building exceptional event experiences, managing registrations, and connecting with your audience.</p><div className="mt-5 hidden lg:block"><RegistrationPreview/></div><div className="mt-5 grid grid-cols-2 gap-2 lg:hidden"><div className="rounded-xl border border-white/10 bg-white/[0.04] p-3"><UsersRound size={15} className="text-violet-300"/><p className="mt-2 text-[10px] font-semibold">Registrations</p><p className="mt-1 text-[9px] text-violet-100/50">Keep attendee details in one view</p></div><div className="rounded-xl border border-white/10 bg-white/[0.04] p-3"><CalendarDays size={15} className="text-violet-300"/><p className="mt-2 text-[10px] font-semibold">Upcoming events</p><p className="mt-1 text-[9px] text-violet-100/50">See what’s next for your team</p></div></div></div>
      <p className="relative z-10 text-[10px] text-violet-100/45">Everything you need to manage your events in one place.</p>
    </aside>

    <section className="flex min-h-screen flex-col bg-[#fbfbfe] px-5 py-6 sm:px-8 md:px-8 lg:h-dvh lg:min-h-0 lg:overflow-y-auto lg:px-10 lg:py-4 xl:px-14">
      <header className="flex items-center justify-between gap-4"><Link to="/" aria-label="Eventspace home" className="text-lg font-bold tracking-tight text-[#171a2b] md:hidden">Event<span className="text-violet-600">space</span></Link><span className="hidden md:block"/><p className="text-xs text-[#737b90]">Already have an account? <Link to="/login" className="font-semibold text-[#5b4bdb] transition hover:text-[#4335b8]">Sign in</Link></p></header>
      <div className="mx-auto flex w-full max-w-[640px] flex-1 flex-col justify-center py-5 lg:py-2">
        <div className="mb-4"><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#5b4bdb]">Get started</p><h2 className="mt-1.5 text-3xl font-semibold tracking-tight text-[#171a2b] sm:text-[2rem]">Create your organization</h2><p className="mt-1.5 text-sm leading-5 text-[#737b90]">Set up your workspace and start managing your events.</p></div>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-3">
          <div className="grid gap-4 lg:grid-cols-2">
            <Field id="organizationName" label="Organization name" icon={Building2} error={errors.organizationName?.message}><input id="organizationName" autoComplete="organization" placeholder="Northstar Events" className={`${inputClass} pl-10`} aria-invalid={Boolean(errors.organizationName)} aria-describedby={errors.organizationName?'organizationName-error':undefined} {...register('organizationName')}/></Field>
            <Field id="phone" label="Phone number" icon={Phone} error={errors.phone?.message}><input id="phone" type="tel" autoComplete="tel" placeholder="+1 555 010 0123" className={`${inputClass} pl-10`} aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone?'phone-error':undefined} {...register('phone')}/></Field>
          </div>
          <Field id="email" label="Work email" icon={Mail} error={errors.email?.message}><input id="email" type="email" autoComplete="email" placeholder="you@organization.com" className={`${inputClass} pl-10`} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email?'email-error':undefined} {...register('email')}/></Field>
          <div className="grid gap-3 lg:grid-cols-2">
            <Field id="password" label="Password" icon={LockKeyhole} error={errors.password?.message} help="Use 8–72 characters."><input id="password" type={showPassword?'text':'password'} autoComplete="new-password" placeholder="Create a password" className={`${inputClass} pl-10 pr-12`} aria-invalid={Boolean(errors.password)} aria-describedby={errors.password?'password-error':'password-help'} {...register('password')}/><button type="button" onClick={()=>setShowPassword((visible)=>!visible)} aria-label={showPassword?'Hide password':'Show password'} aria-pressed={showPassword} className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-[#9298aa] transition hover:bg-violet-50 hover:text-[#5b4bdb]">{showPassword?<EyeOff size={17}/>:<Eye size={17}/>}</button></Field>
            <Field id="logo" label="Organization logo URL (optional)" icon={Image} error={errors.logo?.message} help="Add a public HTTPS image URL, or leave this blank."><input id="logo" type="url" placeholder="https://yourcompany.com/logo.png" className={`${inputClass} pl-10`} aria-invalid={Boolean(errors.logo)} aria-describedby={errors.logo?'logo-error':undefined} {...register('logo')}/></Field>
          </div>
          {previewableLogo && <div className="-mt-2 flex items-center gap-3 rounded-xl border border-[#e6e8f0] bg-white p-3"><img src={logoUrl} alt="Organization logo preview" onError={()=>setLogoPreviewError(true)} className="h-10 w-10 rounded-lg border border-[#e6e8f0] object-contain"/><span className="text-xs text-[#737b90]">Logo preview</span></div>}
          <Field id="description" label="Organization description (optional)" icon={AlignLeft} error={errors.description?.message}><textarea id="description" rows="2" maxLength={1000} placeholder="Tell us a little about your organization" className="w-full resize-y rounded-[13px] bg-transparent py-2.5 pl-10 pr-3.5 text-sm text-[#171a2b] outline-none placeholder:text-[#a0a6b5]" aria-invalid={Boolean(errors.description)} aria-describedby={errors.description?'description-error':undefined} {...register('description')}/></Field>
          {errors.root?.server?.message && <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-[#dc4545]" role="alert">{errors.root.server.message}</p>}
          <button type="submit" disabled={isSubmitting} className="inline-flex h-[52px] w-full items-center justify-center gap-2 rounded-[13px] bg-gradient-to-r from-[#5b4bdb] to-[#6d5de8] px-4 text-sm font-semibold text-white shadow-lg shadow-violet-200/70 transition hover:-translate-y-0.5 hover:from-[#4d3dc9] hover:to-[#5e4dd6] focus:outline-none focus:ring-4 focus:ring-violet-200 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-65">{isSubmitting?<><LoaderCircle size={17} className="animate-spin"/>Creating organization…</>:<>Create Organization<ArrowRight size={16}/></>}</button>
        </form>
        <p className="mt-5 text-center text-[11px] leading-5 text-[#8a90a2]">Your workspace is ready as soon as your organization account is created.</p>
      </div>
      <footer className="text-center text-[10px] text-[#9aa0af] lg:py-2">Event management, registration, and attendee insights in one place.</footer>
    </section>
  </main>
}
