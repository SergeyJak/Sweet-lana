import { SERVICES } from '@/content/services'
import type { Locale } from '@/lib/i18n'

export const SERVICE_LABELS = {
  lv: { title: 'Noderīgi par ādas kopšanu un estētisko kosmetoloģiju', intro: 'Informatīvi materiāli par ādas kopšanu un estētiskām metodēm, nevis konkrētu pakalpojumu saraksts.', related: 'Saistītie raksti', contact: 'Sazināties ar Svetlanu', info: 'Informatīvs materiāls', note: 'Raksts sniedz vispārīgu informāciju un nenozīmē, ka aprakstītā metode tiek piedāvāta Sweet Perfect. Tas neaizstāj individuālu speciālista konsultāciju.', home: 'Sākumlapa', source: 'Papildu informācija' },
  ru: { title: 'Полезно знать об уходе за кожей и эстетической косметологии', intro: 'Информационные материалы об уходе и эстетических методах, а не перечень предоставляемых услуг.', related: 'Связанные статьи', contact: 'Связаться со Светланой', info: 'Информационный материал', note: 'Статья носит общий информационный характер и не означает, что описанный метод предлагается в Sweet Perfect. Она не заменяет индивидуальную консультацию специалиста.', home: 'Главная', source: 'Дополнительная информация' },
  en: { title: 'Useful information on skincare and aesthetic cosmetology', intro: 'Educational guides about skincare and aesthetic methods, not a list of services offered.', related: 'Related articles', contact: 'Contact Svetlana', info: 'Educational information', note: 'This article provides general information and does not mean that Sweet Perfect offers the method described. It does not replace an individual professional consultation.', home: 'Home', source: 'Further information' },
} as const

export default function ServiceLinks({locale, slugs, related=false}: {locale: Locale; slugs?: readonly string[]; related?: boolean}) {
  const labels = SERVICE_LABELS[locale]
  return <section className="rounded-[2rem] border border-[#efdee5] bg-white/95 p-6 sm:p-8">
    <h2 className="font-serif text-3xl !text-[#241e20]">{related ? labels.related : labels.title}</h2>
    {!related && <p className="mt-3 text-sm leading-6 text-[#4f4148]">{labels.intro}</p>}
    <ul className="mt-5 grid gap-2 sm:grid-cols-2">
      {SERVICES.filter(service => !slugs || slugs.includes(service.slug)).map(service =>
        <li key={service.slug}><a className="flex min-h-12 items-center justify-between gap-3 rounded-xl border border-[#efdee5] px-4 py-3 text-sm font-medium text-[#633b51] hover:bg-[#f9edf2]" href={'/'+locale+'/guides/'+service.slug}>
          <span>{service[locale][0]}</span><span aria-hidden="true">↗</span>
        </a></li>
      )}
    </ul>
  </section>
}
