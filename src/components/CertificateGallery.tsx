'use client'

import { useEffect, useRef, useState } from 'react'
import type { Certificate } from '@/content/certificates'
import type { Locale } from '@/lib/i18n'

const groups = ['primary', 'additional'] as const
const labels = {
  ru: {
    primary: 'Основное образование',
    additional: 'Дополнительное образование и профессиональное развитие',
    empty: 'Здесь будут опубликованы сертификаты о дополнительном обучении.',
    close: 'Закрыть',
    validUntil: 'Действителен до',
  },
  lv: {
    primary: 'Pamatizglītība un profesionālā kvalifikācija',
    additional: 'Papildu izglītība un profesionālā pilnveide',
    empty: 'Šeit tiks publicēti papildu mācību sertifikāti.',
    close: 'Aizvērt',
    validUntil: 'Derīgs līdz',
  },
  en: {
    primary: 'Education and professional qualifications',
    additional: 'Further education and professional development',
    empty: 'Certificates from further training will be published here.',
    close: 'Close',
    validUntil: 'Valid until',
  },
} as const

export default function CertificateGallery({ certificates, locale }: { certificates: Certificate[]; locale: Locale }) {
  const [selected, setSelected] = useState<Certificate | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const copy = labels[locale]

  useEffect(() => {
    if (selected) dialog.current?.showModal()
  }, [selected])

  return (
    <>
      <div className="space-y-10">
        {groups.map(group => {
          const items = certificates.filter(item => item.group === group)

          return (
            <section key={group} aria-labelledby={`certificates-${group}`} className={group === 'additional' ? 'border-t border-[#efdae3] pt-10' : undefined}>
              <h2 id={`certificates-${group}`} className="font-serif text-3xl !text-[#241e20]">
                {copy[group]}
              </h2>
              {items.length ? (
                <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map(item => (
                    <article key={item.id} className="flex h-full flex-col overflow-hidden rounded-[1.5rem] border border-[#efdae3] bg-white shadow-sm">
                      <button type="button" aria-label={item.title[locale]} aria-haspopup="dialog" onClick={() => setSelected(item)}
                        className="block w-full cursor-zoom-in bg-[#faf5f6] focus-visible:outline focus-visible:-outline-offset-4 focus-visible:outline-[#88556a]">
                        <img src={item.preview} alt="" loading="lazy" className="aspect-[4/3] w-full object-contain p-3" />
                      </button>
                      <div className="flex flex-1 flex-col border-t border-[#f0dce4] p-5">
                        <h3 className="font-serif text-xl !text-[#241e20]">{item.title[locale]}</h3>
                        <p className="mt-2 text-sm text-[#63545d]">{item.institution}</p>
                        <p className="mt-auto pt-1 text-sm text-[#63545d]">{item.validUntil ? `${copy.validUntil} ${item.validUntil}` : (item.completedOn ?? item.year)}</p>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-[#665760]">{copy.empty}</p>
              )}
            </section>
          )
        })}
      </div>
      <dialog ref={dialog} aria-label={selected?.title[locale]} onClose={() => setSelected(null)}
        className="m-auto max-h-[95dvh] w-[calc(100%-2rem)] max-w-5xl rounded-2xl bg-[#241e20] p-3 backdrop:bg-black/85">
        {selected && (
          <div className="flex flex-col items-end gap-3">
            <form method="dialog">
              <button className="rounded-full bg-white px-5 py-3 text-sm font-semibold text-[#241e20]">{copy.close} ×</button>
            </form>
            <img src={selected.image} alt={selected.title[locale]} className="max-h-[80dvh] w-full object-contain" />
          </div>
        )}
      </dialog>
    </>
  )
}
