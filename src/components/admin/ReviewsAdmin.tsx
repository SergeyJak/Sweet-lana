'use client'
import { useEffect, useState } from 'react'
import type { PublicReview } from '@/lib/review-input'
type Item = PublicReview & { status: 'pending' | 'published' }
export default function ReviewsAdmin() {
  const [items, setItems] = useState<Item[]>([])
  const [message, setMessage] = useState('Loading…')
  const [busy, setBusy] = useState(false)
  const load = async () => {
    try {
      const res = await fetch('/api/admin/reviews', { cache: 'no-store' })
      if (res.status === 401) { location.assign('/login?lang=ru&next='+encodeURIComponent(location.pathname+location.search)); return }
      if (!res.ok) throw new Error(res.status === 404 ? 'Reviews are disabled.' : 'Unable to load reviews.')
      setItems((await res.json()).reviews)
      setMessage('')
    } catch (e) { setMessage(e instanceof Error ? e.message : 'Unable to load reviews.') }
  }
  useEffect(() => { void load() }, [])
  async function moderate(id: string, status: 'published' | 'rejected') {
    setBusy(true)
    try {
      const res = await fetch('/api/admin/reviews', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status }) })
      if (res.status === 401) { location.assign('/login?lang=ru&next='+encodeURIComponent(location.pathname+location.search)); return }
      if (!res.ok) throw new Error('Unable to update review.')
      await load()
    } catch { setMessage('Unable to update review.') } finally { setBusy(false) }
  }
  return <section className="space-y-4">
    <h2 className="font-serif text-3xl">Reviews</h2>
    <p>Check for spam or personal information before publishing. Do not reject reviews solely for their rating.</p>
    {message && <p role="status">{message}</p>}
    {!message && !items.length && <p>No reviews to moderate.</p>}
    {items.map(item => <article key={item.id} className="admin-card space-y-3 p-5 break-words">
      <p className="font-semibold">{item.name} · {item.locale.toUpperCase()} · {item.rating}/5 · {item.status}</p>
      <p className="whitespace-pre-wrap">{item.text}</p>
      <div className="flex flex-wrap gap-3">
        {item.status === 'pending' && <button type="button" disabled={busy} onClick={() => moderate(item.id, 'published')} className="admin-button-primary px-4 py-2">Publish</button>}
        <button type="button" disabled={busy} onClick={() => moderate(item.id, 'rejected')} className="rounded border px-4 py-2">{item.status === 'published' ? 'Unpublish' : 'Reject'}</button>
      </div>
    </article>)}
  </section>
}
