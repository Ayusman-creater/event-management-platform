import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, ArrowRight, CalendarDays, Check, Eye, EyeOff, LayoutDashboard, LockKeyhole, Mail, UsersRound } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { useAuth } from '@/context/AuthContext'

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address').transform((value) => value.toLowerCase()),
  password: z.string().min(1, 'Enter your password'),
})

const chartBars = [34, 52, 43, 69, 56, 86, 72, 95, 66, 80, 57, 88]

function EventFlowWordmark({ light = false }) {
  return <Link to="/" aria-label="EventFlow home" className={`text-xl font-bold tracking-tight ${light ? 'text-white' : 'text-slate-950'}`}>Event<span className="text-violet-400">Flow</span></Link>
}

function WorkspaceIllustration() {
  return <div className="relative mx-auto w-full max-w-[520px]">
    <div aria-hidden="true" className="absolute -inset-8 rounded-[2rem] bg-violet-500/20 blur-3xl"/>
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#170e25]/95 shadow-[0_32px_90px_-28px_rgba(0,0,0,.65)] backdrop-blur">
      <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3"><div className="flex items-center gap-2.5"><span className="grid h-7 w-7 place-items-center rounded-lg bg-violet-600 text-white"><CalendarDays size={14}/></span><span className="text-[11px] font-semibold text-white">Workspace overview</span></div><span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-1 text-[8px] font-medium text-violet-100/60">THIS MONTH</span></div>
      <div className="grid grid-cols-2 gap-2.5 p-3.5 sm:p-4"><div className="rounded-xl border border-white/[0.07] bg-white/[0.035] p-3"><div className="flex items-center justify-between"><span className="text-[9px] text-violet-100/55">Registrations</span><UsersRound size={13} className="text-violet-300"/></div><p className="mt-2 text-xl font-semibold text-white">2,481</p><p className="mt-1 text-[8px] text-emerald-300">↑ 18.6% this month</p></div><div className="rounded-xl border border-white/[0.07] bg-white/[0.035] p-3"><div className="flex items-center justify-between"><span className="text-[9px] text-violet-100/55">Active events</span><LayoutDashboard size={13} className="text-violet-300"/></div><p className="mt-2 text-xl font-semibold text-white">12</p><p className="mt-1 text-[8px] text-violet-200/55">Across your workspace</p></div>
        <div className="col-span-2 rounded-xl border border-white/[0.07] bg-white/[0.035] p-3"><div className="flex items-center justify-between"><div><p className="text-[10px] font-semibold text-white">Registration activity</p><p className="mt-0.5 text-[8px] text-violet-100/45">Your events at a glance</p></div><span className="text-[8px] text-violet-200/50">Last 12 weeks</span></div><div className="mt-3 flex h-[88px] items-end gap-1.5 border-b border-l border-white/[0.08] px-2 pb-1" aria-label="Illustrative registration activity chart" role="img">{chartBars.map((height, index) => <span key={index} className={`flex-1 rounded-t-sm ${index === 7 ? 'bg-violet-400' : 'bg-violet-500/35'}`} style={{ height: `${height}%` }}/>)}</div><div className="mt-1.5 flex justify-between text-[7px] text-violet-100/35"><span>WEEK 01</span><span>WEEK 06</span><span>WEEK 12</span></div></div>
        <div className="col-span-2 rounded-xl border border-white/[0.07] bg-white/[0.035] p-3"><div className="flex items-center justify-between"><div><p className="text-[10px] font-semibold text-white">Design Forward Summit</p><p className="mt-0.5 text-[8px] text-violet-100/45">Registration capacity</p></div><span className="text-[9px] font-semibold text-violet-200">74%</span></div><div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full w-[74%] rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-400"/></div><div className="mt-2 flex items-center justify-between text-[8px] text-violet-100/45"><span>742 tickets sold</span><span className="inline-flex items-center gap-1 text-emerald-300"><Check size={10}/>On track</span></div></div>
      </div>
    </div>
    <div className="absolute -bottom-4 -left-4 hidden items-center gap-2 rounded-xl border border-white/10 bg-[#211533] px-3 py-2.5 shadow-xl sm:flex"><span className="grid h-7 w-7 place-items-center rounded-lg bg-emerald-400/10 text-emerald-300"><Check size={14}/></span><span className="text-[9px] font-medium text-violet-50/80">Everything in sync, all in one place</span></div>
  </div>
}

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(loginSchema) })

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

  return <main className="grid min-h-dvh overflow-x-hidden bg-[#faf9ff] lg:h-dvh lg:min-h-0 lg:grid-cols-[1.02fr_0.98fr] lg:overflow-hidden">
    <section className="relative hidden min-h-0 flex-col justify-between overflow-hidden bg-[radial-gradient(ellipse_at_45%_20%,#4c2381_0%,#26133f_54%,#160e26_100%)] px-8 py-6 text-white sm:px-10 lg:flex xl:px-14 xl:py-7">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_5%_90%,rgba(124,58,237,.17),transparent_42%)]"/>
      <div className="relative z-10"><EventFlowWordmark light/></div>
      <div className="relative z-10 mx-auto w-full max-w-[560px] py-5"><p className="text-[10px] font-semibold uppercase tracking-[.22em] text-violet-300">Your event workspace</p><h1 className="mt-3 max-w-lg text-4xl font-semibold leading-[1.12] tracking-[-.035em] xl:text-[2.8rem]">Welcome Back to EventFlow</h1><p className="mt-3 max-w-lg text-sm leading-6 text-violet-100/70">Your events, registrations and audience insights — all in one workspace.</p><div className="mt-6"><WorkspaceIllustration/></div></div>
      <p className="relative z-10 text-[10px] text-violet-100/45">A more thoughtful way to bring people together.</p>
    </section>

    <section className="flex min-h-dvh flex-col px-5 py-5 sm:px-8 lg:min-h-0 lg:px-10 lg:py-4 xl:px-14">
      <div className="flex items-center justify-between lg:justify-end"><div className="lg:hidden"><EventFlowWordmark/></div><Link to="/" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition hover:text-violet-700"><ArrowLeft size={14}/>Back to homepage</Link></div>
      <div className="flex flex-1 items-center justify-center py-7 lg:min-h-0 lg:py-3"><div className="w-full max-w-[410px]">
        <div className="mb-6"><span className="mb-4 grid h-11 w-11 place-items-center rounded-2xl border border-violet-100 bg-violet-50 text-violet-700 shadow-sm"><LockKeyhole size={20}/></span><p className="text-xs font-semibold uppercase tracking-[.14em] text-violet-700">Organization workspace</p><h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">Sign in to your account</h2><p className="mt-2 text-sm leading-6 text-slate-500">Continue managing your events with EventFlow.</p></div>
        <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
          <div><label htmlFor="email" className="mb-2 block text-sm font-medium text-slate-700">Email address</label><div className={`relative rounded-xl border bg-white shadow-sm transition focus-within:border-violet-400 focus-within:ring-4 focus-within:ring-violet-100 ${errors.email ? 'border-rose-300' : 'border-slate-200'}`}><Mail size={17} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"/><input id="email" type="email" autoComplete="email" placeholder="you@organization.com" className="w-full rounded-xl bg-transparent py-3 pl-10 pr-3.5 text-sm text-slate-900 outline-none placeholder:text-slate-400" aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'email-error' : undefined} {...register('email')}/></div>{errors.email?.message && <p id="email-error" className="mt-1.5 text-xs text-rose-600" role="alert">{errors.email.message}</p>}</div>
          <div><label htmlFor="password" className="mb-2 block text-sm font-medium text-slate-700">Password</label><div className={`relative rounded-xl border bg-white shadow-sm transition focus-within:border-violet-400 focus-within:ring-4 focus-within:ring-violet-100 ${errors.password ? 'border-rose-300' : 'border-slate-200'}`}><LockKeyhole size={17} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"/><input id="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Enter your password" className="w-full rounded-xl bg-transparent py-3 pl-10 pr-12 text-sm text-slate-900 outline-none placeholder:text-slate-400" aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? 'password-error' : undefined} {...register('password')}/><button type="button" onClick={()=>setShowPassword((visible)=>!visible)} aria-label={showPassword?'Hide password':'Show password'} aria-pressed={showPassword} className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-slate-400 transition hover:bg-violet-50 hover:text-violet-700">{showPassword?<EyeOff size={17}/>:<Eye size={17}/>}</button></div>{errors.password?.message && <p id="password-error" className="mt-1.5 text-xs text-rose-600" role="alert">{errors.password.message}</p>}</div>
          {errors.root?.server?.message && <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">{errors.root.server.message}</p>}
          <button type="submit" disabled={isSubmitting} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-700 px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-violet-200 transition hover:-translate-y-0.5 hover:bg-violet-800 focus:outline-none focus:ring-4 focus:ring-violet-200 disabled:cursor-not-allowed disabled:opacity-60">{isSubmitting?'Signing in…':'Sign In'}{!isSubmitting&&<ArrowRight size={16}/>}</button>
        </form>
        <p className="mt-5 text-center text-sm text-slate-500">New to EventFlow? <Link className="font-semibold text-violet-700 hover:text-violet-900" to="/register">Create Organization Account</Link></p>
      </div></div>
      <div className="flex justify-center pb-2 text-[10px] text-slate-400 lg:justify-end"><span>Secure access to your organization workspace</span></div>
    </section>
  </main>
}
