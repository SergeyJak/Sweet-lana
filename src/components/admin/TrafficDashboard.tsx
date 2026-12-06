'use client'
import { useEffect,useState } from 'react'
import type { TrafficSummary } from '@/lib/admin-traffic'
export default function TrafficDashboard(){
  const [days,setDays]=useState(30),[data,setData]=useState<TrafficSummary|null>(null),[message,setMessage]=useState(''),[refresh,setRefresh]=useState(0)
  useEffect(()=>{
    let active=true;setMessage('Загрузка…');setData(null)
    fetch('/api/admin/traffic?days='+days,{cache:'no-store'}).then(async r=>{
      if(r.status===401){location.assign('/login?lang=ru&next='+encodeURIComponent(location.pathname+location.search));return null}
      if(!r.ok)throw new Error(r.status===404?'Сбор статистики пока выключен.':'Не удалось получить статистику.')
      return r.json()
    }).then(d=>{if(active&&d){setData(d);setMessage('')}}).catch(e=>{if(active)setMessage(e.message)})
    return()=>{active=false}
  },[days,refresh])
  const stats=data?[['Просмотры страниц',data.views],['Переходы к контактам',data.contactClicks]]:null
  const max=Math.max(1,...(data?.trend.map(t=>t.views)||[]))
  const groups=data?[{title:'Страницы',rows:data.pages},{title:'Источники',rows:data.sources},{title:'Устройства',rows:data.devices},{title:'Контакты',rows:data.contacts}]:[]
  const labels:Record<string,string>={direct:'Прямой / неизвестный',internal:'Внутренние переходы',other:'Другие сайты',desktop:'Компьютер',mobile:'Телефон',tablet:'Планшет',tel:'Телефон',maps:'Google Maps',whatsapp:'WhatsApp',instagram:'Instagram',email:'Email'}
  return <section className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex flex-wrap gap-2" aria-label="Период">{[7,14,30,90].map(n=><button type="button" key={n} aria-pressed={days===n} onClick={()=>setDays(n)} className={'rounded-full border px-4 py-2 text-sm '+(days===n?'border-[#573747] bg-[#573747] text-white':'border-[#ead6de] bg-white')}>{n} дн.</button>)}</div><button type="button" className="rounded-full border border-[#ead6de] bg-white px-4 py-2 text-sm" onClick={()=>setRefresh(n=>n+1)}>Обновить</button></div>
    {message&&<p role="status" className="rounded-2xl border border-[#ead6de] bg-white p-5">{message}</p>}
    {data&&<>
      <div className="grid grid-cols-2 gap-3 sm:max-w-xl">{stats?.map(([label,value])=><div key={label} className="rounded-2xl border border-[#ead6de] bg-white p-4"><p className="text-xs text-[#78636d]">{label}</p><p className="mt-2 text-3xl font-semibold tabular-nums text-[#33232b]">{Number(value).toLocaleString('ru-RU')}</p></div>)}</div>
      <div className="rounded-2xl border border-[#ead6de] bg-white p-5"><h2 className="font-semibold">Динамика просмотров</h2><div className="mt-5 flex h-36 items-end gap-[2px]" role="img" aria-label={'Всего '+data.views+' просмотров за '+days+' дней'}>{data.trend.map(t=><div key={t.date} title={t.date+': '+t.views} className="min-w-0 flex-1 rounded-t bg-[#b7839c]" style={{height:Math.max(1,t.views/max*100)+'%'}}/>)}</div><div className="mt-2 flex justify-between text-xs text-[#78636d]"><span>{data.trend[0]?.date}</span><span>{data.trend[data.trend.length - 1]?.date}</span></div></div>
      <div className="grid gap-4 md:grid-cols-2">{groups.map(g=><div key={g.title} className="min-w-0 rounded-2xl border border-[#ead6de] bg-white p-5"><h2 className="mb-3 font-semibold">{g.title}</h2>{g.rows.length?g.rows.map(r=><div key={r.name} className="flex items-center justify-between gap-3 border-b border-[#f1e7eb] py-2 text-sm last:border-0"><span className="min-w-0 break-all">{labels[r.name]||r.name}</span><span className="tabular-nums">{r.count}</span></div>):<p className="text-sm text-[#78636d]">Пока нет данных</p>}</div>)}</div>
      <p className="text-xs leading-5 text-[#78636d]">Агрегированные запросы страниц и переходы к контактам, без идентификаторов посетителей. Уникальные посетители и сессии не измеряются. Источники и устройства по запросам страниц. Дни по времени Риги, хранение {data.retentionDays} дней. Известные боты и предзагрузки исключаются; кешированные запросы могут не учитываться. Исторические данные до перехода на новый счётчик включают только ранее согласившихся посетителей.</p>
    </>}
  </section>
}
