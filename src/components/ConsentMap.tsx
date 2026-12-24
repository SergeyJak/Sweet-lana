'use client'
import { useState } from 'react'
import type { Locale } from '@/lib/i18n'
export default function ConsentMap({ locale, title, src, className }: { locale: Locale; title: string; src: string; className: string }) {
  const [loaded, setLoaded] = useState(false)
  const label = {lv:'Ielādēt Google karti (dati tiks nosūtīti Google)',ru:'Загрузить карту (данные будут переданы Google)',en:'Load Google map (data will be sent to Google)'}[locale]
  return loaded ? <iframe title={title} src={src} className={className} referrerPolicy="no-referrer" allowFullScreen /> : <button type="button" className={className} onClick={() => setLoaded(true)}>{label}</button>
}
