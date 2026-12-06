'use client'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { GOOGLE_REVIEW_COPY, type GoogleReviewExcerpt } from '@/content/site'
import { BUSINESS } from '@/lib/business'
import type { PublicReview } from '@/lib/review-input'
type Locale = 'ru' | 'lv' | 'en'
const copy = {
  ru: { eyebrow: 'Отзывы', intro: 'Ваши впечатления и личный опыт.', write: 'Оставить отзыв', more: 'Ещё отзывы', less: 'Свернуть', name: 'Имя или псевдоним', rating: 'Ваша оценка', review: 'Ваш отзыв', consent: 'Согласен(-на) на публикацию имени и текста отзыва. Не указывайте личные или медицинские данные.', send: 'Отправить отзыв', sending: 'Отправляем…', success: 'Спасибо! Отзыв отправлен на модерацию.', error: 'Не удалось отправить. Попробуйте позже.', limited: 'Слишком много запросов. Попробуйте позже.', cancel: 'Закрыть', site: 'Отзыв на сайте', google: 'Оставить отзыв в Google' },
  lv: { eyebrow: 'Atsauksmes', intro: 'Jūsu iespaidi un personīgā pieredze.', write: 'Atstāt atsauksmi', more: 'Vairāk atsauksmju', less: 'Rādīt mazāk', name: 'Vārds vai pseidonīms', rating: 'Jūsu vērtējums', review: 'Jūsu atsauksme', consent: 'Piekrītu vārda un atsauksmes publicēšanai. Lūdzu, nenorādiet personas vai medicīniskos datus.', send: 'Nosūtīt atsauksmi', sending: 'Nosūta…', success: 'Paldies! Atsauksme nosūtīta pārskatīšanai.', error: 'Neizdevās nosūtīt. Mēģiniet vēlāk.', limited: 'Pārāk daudz pieprasījumu. Mēģiniet vēlāk.', cancel: 'Aizvērt', site: 'Atsauksme vietnē', google: 'Atstāt atsauksmi Google' },
  en: { eyebrow: 'Reviews', intro: 'Your impressions and personal experiences.', write: 'Leave a review', more: 'More reviews', less: 'Show fewer', name: 'Name or nickname', rating: 'Your rating', review: 'Your review', consent: 'I agree to publication of my name and review. Please do not include personal or medical details.', send: 'Submit review', sending: 'Submitting…', success: 'Thank you! Your review has been submitted for moderation.', error: 'Could not submit. Please try again later.', limited: 'Too many requests. Please try again later.', cancel: 'Close', site: 'Website review', google: 'Leave a Google review' },
} as const
const inputClass = 'w-full rounded-2xl border border-[#dfbdcd] bg-white px-4 py-3 text-[#241e20] focus:outline-none focus:ring-2 focus:ring-[#ad6987]'
const buttonClass = 'inline-flex items-center justify-center rounded-full border border-[#dfbdcd] bg-white px-5 py-3 text-sm font-semibold text-[#33232b] hover:bg-[#fbeef3]'
export default function GoogleReviews({ locale }: { locale: Locale }) {
  const t = GOOGLE_REVIEW_COPY[locale], c = copy[locale]
  const translated = { ru: 'Переведено Google с латышского', lv: 'Google tulkojums no latviešu valodas', en: 'Translated from Latvian by Google' }[locale]
  const [reviews, setReviews] = useState<PublicReview[]>([])
  const [google, setGoogle] = useState<GoogleReviewExcerpt[]>([])
  const [enabled, setEnabled] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [sent, setSent] = useState(false)
  const [rating, setRating] = useState(0)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  useEffect(() => {
    let active = true
    fetch('/api/reviews', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(data => {
      if (active && data) { setReviews(data.reviews); if (Array.isArray(data.googleReviews)) setGoogle(data.googleReviews); setEnabled(data.enabled === true) }
    }).catch(() => {})
    return () => { active = false }
  }, [])
  useEffect(() => {
    if (!open) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = previous }
  }, [open])
  function showForm() {
    if (!dialog.current || dialog.current.open) return
    setSent(false); setStatus(''); dialog.current.showModal(); setOpen(true)
  }
  function closeForm() { if (!busy) dialog.current?.close() }
  const all = [...reviews.map(r => ({ id: r.id, quote: r.text, name: r.name, lang: r.locale.toUpperCase(), rating: r.rating, source: c.site })), ...google.map(r => ({ id: 'google-' + r.name, quote: r.quote, name: r.name, lang: r.lang, rating: r.rating, source: r.originalLang ? t.source + ' · ' + translated : t.source }))]
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    const form = e.currentTarget, data = new FormData(form)
    if (!rating) { setStatus(c.rating); return }
    setBusy(true); setStatus('')
    try {
      const res = await fetch('/api/reviews', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: data.get('name'), text: data.get('text'), rating, locale, consent: data.get('consent') === 'on', website: data.get('website') }) })
      if (!res.ok) { setStatus(res.status === 429 ? c.limited : c.error); return }
      form.reset(); setRating(0); setSent(true); setStatus(c.success)
    } catch { setStatus(c.error) } finally { setBusy(false) }
  }
  return <section id="reviews" aria-labelledby="google-reviews-heading" className="relative z-10 mx-auto max-w-7xl px-5 pb-12 md:px-10 md:pb-20">
    <div className="rounded-[2rem] border border-[#f0dce4] bg-white/95 p-5 shadow-sm backdrop-blur-sm sm:p-9">
      <div className="mx-auto mb-8 max-w-2xl text-center">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.24em] text-[#a05e78]">{c.eyebrow}</p>
        <h2 id="google-reviews-heading" className="font-serif text-4xl !text-[#241e20] sm:text-5xl">{t.title}</h2>
        <div aria-hidden="true" className="mx-auto mt-5 h-px w-14 bg-[#ad6987]" />
        <p className="mt-4 text-sm leading-6 text-[#594c53]">{c.intro}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {all.slice(0, expanded ? all.length : 3).map(item => <figure key={item.id} className="flex min-w-0 flex-col rounded-[1.65rem] border border-[#ead6de] bg-[#faf3f6] p-6 sm:p-7">
          <span aria-hidden="true" className="mb-2 select-none font-serif text-6xl leading-none text-[#d9b8c6]">“</span>
          <blockquote lang={item.lang.toLowerCase()} className="flex-1 whitespace-pre-wrap break-words text-base italic leading-8 text-[#4f4148]">{item.quote}</blockquote>
          <figcaption className="mt-5 flex flex-wrap items-end justify-between gap-2">
            <div className="min-w-0 break-words"><p className="font-semibold text-[#33232b]">{item.name}</p><p className="mt-1 text-xs text-[#78636d]">{item.source} · {item.lang}</p></div>
            {item.rating !== null && <span className="whitespace-nowrap tracking-wider text-[#95617a]" aria-label={item.rating + '/5'}>{'★'.repeat(item.rating)}{'☆'.repeat(5 - item.rating)}</span>}
          </figcaption>
        </figure>)}
      </div>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {all.length > 3 && <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)} className={buttonClass}>{expanded ? c.less : c.more}</button>}
        {enabled ? <button type="button" ref={trigger} aria-haspopup="dialog" aria-expanded={open} aria-controls="review-dialog" onClick={showForm} className="rounded-full bg-[#241e20] px-6 py-3 text-sm font-semibold text-white hover:bg-[#7e5267]">{c.write}</button> : <a className="rounded-full bg-[#241e20] px-6 py-3 text-sm font-semibold text-white hover:bg-[#7e5267]" href="https://search.google.com/local/writereview?placeid=ChIJS-9SPebF7kYR7-LRQgp4ifY" target="_blank" rel="noopener noreferrer">{c.google} ↗</a>}
        <a href={BUSINESS.googleReviewsUrl} target="_blank" rel="noopener noreferrer" className={buttonClass}>{t.all} ↗</a>
      </div>
      {enabled && <dialog ref={dialog} id="review-dialog" aria-labelledby="review-dialog-title" onCancel={e=>{if(busy)e.preventDefault()}} onClose={()=>{setOpen(false);trigger.current?.focus({preventScroll:true})}} onClick={e=>{if(e.target===e.currentTarget)closeForm()}} className="fixed inset-0 m-0 h-[100dvh] max-h-none w-screen max-w-none overflow-y-auto overscroll-contain bg-transparent p-3 text-[#241e20] backdrop:bg-black/50 sm:p-6">
        <div className="relative mx-auto my-2 max-w-lg rounded-[1.65rem] border border-[#ead6de] bg-white p-4 shadow-xl sm:my-8 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 id="review-dialog-title" className="font-serif text-2xl !text-[#241e20]">{c.write}</h2>
            <button type="button" aria-label={c.cancel} autoFocus disabled={busy} onClick={closeForm} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#dfbdcd] text-2xl">×</button>
          </div>
          {sent ? <div className="space-y-4"><p role="status" className="text-sm leading-6">{c.success}</p><button type="button" onClick={closeForm} className={buttonClass}>{c.cancel}</button></div> : <form id="review-form" onSubmit={submit} className="space-y-4">
        <label className="block text-sm font-medium">{c.name}<input name="name" required maxLength={60} className={'mt-2 ' + inputClass} /></label>
        <fieldset><legend className="text-sm font-medium">{c.rating}</legend><div className="mt-2 flex gap-1">{[1,2,3,4,5].map(n => <label key={n} className="relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl text-3xl text-[#95617a] focus-within:ring-2 focus-within:ring-[#ad6987]"><input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} required className="sr-only" aria-label={n + '/5'} /><span aria-hidden="true">{n <= rating ? '★' : '☆'}</span></label>)}</div></fieldset>
        <label className="block text-sm font-medium">{c.review}<textarea name="text" required minLength={10} maxLength={1500} rows={4} className={'mt-2 ' + inputClass} /></label>
        <div hidden><input name="website" tabIndex={-1} autoComplete="off" /></div>
        <label className="flex items-start gap-3 text-sm leading-6"><input name="consent" type="checkbox" required className="mt-1 h-5 w-5 shrink-0 accent-[#95617a]" />{c.consent}</label>
        <button type="submit" disabled={busy} className="w-full rounded-full bg-[#241e20] px-6 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy ? c.sending : c.send}</button>
        {status && <p role="alert" className="text-sm leading-6 text-red-700">{status}</p>}
      </form>}
        </div>
      </dialog>}
    </div>
  </section>
}
