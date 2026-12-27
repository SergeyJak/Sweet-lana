import { SERVICES } from '@/content/services'
import type { Locale } from '@/lib/i18n'

export const SERVICE_LABELS = {
  lv: { title: 'Sejas kopšana un estētiskā kosmetoloģija', intro: 'Uzziniet vairāk par procedūrām; konkrēto metodi un kabinetu saskaņojiet ar speciālisti.', related: 'Saistītās procedūras', contact: 'Sazināties ar Svetlanu', locations: 'Kabineti un pieraksts', note: 'Procedūras piemērotību, preparātu, cenu un iespējamos riskus noskaidrojiet konsultācijā. Rezultāti ir individuāli.', home: 'Sākumlapa', source: 'Papildu informācija' },
  ru: { title: 'Уход за лицом и эстетическая косметология', intro: 'Узнайте больше о процедурах; конкретную методику и кабинет согласуйте со специалистом.', related: 'Связанные процедуры', contact: 'Связаться со Светланой', locations: 'Кабинеты и запись', note: 'Пригодность процедуры, препарат, цену и возможные риски уточняйте на консультации. Результаты индивидуальны.', home: 'Главная', source: 'Дополнительная информация' },
  en: { title: 'Facial care and aesthetic cosmetology', intro: 'Explore treatments; confirm the specific method and location with the specialist.', related: 'Related treatments', contact: 'Contact Svetlana', locations: 'Locations and booking', note: 'Discuss suitability, the preparation, price and potential risks at your consultation. Results vary.', home: 'Home', source: 'Further information' },
} as const

export default function ServiceLinks({locale, slugs, related=false}: {locale: Locale; slugs?: readonly string[]; related?: boolean}) {
  const labels = SERVICE_LABELS[locale]
  return <section className="rounded-[2rem] border border-[#efdee5] bg-white/95 p-6 sm:p-8">
    <h2 className="font-serif text-3xl !text-[#241e20]">{related ? labels.related : labels.title}</h2>
    {!related && <p className="mt-3 text-sm leading-6 text-[#4f4148]">{labels.intro}</p>}
    <ul className="mt-5 grid gap-2 sm:grid-cols-2">
      {SERVICES.filter(service => !slugs || slugs.includes(service.slug)).map(service =>
        <li key={service.slug}><a className="flex min-h-12 items-center justify-between gap-3 rounded-xl border border-[#efdee5] px-4 py-3 text-sm font-medium text-[#633b51] hover:bg-[#f9edf2]" href={'/'+locale+'/services/'+service.slug}>
          <span>{service[locale][0]}</span><span aria-hidden="true">↗</span>
        </a></li>
      )}
    </ul>
  </section>
}
