'use client'
import {useEffect,useRef,useState,type FormEvent} from 'react'
import BookingCalendar from '@/components/BookingCalendar'
import BookingHoursEditor from '@/components/admin/BookingHoursEditor'
import {BookingDurationField,BookingTimeField,bookingFieldLabel,bookingFieldSurface} from '@/components/admin/BookingTimePicker'
import {type Cabinet,type Schedule,type Interval,type Appointment,rigaClock,addDays,parseIntervals,adminDateForMonth,weekday} from '@/lib/booking-model'
type DayData={schedule:Schedule;custom:Interval[]|null;intervals:Interval[];appointments:Appointment[];pending:Appointment[];counts:Record<string,number>;today:string}
const statusLabels={pending:'Ожидает подтверждения',confirmed:'Подтверждена',cancelled:'Отменена',expired:'Срок подтверждения истёк'}
const box='rounded-xl border border-[#ead6de] bg-white p-4'
const btn='min-h-11 rounded-lg border border-[#d9bac9] px-3 py-2 text-sm disabled:opacity-40'
const primary='min-h-11 rounded-lg bg-[#633b51] px-4 py-2 text-sm font-medium text-white disabled:opacity-40'
function BookingDateField({initial,today,disabled}:{initial:string;today:string;disabled:boolean}){
 const [value,setValue]=useState(initial)
 return <label className="block min-w-0">
   <span className={bookingFieldLabel}>Дата</span>
   <span data-testid="manual-date-field" className={bookingFieldSurface+' relative justify-between gap-1 focus-within:ring-2 focus-within:ring-[#633b51] '+(disabled?'opacity-45':'')}>
     <span aria-hidden="true" className="whitespace-nowrap">{value?value.split('-').reverse().join('.'):'Выбрать'}</span>
     <span aria-hidden="true" className="text-[#927587]">⌄</span>
     <input type="date" aria-label="Дата" name="date" value={value} onChange={e=>setValue(e.target.value)} min={today} max={addDays(today,366)} required disabled={disabled}
       className="absolute inset-0 h-full w-full min-w-0 cursor-pointer opacity-0 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:w-full"/>
   </span>
 </label>
}
export default function BookingAdmin(){
 const [cabinet,setCabinet]=useState<Cabinet>('imanta'),[date,setDate]=useState(()=>rigaClock().date),[loaded,setLoaded]=useState<{key:string;data:DayData}|null>(null),[revision,setRevision]=useState(0),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true),[message,setMessage]=useState(''),[editDay,setEditDay]=useState(false),[manual,setManual]=useState(false),[moving,setMoving]=useState<Appointment|null>(null)
 const requestKey=cabinet+'/'+date+'/'+revision
 const data=loaded?.key===requestKey?loaded.data:null
 const writing=useRef(false),dayPanel=useRef<HTMLDivElement>(null),scrollToDay=useRef(false)
 useEffect(()=>{let active=true;setLoading(true);setMoving(null);setManual(false)
 fetch('/api/admin/appointments?cabinet='+cabinet+'&date='+date,{cache:'no-store'}).then(async r=>{if(r.status===401){location.assign('/login?lang=ru&next='+encodeURIComponent(location.pathname+location.search));return null}if(!r.ok)throw Error('Не удалось загрузить календарь.');return r.json()}).then((d:DayData|null)=>{if(active&&d)setLoaded({key:requestKey,data:d})}).catch(e=>{if(active)setMessage(e.message)}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[cabinet,date,requestKey])
 useEffect(()=>{
   if(!data||!editDay||!scrollToDay.current)return
   scrollToDay.current=false
   dayPanel.current?.scrollIntoView({block:'start'})
 },[data,editDay])
 function change(c:Cabinet,d:string,openDay=false){
   if(writing.current)return
   setMessage('');setCabinet(c);setDate(d);setEditDay(openDay)
   scrollToDay.current=openDay
   if(openDay&&c===cabinet&&d===date&&editDay&&dayPanel.current){
     scrollToDay.current=false
     dayPanel.current.scrollIntoView({block:'start'})
   }
 }
 async function save(payload:Record<string,unknown>,apply?:(previous:DayData)=>DayData){
   if(writing.current)return
   writing.current=true;setBusy(true);setMessage(apply?'Сохраняю…':'')
   try{const r=await fetch('/api/admin/appointments',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...payload,cabinet})})
     if(r.status===401){location.assign('/login?lang=ru&next='+encodeURIComponent(location.pathname+location.search));return}
     if(!r.ok){
       const result=r.status===409?await r.json().catch(()=>null):null
       if(result?.error==='expired'){
         setRevision(n=>n+1)
         throw Error('Срок подтверждения истёк. Это окно больше не зарезервировано.')
       }
       throw Error(r.status===409?'Время пересекается с другой записью этого кабинета.':r.status===400?'Проверьте введённые данные.':'Не удалось сохранить.')
     }
     if(apply)setLoaded(previous=>previous?.key===requestKey?{...previous,data:apply(previous.data)}:previous)
     else setRevision(n=>n+1)
     setMessage('Сохранено')
   }catch(e){setMessage(e instanceof Error?e.message:'Не удалось сохранить.')}finally{writing.current=false;setBusy(false)}
 }
 function saveHours(intervals:Interval[]){
   if(!data||date<data.today)return
   const normalized=parseIntervals(intervals)
   if(!normalized){setMessage('Не удалось сохранить: проверьте часы приёма.');return}
   void save({action:'day',date,intervals:normalized},d=>({...d,custom:normalized,intervals:normalized}))
 }
 function saveSettings(change:Partial<Pick<Schedule,'enabled'|'duration'>>){
   if(!data)return
   void save({action:'settings',settings:change},d=>({...d,schedule:{...d.schedule,...change}}))
 }
 const today=data?.today||rigaClock().date
 function appointmentForm(e:FormEvent<HTMLFormElement>){e.preventDefault();const f=new FormData(e.currentTarget);void save(moving?{action:'reschedule',id:moving.id,date:f.get('date'),start:f.get('start')}:{action:'manual',date:f.get('date'),start:f.get('start'),name:f.get('name'),phone:f.get('phone'),note:f.get('note'),locale:'ru',duration:Number(f.get('duration'))})}
 return <div className="space-y-4">
   <div className="flex flex-wrap gap-2">{(['imanta','center'] as const).map(c=><button type="button" key={c} disabled={busy} onClick={()=>change(c,date)} aria-pressed={cabinet===c} className={cabinet===c?primary:btn}>{c==='imanta'?'Imanta':'Liderm'}</button>)}<button type="button" disabled={busy} className={btn} onClick={()=>{if(!writing.current){setMessage('');setRevision(n=>n+1)}}}>Обновить</button></div>
   {data&&data.pending.length>0&&<section className={box}><h2 className="mb-3 font-semibold">Новые заявки · {data.pending.length}</h2><div className="space-y-2">{data.pending.map(a=><div key={a.id} className="flex flex-wrap items-center justify-between gap-2 border-b pb-2"><button type="button" disabled={busy} onClick={()=>change(cabinet,a.date,true)} className="text-left text-sm underline">{a.date} {a.start} · {a.name}</button><button type="button" disabled={busy} onClick={()=>save({action:'confirmed',id:a.id})} className={primary}>Подтвердить</button></div>)}</div></section>}
   <section aria-label="Календарь расписания" className={box+' space-y-3'}>
     {data&&<div className="flex flex-wrap items-center justify-between gap-2">
       <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={data.schedule.enabled} disabled={busy} onChange={e=>saveSettings({enabled:e.target.checked})}/>Разрешить онлайн-запись</label>
       <BookingDurationField label="Длительность по умолчанию" value={data.schedule.duration} max={240} disabled={busy} onChange={duration=>saveSettings({duration})}/>
     </div>}
     <BookingCalendar month={date.slice(0,7)} locale="ru" selected={date} active={d=>d>=addDays(today,-90)&&d<=addDays(today,366)} onSelect={d=>change(cabinet,d,true)} onMonth={m=>change(cabinet,adminDateForMonth(m,today))} min={addDays(today,-90).slice(0,7)} max={addDays(today,366).slice(0,7)} counts={data?.counts} disabled={busy}/>
     {(!editDay||!data)&&<p role="status" className="text-sm text-[#5f4b57]">{message}</p>}
     {!data?(loading?<p>Загрузка…</p>:<p>Календарь недоступен.</p>):editDay?<div ref={dayPanel} className="scroll-mt-20 space-y-3 border-t border-[#ead6de] pt-3">
       <div className="flex flex-wrap items-center justify-between gap-2">
         <h2 className="font-semibold">Часы · {date.split('-').reverse().join('.')}</h2>
         <button type="button" disabled={busy||date<today||data.intervals.length===0} onClick={()=>saveHours([])} className={btn}>Закрыть день</button>
       </div>
       <p role="status" className="text-sm text-[#5f4b57]">{message}</p>
       {date<today?<p className="text-sm opacity-70">Прошедший день нельзя изменить.</p>:<p className="text-xs opacity-70">Изменения сохраняются автоматически. Записи клиентов не удаляются.</p>}
       <BookingHoursEditor key={cabinet+'/'+date} value={data.intervals} duration={data.schedule.duration} templateHours={data.schedule.week[weekday(date)]}
         reserved={data.appointments.filter(a=>a.status==='pending'||a.status==='confirmed').map(({start,end})=>({start,end}))}
         disabled={busy||date<today} onChange={saveHours}/>
     </div>:<p className="text-sm opacity-70">Нажмите на день, чтобы выставить часы.</p>}
   </section>
   {data&&<>
     <section className={box+' space-y-3'}>
       <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">Дневник записей</h2><button type="button" disabled={busy||date<today} onClick={()=>{setMoving(null);setManual(v=>!v)}} className={primary}>+ Запись</button></div>
       {data.appointments.length===0&&<p className="text-sm opacity-70">Записей нет.</p>}
       {data.appointments.map(a=><article key={a.id} className="space-y-2 rounded-lg border p-3"><div className="flex flex-wrap justify-between gap-2"><strong>{a.start}–{a.end} · {a.name}</strong><span className="text-xs">{statusLabels[a.status]}</span></div><a href={'tel:'+a.phone} className="text-sm underline">{a.phone}</a>{a.note&&<p className="whitespace-pre-wrap break-words text-sm">{a.note}</p>}{(a.status==='pending'||a.status==='confirmed')&&<div className="flex flex-wrap gap-2">{a.status==='pending'&&<button type="button" disabled={busy} onClick={()=>save({action:'confirmed',id:a.id})} className={primary}>Подтвердить</button>}<button type="button" disabled={busy} onClick={()=>{setManual(false);setMoving(a)}} className={btn}>Перенести</button><button type="button" disabled={busy} onClick={()=>{if(window.confirm('Отменить запись?'))void save({action:'cancelled',id:a.id})}} className={btn}>Отменить</button></div>}</article>)}
       {(manual||moving)&&<form key={moving?.id||'manual'} onSubmit={appointmentForm} aria-label={moving?'Перенос записи':'Ручная запись'} className="space-y-4 border-t border-[#ead6de] pt-4 font-sans">
         <h3 className="font-sans text-base font-semibold">{moving?'Перенести: '+moving.name:'Ручная запись'}</h3>
         <div className={'grid grid-cols-2 items-start gap-2 sm:gap-3 '+(moving?'':'sm:grid-cols-3')}>
           <BookingDateField initial={moving?.date||date} today={today} disabled={busy}/>
           <BookingTimeField stacked label="Время" name="start" initial={moving?.start||'09:00'} disabled={busy}/>
           {!moving&&<div className="col-span-2 min-w-0 sm:col-span-1"><BookingDurationField stacked label="Длительность" name="duration" initial={data.schedule.duration} disabled={busy}/></div>}
         </div>
         {!moving&&<div className="grid gap-3 sm:grid-cols-2">
           <label className="block min-w-0"><span className={bookingFieldLabel}>Имя</span><input name="name" required maxLength={80} autoComplete="name" className={bookingFieldSurface+' font-normal text-[#33232b]'}/></label>
           <label className="block min-w-0"><span className={bookingFieldLabel}>Телефон</span><input name="phone" required type="tel" maxLength={24} autoComplete="tel" className={bookingFieldSurface+' font-normal text-[#33232b]'}/></label>
           <label className="block min-w-0 sm:col-span-2"><span className={bookingFieldLabel}>Комментарий <span className="font-normal text-[#78636d]">(необязательно)</span></span><textarea name="note" maxLength={500} rows={2} className="block min-h-16 w-full resize-y rounded-xl border border-[#dfcbd5] bg-white p-2.5 text-base"/></label>
         </div>}
         <div className="flex flex-wrap gap-2"><button disabled={busy} className={primary}>Сохранить</button><button type="button" onClick={()=>{setMoving(null);setManual(false)}} className={btn}>Закрыть</button></div>
       </form>}
     </section>
     <p className="text-xs opacity-70">Часовой пояс Риги. Запись за 2 часа, на 60 дней вперёд. Кабинеты независимы. Уведомления пока не отправляются.</p>
   </>}
 </div>
}
