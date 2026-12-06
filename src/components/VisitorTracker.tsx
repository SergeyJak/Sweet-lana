'use client'
import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'

export default function VisitorTracker(){
  const pathname=usePathname()
  const [enabled,setEnabled]=useState(false)
  useEffect(()=>{
    try { for(const key of ['sweet-lana-traffic-consent','sweet-lana-traffic-visitor','sweet-lana-traffic-session']) localStorage.removeItem(key) } catch {}
    let active=true
    fetch('/api/traffic',{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'}).then(r=>r.ok?r.json():null).then(d=>{if(active&&d?.enabled)setEnabled(true)}).catch(()=>{})
    return()=>{active=false}
  },[])
  useEffect(()=>{
    if(!enabled)return
    function click(e:MouseEvent){
      if(!(e.target instanceof Element))return
      const href=e.target.closest('a')?.getAttribute('href')||''
      let target=''
      if(href.startsWith('tel:'))target='tel'
      else if(href.startsWith('mailto:'))target='email'
      else {try {const u=new URL(href,location.origin);if(u.hostname==='wa.me'||u.hostname.endsWith('.whatsapp.com'))target='whatsapp';else if(u.hostname==='instagram.com'||u.hostname.endsWith('.instagram.com'))target='instagram';else if(u.hostname==='maps.google.com'||u.hostname==='www.google.com'&&u.pathname.startsWith('/maps'))target='maps'}catch{}}
      if(target)void fetch('/api/traffic',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',referrerPolicy:'no-referrer',keepalive:true,body:JSON.stringify({page:pathname,event:'contact',target})}).catch(()=>{})
    }
    document.addEventListener('click',click)
    return()=>document.removeEventListener('click',click)
  },[enabled,pathname])
  return null
}
