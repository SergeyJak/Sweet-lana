'use client'
import { useState } from 'react'
import TrafficDashboard from '@/components/admin/TrafficDashboard'
import ReviewsAdmin from '@/components/admin/ReviewsAdmin'
const sections=[
 {id:'overview',label:'Обзор',description:'Посещаемость и динамика сайта',ready:true},
 {id:'booking',label:'Онлайн-запись',description:'Календарь, график работы и записи клиентов',ready:false},
 {id:'procedures',label:'Процедуры',description:'Услуги, описания, длительность и цены по кабинетам',ready:false},
 {id:'content',label:'Содержание сайта',description:'Тексты и SEO на LV, RU, EN',ready:false},
 {id:'photos',label:'Фотографии',description:'Галереи, фото до и после, документы',ready:false},
 {id:'reviews',label:'Отзывы',description:'Публикация и модерация отзывов',ready:true},
 {id:'notifications',label:'Оповещения',description:'Подтверждения и напоминания о визитах',ready:false},
] as const
type Section=typeof sections[number]['id']
export default function AdminDashboard(){
  const [section,setSection]=useState<Section>('overview')
  const [menu,setMenu]=useState(false)
  const active=sections.find(s=>s.id===section)!
  async function logout(){try{const r=await fetch('/api/auth/logout',{method:'POST'});if(r.ok)location.assign('/login?lang=ru')}catch{}}
  const navigation=<nav aria-label="Разделы управления" className="flex flex-col gap-1">{sections.map(s=><button key={s.id} type="button" aria-current={section===s.id?'page':undefined} onClick={()=>{setSection(s.id);setMenu(false)}} className={'flex items-center justify-between gap-2 rounded-xl px-4 py-3 text-left text-sm '+(section===s.id?'bg-white/15 text-white':'text-[#f4dce6] hover:bg-white/10')}><span>{s.label}</span>{!s.ready&&<span className="text-[10px] opacity-70">план</span>}</button>)}</nav>
  return <div className="min-h-screen bg-[#f7f2f4] text-[#33232b]">
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col overflow-y-auto bg-[#382630] p-5 text-white lg:flex">
      <a href="/admin" className="mb-8 block px-3 pt-3 text-xl font-semibold">Lana Sweet Perfect<span className="mt-1 block text-xs font-normal text-[#d9b8c6]">Управление сайтом</span></a>
      {navigation}<div className="mt-auto space-y-3 px-4 pt-8"><a href="/ru" target="_blank" rel="noopener noreferrer" className="block text-sm text-[#f4dce6]">Открыть сайт ↗</a><button type="button" onClick={logout} className="text-sm text-[#f4dce6]">Выйти</button></div>
    </aside>
    <div className="lg:ml-64">
      <div className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-[#ead6de] bg-[#382630] px-4 py-3 text-white lg:hidden">
        <span className="font-semibold">Lana Sweet Perfect</span><button type="button" aria-expanded={menu} onClick={()=>setMenu(!menu)} className="rounded-xl border border-white/30 px-4 py-2 text-sm">{menu?'Закрыть':'Меню'}</button>
      </div>
      {menu&&<div className="bg-[#382630] p-4 text-white lg:hidden">{navigation}<div className="mt-4 flex gap-4 px-4 text-sm"><a href="/ru" target="_blank" rel="noopener noreferrer">Открыть сайт ↗</a><button type="button" onClick={logout}>Выйти</button></div></div>}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-7 lg:px-10 lg:py-10">
        <div className="mb-6"><p className="mb-2 text-xs font-semibold uppercase tracking-widest text-[#95617a]">Панель управления</p><h1 className="text-3xl font-semibold text-[#33232b]">{active.label}</h1><p className="mt-2 text-sm text-[#78636d]">{active.description}</p></div>
        {section==='overview'?<TrafficDashboard/>:section==='reviews'?<ReviewsAdmin/>:<section className="rounded-2xl border border-[#ead6de] bg-white p-6"><p className="font-semibold">Запланировано</p><p className="mt-2 text-sm leading-6 text-[#78636d]">Раздел предусмотрен в структуре админки. Функциональность будет подключена на следующем этапе; текущие данные сайта не изменены.</p></section>}
      </main>
    </div>
  </div>
}
