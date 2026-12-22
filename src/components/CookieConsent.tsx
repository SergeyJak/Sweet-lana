'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import type { Locale } from '@/lib/i18n'
import {
  consentKey, consentLifetime, isWhatsAppLink, pauseAnalytics, readAnalyticsConsent,
  setAnalyticsConsent, trackAnalyticsConversion, trackAnalyticsPage, type AnalyticsConsent,
} from '@/lib/analytics'

const copy = {
  lv: {
    settings: 'Sīkdatņu iestatījumi',
    description: 'Ar jūsu piekrišanu Sweet Perfect izmanto Google Analytics, lai mērītu vietnes apmeklējumus, nosūtīto pieraksta pieteikumu un WhatsApp klikšķu skaitu. Pieteikuma dati netiek nosūtīti Google. Analītikas sīkdatnes darbojas līdz 90 dienām. Izvēli var mainīt jebkurā laikā.',
    decline: 'Tikai nepieciešamās', accept: 'Atļaut analītiku',
  },
  ru: {
    settings: 'Настройки cookies',
    description: 'С вашего согласия Sweet Perfect использует Google Analytics для подсчёта посещений сайта, отправленных заявок на запись и переходов в WhatsApp. Данные заявок не передаются Google. Аналитические cookies действуют до 90 дней. Вы можете изменить выбор в любое время.',
    decline: 'Только необходимые', accept: 'Разрешить аналитику',
  },
  en: {
    settings: 'Cookie settings',
    description: 'With your permission, Sweet Perfect uses Google Analytics to count website visits, submitted appointment requests and WhatsApp clicks. Appointment details are never sent to Google. Analytics cookies last up to 90 days. You can change your choice at any time.',
    decline: 'Essential only', accept: 'Allow analytics',
  },
}

export default function CookieConsent({ locale, id }: { locale: Locale; id: string }) {
  const c = copy[locale]
  const pathname = usePathname()
  const [choice, setChoice] = useState<AnalyticsConsent | null>(null)
  const [visible, setVisible] = useState(false)
  const sessionChoice = useRef<AnalyticsConsent | null>(null)

  useEffect(() => {
    function sync() {
      if (sessionChoice.current) return
      let saved: AnalyticsConsent | null = null
      try { saved = readAnalyticsConsent(localStorage.getItem(consentKey)) } catch {}
      setAnalyticsConsent(id, saved)
      setChoice(saved)
      setVisible(!saved)
    }

    function onStorage(event: StorageEvent) {
      if (event.key === consentKey || event.key === null) sync()
    }

    function onClick(event: MouseEvent) {
      if (event.type === 'auxclick' && event.button !== 1) return
      if (!(event.target instanceof Element)) return
      const link = event.target.closest<HTMLAnchorElement>('a[href]')
      if (link && isWhatsAppLink(link.href)) trackAnalyticsConversion('whatsapp_click')
    }

    sync()
    window.addEventListener('storage', onStorage)
    window.addEventListener('focus', sync)
    document.addEventListener('click', onClick)
    document.addEventListener('auxclick', onClick)
    return () => {
      pauseAnalytics(id)
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('focus', sync)
      document.removeEventListener('click', onClick)
      document.removeEventListener('auxclick', onClick)
    }
  }, [id])

  useEffect(() => {
    if (choice === 'analytics') trackAnalyticsPage(pathname)
  }, [choice, pathname])

  function choose(value: AnalyticsConsent) {
    try {
      localStorage.setItem(consentKey, JSON.stringify({ choice: value, expires: Date.now() + consentLifetime }))
    } catch {
      sessionChoice.current = value
    }
    setAnalyticsConsent(id, value)
    setChoice(value)
    setVisible(false)
  }

  const button = 'min-h-11 rounded-lg border border-[#633b51] px-4 py-2 font-semibold'

  return (
    <div className="bg-white px-5 pb-24 pt-3 text-center text-sm text-[#33232b] md:pb-4">
      <button type="button" className="min-h-11 underline" onClick={() => setVisible(true)}>
        {c.settings}
      </button>
      {visible && (
        <section aria-label={c.settings} aria-live="polite" className="fixed inset-x-3 bottom-20 z-[60] mx-auto max-w-2xl rounded-xl border border-[#e7cbd5] bg-white p-4 text-left shadow-xl sm:p-5 md:bottom-6">
          <h2 className="font-semibold">{c.settings}</h2>
          <p className="mt-2 leading-relaxed">{c.description}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className={button} onClick={() => choose('essential')}>{c.decline}</button>
            <button type="button" className={button} onClick={() => choose('analytics')}>{c.accept}</button>
          </div>
        </section>
      )}
    </div>
  )
}
