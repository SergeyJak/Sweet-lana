'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import type { Locale } from '@/lib/i18n'
import {
  consentKey, consentLifetime, isAnalyticsPage, pauseAnalytics, readAnalyticsConsent,
  setAnalyticsConsent, trackAnalyticsPage, type AnalyticsConsent,
} from '@/lib/analytics'

const copy = {
  lv: {
    settings: 'Sīkdatņu iestatījumi',
    description: "Ar jūsu piekrišanu Sweet Perfect izmanto Google Analytics tikai vispārīgās sākumlapas apmeklējumu statistikai. Pieraksti, saziņas klikšķi un procedūru lapas netiek izmantoti Google Analytics mērījumiem. Atteikums neietekmē vietnes lietošanu.",
    details: "Informācija par analītiku un privātumu",
    notice: "Datu pārzinis: Svetlana Petrova, pašnodarbināta persona (Sweet Perfect), Dammes iela 46A, Rīga, tālrunis +371 26830682. Tiesiskais pamats: jūsu piekrišana. Google Analytics izmanto sīkdatņu identifikatorus un tehniskus ierīces, pārlūka un apmeklējuma datus; analītikas sīkdatnes darbojas līdz 90 dienām, izvēle tiek saglabāta 180 dienas. Google Analytics lietotāju un notikumu līmeņa datu glabāšanas termiņš ir 2 mēneši; apkopotie pārskati var tikt glabāti ilgāk. Datu saņēmējs: Google un tā pakalpojumu sniedzēji. Dati var tikt apstrādāti ārpus EEZ, piemērojot atbilstošus datu nosūtīšanas mehānismus. Piekrišanu var atsaukt jebkurā laikā, izvēloties “Tikai nepieciešamās” sīkdatņu iestatījumos. Tas neietekmē iepriekšējās apstrādes likumību. Lai izmantotu tiesības uz piekļuvi, labošanu, dzēšanu, ierobežošanu un citas piemērojamās tiesības, sazinieties ar Sweet Perfect: +371 26830682. Jūs varat iesniegt sūdzību Datu valsts inspekcijā.",
    google: "Google datu nosūtīšanas informācija",
    authority: "Datu valsts inspekcija",
    decline: 'Tikai nepieciešamās', accept: 'Atļaut analītiku',
  },
  ru: {
    settings: 'Настройки cookies',
    description: "С вашего согласия Sweet Perfect использует Google Analytics только для общей статистики посещений главной страницы. Заявки, переходы для связи и страницы процедур не используются для измерений Google Analytics. Отказ не ограничивает работу сайта.",
    details: "Об аналитике и конфиденциальности",
    notice: "Контролёр персональных данных: Светлана Петрова, самозанятая (Sweet Perfect), Dammes iela 46A, Рига, телефон +371 26830682. Правовое основание: ваше согласие. Google Analytics использует идентификаторы cookies и технические данные устройства, браузера и посещения. Аналитические cookies действуют до 90 дней, выбор сохраняется 180 дней. Срок хранения пользовательских данных и данных событий в Google Analytics — 2 месяца; агрегированные отчёты могут храниться дольше. Получатель данных: Google и его поставщики услуг. Данные могут обрабатываться за пределами ЕЭЗ с применением соответствующих механизмов передачи. Согласие можно отозвать в любой момент, выбрав «Только необходимые» в настройках cookies. Это не влияет на законность предыдущей обработки. По вопросам доступа, исправления, удаления, ограничения обработки и другим применимым правам обращайтесь в Sweet Perfect: +371 26830682. Вы вправе подать жалобу в Datu valsts inspekcija.",
    google: "Информация Google о передаче данных",
    authority: "Инспекция по защите данных Латвии",
    decline: 'Только необходимые', accept: 'Разрешить аналитику',
  },
  en: {
    settings: 'Cookie settings',
    description: "With your permission, Sweet Perfect uses Google Analytics only for general homepage visit statistics. Appointment requests, contact clicks and treatment pages are not measured by Google Analytics. Refusing does not affect use of the website.",
    details: "Analytics and privacy information",
    notice: "Data controller: Svetlana Petrova, self-employed (Sweet Perfect), Dammes iela 46A, Riga, Latvia, phone +371 26830682. Legal basis: your consent. Google Analytics uses cookie identifiers and technical device, browser and visit information. Analytics cookies last up to 90 days; your choice is stored for 180 days. User-level and event-level data retention in Google Analytics is set to two months; aggregate reports may be retained longer. Recipient: Google and its service providers. Data may be processed outside the EEA using applicable transfer mechanisms. You can withdraw consent at any time by choosing Essential only in Cookie settings, without affecting prior lawful processing. To exercise your applicable rights of access, correction, erasure, restriction or other data rights, contact Sweet Perfect at +371 26830682. You may lodge a complaint with Latvia’s Data State Inspectorate.",
    google: "Google international data transfers",
    authority: "Latvian Data State Inspectorate",
    decline: 'Essential only', accept: 'Allow analytics',
  },
}

export default function CookieConsent({ locale, id }: { locale: Locale; id: string }) {
  const c = copy[locale]
  const pathname = usePathname()
  const [choice, setChoice] = useState<AnalyticsConsent | null | undefined>(undefined)
  const [visible, setVisible] = useState(false)
  const sessionChoice = useRef<AnalyticsConsent | null>(null)

  useEffect(() => {
    function sync() {
      if (sessionChoice.current) return
      let saved: AnalyticsConsent | null = null
      try { saved = readAnalyticsConsent(localStorage.getItem(consentKey)) } catch {}
      if (saved !== 'analytics') setAnalyticsConsent(id, saved)
      setChoice(saved)
      setVisible(!saved)
    }

    function onStorage(event: StorageEvent) {
      if (event.key === consentKey || event.key === null) sync()
    }

    sync()
    window.addEventListener('storage', onStorage)
    window.addEventListener('focus', sync)
    return () => {
      pauseAnalytics(id)
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('focus', sync)
    }
  }, [id])

  useEffect(() => {
    if (choice === undefined) return
    if (choice === 'analytics' && isAnalyticsPage(pathname)) {
      setAnalyticsConsent(id, choice)
      trackAnalyticsPage(pathname)
    } else if (choice === 'analytics') {
      pauseAnalytics(id)
    } else {
      setAnalyticsConsent(id, choice)
    }
  }, [id, choice, pathname])

  function choose(value: AnalyticsConsent) {
    try {
      localStorage.setItem(consentKey, JSON.stringify({ choice: value, expires: Date.now() + consentLifetime }))
    } catch {
      sessionChoice.current = value
    }
    if (value === 'essential') setAnalyticsConsent(id, value)
    setChoice(value)
    setVisible(false)
  }

  const button = 'min-h-11 rounded-lg border border-[#633b51] px-4 py-2 font-semibold'

  return (
    <div className="bg-white px-5 pb-24 pt-3 text-center text-sm text-[#33232b] md:pb-4">
      <button type="button" className="min-h-11 underline" onClick={() => setVisible(true)}>
        {c.settings}
      </button>
      <details className="mx-auto mt-2 max-w-2xl text-left">
        <summary className="cursor-pointer text-center underline">{c.details}</summary>
        <p className="mt-2 leading-relaxed">{c.notice}</p>
        <p className="mt-2 flex flex-wrap gap-3">
          <a className="underline" href="https://business.safety.google/adsdatatransfers/" target="_blank" rel="noopener noreferrer">{c.google}</a>
          <a className="underline" href="https://www.dvi.gov.lv/" target="_blank" rel="noopener noreferrer">{c.authority}</a>
        </p>
      </details>
      {visible && (
        <section aria-label={c.settings} aria-live="polite" className="fixed inset-x-3 bottom-20 z-[60] mx-auto max-w-2xl rounded-xl border border-[#e7cbd5] bg-white p-4 text-left shadow-xl sm:p-5 md:bottom-6">
          <h2 className="font-semibold">{c.settings}</h2>
          <p className="mt-2 leading-relaxed">{c.description}</p>
          <details className="mt-2">
            <summary className="cursor-pointer underline">{c.details}</summary>
            <p className="mt-2 max-h-40 overflow-auto leading-relaxed">{c.notice}</p>
            <p className="mt-2 flex flex-wrap gap-3">
              <a className="underline" href="https://business.safety.google/adsdatatransfers/" target="_blank" rel="noopener noreferrer">{c.google}</a>
              <a className="underline" href="https://www.dvi.gov.lv/" target="_blank" rel="noopener noreferrer">{c.authority}</a>
            </p>
          </details>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className={button} onClick={() => choose('essential')}>{c.decline}</button>
            <button type="button" className={button} onClick={() => choose('analytics')}>{c.accept}</button>
          </div>
        </section>
      )}
    </div>
  )
}
