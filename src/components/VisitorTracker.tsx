'use client'
import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import type { Locale } from '@/lib/i18n'
const consentKey='sweet-lana-traffic-consent'
const visitorKey='sweet-lana-traffic-visitor'
const sessionKey='sweet-lana-traffic-session'
const copy={
 ru:{title:'Статистика посещений',body:'Разрешить аналитику сайта? Она помогает понять, какие страницы полезны. Используем случайные идентификаторы на срок до 90 дней, без IP-адресов и рекламных трекеров.',yes:'Разрешить',no:'Только необходимое',settings:'Настройки аналитики'},
 lv:{title:'Apmeklējumu statistika',body:'Vai atļaut vietnes analītiku? Tā palīdz saprast, kuras lapas ir noderīgas. Izmantojam nejaušus identifikatorus līdz 90 dienām, bez IP adresēm un reklāmas izsekošanas.',yes:'Atļaut',no:'Tikai nepieciešamais',settings:'Analītikas iestatījumi'},
 en:{title:'Visitor statistics',body:'Allow site analytics? It helps us understand which pages are useful. We use random identifiers for up to 90 days, without IP addresses or advertising trackers.',yes:'Allow',no:'Essential only',settings:'Analytics settings'}
}
function source(){
  try {
    const host=new URL(document.referrer).hostname.toLowerCase()
    if(host===location.hostname) return 'direct'
    if(/(^|\.)google\.[a-z.]+$/.test(host)) return 'google'
    if(/(^|\.)bing\.com$/.test(host)) return 'bing'
    if(/(^|\.)facebook\.com$/.test(host)) return 'facebook'
    if(/(^|\.)instagram\.com$/.test(host)) return 'instagram'
    return 'other'
  } catch {return 'direct'}
}
function identity(){
  const now=Date.now()
  let v=JSON.parse(localStorage.getItem(visitorKey)||'null')
  if(!v || typeof v.id!=='string' || !Number.isFinite(v.created) || now-v.created>90*86400000) {
    v={id:crypto.randomUUID(),created:now};localStorage.setItem(visitorKey,JSON.stringify(v))
  }
  let s=JSON.parse(localStorage.getItem(sessionKey)||'null')
  if(!s || typeof s.id!=='string' || !Number.isFinite(s.last) || now-s.last>30*60000 || s.visitor!==v.id) s={id:crypto.randomUUID(),last:now,source:source(),visitor:v.id}
  s.last=now;localStorage.setItem(sessionKey,JSON.stringify(s))
  return {visitor:v.id,session:s.id,source:s.source}
}
export default function VisitorTracker({locale}:{locale:Locale}){
  const c=copy[locale],pathname=usePathname()
  const [enabled,setEnabled]=useState(false),[consent,setConsent]=useState<string|null>(null),[open,setOpen]=useState(false)
  const last=useRef('')
  useEffect(()=>{
    let active=true
    fetch('/api/traffic',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(d=>{
      if(!active||!d?.enabled)return
      setEnabled(true)
      try {const value=localStorage.getItem(consentKey);setConsent(value);setOpen(value!=='yes'&&value!=='no')} catch {setOpen(true)}
    }).catch(()=>{})
    return()=>{active=false}
  },[])
  useEffect(()=>{
    if(!enabled||consent!=='yes') {last.current='';return}
    function send(event:'view'|'contact',target=''){
      try{
        if(localStorage.getItem(consentKey)!=='yes')return
        void fetch('/api/traffic',{method:'POST',headers:{'Content-Type':'application/json'},keepalive:true,body:JSON.stringify({...identity(),page:pathname,event,target})}).catch(()=>{})
      }catch{}
    }
    if(last.current!==pathname){last.current=pathname;send('view')}
    function click(e:MouseEvent){
      if(!(e.target instanceof Element))return
      const href=e.target.closest('a')?.getAttribute('href')||''
      let target=''
      if(href.startsWith('tel:'))target='tel'
      else if(href.startsWith('mailto:'))target='email'
      else {try {const u=new URL(href,location.origin);if(u.hostname==='wa.me'||u.hostname.endsWith('.whatsapp.com'))target='whatsapp';else if(u.hostname==='instagram.com'||u.hostname.endsWith('.instagram.com'))target='instagram';else if(u.hostname==='maps.google.com'||u.hostname==='www.google.com'&&u.pathname.startsWith('/maps'))target='maps'}catch{}}
      if(target)send('contact',target)
    }
    document.addEventListener('click',click)
    return()=>document.removeEventListener('click',click)
  },[enabled,consent,pathname])
  function choose(value:'yes'|'no'){
    try{localStorage.setItem(consentKey,value);if(value==='no'){localStorage.removeItem(visitorKey);localStorage.removeItem(sessionKey)}}catch{}
    setConsent(value);setOpen(false)
  }
  if(!enabled)return null
  return <>
    <div className="relative z-10 bg-white/95 px-5 pb-28 pt-3 text-center"><button type="button" onClick={()=>setOpen(true)} className="text-xs underline text-[#68545e]">{c.settings}</button></div>
    {open&&<aside aria-label={c.title} className="fixed inset-x-3 bottom-24 z-[90] mx-auto max-w-lg rounded-2xl border border-[#ead6de] bg-white p-4 text-[#33232b] shadow-lg sm:bottom-5">
      <p className="font-semibold">{c.title}</p><p className="mt-1 text-xs leading-5">{c.body}</p>
      <div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={()=>choose('no')} className="rounded-full border border-[#dfbdcd] px-4 py-2 text-sm">{c.no}</button><button type="button" onClick={()=>choose('yes')} className="rounded-full bg-[#241e20] px-4 py-2 text-sm text-white">{c.yes}</button></div>
    </aside>}
  </>
}
