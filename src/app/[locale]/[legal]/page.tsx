import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { LEGAL, LEGAL_PAGES, isLegalPage } from '@/content/legal'
import { LOCALES, getHreflangAlternates, isValidLocale } from '@/lib/i18n'
import { BUSINESS } from '@/lib/business'

type Props = { params: Promise<{ locale: string; legal: string }> }
export function generateStaticParams() {
  return LOCALES.flatMap(locale => LEGAL_PAGES.map(legal => ({ locale, legal })))
}
export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {locale, legal} = await params
  if (!isValidLocale(locale) || !isLegalPage(legal)) return { robots: { index: false, follow: false } }
  return {
    title: LEGAL[locale][legal].title + ' | Sweet Perfect',
    alternates: { canonical: '/' + locale + '/' + legal, languages: getHreflangAlternates('/' + legal) },
  }
}
export default async function LegalDocument({params}: Props) {
  const {locale, legal} = await params
  if (!isValidLocale(locale) || !isLegalPage(legal)) notFound()
  const doc = LEGAL[locale][legal]
  const labels = {
    lv: { home:'Sākumlapa', contact:'Saziņa', google:'Google privātuma politika', transfers:'Google datu nosūtīšana' },
    ru: { home:'На главную', contact:'Контакты', google:'Политика конфиденциальности Google', transfers:'Передача данных Google' },
    en: { home:'Home', contact:'Contact', google:'Google privacy policy', transfers:'Google data transfers' },
  }[locale]
  return <article lang={locale} className="mx-auto max-w-3xl px-5 py-10 text-[#33232b] sm:px-8 sm:py-16">
    <a className="underline" href={'/'+locale}>{labels.home}</a>
    <nav aria-label="Language" className="mt-4 flex flex-wrap gap-4">
      {LOCALES.map(lang => <a key={lang} href={'/'+lang+'/'+legal} hrefLang={lang} aria-current={lang===locale?'page':undefined} className="underline">{lang.toUpperCase()}</a>)}
    </nav>
    <h1 className="my-8 font-serif text-4xl sm:text-5xl">{doc.title}</h1>
    {doc.sections.map(section => <section key={section.title} className="mb-6">
      <h2 className="mb-2 text-xl font-semibold">{section.title}</h2>
      <p className="leading-relaxed">{section.text}</p>
    </section>)}
    <p>{labels.contact}: Svetlana Petrova · <a className="underline" href={'tel:'+BUSINESS.phoneE164}>{BUSINESS.phoneDisplay}</a></p>
    {legal!=='terms' && <p className="mt-4 flex flex-wrap gap-4">
      <a className="underline" href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">{labels.google}</a>
      <a className="underline" href="https://business.safety.google/adsdatatransfers/" target="_blank" rel="noopener noreferrer">{labels.transfers}</a>
      <a className="underline" href="https://www.dvi.gov.lv/" target="_blank" rel="noopener noreferrer">Datu valsts inspekcija</a>
    </p>}
  </article>
}
