import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { SERVICES, findService } from '@/content/services'
import { LOCALES, isValidLocale, getHreflangAlternates, getOpenGraphLocale } from '@/lib/i18n'
import { BUSINESS, buildWhatsAppUrl } from '@/lib/business'
import SiteHeader from '@/components/SiteHeader'
import ServiceLinks, { SERVICE_LABELS } from '@/components/ServiceLinks'

type Props = { params: Promise<{ locale: string; slug: string }> }
export function generateStaticParams() {
  return LOCALES.flatMap(locale => SERVICES.map(service => ({ locale, slug: service.slug })))
}

const references: Record<string, string> = {
  'facial-cleansing': 'https://www.aad.org/public/everyday-care/skin-care-basics/care/face-washing-101',
  'mesotherapy': 'https://pubmed.ncbi.nlm.nih.gov/34516073/',
  'polynucleotides': 'https://pubmed.ncbi.nlm.nih.gov/39645667/',
}

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {locale, slug} = await params
  const service = findService(slug)
  if (!isValidLocale(locale) || !service) return { robots: { index: false, follow: false } }
  const [,heading,description] = service[locale]
  const title = heading + ' | Sweet Perfect'
  const path = '/services/' + slug
  return {
    title, description,
    alternates: { canonical: '/' + locale + path, languages: getHreflangAlternates(path) },
    openGraph: {title, description, url: '/' + locale + path, type: 'website', siteName: BUSINESS.name, locale: getOpenGraphLocale(locale)},
    robots: {index:true,follow:true},
  }
}
export default async function ServicePage({params}: Props) {
  const {locale, slug} = await params
  const service = findService(slug)
  if (!isValidLocale(locale) || !service) notFound()
  const [name,heading,description,h1,p1,h2,p2] = service[locale]
  const labels = SERVICE_LABELS[locale]
  const reference = references[slug]
  return <div className="min-h-screen bg-[#fff9fb] text-[#241e20]" lang={locale}>
    <SiteHeader locale={locale} path={'/services/'+slug}/>
    <article className="mx-auto max-w-4xl space-y-6 px-5 py-8 sm:px-8 sm:py-12">
      <a href={'/'+locale} className="text-sm font-medium text-[#633b51] underline">{labels.home}</a>
      <section className="rounded-[2rem] border border-[#efdee5] bg-white p-6 sm:p-10">
        <p className="mb-3 text-sm font-semibold text-[#8b596d]">Sweet Perfect · Svetlana Petrova</p>
        <h1 className="break-words font-serif text-4xl !text-[#241e20] sm:text-5xl">{heading}</h1>
        <p className="mt-5 text-lg leading-8 text-[#4f4148]">{description}</p>
        <a href={buildWhatsAppUrl(name)} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex min-h-12 items-center rounded-full bg-[#633b51] px-6 py-3 text-sm font-semibold text-white">{labels.contact} · WhatsApp</a>
      </section>
      <section className="rounded-[2rem] border border-[#efdee5] bg-white p-6 sm:p-8">
        <h2 className="font-serif text-3xl !text-[#241e20]">{h1}</h2>
        <p className="mt-3 leading-7 text-[#4f4148]">{p1}</p>
        <h2 className="mt-7 font-serif text-3xl !text-[#241e20]">{h2}</h2>
        <p className="mt-3 leading-7 text-[#4f4148]">{p2}</p>
        <p className="mt-6 border-t border-[#efdee5] pt-4 text-sm leading-6 text-[#633b51]">{labels.note}</p>
        {reference && <a className="mt-3 inline-block text-sm underline" href={reference} target="_blank" rel="noopener noreferrer">{labels.source}</a>}
      </section>
      <section className="rounded-[2rem] border border-[#efdee5] bg-white p-6 sm:p-8">
        <h2 className="font-serif text-3xl !text-[#241e20]">{labels.locations}</h2>
        <p className="mt-3 leading-7">{labels.intro}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <a className="rounded-xl border border-[#efdee5] p-4 underline" href={'/'+locale+'/cabinet/imanta'}>Sweet Perfect · Imanta<br/>{BUSINESS.streetAddress}</a>
          <a className="rounded-xl border border-[#efdee5] p-4 underline" href={'/'+locale+'/cabinet/center'}>Liderm · {BUSINESS.centerStreetAddress}</a>
        </div>
        <a className="mt-5 inline-block text-sm underline" href={'tel:'+BUSINESS.phoneE164}>{BUSINESS.phoneDisplay}</a>
      </section>
      <ServiceLinks locale={locale} slugs={service.related} related/>
    </article>
  </div>
}
