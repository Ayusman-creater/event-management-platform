import { ArrowDown, ArrowLeft, ArrowUp, Check, Eye, LoaderCircle, Monitor, Plus, Smartphone, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { getEvent } from '@/services/eventService'
import { getEventLandingPage, saveEventLandingPage } from '@/services/landingPageService'

const sectionTypes = [
  { type: 'about', label: 'About the Event', heading: 'About the Event', hasItems: false },
  { type: 'highlights', label: 'Event Highlights', heading: 'Event Highlights', hasItems: true },
  { type: 'schedule', label: 'Event Schedule', heading: 'Event Schedule', hasItems: true },
  { type: 'speakers', label: 'Speakers / Guests', heading: 'Speakers & Guests', hasItems: true },
  { type: 'sponsors', label: 'Sponsors', heading: 'Our Sponsors', hasItems: true },
  { type: 'venue', label: 'Venue Details', heading: 'Venue Details', hasItems: false },
  { type: 'faqs', label: 'FAQs', heading: 'Frequently Asked Questions', hasItems: true },
  { type: 'contact', label: 'Contact Information', heading: 'Contact Information', hasItems: false },
]

const defaultTheme = {
  primaryColor: '#4f46e5',
  backgroundColor: '#f8fafc',
  fontFamily: 'Inter',
  bannerUrl: '',
}

const fontStacks = {
  Inter: 'Inter, ui-sans-serif, system-ui, sans-serif',
  Arial: 'Arial, Helvetica, sans-serif',
  Georgia: 'Georgia, serif',
  'Trebuchet MS': '"Trebuchet MS", sans-serif',
}

function normalizeConfig(value) {
  const sections = Array.isArray(value?.sections) ? value.sections : []
  return {
    sections: sections
      .map((section, index) => ({
        id: section.id,
        type: section.type,
        heading: section.heading || sectionTypes.find((item) => item.type === section.type)?.heading || 'Section',
        enabled: section.enabled !== false,
        order: Number.isInteger(section.order) ? section.order : index,
        content: {
          text: section.content?.text || '',
          items: Array.isArray(section.content?.items) ? section.content.items.map((item) => ({ title: item.title || '', detail: item.detail || '' })) : [],
        },
      }))
      .sort((left, right) => left.order - right.order)
      .map((section, order) => ({ ...section, order })),
    theme: { ...defaultTheme, ...(value?.theme || {}) },
  }
}

function makeSectionId() {
  return globalThis.crypto?.randomUUID?.() || `section-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function itemsToText(items = []) {
  return items.map(({ title, detail }) => `${title} | ${detail}`).join('\n')
}

function textToItems(value) {
  return value.split('\n').map((line) => line.trim()).filter(Boolean).slice(0, 20).map((line) => {
    const separator = line.indexOf('|')
    return separator === -1
      ? { title: line.slice(0, 160), detail: '' }
      : { title: line.slice(0, separator).trim().slice(0, 160), detail: line.slice(separator + 1).trim().slice(0, 1200) }
  })
}

function formatDate(value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat(undefined, { dateStyle: 'long' }).format(date)
}

function fieldClassName() {
  return 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100'
}

function PreviewSection({ section, primaryColor }) {
  const kind = sectionTypes.find((item) => item.type === section.type)
  return (
    <section className="border-b border-slate-200/80 px-5 py-6 last:border-0 sm:px-8 sm:py-8">
      <p className="text-xs font-semibold uppercase tracking-[0.16em]" style={{ color: primaryColor }}>{kind?.label}</p>
      <h3 className="mt-2 text-xl font-semibold text-slate-950 sm:text-2xl">{section.heading}</h3>
      {section.content.text && <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-600">{section.content.text}</p>}
      {section.content.items.length > 0 && (
        <div className={`mt-4 grid gap-3 ${section.type === 'highlights' ? 'sm:grid-cols-2' : ''}`}>
          {section.content.items.map((item, index) => (
            <article key={`${section.id}-${index}`} className="rounded-xl border border-slate-200 bg-white/80 p-4">
              <h4 className="font-semibold text-slate-900">{item.title || 'Untitled item'}</h4>
              {item.detail && <p className="mt-1.5 whitespace-pre-wrap text-sm leading-6 text-slate-600">{item.detail}</p>}
            </article>
          ))}
        </div>
      )}
      {!section.content.text && section.content.items.length === 0 && <p className="mt-3 text-sm italic text-slate-400">Section content will appear here.</p>}
    </section>
  )
}

function LandingPagePreview({ event, sections, theme, mode }) {
  const bannerUrl = theme.bannerUrl || event.banner
  return (
    <div className={`mx-auto overflow-hidden rounded-2xl border border-slate-200 shadow-sm transition-all ${mode === 'mobile' ? 'max-w-[390px]' : 'w-full'}`} style={{ fontFamily: fontStacks[theme.fontFamily] || fontStacks.Inter, backgroundColor: theme.backgroundColor }}>
      {bannerUrl ? (
        <div className="h-44 overflow-hidden bg-slate-200 sm:h-60"><img src={bannerUrl} alt="Event banner" className="h-full w-full object-cover" /></div>
      ) : <div className="h-28 sm:h-36" style={{ background: `linear-gradient(135deg, ${theme.primaryColor}, #0f172a)` }} />}
      <header className="px-5 py-6 sm:px-8 sm:py-8">
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
          <span>{event.category}</span><span aria-hidden="true">·</span><span>{formatDate(event.eventDate)}</span>
        </div>
        <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-950 sm:text-4xl">{event.name}</h2>
        <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-600">{event.description}</p>
        <div className="mt-5 flex flex-wrap gap-2 text-xs text-slate-600">
          <span className="rounded-full bg-slate-100 px-3 py-1.5">{event.startTime}–{event.endTime}</span>
          <span className="rounded-full bg-slate-100 px-3 py-1.5 capitalize">{event.eventMode}{event.venue ? ` · ${event.venue}` : ''}</span>
        </div>
        <button type="button" disabled className="mt-6 cursor-not-allowed rounded-xl px-5 py-2.5 text-sm font-semibold text-white opacity-90" style={{ backgroundColor: theme.primaryColor }}>Registration opens soon</button>
      </header>
      {sections.filter((section) => section.enabled).length > 0 ? sections.filter((section) => section.enabled).map((section) => (
        <PreviewSection key={section.id} section={section} primaryColor={theme.primaryColor} />
      )) : (
        <div className="border-t border-slate-200 px-5 py-10 text-center text-sm text-slate-500 sm:px-8">Enabled event sections will appear here.</div>
      )}
      <footer className="px-5 py-5 text-center text-xs text-slate-500 sm:px-8" style={{ borderTop: `3px solid ${theme.primaryColor}` }}>Event information provided by {event.organizerName}</footer>
    </div>
  )
}

export default function LandingPageBuilder() {
  const { id } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const { clearSession } = useAuth()
  const [event, setEvent] = useState(null)
  const [sections, setSections] = useState([])
  const [theme, setTheme] = useState(defaultTheme)
  const [savedSnapshot, setSavedSnapshot] = useState('')
  const [selectedId, setSelectedId] = useState('')
  const [newType, setNewType] = useState(sectionTypes[0].type)
  const [previewMode, setPreviewMode] = useState('desktop')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [saveError, setSaveError] = useState('')
  const [notice, setNotice] = useState('')

  const config = useMemo(() => ({ sections, theme }), [sections, theme])
  const serializedConfig = JSON.stringify(config)
  const hasUnsavedChanges = Boolean(savedSnapshot) && savedSnapshot !== serializedConfig
  const selectedSection = sections.find((section) => section.id === selectedId)

  useEffect(() => {
    let active = true
    setIsLoading(true)
    setLoadError('')
    Promise.all([getEvent(id), getEventLandingPage(id)])
      .then(([loadedEvent, landingPage]) => {
        if (!active) return
        const normalized = normalizeConfig(landingPage)
        setEvent(loadedEvent)
        setSections(normalized.sections)
        setTheme(normalized.theme)
        setSelectedId(normalized.sections[0]?.id || '')
        setSavedSnapshot(JSON.stringify(normalized))
      })
      .catch((error) => {
        if (!active) return
        if (error.response?.status === 401) {
          clearSession()
          navigate('/login', { replace: true, state: { from: location } })
        } else if (error.response?.status === 404) {
          setLoadError('This event was not found or does not belong to your organization.')
        } else {
          setLoadError(error.response?.data?.message || 'The page builder could not load. Please try again.')
        }
      })
      .finally(() => { if (active) setIsLoading(false) })
    return () => { active = false }
  }, [clearSession, id, location, navigate])

  function updateSection(sectionId, update) {
    setSections((current) => current.map((section) => section.id === sectionId ? update(section) : section))
    setNotice('')
    setSaveError('')
  }

  function updateTheme(update) {
    setTheme((current) => ({ ...current, ...update }))
    setNotice('')
    setSaveError('')
  }

  function addSection() {
    if (sections.length >= 20) {
      setSaveError('A landing page can have up to 20 sections.')
      return
    }
    const definition = sectionTypes.find((item) => item.type === newType) || sectionTypes[0]
    const section = {
      id: makeSectionId(),
      type: definition.type,
      heading: definition.heading,
      enabled: true,
      order: sections.length,
      content: { text: '', items: [] },
    }
    setSections((current) => [...current, section])
    setSelectedId(section.id)
    setSaveError('')
    setNotice('')
  }

  function removeSection(section) {
    if (!window.confirm(`Delete the “${section.heading}” section?`)) return
    setSections((current) => current.filter((item) => item.id !== section.id).map((item, order) => ({ ...item, order })))
    setSelectedId((current) => current === section.id ? sections.find((item) => item.id !== section.id)?.id || '' : current)
    setNotice('')
  }

  function moveSection(sectionId, direction) {
    setSections((current) => {
      const from = current.findIndex((section) => section.id === sectionId)
      const to = from + direction
      if (from < 0 || to < 0 || to >= current.length) return current
      const next = [...current]
      ;[next[from], next[to]] = [next[to], next[from]]
      return next.map((section, order) => ({ ...section, order }))
    })
    setNotice('')
  }

  async function saveChanges() {
    setIsSaving(true)
    setSaveError('')
    setNotice('')
    try {
      const saved = normalizeConfig(await saveEventLandingPage(id, config))
      setSections(saved.sections)
      setTheme(saved.theme)
      setSavedSnapshot(JSON.stringify(saved))
      setNotice('Landing page saved successfully.')
    } catch (error) {
      if (error.response?.status === 401) {
        clearSession()
        navigate('/login', { replace: true, state: { from: location } })
        return
      }
      if (error.response?.status === 404) {
        setLoadError('This event was not found or does not belong to your organization.')
        return
      }
      const errors = error.response?.data?.errors || []
      const detail = errors[0]?.message
      setSaveError(detail || error.response?.data?.message || 'Changes could not be saved. Please try again.')
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) return <main className="grid min-h-screen place-items-center bg-slate-50 text-sm text-slate-600"><span className="inline-flex items-center gap-2"><LoaderCircle size={18} className="animate-spin" />Loading page builder…</span></main>

  if (loadError || !event) return (
    <main className="grid min-h-screen place-items-center bg-slate-50 px-5">
      <div className="max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <h1 className="text-xl font-semibold text-slate-950">Page builder unavailable</h1>
        <p className="mt-2 text-sm leading-6 text-rose-700" role="alert">{loadError || 'Event details could not be loaded.'}</p>
        <Link to="/dashboard/events" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"><ArrowLeft size={16} />Back to events</Link>
      </div>
    </main>
  )

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link to="/dashboard/events" aria-label="Back to events" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"><ArrowLeft size={17} /></Link>
            <div className="min-w-0"><p className="text-xs font-medium uppercase tracking-wider text-slate-500">Landing page builder</p><h1 className="truncate text-sm font-semibold text-slate-950 sm:text-base">{event.name}</h1></div>
          </div>
          <div className="flex items-center gap-3">
            <span className={`hidden text-sm sm:inline ${hasUnsavedChanges ? 'text-amber-700' : 'text-emerald-700'}`} role="status">{hasUnsavedChanges ? 'Unsaved changes' : 'All changes saved'} </span>
            <button type="button" onClick={saveChanges} disabled={isSaving || !hasUnsavedChanges} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50">
              {isSaving ? <LoaderCircle size={16} className="animate-spin" /> : <Check size={16} />}{isSaving ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1600px] gap-5 px-4 py-5 sm:px-6 lg:grid-cols-[minmax(350px,0.9fr)_minmax(0,1.1fr)]">
        <section aria-label="Landing page editor" className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div><h2 className="font-semibold text-slate-950">Page sections</h2><p className="mt-1 text-xs leading-5 text-slate-500">Add and arrange content blocks for this event.</p></div>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">{sections.length}/20</span>
            </div>
            <div className="mt-4 flex gap-2">
              <select aria-label="Section type" value={newType} onChange={(eventChange) => setNewType(eventChange.target.value)} className={fieldClassName()}>
                {sectionTypes.map((section) => <option key={section.type} value={section.type}>{section.label}</option>)}
              </select>
              <button type="button" onClick={addSection} disabled={sections.length >= 20} className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-indigo-600 px-3.5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"><Plus size={16} />Add</button>
            </div>

            {sections.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-slate-300 px-4 py-7 text-center text-sm text-slate-500">No sections yet. Add a section to start building the page.</div>
            ) : (
              <ol className="mt-4 space-y-2">
                {sections.map((section, index) => (
                  <li key={section.id} className={`rounded-xl border p-3 transition ${selectedId === section.id ? 'border-indigo-300 bg-indigo-50/60' : 'border-slate-200 bg-white'}`}>
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={() => setSelectedId(section.id)} className="min-w-0 flex-1 text-left" aria-pressed={selectedId === section.id}>
                        <span className="block truncate text-sm font-semibold text-slate-900">{section.heading}</span>
                        <span className="mt-0.5 block text-xs capitalize text-slate-500">{sectionTypes.find((item) => item.type === section.type)?.label}</span>
                      </button>
                      <button type="button" onClick={() => moveSection(section.id, -1)} disabled={index === 0} aria-label={`Move ${section.heading} up`} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40"><ArrowUp size={15} /></button>
                      <button type="button" onClick={() => moveSection(section.id, 1)} disabled={index === sections.length - 1} aria-label={`Move ${section.heading} down`} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40"><ArrowDown size={15} /></button>
                      <button type="button" onClick={() => updateSection(section.id, (current) => ({ ...current, enabled: !current.enabled }))} aria-pressed={section.enabled} className={`shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${section.enabled ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{section.enabled ? 'On' : 'Off'}</button>
                      <button type="button" onClick={() => removeSection(section)} aria-label={`Delete ${section.heading}`} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-rose-600 hover:bg-rose-50"><Trash2 size={15} /></button>
                    </div>
                  </li>
                ))}
              </ol>
            )}

            {selectedSection && (
              <div className="mt-5 border-t border-slate-200 pt-5">
                <h3 className="text-sm font-semibold text-slate-900">Edit section</h3>
                <label htmlFor="section-heading" className="mb-1.5 mt-4 block text-sm font-medium text-slate-700">Heading</label>
                <input id="section-heading" value={selectedSection.heading} maxLength={120} onChange={(eventChange) => updateSection(selectedSection.id, (current) => ({ ...current, heading: eventChange.target.value }))} className={fieldClassName()} />
                <label htmlFor="section-text" className="mb-1.5 mt-4 block text-sm font-medium text-slate-700">Content</label>
                <textarea id="section-text" rows="4" maxLength={5000} value={selectedSection.content.text} onChange={(eventChange) => updateSection(selectedSection.id, (current) => ({ ...current, content: { ...current.content, text: eventChange.target.value } }))} placeholder="Write the details visitors should see…" className={`${fieldClassName()} resize-y`} />
                {sectionTypes.find((item) => item.type === selectedSection.type)?.hasItems && (
                  <>
                    <label htmlFor="section-items" className="mb-1.5 mt-4 block text-sm font-medium text-slate-700">Items <span className="font-normal text-slate-500">(one per line; use “Title | details”)</span></label>
                    <textarea id="section-items" rows="5" value={itemsToText(selectedSection.content.items)} onChange={(eventChange) => updateSection(selectedSection.id, (current) => ({ ...current, content: { ...current.content, items: textToItems(eventChange.target.value) } }))} placeholder={'Opening remarks | 9:00 AM\nGuest speaker | Topic or short bio'} className={`${fieldClassName()} resize-y`} />
                  </>
                )}
                <p className="mt-2 text-xs text-slate-500">Section content is limited to 20 items, each with a 160-character title and 1,200-character detail.</p>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <h2 className="font-semibold text-slate-950">Page appearance</h2>
            <p className="mt-1 text-xs leading-5 text-slate-500">These settings update the preview as you edit.</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-slate-700">Primary color
                <span className="mt-1.5 flex items-center gap-2 rounded-xl border border-slate-200 px-2 py-1.5"><input type="color" value={theme.primaryColor} onChange={(eventChange) => updateTheme({ primaryColor: eventChange.target.value })} className="h-8 w-10 cursor-pointer rounded border-0 bg-transparent p-0" /><span className="font-mono text-xs text-slate-500">{theme.primaryColor}</span></span>
              </label>
              <label className="block text-sm font-medium text-slate-700">Background color
                <span className="mt-1.5 flex items-center gap-2 rounded-xl border border-slate-200 px-2 py-1.5"><input type="color" value={theme.backgroundColor} onChange={(eventChange) => updateTheme({ backgroundColor: eventChange.target.value })} className="h-8 w-10 cursor-pointer rounded border-0 bg-transparent p-0" /><span className="font-mono text-xs text-slate-500">{theme.backgroundColor}</span></span>
              </label>
              <label className="text-sm font-medium text-slate-700">Font
                <select value={theme.fontFamily} onChange={(eventChange) => updateTheme({ fontFamily: eventChange.target.value })} className={`${fieldClassName()} mt-1.5`}>
                  {Object.keys(fontStacks).map((font) => <option key={font} value={font}>{font}</option>)}
                </select>
              </label>
              <label className="text-sm font-medium text-slate-700">Banner image URL
                <input type="url" value={theme.bannerUrl} maxLength={2048} onChange={(eventChange) => updateTheme({ bannerUrl: eventChange.target.value })} placeholder="https://…" className={`${fieldClassName()} mt-1.5`} />
                <span className="mt-1 block text-xs font-normal text-slate-500">Leave blank to use the event banner.</span>
              </label>
            </div>
          </div>
        </section>

        <section aria-label="Live landing page preview" className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div><p className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900"><Eye size={16} className="text-indigo-600" />Live preview</p><p className="mt-0.5 text-xs text-slate-500">Preview only · public publishing is not enabled yet</p></div>
            <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm" role="group" aria-label="Preview size">
              <button type="button" onClick={() => setPreviewMode('desktop')} aria-pressed={previewMode === 'desktop'} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${previewMode === 'desktop' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600'}`}><Monitor size={14} />Desktop</button>
              <button type="button" onClick={() => setPreviewMode('mobile')} aria-pressed={previewMode === 'mobile'} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${previewMode === 'mobile' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600'}`}><Smartphone size={14} />Mobile</button>
            </div>
          </div>
          {(saveError || notice) && <div className="mb-3" role={saveError ? 'alert' : 'status'}><p className={`rounded-xl border px-4 py-3 text-sm ${saveError ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-emerald-200 bg-emerald-50 text-emerald-800'}`}>{saveError || notice}</p></div>}
          {hasUnsavedChanges && <p className="mb-3 text-xs font-medium text-amber-700 sm:hidden" role="status">Unsaved changes</p>}
          <div className="rounded-2xl border border-slate-200 bg-slate-100 p-2 sm:p-4" style={{ backgroundColor: theme.backgroundColor }}>
            <LandingPagePreview event={event} sections={sections} theme={theme} mode={previewMode} />
          </div>
        </section>
      </div>
    </main>
  )
}
