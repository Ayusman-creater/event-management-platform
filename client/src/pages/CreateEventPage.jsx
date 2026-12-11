import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, CalendarPlus, ImagePlus, UploadCloud } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import FormField, { inputClassName } from '@/components/auth/FormField'
import { useAuth } from '@/context/AuthContext'
import { createEvent } from '@/services/eventService'

const maxImageSize = 5 * 1024 * 1024
const acceptedImageTypes = ['image/jpeg', 'image/png', 'image/webp']

function isValidDate(value) {
  const date = new Date(`${value}T00:00:00.000Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

const eventFormSchema = z.object({
  name: z.string().trim().min(2, 'Enter at least 2 characters').max(160),
  description: z.string().trim().min(1, 'Add a short event description').max(5000),
  category: z.string().trim().min(2, 'Choose an event category').max(80),
  eventDate: z.string().refine(isValidDate, 'Choose a valid event date'),
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Enter a valid start time'),
  endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Enter a valid end time'),
  eventMode: z.enum(['online', 'offline']),
  venue: z.string().trim().max(250),
  organizerName: z.string().trim().min(2, 'Enter the organizer name').max(120),
  organizerEmail: z.string().trim().email('Enter a valid email').max(254).transform((value) => value.toLowerCase()),
  organizerPhone: z.string()
    .trim()
    .min(7, 'Enter a valid phone number')
    .max(30)
    .regex(/^\+?[0-9().\s-]+$/, 'Enter a valid phone number')
    .refine((value) => value.replace(/\D/g, '').length >= 7 && value.replace(/\D/g, '').length <= 15, 'Phone number must contain 7 to 15 digits'),
}).superRefine((event, context) => {
  if (event.endTime <= event.startTime) {
    context.addIssue({ code: 'custom', path: ['endTime'], message: 'End time must be later than start time' })
  }
  if (event.eventMode === 'offline' && !event.venue) {
    context.addIssue({ code: 'custom', path: ['venue'], message: 'Venue is required for offline events' })
  }
})

function FormSection({ number, title, description, children }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
      <div className="mb-6 flex items-start gap-4">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-indigo-50 text-sm font-semibold text-indigo-700">{number}</span>
        <div><h2 className="text-lg font-semibold text-slate-950">{title}</h2><p className="mt-1 text-sm text-slate-500">{description}</p></div>
      </div>
      {children}
    </section>
  )
}

function MediaUpload({ id, label, helper, file, preview, error, inputRef, onChange, onRemove }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">{label} <span className="text-xs font-normal text-slate-400">(optional)</span></label>
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4">
        {preview ? (
          <div className="flex items-center gap-4">
            <img src={preview} alt={`${label} preview`} className="h-20 w-28 rounded-lg border border-slate-200 bg-white object-cover" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-slate-800">{file.name}</p>
              <p className="mt-1 text-xs text-slate-500">{(file.size / (1024 * 1024)).toFixed(2)} MB</p>
              <button type="button" onClick={onRemove} className="mt-2 text-xs font-semibold text-rose-600 hover:underline">Remove image</button>
            </div>
          </div>
        ) : (
          <label htmlFor={id} className="flex cursor-pointer flex-col items-center py-4 text-center">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-indigo-600 shadow-sm"><UploadCloud size={19} /></span>
            <span className="mt-3 text-sm font-semibold text-slate-800">Choose an image</span>
            <span className="mt-1 text-xs text-slate-500">JPG, PNG, or WebP · up to 5 MB</span>
          </label>
        )}
        <input ref={inputRef} id={id} type="file" accept="image/jpeg,image/png,image/webp" className={preview ? 'mt-3 block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-white file:px-3 file:py-2 file:font-medium file:text-slate-700' : 'sr-only'} onChange={onChange} aria-invalid={Boolean(error)} />
      </div>
      {error ? <p className="mt-1.5 text-sm text-rose-600" role="alert">{error}</p> : <p className="mt-1.5 text-xs leading-5 text-slate-500">{helper}</p>}
    </div>
  )
}

function setServerErrors(error, setError, setFormError) {
  const response = error.response?.data
  response?.errors?.forEach(({ field, message }) => {
    if (field) setError(field, { type: 'server', message })
  })
  setFormError(response?.message || 'Event could not be saved. Please try again.')
}

export default function CreateEventPage() {
  const { organization } = useAuth()
  const navigate = useNavigate()
  const [bannerFile, setBannerFile] = useState(null)
  const [logoFile, setLogoFile] = useState(null)
  const [bannerPreview, setBannerPreview] = useState('')
  const [logoPreview, setLogoPreview] = useState('')
  const [bannerError, setBannerError] = useState('')
  const [logoError, setLogoError] = useState('')
  const [formError, setFormError] = useState('')
  const [success, setSuccess] = useState('')
  const [uploadProgress, setUploadProgress] = useState(null)
  const bannerInputRef = useRef(null)
  const logoInputRef = useRef(null)

  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(eventFormSchema),
    defaultValues: {
      name: '',
      description: '',
      category: '',
      eventDate: '',
      startTime: '',
      endTime: '',
      eventMode: 'offline',
      venue: '',
      organizerName: organization.organizationName,
      organizerEmail: organization.email,
      organizerPhone: organization.phone,
    },
  })

  const eventMode = watch('eventMode')

  useEffect(() => {
    if (!bannerFile) {
      setBannerPreview('')
      return undefined
    }
    const url = URL.createObjectURL(bannerFile)
    setBannerPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [bannerFile])

  useEffect(() => {
    if (!logoFile) {
      setLogoPreview('')
      return undefined
    }
    const url = URL.createObjectURL(logoFile)
    setLogoPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [logoFile])

  function selectImage(field, event) {
    const file = event.target.files?.[0]
    const setFile = field === 'banner' ? setBannerFile : setLogoFile
    const setMediaError = field === 'banner' ? setBannerError : setLogoError
    setMediaError('')

    if (!file) return
    if (!acceptedImageTypes.includes(file.type)) {
      setFile(null)
      setMediaError('Choose a JPG, PNG, or WebP image.')
      event.target.value = ''
      return
    }
    if (file.size > maxImageSize) {
      setFile(null)
      setMediaError('Image must be 5 MB or smaller.')
      event.target.value = ''
      return
    }
    setFile(file)
  }

  function removeImage(field) {
    if (field === 'banner') {
      setBannerFile(null)
      setBannerError('')
      if (bannerInputRef.current) bannerInputRef.current.value = ''
    } else {
      setLogoFile(null)
      setLogoError('')
      if (logoInputRef.current) logoInputRef.current.value = ''
    }
  }

  async function onSubmit(values) {
    setFormError('')
    setSuccess('')
    setUploadProgress(0)

    const formData = new FormData()
    Object.entries(values).forEach(([field, value]) => formData.append(field, value))
    if (bannerFile) formData.append('banner', bannerFile)
    if (logoFile) formData.append('logo', logoFile)

    try {
      const event = await createEvent(formData, (progress) => {
        if (progress.total) setUploadProgress(Math.round((progress.loaded / progress.total) * 100))
      })
      const message = `${event.name} was created as a draft.`
      setSuccess(message)
      window.setTimeout(() => navigate('/dashboard', { replace: true, state: { notice: message } }), 700)
    } catch (error) {
      setUploadProgress(null)
      setServerErrors(error, setError, setFormError)
    }
  }

  const field = (name) => ({
    id: name,
    ...register(name),
    className: inputClassName,
    'aria-invalid': Boolean(errors[name]),
  })

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4 sm:px-8">
          <Link to="/dashboard" className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-600 text-white"><CalendarPlus size={19} /></span>
            <span><span className="block text-xs font-medium uppercase tracking-wider text-slate-500">Eventspace</span><span className="block font-semibold text-slate-900">Create event</span></span>
          </Link>
          <Link to="/dashboard" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"><ArrowLeft size={16} /> Cancel</Link>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-5 py-8 sm:px-8 sm:py-10">
        <div className="mb-7">
          <p className="text-sm font-semibold text-indigo-600">New event</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">Tell people what you’re planning</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Add the event details, schedule, and organizer contact. New events start as drafts.</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
          <FormSection number="01" title="Basic information" description="Give your event a clear name and description.">
            <div className="space-y-5">
              <FormField id="name" label="Event name" error={errors.name?.message} required>
                <input {...field('name')} placeholder="Annual Product Summit" />
              </FormField>
              <FormField id="description" label="Description" error={errors.description?.message} required>
                <textarea {...field('description')} rows="4" placeholder="What will participants experience at this event?" className={`${inputClassName} resize-y`} />
              </FormField>
              <FormField id="category" label="Category" error={errors.category?.message} required>
                <select {...field('category')}>
                  <option value="">Choose a category</option>
                  <option value="Conference">Conference</option>
                  <option value="Workshop">Workshop</option>
                  <option value="Networking">Networking</option>
                  <option value="Seminar">Seminar</option>
                  <option value="Webinar">Webinar</option>
                  <option value="Concert">Concert</option>
                  <option value="Fundraiser">Fundraiser</option>
                  <option value="Other">Other</option>
                </select>
              </FormField>
            </div>
          </FormSection>

          <FormSection number="02" title="Date and time" description="Set the event date and its local start and end times.">
            <div className="grid gap-5 md:grid-cols-3">
              <FormField id="eventDate" label="Event date" error={errors.eventDate?.message} required>
                <input {...field('eventDate')} type="date" />
              </FormField>
              <FormField id="startTime" label="Start time" error={errors.startTime?.message} required>
                <input {...field('startTime')} type="time" />
              </FormField>
              <FormField id="endTime" label="End time" error={errors.endTime?.message} required>
                <input {...field('endTime')} type="time" />
              </FormField>
            </div>
          </FormSection>

          <FormSection number="03" title="Location" description="Choose whether people will join online or in person.">
            <div className="grid gap-5 md:grid-cols-2">
              <FormField id="eventMode" label="Event mode" error={errors.eventMode?.message} required>
                <select {...field('eventMode')}>
                  <option value="offline">Offline</option>
                  <option value="online">Online</option>
                </select>
              </FormField>
              <FormField id="venue" label={eventMode === 'offline' ? 'Venue or address' : 'Meeting link or location'} error={errors.venue?.message} required={eventMode === 'offline'} help={eventMode === 'online' ? 'Optional for online events.' : undefined}>
                <input {...field('venue')} placeholder={eventMode === 'offline' ? 'Venue name or street address' : 'Online meeting link (optional)'} />
              </FormField>
            </div>
          </FormSection>

          <FormSection number="04" title="Organizer information" description="Provide a contact for event questions.">
            <div className="grid gap-5 md:grid-cols-2">
              <FormField id="organizerName" label="Organizer name" error={errors.organizerName?.message} required>
                <input {...field('organizerName')} autoComplete="name" />
              </FormField>
              <FormField id="organizerPhone" label="Organizer phone" error={errors.organizerPhone?.message} required>
                <input {...field('organizerPhone')} type="tel" autoComplete="tel" />
              </FormField>
              <div className="md:col-span-2">
                <FormField id="organizerEmail" label="Organizer email" error={errors.organizerEmail?.message} required>
                  <input {...field('organizerEmail')} type="email" autoComplete="email" />
                </FormField>
              </div>
            </div>
          </FormSection>

          <FormSection number="05" title="Event media" description="Add optional images to help identify and promote the event.">
            <div className="grid gap-5 md:grid-cols-2">
              <MediaUpload id="banner" label="Event banner" helper="Wide images work best for banners." file={bannerFile} preview={bannerPreview} error={bannerError} inputRef={bannerInputRef} onChange={(event) => selectImage('banner', event)} onRemove={() => removeImage('banner')} />
              <MediaUpload id="logo" label="Event logo" helper="A square image works best for a logo." file={logoFile} preview={logoPreview} error={logoError} inputRef={logoInputRef} onChange={(event) => selectImage('logo', event)} onRemove={() => removeImage('logo')} />
            </div>
          </FormSection>

          {formError && <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">{formError}</p>}
          {success && <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status">{success} Redirecting to your dashboard…</p>}
          {isSubmitting && uploadProgress !== null && <p className="text-sm text-slate-600" role="status">Uploading and saving event… {uploadProgress}%</p>}

          <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:justify-end">
            <Link to="/dashboard" aria-disabled={isSubmitting} className={`inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 ${isSubmitting ? 'pointer-events-none opacity-60' : ''}`}>Cancel</Link>
            <button type="submit" disabled={isSubmitting || Boolean(success)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-200 disabled:cursor-not-allowed disabled:opacity-60">
              <ImagePlus size={17} /> {isSubmitting ? 'Saving event…' : 'Create event draft'}
            </button>
          </div>
        </form>
      </div>
    </main>
  )
}
