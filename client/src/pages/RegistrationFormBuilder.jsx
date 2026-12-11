import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { getEvent } from '@/services/eventService'
import { getRegistrationForm, saveRegistrationForm } from '@/services/registrationFormService'

const types = ['text', 'email', 'phone', 'textarea', 'select', 'checkbox']
const inputClass = 'mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm'
const newId = () => globalThis.crypto?.randomUUID?.() || `field-${Date.now()}-${Math.random().toString(36).slice(2)}`

export default function RegistrationFormBuilder() {
  const { id } = useParams()
  const { clearSession } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [event, setEvent] = useState(null)
  const [fields, setFields] = useState([])
  const [saved, setSaved] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const snapshot = useMemo(() => JSON.stringify({ fields }), [fields])

  useEffect(() => {
    let active = true
    Promise.all([getEvent(id), getRegistrationForm(id)]).then(([loadedEvent, form]) => {
      if (!active) return
      const normalized = (form?.fields || []).map((field, index) => ({ options: [], required: false, ...field, order: index }))
      setEvent(loadedEvent); setFields(normalized); setSaved(JSON.stringify({ fields: normalized }))
    }).catch((error) => {
      if (error.response?.status === 401) { clearSession(); navigate('/login', { replace: true, state: { from: location } }); return }
      setMessage(error.response?.status === 404 ? 'Event not found or access denied.' : (error.response?.data?.message || 'Could not load form.'))
    }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [id, clearSession, navigate, location])

  function update(index, change) { setFields((current) => current.map((field, i) => i === index ? { ...field, ...change } : field)) }
  function addField() { setFields((current) => [...current, { id: newId(), label: 'New field', type: 'text', required: false, options: [], order: current.length }]) }
  function removeField(index) { setFields((current) => current.filter((_, i) => i !== index).map((field, order) => ({ ...field, order }))) }
  async function save() {
    setSaving(true); setMessage('')
    try {
      const result = await saveRegistrationForm(id, { fields })
      const normalized = result.fields.map((field, order) => ({ options: [], required: false, ...field, order }))
      setFields(normalized); setSaved(JSON.stringify({ fields: normalized })); setMessage('Registration form saved.')
    } catch (error) {
      if (error.response?.status === 401) { clearSession(); navigate('/login', { replace: true, state: { from: location } }); return }
      setMessage(error.response?.status === 404 ? 'Event not found or access denied.' : (error.response?.data?.errors?.[0]?.message || error.response?.data?.message || 'Could not save form.'))
    } finally { setSaving(false) }
  }

  if (loading) return <main className="p-10 text-center">Loading registration form…</main>
  if (!event) return <main className="mx-auto max-w-xl p-10 text-center"><p role="alert" className="text-rose-700">{message}</p><Link className="text-indigo-700 underline" to="/dashboard/events">Back to events</Link></main>
  return <main className="min-h-screen bg-slate-50">
    <header className="flex flex-wrap items-center justify-between gap-3 border-b bg-white px-5 py-4"><div><Link to="/dashboard/events" className="text-sm text-indigo-700">← Events</Link><h1 className="mt-1 text-xl font-semibold">Registration form · {event.name}</h1></div><div className="flex items-center gap-3"><span className="text-xs text-slate-500">{snapshot === saved ? 'Saved' : 'Unsaved changes'}</span>{event.status === 'published' && <Link to={`/events/${encodeURIComponent(event.slug)}/register`} target="_blank" className="rounded-lg border px-4 py-2 text-sm font-semibold text-indigo-700">Attendee form</Link>}<button disabled={saving || snapshot === saved} onClick={save} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{saving ? 'Saving…' : 'Save form'}</button></div></header>
    <div className="mx-auto grid max-w-6xl gap-5 p-5 lg:grid-cols-2">
      <section className="space-y-4"><div className="flex items-center justify-between"><div><h2 className="font-semibold">Form fields</h2><p className="text-sm text-slate-500">Add and configure attendee information.</p></div><button onClick={addField} disabled={fields.length >= 30} className="rounded-lg border bg-white px-3 py-2 text-sm font-medium disabled:opacity-50">+ Add field</button></div>
        {fields.length === 0 && <p className="rounded-xl border border-dashed bg-white p-6 text-sm text-slate-500">No fields yet. Add your first registration field.</p>}
        {fields.map((field, index) => <article key={field.id} className="rounded-xl border bg-white p-4"><div className="flex items-center justify-between"><h3 className="font-medium">Field {index + 1}</h3><button onClick={() => removeField(index)} className="text-sm text-rose-700">Remove</button></div><label className="mt-3 block text-sm">Label<input className={inputClass} maxLength={120} value={field.label} onChange={(e) => update(index, { label: e.target.value })} /></label><label className="mt-3 block text-sm">Type<select className={inputClass} value={field.type} onChange={(e) => update(index, { type: e.target.value, options: e.target.value === 'select' ? ['Option 1', 'Option 2'] : [] })}>{types.map((type) => <option key={type} value={type}>{type}</option>)}</select></label>{field.type === 'select' && <label className="mt-3 block text-sm">Options (one per line)<textarea className={inputClass} rows="3" value={field.options.join('\n')} onChange={(e) => update(index, { options: e.target.value.split('\n').slice(0, 30) })} /></label>}<label className="mt-3 inline-flex items-center gap-2 text-sm"><input type="checkbox" checked={field.required} onChange={(e) => update(index, { required: e.target.checked })} />Required</label></article>)}
      </section>
      <section><h2 className="font-semibold">Live preview</h2><p className="mb-4 text-sm text-slate-500">Preview updates as you edit. Responses are not collected in this module.</p><div className="space-y-4 rounded-2xl border bg-white p-5 shadow-sm"><div><p className="text-sm text-indigo-700">{event.category}</p><h3 className="text-2xl font-bold">{event.name}</h3><p className="mt-2 text-sm text-slate-600">{event.description}</p></div>{fields.map((field) => <label key={field.id} className="block text-sm font-medium text-slate-700">{field.label}{field.required && <span className="text-rose-600"> *</span>}{field.type === 'textarea' ? <textarea disabled className={`${inputClass} opacity-100`} /> : field.type === 'select' ? <select disabled className={`${inputClass} opacity-100`}><option>Select…</option>{field.options.map((option, i) => <option key={`${option}-${i}`}>{option}</option>)}</select> : field.type === 'checkbox' ? <span className="mt-2 block"><input disabled type="checkbox" /></span> : <input disabled type={field.type === 'phone' ? 'tel' : field.type} className={`${inputClass} opacity-100`} />}</label>)}{fields.length > 0 && <button disabled className="rounded-lg bg-indigo-600 px-4 py-2 text-white opacity-80">Register</button>}</div></section>
      {message && <p className="lg:col-span-2 rounded-lg bg-indigo-50 p-3 text-sm text-indigo-800" role="status">{message}</p>}
    </div>
  </main>
}
