'use client'
import {useEffect,useRef,useState,type FormEvent} from 'react'
import BookingCalendar from '@/components/BookingCalendar'
import {type Cabinet,type Schedule,type Interval,type Appointment,emptySchedule,rigaClock,addDays,parseIntervals,adminDateForMonth,weekday} from '@/lib/booking-model'
type DayData={schedule:Schedule;custom:Interval[]|null;intervals:Interval[];appointments:Appointment[];pending:Appointment[];counts:Record<string,number>;today:string}
const weekdays=['Пн','Вт','Ср','Чт','Пт','Сб','Вс']
const statusLabels={pending:'Ожидает подтверждения',confirmed:'Подтверждена',cancelled:'Отменена',expired:'Срок подтверждения истёк'}
const box='min-w-0 rounded-xl border border-[#ead6de] bg-white p-3 sm:p-4'
const readableDay=new Intl.DateTimeFormat('ru-RU',{weekday:'short',day:'numeric',month:'long',timeZone:'UTC'})
const readableLongDay=new Intl.DateTimeFormat('ru-RU',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'})
const formatDay=(d:string,full=false)=>(full?readableLongDay:readableDay).format(new Date(d+'T12:00:00Z'))
const btn='min-h-11 rounded-lg border border-[#d9bac9] px-3 py-2 text-sm disabled:opacity-40'
const primary='min-h-11 rounded-lg bg-[#633b51] px-4 py-2 text-sm font-medium text-white disabled:opacity-40'
const input='min-h-11 min-w-0 rounded-lg border px-3 text-base'
function IntervalTime({label,value,onChange,disabled}:{label:string;value:string;onChange:(v:string)=>void;disabled:boolean}){
 return <label className="relative flex min-h-11 min-w-0 items-center justify-center rounded-lg border font-sans tabular-nums focus-within:ring-2 focus-within:ring-[#633b51]">
   <span aria-hidden="true" className={'pointer-events-none text-sm '+(disabled?'opacity-50':'')}>{value||'ЧЧ:ММ'}</span>
   <input aria-label={label} type="time" required value={value} disabled={disabled} onChange={e=>onChange(e.target.value)}
     className="absolute inset-0 h-full w-full min-w-0 cursor-pointer opacity-0 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:w-full"/>
 </label>
}
function Intervals({value,onChange,disabled}:{value:Interval[];onChange:(v:Interval[])=>void;disabled:boolean}){
 return <div className="space-y-2">{value.map((v,i)=><div key={i} data-testid="booking-interval" className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_2.75rem] items-center gap-1.5 sm:max-w-sm">
 <IntervalTime label="Начало" value={v.start} disabled={disabled} onChange={start=>onChange(value.map((x,j)=>j===i?{...x,start}:x))}/>
 <span aria-hidden="true">–</span><IntervalTime label="Конец" value={v.end} disabled={disabled} onChange={end=>onChange(value.map((x,j)=>j===i?{...x,end}:x))}/>
 <button type="button" disabled={disabled} onClick={()=>onChange(value.filter((_,j)=>i!==j))} className={btn+' px-0'} aria-label="Удалить интервал">×</button></div>)}
 <button type="button" disabled={disabled||value.length>=8} onClick={()=>onChange([...value,{start:'09:00',end:'18:00'}])} className={btn}>+ Интервал</button>{!value.length&&<span className="ml-2 text-xs opacity-70">Выходной</span>}</div>
}
export default function BookingAdmin(){
 const [cabinet,setCabinet]=useState<Cabinet>('imanta'),[date,setDate]=useState(()=>rigaClock().date),[data,setData]=useState<DayData|null>(null),[schedule,setSchedule]=useState(emptySchedule),[intervals,setIntervals]=useState<Interval[]>([]),[revision,setRevision]=useState(0),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true),[message,setMessage]=useState(''),[editWeek,setEditWeek]=useState(false),[manual,setManual]=useState(false),[moving,setMoving]=useState<Appointment|null>(null)
 const [weekDirty,setWeekDirty]=useState(false),[dayDirty,setDayDirty]=useState(false)
 const [monthOpen,setMonthOpen]=useState(false),[editDay,setEditDay]=useState(false),[showPending,setShowPending]=useState(false)
 const [loadedKey,setLoadedKey]=useState('')
 const formRef=useRef<HTMLFormElement>(null)
 const requestKey=cabinet+'/'+date+'/'+revision
 const ready=!!data&&loadedKey===requestKey&&!loading
 const dirty=weekDirty||dayDirty
 function resetDirty(){setWeekDirty(false);setDayDirty(false)}
 useEffect(()=>{let active=true;setLoading(true);setMoving(null);setManual(false)
 fetch('/api/admin/appointments?cabinet='+cabinet+'&date='+date,{cache:'no-store'}).then(async r=>{if(r.status===401){location.assign('/login?lang=ru&next='+encodeURIComponent(location.pathname+location.search));return null}if(!r.ok)throw Error('Не удалось загрузить календарь.');return r.json()}).then((d:DayData|null)=>{if(active&&d){setData(d);setLoadedKey(requestKey);setSchedule(d.schedule);setIntervals(d.intervals);resetDirty()}}).catch(e=>{if(active)setMessage(e.message)}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[cabinet,date,requestKey])
 useEffect(()=>{if(manual||moving)formRef.current?.scrollIntoView({block:'nearest'})},[manual,moving])
 function change(c:Cabinet,d:string,closeMonth=false){
   if(busy)return
   if(c===cabinet&&d===date){if(closeMonth)setMonthOpen(false);return}
   if(dirty&&!window.confirm('Изменения расписания не сохранены. Продолжить?'))return
   resetDirty();setMessage('');setEditDay(false);setEditWeek(false);setShowPending(false)
   if(closeMonth)setMonthOpen(false)
   setCabinet(c);setDate(d)
 }
 async function save(payload:Record<string,unknown>){
   setBusy(true);setMessage('')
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
     setMessage('Сохранено');resetDirty();setRevision(n=>n+1)
   }catch(e){setMessage(e instanceof Error?e.message:'Не удалось сохранить.')}finally{setBusy(false)}
 }
 const today=data?.today||rigaClock().date
 const firstAllowed=addDays(today,-90),lastAllowed=addDays(today,366)
 const weekBegin=addDays(date,-weekday(date)),weekEnd=addDays(weekBegin,6)
 const days=Array.from({length:7},(_,i)=>addDays(weekBegin,i))
 const counts=loadedKey.startsWith(cabinet+'/')?data?.counts:undefined
 const moveWeek=(delta:number)=>{
   const next=addDays(date,delta)
   change(cabinet,next<firstAllowed?firstAllowed:next>lastAllowed?lastAllowed:next)
 }
 function appointmentForm(e:FormEvent<HTMLFormElement>){e.preventDefault();const f=new FormData(e.currentTarget);void save(moving?{action:'reschedule',id:moving.id,date:f.get('date'),start:f.get('start')}:{action:'manual',date:f.get('date'),start:f.get('start'),name:f.get('name'),phone:f.get('phone'),note:f.get('note'),locale:'ru'})}
 return <div className="space-y-3">
   <div className="flex flex-wrap gap-2" aria-label="Кабинет">{(['imanta','center'] as const).map(c=><button type="button" key={c} disabled={busy} onClick={()=>change(c,date,true)} aria-pressed={cabinet===c} className={cabinet===c?primary:btn}>{c==='imanta'?'Imanta':'Liderm'}</button>)}<button type="button" disabled={busy} className={btn+' ml-auto'} onClick={()=>{if(!dirty||window.confirm('Отменить несохранённые изменения?')){setMessage('');setRevision(n=>n+1)}}}>Обновить</button></div>
   {message&&<p role="status" className={box}>{message}</p>}
   <section aria-label="Выбор даты" className={box+' space-y-2'}>
     <div className="flex items-center justify-between gap-1">
       {monthOpen?<span className="text-sm font-semibold">Выбор даты</span>:<div className="flex items-center gap-1">
         <button type="button" disabled={busy||weekBegin<=firstAllowed} onClick={()=>moveWeek(-7)} aria-label="Предыдущая неделя" className={btn+' w-11 px-0'}>‹</button>
         <button type="button" disabled={busy||weekEnd>=lastAllowed} onClick={()=>moveWeek(7)} aria-label="Следующая неделя" className={btn+' w-11 px-0'}>›</button>
       </div>}
       <div className="flex items-center gap-1">
         <button type="button" onClick={()=>change(cabinet,today,true)} disabled={busy||date===today&&!monthOpen} className={btn+' px-2'}>Сегодня</button>
         <button type="button" aria-expanded={monthOpen} aria-controls="booking-admin-month" onClick={()=>setMonthOpen(v=>!v)} className={btn+' px-2'}>{monthOpen?'Свернуть':'Месяц'}</button>
       </div>
     </div>
     {monthOpen?<div id="booking-admin-month">
       <BookingCalendar month={date.slice(0,7)} locale="ru" selected={date} active={d=>!busy&&d>=firstAllowed&&d<=lastAllowed} onSelect={d=>change(cabinet,d,true)} onMonth={m=>change(cabinet,adminDateForMonth(m,today))} min={firstAllowed.slice(0,7)} max={lastAllowed.slice(0,7)} counts={counts}/>
     </div>:<div role="group" aria-label="Дни недели" className="grid grid-cols-7 gap-1">
       {days.map((d,i)=><button type="button" key={d} aria-label={formatDay(d,true)+(counts?.[d]?' · записей: '+counts[d]:'')} aria-current={d===today?'date':undefined} aria-pressed={d===date} disabled={busy||d<firstAllowed||d>lastAllowed} onClick={()=>change(cabinet,d)}
         data-booking-day={d}
         className={'flex min-h-[3.5rem] min-w-0 flex-col items-center justify-center rounded-lg border px-0.5 text-sm disabled:opacity-40 '+(d===date?'border-[#633b51] bg-[#633b51] text-white':d===today?'border-[#9d7087] bg-white':'border-transparent bg-[#f7eef2]')}>
         <span className="text-[11px] leading-4">{weekdays[i]}</span><span className="font-semibold tabular-nums">{Number(d.slice(-2))}</span>{!!counts?.[d]&&<span aria-hidden="true" className="text-[10px] leading-3">{counts[d]}</span>}
       </button>)}
     </div>}
   </section>
     <section aria-label="Дневник записей" className={box+' space-y-3 min-h-[7.5rem]'}>
       <div className="flex flex-wrap items-center justify-between gap-2"><div className="min-w-0 flex-1"><p className="text-xs text-[#5f4b57]">Дневник записей</p><h2 className="font-sans text-sm font-semibold capitalize">{formatDay(date,true)}</h2></div><button type="button" disabled={!ready||busy||dirty||date<today} onClick={()=>{setMoving(null);setManual(v=>!v)}} className={primary+' shrink-0 px-3'}>+ Запись</button></div>
       {!ready?<p role="status" className="text-sm">{(loading||loadedKey!==requestKey)&&!message?'Загрузка записей…':'Дневник недоступен.'}</p>:data&&<>
       {(manual||moving)&&<form ref={formRef} key={moving?.id||'manual'} onSubmit={appointmentForm} className="space-y-3 border-t pt-4"><h3 className="font-semibold">{moving?'Перенести: '+moving.name:'Ручная запись'}</h3><div className="flex flex-wrap gap-2"><label className="text-sm">Дата<input type="date" name="date" defaultValue={moving?.date||date} min={today} max={addDays(today,366)} required className={'block '+input}/></label><label className="text-sm">Время<input type="time" name="start" defaultValue={moving?.start||'09:00'} required className={'block '+input}/></label></div>
       {!moving&&<><label className="block text-sm">Имя<input name="name" required maxLength={80} className={'block w-full '+input}/></label><label className="block text-sm">Телефон<input name="phone" required type="tel" maxLength={24} className={'block w-full '+input}/></label><label className="block text-sm">Комментарий<textarea name="note" maxLength={500} rows={2} className="block w-full rounded-lg border p-3"/></label></>}
       <div className="flex gap-2"><button disabled={busy||dirty} className={primary}>Сохранить</button><button type="button" onClick={()=>{setMoving(null);setManual(false)}} className={btn}>Закрыть</button></div></form>}
       {data.appointments.length===0&&<p className="text-sm opacity-70">Записей нет.</p>}
       {data.appointments.map(a=><article key={a.id} className="space-y-2 rounded-lg border p-3"><div className="flex flex-wrap justify-between gap-2"><strong>{a.start}–{a.end} · {a.name}</strong><span className="text-xs">{statusLabels[a.status]}</span></div><a href={'tel:'+a.phone} className="text-sm underline">{a.phone}</a>{a.note&&<p className="whitespace-pre-wrap break-words text-sm">{a.note}</p>}{(a.status==='pending'||a.status==='confirmed')&&<div className="flex flex-wrap gap-2">{a.status==='pending'&&<button type="button" disabled={busy||dirty} onClick={()=>save({action:'confirmed',id:a.id})} className={primary}>Подтвердить</button>}<button type="button" disabled={busy||dirty} onClick={()=>{setManual(false);setMoving(a)}} className={btn}>Перенести</button><button type="button" disabled={busy||dirty} onClick={()=>{if(window.confirm('Отменить запись?'))void save({action:'cancelled',id:a.id})}} className={btn}>Отменить</button></div>}</article>)}

       </>}
     </section>
   {ready&&data&&<>
     {data.pending.length>0&&<section className={box}><h2><button type="button" aria-expanded={showPending} className="min-h-11 w-full text-left font-semibold" onClick={()=>setShowPending(v=>!v)}>Новые заявки · {data.pending.length}</button></h2>{showPending&&<div className="space-y-2">{data.pending.map(a=><div key={a.id} className="flex flex-wrap items-center justify-between gap-2 border-b pb-2"><button type="button" onClick={()=>change(cabinet,a.date,true)} className="text-left text-sm underline">{formatDay(a.date)} · {a.start} · {a.name}</button><button type="button" disabled={busy||dirty} onClick={()=>save({action:'confirmed',id:a.id})} className={primary}>Подтвердить</button></div>)}</div>}</section>}
     <section aria-label="Рабочие часы дня" className={box+' space-y-2'}>
       <div className="flex flex-wrap items-center justify-between gap-2">
         <div><h2 className="font-sans font-semibold">Рабочие часы дня</h2><p className="text-xs text-[#5f4b57]">{data.intervals.length?data.intervals.map(v=>v.start+'–'+v.end).join(' · '):'Выходной'} · {data.custom!==null?'Свои часы':'По шаблону'}</p></div>
         <button type="button" aria-expanded={editDay} disabled={date<today||weekDirty} className={btn} onClick={()=>setEditDay(v=>!v)}>{editDay?'Свернуть':'Изменить часы'}</button>
       </div>
       {editDay&&<>
         <Intervals value={intervals} disabled={busy||weekDirty||date<today} onChange={v=>{setIntervals(v);setDayDirty(true)}}/>
         <div className="flex flex-wrap gap-2"><button type="button" disabled={busy||weekDirty||date<today||!parseIntervals(intervals)} onClick={()=>save({action:'day',date,intervals})} className={primary}>Сохранить часы</button><button type="button" disabled={busy||weekDirty||date<today} onClick={()=>save({action:'day',date,intervals:[]})} className={btn}>Закрыть день</button><button type="button" disabled={busy||weekDirty||date<today} onClick={()=>save({action:'day',date,intervals:null})} className={btn}>По шаблону</button></div>
         <p className="text-xs text-[#5f4b57]">Изменение часов не отменяет существующие записи.</p>
       </>}
     </section>
     <section className={box+' space-y-3'}>
       <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">Рабочее расписание</h2><button type="button" aria-expanded={editWeek} className={btn} onClick={()=>setEditWeek(v=>!v)}>{editWeek?'Свернуть':'Настроить неделю'}</button></div>
       <p className="text-sm">{data.schedule.enabled?'Онлайн-запись включена':'Онлайн-запись выключена'} · {data.schedule.duration} мин.</p>
       {editWeek&&<form className="space-y-3" onSubmit={e=>{e.preventDefault();void save({action:'schedule',schedule})}}>
         <label className="flex items-center gap-2"><input type="checkbox" checked={schedule.enabled} disabled={busy||dayDirty} onChange={e=>{setWeekDirty(true);setSchedule(s=>({...s,enabled:e.target.checked}))}}/>Разрешить онлайн-запись</label>
         <label className="flex flex-wrap items-center gap-2 text-sm">Длительность визита<select value={schedule.duration} disabled={busy||dayDirty} onChange={e=>{setWeekDirty(true);setSchedule(s=>({...s,duration:Number(e.target.value)}))}} className={input}>{Array.from({length:16},(_,i)=>(i+1)*15).map(n=><option key={n} value={n}>{n} мин.</option>)}</select></label>
         <p className="text-xs opacity-70">Повторяется каждую неделю. Для перерыва добавьте два отдельных интервала. Сохраните изменения недели перед правкой отдельного дня.</p>
         {schedule.week.map((v,i)=><div key={i} className="border-t pt-3"><p className="mb-2 font-semibold">{weekdays[i]}</p><Intervals value={v} disabled={busy||dayDirty} onChange={next=>{setWeekDirty(true);setSchedule(s=>({...s,week:s.week.map((x,j)=>j===i?next:x)}))}}/></div>)}
         <button disabled={busy||dayDirty||schedule.week.some(v=>!parseIntervals(v))} className={primary}>Сохранить неделю</button>
       </form>}
     </section>
     <p className="text-xs opacity-70">Часовой пояс Риги. Запись за 2 часа, на 60 дней вперёд. Кабинеты независимы. Уведомления пока не отправляются.</p>
   </>}
 </div>
}
