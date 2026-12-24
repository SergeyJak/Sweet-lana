'use client'
import {useEffect,useRef,useState,type FormEvent} from 'react'
import { LEGAL } from '@/content/legal'
import { BUSINESS } from '@/lib/business'
import { rigaClock,addDays,type Cabinet } from '@/lib/booking-model'
import type {Locale} from '@/lib/i18n'
import BookingCalendar from '@/components/BookingCalendar'
type Availability={enabled:boolean;today:string;last:string;duration:number;slotDurations?:Record<string,Record<string,number>>;days:Record<string,string[]>}
const copy={
ru:{book:'Запись',title:'Онлайн-запись',close:'Закрыть',time:'Свободное время',empty:'В этом месяце нет свободных окон.',choose:'Выберите день',loading:'Загрузка…',name:'Имя',phone:'Телефон',note:'Дополнительная информация (необязательно)',hint:'Не указывайте медицинские данные. Имя и телефон нужны для организации визита. Данные записи хранятся до 90 дней после даты визита.',consent:'Я ознакомился(-ась) с условиями записи и политикой конфиденциальности.',send:'Отправить заявку',back:'Изменить время',done:'Заявка отправлена. Светлана свяжется с вами для подтверждения.',error:'Не удалось загрузить данные. Попробуйте ещё раз.',changed:'Длительность визита изменилась. Выберите время заново.',busy:'Это время уже недоступно. Выберите другое.',invalid:'Проверьте имя и номер телефона.',limit:'Слишком много заявок. Попробуйте позже.',retry:'Повторить',minutes:'мин',pending:'Запись требует подтверждения специалиста.'},
lv:{book:'Pieraksts',title:'Tiešsaistes pieraksts',close:'Aizvērt',time:'Brīvie laiki',empty:'Šajā mēnesī nav brīvu laiku.',choose:'Izvēlieties dienu',loading:'Ielādē…',name:'Vārds',phone:'Tālrunis',note:'Papildu informācija (nav obligāta)',hint:'Nenorādiet medicīniskos datus. Vārds un tālrunis ir nepieciešami vizītes organizēšanai. Pieraksta dati tiek glabāti līdz 90 dienām pēc vizītes.',consent:'Esmu iepazinies ar pieraksta noteikumiem un privātuma politiku.',send:'Nosūtīt pieteikumu',back:'Mainīt laiku',done:'Pieteikums nosūtīts. Svetlana sazināsies ar jums, lai apstiprinātu vizīti.',error:'Neizdevās ielādēt datus. Mēģiniet vēlreiz.',changed:'Vizītes ilgums ir mainījies. Izvēlieties laiku vēlreiz.',busy:'Šis laiks vairs nav pieejams. Izvēlieties citu.',invalid:'Pārbaudiet vārdu un tālruņa numuru.',limit:'Pārāk daudz pieteikumu. Mēģiniet vēlāk.',retry:'Atkārtot',minutes:'min',pending:'Pieraksts ir jāapstiprina speciālistam.'},
en:{book:'Book',title:'Online booking',close:'Close',time:'Available times',empty:'No available times this month.',choose:'Choose a day',loading:'Loading…',name:'Name',phone:'Phone',note:'Additional information (optional)',hint:'Do not include medical information. Your name and phone are needed to arrange the visit. Appointment data is retained for up to 90 days after the visit.',consent:'I have read the booking terms and privacy policy.',send:'Request appointment',back:'Change time',done:'Request sent. Svetlana will contact you to confirm your visit.',error:'Unable to load data. Please try again.',changed:'The appointment duration changed. Please select a time again.',busy:'This time is no longer available. Choose another.',invalid:'Check your name and phone number.',limit:'Too many requests. Try again later.',retry:'Retry',minutes:'min',pending:'Your appointment needs confirmation by the specialist.'}}
export default function CabinetBookingBar({locale,cabinet,whatsapp}:{locale:Locale;cabinet:Cabinet;whatsapp:string}){
 const c=copy[locale],center=cabinet==='center'
 const [data,setData]=useState<Availability|null>(null),[month,setMonth]=useState(''),[day,setDay]=useState(''),[slot,setSlot]=useState(''),[open,setOpen]=useState(false),[done,setDone]=useState(false),[loading,setLoading]=useState(false),[saving,setSaving]=useState(false),[error,setError]=useState(''),[revision,setRevision]=useState(0)
 const [duration,setDuration]=useState(60)
 const [draft,setDraft]=useState({name:'',phone:'',note:''})
 const dialog=useRef<HTMLDialogElement>(null)
 const current=useRef(0)
 useEffect(()=>{setMonth(rigaClock().date.slice(0,7))},[])
 useEffect(()=>{
   if(!month)return
   const seq=++current.current;setLoading(true)
   fetch('/api/appointments?cabinet='+cabinet+'&month='+month,{cache:'no-store'}).then(async r=>{if(!r.ok)throw Error();return r.json()}).then(v=>{if(seq===current.current)setData(v)}).catch(()=>{if(seq===current.current)setError(c.error)}).finally(()=>{if(seq===current.current)setLoading(false)})
   return()=>{current.current++}
 },[cabinet,month,revision,c.error])
 useEffect(()=>{if(!open)return;const previous=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{document.body.style.overflow=previous}},[open])
 function show(){setDraft({name:'',phone:'',note:''});setDay('');setSlot('');setDone(false);setError('');setRevision(n=>n+1);dialog.current?.showModal();setOpen(true)}
 function close(){if(!saving)dialog.current?.close()}
 async function submit(e:FormEvent<HTMLFormElement>){
   e.preventDefault();if(saving)return
   const f=new FormData(e.currentTarget);setSaving(true);setError('')
   try{
     const r=await fetch('/api/appointments',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({cabinet,date:day,start:slot,expectedDuration:duration,locale,name:f.get('name'),phone:f.get('phone'),note:f.get('note'),honeypot:f.get('website'),agreed:f.get('agreed')==='on'})})
     if(r.status===409){
       const result=await r.json().catch(()=>null)
       setSlot('')
       setRevision(n=>n+1)
       throw Error(result?.error==='duration_changed'?c.changed:c.busy)
     }
     if(r.status===429)throw Error(c.limit)
     if(r.status===400)throw Error(c.invalid)
     if(!r.ok)throw Error(c.error)
     setDone(true);setSlot('');setDay('');setRevision(n=>n+1)
   }catch(e){setError(e instanceof Error?e.message:c.error)}finally{setSaving(false)}
 }
 const today=data?.today||rigaClock().date,last=data?.last||addDays(today,60)
 return <>
   <nav aria-label="WhatsApp and Instagram" className={'fixed inset-x-0 bottom-0 z-40 grid gap-2 border-t p-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] shadow-lg backdrop-blur md:inset-x-auto md:bottom-6 md:right-6 md:flex md:flex-row md:rounded-2xl md:border '+(data?.enabled?'grid-cols-3 ':'grid-cols-2 ')+(center?'border-[#dac9b8] bg-[#fffaf4]/95':'border-[#e7cbd5] bg-white/95')}>
     {data?.enabled&&<button type="button" onClick={show} className="min-h-12 min-w-0 rounded-full bg-[#633b51] px-1 text-center text-xs font-semibold text-white sm:px-5 sm:text-sm">{c.book}</button>}
     <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="flex min-h-12 min-w-0 items-center justify-center rounded-full bg-[#241e20] px-1 text-xs font-semibold text-white sm:px-5 sm:text-sm">WhatsApp</a>
     <a href={BUSINESS.instagram} target="_blank" rel="noopener noreferrer" className={'flex min-h-12 min-w-0 items-center justify-center rounded-full border px-1 text-xs font-semibold sm:px-5 sm:text-sm '+(center?'border-[#c9a994] bg-[#f1dfd1] text-[#553b30]':'border-[#d9a3b7] bg-[#fceef4] text-[#241e20]')}>Instagram</a>
   </nav>
   <dialog ref={dialog} onClose={()=>setOpen(false)} onCancel={e=>{if(saving)e.preventDefault()}} onClick={e=>{if(e.target===e.currentTarget)close()}} aria-label={c.title} className="m-auto max-h-[90dvh] w-[calc(100%_-_1rem)] max-w-lg overflow-y-auto rounded-2xl bg-white p-0 text-[#33232b] shadow-xl backdrop:bg-black/50">
     <div className="space-y-4 p-4 sm:p-6">
       <div className="flex items-center justify-between gap-3"><div><h2 className="text-xl font-semibold">{c.title}</h2><p className="text-sm opacity-70">{center?`Liderm · ${BUSINESS.centerStreetAddress}`:'Sweet Perfect · Dammes iela 46A'}</p></div><button type="button" onClick={close} disabled={saving} aria-label={c.close} className="h-11 w-11 shrink-0 rounded-lg border text-xl">×</button></div>
       {done?<div role="status" className="space-y-4"><p>{c.done}</p><button type="button" onClick={close} className="min-h-11 w-full rounded-lg bg-[#633b51] text-white">{c.close}</button></div>:<>
         {error&&<p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
         {slot?<form onSubmit={submit} className="space-y-3">
           <p className="rounded-lg bg-[#f3e3eb] p-3 font-medium">{day} · {slot} · {duration} {c.minutes}</p>
           <button type="button" disabled={saving} onClick={()=>setSlot('')} className="min-h-11 text-sm underline">{c.back}</button>
           <label className="block text-sm">{c.name}<input name="name" autoComplete="name" value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})} required maxLength={80} className="mt-1 min-h-12 w-full rounded-lg border px-3 text-base"/></label>
           <label className="block text-sm">{c.phone}<input name="phone" type="tel" autoComplete="tel" value={draft.phone} onChange={e=>setDraft({...draft,phone:e.target.value})} placeholder="+371" required maxLength={24} className="mt-1 min-h-12 w-full rounded-lg border px-3 text-base"/></label>
           <label className="block text-sm">{c.note}<textarea name="note" value={draft.note} onChange={e=>setDraft({...draft,note:e.target.value})} maxLength={500} rows={2} className="mt-1 w-full rounded-lg border p-3 text-base"/></label>
           <div className="hidden" aria-hidden="true"><input name="website" tabIndex={-1} autoComplete="off"/></div>
           <p className="text-xs opacity-75">{c.hint}</p>
           <p className="flex flex-wrap gap-3 text-sm">{(['privacy','terms'] as const).map(page=><a key={page} href={'/'+locale+'/'+page} target="_blank" rel="noopener noreferrer" className="underline">{LEGAL[locale][page].title}</a>)}</p>
           <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="agreed" required className="mt-1"/>{c.consent}</label>
           <button disabled={saving} className="min-h-12 w-full rounded-lg bg-[#633b51] font-semibold text-white disabled:opacity-50">{saving?c.loading:c.send}</button>
         </form>:<>
           {month&&<BookingCalendar month={month} locale={locale} selected={day} active={d=>!loading&&Boolean(data?.days?.[d]?.length)} onSelect={setDay} onMonth={m=>{setMonth(m);setDay('');setError('')}} min={today.slice(0,7)} max={last.slice(0,7)}/>}
           {loading?<p role="status">{c.loading}</p>:error===c.error?<button type="button" onClick={()=>{setError('');setRevision(n=>n+1)}} className="min-h-11 underline">{c.retry}</button>:!Object.keys(data?.days||{}).length?<p>{c.empty}</p>:day?<div className="space-y-3"><strong>{day} · {c.time}</strong><div className="grid grid-cols-3 gap-2">{data?.days?.[day]?.map(t=><button type="button" key={t} onClick={()=>{setDuration(data?.slotDurations?.[day]?.[t]??data?.duration??60);setSlot(t)}} className="min-h-12 rounded-lg border border-[#d6b3c5] bg-[#faf2f6] font-medium">{t}{data?.slotDurations?.[day]?.[t]&&<small className="block text-xs">{data.slotDurations[day][t]} {c.minutes}</small>}</button>)}</div></div>:<p>{c.choose}</p>}
           <p className="text-xs opacity-75">{c.pending}</p>
         </>}
       </>}
     </div>
   </dialog>
 </>
}
