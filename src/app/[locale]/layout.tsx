import { LEGAL, LEGAL_PAGES } from '@/content/legal'
import { BUSINESS } from '@/lib/business'
import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { notFound } from 'next/navigation'
import { isValidLocale } from '@/lib/i18n'
import VisitorTracker from '@/components/VisitorTracker'
import CookieConsent from '@/components/CookieConsent'
import { isMeasurementId } from '@/lib/analytics'

// Public page metadata is defined by each page to avoid duplicated titles and URLs.
export const metadata: Metadata = {
  title: BUSINESS.name,
  robots: { index: true, follow: true },
}

export default async function LocaleLayout({ children, params }: {
  children: ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  if (!isValidLocale(locale)) notFound()
  const analyticsId = process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID
  return <>
    <main>{children}</main>
    <footer className="border-t border-[#f0dce4] bg-white px-5 pt-4 pb-24 text-center text-sm text-[#633b51] md:pb-4">
      <nav className="flex flex-wrap justify-center gap-x-5 gap-y-3">
        {LEGAL_PAGES.map(page => <a key={page} className="underline" href={'/'+locale+'/'+page}>{LEGAL[locale][page].title}</a>)}
      </nav>
    </footer>
    <VisitorTracker />
    {isMeasurementId(analyticsId) && <CookieConsent locale={locale} id={analyticsId} />}
  </>
}
