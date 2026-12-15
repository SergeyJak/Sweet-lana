'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { DEVICES, type DeviceSlug } from '@/content/devices'
import { DEVICE_COPY_LIMITS, type DeviceCopy, type DeviceCopyVersion } from '@/lib/device-copy'
import type { Locale } from '@/lib/i18n'

const languages = { lv: 'Latviešu', ru: 'Русский', en: 'English' } as const
const inputClass = 'mt-1 block w-full min-w-0 rounded-lg border border-[#d9c4ce] bg-white px-3 py-2 text-base'
const fields = [
  ['tech', 'Тип процедуры', 1],
  ['summary', 'Вводное описание', 4],
  ['mechanism', 'Дополнение под описанием', 3],
  ['result', 'Результат', 3],
  ['benefits', 'Какие проблемы помогает решать (по одному пункту на строку)', 5],
  ['how', 'Как работает', 4],
  ['suitable', 'Кому подойдёт', 4],
] as const
type Field = typeof fields[number][0]

function formFields(copy: DeviceCopy) {
  return { ...copy, mechanism: copy.mechanism ?? '', result: copy.result ?? '', benefits: copy.benefits.join('\n') }
}

export default function DevicesAdmin() {
  const [device, setDevice] = useState<DeviceSlug>('morpheus8')
  const [locale, setLocale] = useState<Locale>('lv')
  const [draft, setDraft] = useState<ReturnType<typeof formFields> | null>(null)
  const [loaded, setLoaded] = useState<DeviceCopyVersion | null>(null)
  const [reload, setReload] = useState(0)
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState('')
  const [message, setMessage] = useState('')
  const [conflict, setConflict] = useState(false)
  const dirty = Boolean(loaded && draft && JSON.stringify(formFields(loaded.copy)) !== JSON.stringify(draft))
  const endpoint = `/api/admin/devices?device=${device}&locale=${locale}`

  useEffect(() => {
    const controller = new AbortController()
    void (async () => {
      try {
        const response = await fetch(endpoint, { signal: controller.signal, cache: 'no-store' })
        if (!response.ok) throw new Error()
        const data = await response.json() as DeviceCopyVersion
        if (!controller.signal.aborted) {
          setLoaded(data)
          setDraft(formFields(data.copy))
        }
      } catch {
        if (!controller.signal.aborted) setFailure('Не удалось загрузить карточку. Попробуйте ещё раз.')
      }
    })()
    return () => controller.abort()
  }, [endpoint, reload])

  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  function leave(apply: () => void) {
    if (saving || (dirty && !window.confirm('В карточке есть несохранённые изменения. Выйти без сохранения?'))) return
    setLoaded(null); setDraft(null); setFailure(''); setMessage(''); setConflict(false)
    apply()
  }

  function edit(key: Field, value: string) {
    setDraft(old => old && { ...old, [key]: value })
    if (!conflict) setFailure('')
    setMessage('')
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!draft || !loaded || !dirty || saving || conflict) return
    const { mechanism, result, ...common } = draft
    const benefits = draft.benefits.split('\n').map(line => line.trim()).filter(Boolean)
    const copy = { ...common, benefits, ...(device === 'morpheus8' ? { mechanism, result } : {}) }
    setSaving(true); setFailure(''); setMessage('')
    try {
      const response = await fetch(endpoint, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ copy, revision: loaded.revision }),
      })
      if (response.status === 409) {
        setConflict(true)
        setFailure('Карточку уже изменили в другой вкладке. Скопируйте нужный текст перед перезагрузкой карточки.')
        return
      }
      if (!response.ok) {
        setFailure(response.status === 400
          ? 'Проверьте поля и список: до 12 пунктов, до 300 символов в каждом.'
          : 'Не удалось сохранить. Ваши правки остались в форме.')
        return
      }
      const data = await response.json() as DeviceCopyVersion
      setLoaded(data); setDraft(formFields(data.copy))
      setMessage('Сохранено на сайте.')
    } catch {
      setFailure('Не удалось подтвердить сохранение. Ваши правки остались в форме.')
    } finally { setSaving(false) }
  }

  return <section aria-label="Карточки аппаратов Liderm" className="space-y-4 rounded-2xl border border-[#ead6de] bg-white p-4 sm:p-6">
    <h2 className="text-xl font-semibold">Карточки аппаратов Liderm</h2>
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="min-w-0">
        <label className="text-sm font-medium" htmlFor="device-copy-device">Аппарат</label>
        <select id="device-copy-device" className={inputClass} value={device} disabled={saving} onChange={event => {
          const value = event.target.value as DeviceSlug
          if (value !== device) leave(() => setDevice(value))
        }}>{DEVICES.map(item => <option key={item.slug} value={item.slug}>{item.name}</option>)}</select>
      </div>
      <div className="min-w-0">
        <label className="text-sm font-medium" htmlFor="device-copy-locale">Язык текста</label>
        <select id="device-copy-locale" className={inputClass} value={locale} disabled={saving} onChange={event => {
          const value = event.target.value as Locale
          if (value !== locale) leave(() => setLocale(value))
        }}>{Object.entries(languages).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select>
      </div>
    </div>
    <p className="text-sm text-[#78636d]">Правки публикуются только для выбранного языка после сохранения.</p>
    {failure && <p role="alert" className="text-sm text-red-800">{failure}</p>}
    {(!draft && failure || conflict) &&
      <button type="button" className="min-h-11 rounded-lg border border-[#d9c4ce] px-4" onClick={() => leave(() => setReload(value => value + 1))}>Загрузить карточку заново</button>}
    {!draft && !failure && <p role="status" className="text-sm">Загрузка карточки…</p>}
    {draft && <form className="space-y-4" onSubmit={save}>
      <fieldset disabled={saving} className="min-w-0 space-y-3">
        {fields.map(([key, label, rows]) => {
          if (device !== 'morpheus8' && (key === 'mechanism' || key === 'result')) return null
          const maxLength = key === 'benefits'
            ? DEVICE_COPY_LIMITS.maxBenefits * (DEVICE_COPY_LIMITS.benefitLength + 1)
            : DEVICE_COPY_LIMITS[key]
          const id = `device-copy-field-${key}`
          return <div className="min-w-0" key={key}>
            <label htmlFor={id} className="block text-sm font-medium">{label}</label>
            {rows === 1
              ? <input id={id} required className={inputClass} value={draft[key]} maxLength={maxLength} onChange={event => edit(key, event.target.value)} />
              : <textarea id={id} required className={inputClass} value={draft[key]} rows={rows} maxLength={maxLength} onChange={event => edit(key, event.target.value)} />}
          </div>
        })}
      </fieldset>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={!dirty || saving || conflict} className="min-h-11 rounded-lg bg-[#563849] px-4 text-white disabled:opacity-50">{saving ? 'Сохраняю…' : 'Сохранить текст'}</button>
        <a className="px-2 py-2 text-sm underline" href={`/${locale}/cabinet/center/device/${device}`} target="_blank" rel="noopener noreferrer">Открыть карточку ↗</a>
        {message && <p role="status" className="text-sm text-green-800">{message}</p>}
      </div>
    </form>}
  </section>
}
