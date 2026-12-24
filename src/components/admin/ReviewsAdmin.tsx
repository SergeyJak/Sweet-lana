'use client'
import { useEffect, useState } from 'react'
import type { ModerationReview, ReviewSource, ReviewStatus } from '@/lib/review-input'

const labels: Record<ReviewStatus,string> = { pending:'На модерации', published:'Опубликован', rejected:'Скрыт' }
const button = 'min-h-11 rounded-lg border border-[#dfbdcd] bg-white px-3 py-2 text-sm disabled:opacity-50'
export default function ReviewsAdmin() {
  const [items,setItems] = useState<ModerationReview[]>([])
  const [message,setMessage] = useState('')
  const [loading,setLoading] = useState(true)
  const [busy,setBusy] = useState(false)
  const [source,setSource] = useState<ReviewSource|'all'>('all')
  const [status,setStatus] = useState<ReviewStatus|'all'>('all')
  function login(){location.assign('/login?lang=ru&next='+encodeURIComponent(location.pathname+location.search))}
  const load = async () => {
    setLoading(true);setMessage('')
    try {
      const res = await fetch('/api/admin/reviews',{cache:'no-store'})
      if(res.status===401){login();return}
      if(!res.ok)throw new Error(res.status===404?'Отзывы отключены.':'Не удалось загрузить отзывы.')
      const data=await res.json()
      setItems(data.reviews)
    } catch(e){setMessage(e instanceof Error?e.message:'Не удалось загрузить отзывы.')}
    finally{setLoading(false)}
  }
  useEffect(()=>{void load()},[])
  async function moderate(item:ModerationReview,next:'published'|'rejected'){
    if(busy)return
    setBusy(true);setMessage('')
    try{
      const res=await fetch('/api/admin/reviews',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:item.id,source:item.source,status:next})})
      if(res.status===401){login();return}
      if(!res.ok)throw new Error()
      setItems(prev=>prev.map(r=>r.id===item.id&&r.source===item.source?{...r,status:next}:r))
    }catch{setMessage('Не удалось изменить статус. Попробуйте ещё раз.')}
    finally{setBusy(false)}
  }
  const visible=items.filter(r=>(source==='all'||r.source===source)&&(status==='all'||r.status===status))
  const count=(s:ReviewStatus)=>items.filter(r=>r.status===s).length
  return <section className="space-y-4">
    <p className="text-sm">Скрытые и отклонённые отзывы с сайта можно восстановить в течение 30 дней. Затем ежедневная очистка удалит их из базы.</p>
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm"><span>Всего: <strong>{items.length}</strong></span><span>На модерации: <strong>{count('pending')}</strong></span><span>Опубликовано: <strong>{count('published')}</strong></span><span>Скрыто: <strong>{count('rejected')}</strong></span></div>
    <div className="flex flex-wrap items-end gap-3">
      <label className="text-sm">Источник<select className={'mt-1 block '+button} value={source} onChange={e=>setSource(e.target.value as typeof source)}><option value="all">Все источники</option><option value="google">Google</option><option value="site">Сайт</option></select></label>
      <label className="text-sm">Статус<select className={'mt-1 block '+button} value={status} onChange={e=>setStatus(e.target.value as typeof status)}><option value="all">Все статусы</option><option value="pending">На модерации</option><option value="published">Опубликованные</option><option value="rejected">Скрытые</option></select></label>
      <button type="button" className={button} disabled={loading||busy} onClick={()=>void load()}>Обновить</button>
    </div>
    <p className="text-xs text-[#78636d]">Скрытие действует только на нашем сайте. Оригинал в Google не изменяется. Не скрывайте отзывы только из-за низкой оценки.</p>
    {message&&<p role="alert" className="text-sm text-red-700">{message}</p>}
    {loading&&<p role="status">Загрузка…</p>}
    {!loading&&!message&&!visible.length&&<p>Нет отзывов по выбранным фильтрам.</p>}
    {visible.map(item=><article key={item.source+':'+item.id} className="space-y-3 break-words rounded-xl border border-[#ead6de] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-semibold">{item.name}</p><span className="text-sm text-[#78636d]">{item.rating}/5 · {item.locale.toUpperCase()} · {item.source==='google'?'Google':'Сайт'}</span></div>
      <p className="whitespace-pre-wrap text-sm">{item.text}</p>
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-auto text-sm font-medium">{labels[item.status]}</span>
        {item.status!=='published'&&<button type="button" disabled={busy||loading} onClick={()=>void moderate(item,'published')} className={button}>{item.status==='pending'?'Опубликовать':'Вернуть на сайт'}</button>}
        {item.status!=='rejected'&&<button type="button" disabled={busy||loading} onClick={()=>void moderate(item,'rejected')} className={button}>{item.status==='pending'?'Отклонить':'Скрыть'}</button>}
      </div>
    </article>)}
  </section>
}
