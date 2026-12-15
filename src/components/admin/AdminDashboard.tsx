'use client'
import { useEffect, useRef, useState } from 'react'
import TrafficDashboard from '@/components/admin/TrafficDashboard'
import BookingAdmin from '@/components/admin/BookingAdmin'
import DevicesAdmin from '@/components/admin/DevicesAdmin'
import ReviewsAdmin from '@/components/admin/ReviewsAdmin'
import { sections, resolveAdminSection, adminSectionUrl, DEFAULT_ADMIN_SECTION, type Section } from '@/lib/admin-navigation'

export default function AdminDashboard({initialSection=DEFAULT_ADMIN_SECTION}:{initialSection?:Section}){
  const [section,setSection]=useState<Section>(initialSection)
  const [devicesOpened,setDevicesOpened]=useState(initialSection==='procedures')
  const [menu,setMenu]=useState(false)
  const drawer=useRef<HTMLDialogElement>(null)
  const menuButton=useRef<HTMLButtonElement>(null)
  const active=sections.find(s=>s.id===section)!
  function closeMenu(){drawer.current?.close();setMenu(false)}
  function openMenu(){const dialog=drawer.current;if(dialog&&!dialog.open){dialog.showModal();setMenu(true)}}
  useEffect(()=>{
    function restore(){
      const next=resolveAdminSection(new URLSearchParams(location.search).get('section'))
      if(next==='procedures')setDevicesOpened(true)
      setSection(next)
      closeMenu()
    }
    const desktop=window.matchMedia('(min-width:1024px)')
    function resized(){if(desktop.matches)closeMenu()}
    window.addEventListener('popstate',restore)
    desktop.addEventListener('change',resized)
    return()=>{window.removeEventListener('popstate',restore);desktop.removeEventListener('change',resized)}
  },[])
  useEffect(()=>{
    if(!menu)return
    const previous=document.body.style.overflow
    document.body.style.overflow='hidden'
    return()=>{document.body.style.overflow=previous}
  },[menu])
  function choose(next:Section){
    closeMenu()
    if(next===section)return
    if(next==='procedures')setDevicesOpened(true)
    window.history.pushState(null,'',adminSectionUrl(next))
    setSection(next)
    window.scrollTo(0,0)
  }
  async function logout(){try{const r=await fetch('/api/auth/logout',{method:'POST'});if(r.ok)location.assign('/login?lang=ru')}catch{}}
  const navigation=<nav aria-label="Разделы управления" className="flex flex-col gap-1">{sections.map(s=><a key={s.id} href={adminSectionUrl(s.id)} aria-current={section===s.id?'page':undefined} onClick={e=>{if(e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();choose(s.id)}} className={'flex min-h-12 items-center justify-between gap-2 rounded-lg px-4 py-3 text-left text-sm '+(section===s.id?'bg-white/15 text-white font-semibold':'text-[#f4dce6] hover:bg-white/10')}><span>{s.label}</span>{!s.ready&&<span className="text-[10px] opacity-70">план</span>}</a>)}</nav>
  const actions=<div className="space-y-2 px-4 pt-5"><a href="/ru" target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center text-sm text-[#f4dce6]">Открыть сайт ↗</a><button type="button" onClick={logout} className="min-h-11 text-sm text-[#f4dce6]">Выйти</button></div>
  return <div className="min-h-screen bg-[#f7f2f4] text-[#33232b]">
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col overflow-y-auto bg-[#382630] p-5 text-white lg:flex">
      <div className="mb-6 px-3 pt-3 text-lg font-semibold">Lana Sweet Perfect<span className="mt-1 block text-xs font-normal text-[#d9b8c6]">Управление сайтом</span></div>
      {navigation}<div className="mt-auto">{actions}</div>
    </aside>
    <div className="lg:ml-64">
      <div className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-[#ead6de] bg-[#382630] px-4 py-2 text-white lg:hidden">
        <span className="min-w-0 truncate font-semibold">{active.label}</span><button ref={menuButton} type="button" aria-expanded={menu} aria-controls="admin-mobile-menu" onClick={openMenu} className="min-h-11 shrink-0 rounded-lg border border-white/30 px-4 text-sm">☰ Меню</button>
      </div>
      <dialog ref={drawer} id="admin-mobile-menu" aria-label="Меню админки" onClose={()=>{setMenu(false);if(menuButton.current?.getClientRects().length)menuButton.current.focus({preventScroll:true})}} onClick={e=>{if(e.target===e.currentTarget)closeMenu()}} className="fixed inset-0 m-0 h-[100dvh] max-h-none w-screen max-w-none bg-transparent p-0 backdrop:bg-black/40">
        <div className="ml-auto flex h-full w-[min(19rem,85vw)] flex-col overflow-y-auto bg-[#382630] p-4 text-white">
          <div className="mb-3 flex items-center justify-between gap-2"><span className="font-semibold">Разделы</span><button type="button" onClick={closeMenu} autoFocus aria-label="Закрыть меню" className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/30 text-2xl">×</button></div>
          {navigation}<div className="mt-auto">{actions}</div>
        </div>
      </dialog>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-7 lg:px-10 lg:py-10">
        <div className="mb-5"><h1 className="text-2xl font-semibold text-[#33232b]">{active.label}</h1><p className="mt-1 text-sm text-[#78636d]">{active.description}</p></div>
        {/* Keep the current device draft when switching sections without a page reload. */}
        {devicesOpened && <div hidden={section!=='procedures'}><DevicesAdmin/></div>}
        {section==='overview'?<TrafficDashboard/>:section==='reviews'?<ReviewsAdmin/>:section==='booking'?<BookingAdmin/>:section==='procedures'?null:<section className="rounded-2xl border border-[#ead6de] bg-white p-6"><p className="font-semibold">Запланировано</p><p className="mt-2 text-sm leading-6 text-[#78636d]">Раздел предусмотрен в структуре админки. Функциональность будет подключена на следующем этапе; текущие данные сайта не изменены.</p></section>}
      </main>
    </div>
  </div>
}
