'use client'
import {useEffect,useState,type FormEvent} from 'react'
import BookingCalendar from '@/components/BookingCalendar'
import {type Cabinet,type Schedule,type Interval,type Appointment,emptySchedule,rigaClock,addDays,parseIntervals,adminDateForMonth} from '@/lib/booking-model'
type DayData={schedule:Schedule;custom:Interval[]|null;intervals:Interval[];appointments:Appointment[];pending:Appointment[];counts:Record<string,number>;today:string}
const weekdays=['Пн','Вт','Ср','Чт','Пт','Сб','Вс']
const statusLabels={pending:'Ожидает подтверждения',confirmed:'Подтверждена',cancelled:'Отменена',expired:'Срок подтверждения истёк'}
const box='rounded-xl border border-[#ead6de] bg-white p-4'
const btn='min-h-11 rounded-lg border border-[#d9bac9] px-3 py-2 text-sm disabled:opacity-40'
const primary='min-h-11 rounded-lg bg-[#633b51] px-4 py-2 text-sm font-medium text-white disabled:opacity-40'
const input='min-h-11 min-w-0 rounded-lg border px-3 text-base'
function Intervals({value,onChange,disabled}:{value:Interval[];onChange:(v:Interval[])=>void;disabled:boolean}){
 return <div className="space-y-2">{value.map((v,i)=><div key={i} className="flex flex-wrap items-center gap-2">
 <input aria-label="Начало" type="time" required value={v.start} disabled={disabled} onChange={e=>onChange(value.map((x,j)=>j===i?{...x,start:e.target.value}:x))} className={input}/>
 <span>–</span><input aria-label="Конец" type="time" required value={v.end} disabled={disabled} onChange={e=>onChange(value.map((x,j)=>j===i?{...x,end:e.target.value}:x))} className={input}/>
 <button type="button" disabled={disabled} onClick={()=>onChange(value.filter((_,j)=>i!==j))} className={btn} aria-label="Удалить интервал">×</button></div>)}
 <button type="button" disabled={disabled||value.length>=8} onClick={()=>onChange([...value,{start:'09:00',end:'18:00'}])} className={btn}>+ Интервал</button>{!value.length&&<span className="ml-2 text-xs opacity-70">Выходной</span>}</div>
}
export default function BookingAdmin(){
 const [cabinet,setCabinet]=useState<Cabinet>('imanta'),[date,setDate]=useState(()=>rigaClock().date),[data,setData]=useState<DayData|null>(null),[schedule,setSchedule]=useState(emptySchedule),[intervals,setIntervals]=useState<Interval[]>([]),[revision,setRevision]=useState(0),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true),[message,setMessage]=useState(''),[editWeek,setEditWeek]=useState(false),[manual,setManual]=useState(false),[moving,setMoving]=useState<Appointment|null>(null)
 const [weekDirty,setWeekDirty]=useState(false),[dayDirty,setDayDirty]=useState(false)
 const dirty=weekDirty||dayDirty
 function resetDirty(){setWeekDirty(false);setDayDirty(false)}
 useEffect(()=>{let active=true;setLoading(true);setData(null);setMoving(null);setManual(false)
 fetch('/api/admin/appointments?cabinet='+cabinet+'&date='+date,{cache:'no-store'}).then(async r=>{if(r.status===401){location.assign('/login?lang=ru&next='+encodeURIComponent(location.pathname+location.search));return null}if(!r.ok)throw Error('Не удалось загрузить календарь.');return r.json()}).then((d:DayData|null)=>{if(active&&d){setData(d);setSchedule(d.schedule);setIntervals(d.intervals);resetDirty()}}).catch(e=>{if(active)setMessage(e.message)}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[cabinet,date,revision])
 function change(c:Cabinet,d:string){if(busy||dirty&&!window.confirm('Изменения расписания не сохранены. Продолжить?'))return;resetDirty();setMessage('');setCabinet(c);setDate(d)}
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
 function appointmentForm(e:FormEvent<HTMLFormElement>){e.preventDefault();const f=new FormData(e.currentTarget);void save(moving?{action:'reschedule',id:moving.id,date:f.get('date'),start:f.get('start')}:{action:'manual',date:f.get('date'),start:f.get('start'),name:f.get('name'),phone:f.get('phone'),note:f.get('note'),locale:'ru'})}
 return <div className="space-y-4">
   <div className="flex flex-wrap gap-2">{(['imanta','center'] as const).map(c=><button type="button" key={c} disabled={busy} onClick={()=>change(c,date)} aria-pressed={cabinet===c} className={cabinet===c?primary:btn}>{c==='imanta'?'Imanta':'Liderm'}</button>)}<button type="button" disabled={busy} className={btn} onClick={()=>{if(!dirty||window.confirm('Отменить несохранённые изменения?'))setRevision(n=>n+1)}}>Обновить</button></div>
   {message&&<p role="status" className={box}>{message}</p>}
   {loading?<p>Загрузка…</p>:!data?<p>Календарь недоступен.</p>:<>
     <section className={box+' space-y-3'}>
       <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">Рабочее расписание</h2><button type="button" className={btn} onClick={()=>setEditWeek(v=>!v)}>{editWeek?'Свернуть':'Настроить'}</button></div>
       <p className="text-sm">{data.schedule.enabled?'Онлайн-запись включена':'Онлайн-запись выключена'} · {data.schedule.duration} мин.</p>
       {editWeek&&<form className="space-y-3" onSubmit={e=>{e.preventDefault();void save({action:'schedule',schedule})}}>
         <label className="flex items-center gap-2"><input type="checkbox" checked={schedule.enabled} disabled={busy||dayDirty} onChange={e=>{setWeekDirty(true);setSchedule(s=>({...s,enabled:e.target.checked}))}}/>Разрешить онлайн-запись</label>
         <label className="flex flex-wrap items-center gap-2 text-sm">Длительность визита<select value={schedule.duration} disabled={busy||dayDirty} onChange={e=>{setWeekDirty(true);setSchedule(s=>({...s,duration:Number(e.target.value)}))}} className={input}>{Array.from({length:16},(_,i)=>(i+1)*15).map(n=><option key={n} value={n}>{n} мин.</option>)}</select></label>
         <p className="text-xs opacity-70">Повторяется каждую неделю. Для перерыва добавьте два отдельных интервала. Сохраните изменения недели перед правкой отдельного дня.</p>
         {schedule.week.map((v,i)=><div key={i} className="border-t pt-3"><p className="mb-2 font-semibold">{weekdays[i]}</p><Intervals value={v} disabled={busy||dayDirty} onChange={next=>{setWeekDirty(true);setSchedule(s=>({...s,week:s.week.map((x,j)=>j===i?next:x)}))}}/></div>)}
         <button disabled={busy||dayDirty||schedule.week.some(v=>!parseIntervals(v))} className={primary}>Сохранить неделю</button>
       </form>}
     </section>
     {data.pending.length>0&&<section className={box}><h2 className="mb-3 font-semibold">Новые заявки · {data.pending.length}</h2><div className="space-y-2">{data.pending.map(a=><div key={a.id} className="flex flex-wrap items-center justify-between gap-2 border-b pb-2"><button type="button" onClick={()=>change(cabinet,a.date)} className="text-left text-sm underline">{a.date} {a.start} · {a.name}</button><button type="button" disabled={busy||dirty} onClick={()=>save({action:'confirmed',id:a.id})} className={primary}>Подтвердить</button></div>)}</div></section>}
     <section className={box+' space-y-3'}>
       <BookingCalendar month={date.slice(0,7)} locale="ru" selected={date} active={d=>d>=addDays(today,-90)&&d<=addDays(today,366)} onSelect={d=>change(cabinet,d)} onMonth={m=>change(cabinet,adminDateForMonth(m,today))} min={addDays(today,-90).slice(0,7)} max={addDays(today,366).slice(0,7)} counts={data.counts}/>
       <h2 className="font-semibold">{date}</h2><p className="text-xs opacity-70">{data.custom!==null?'Индивидуальный график':'По шаблону недели'}. Записи не удаляются при изменении графика.</p>
       <Intervals value={intervals} disabled={busy||weekDirty||date<today} onChange={v=>{setIntervals(v);setDayDirty(true)}}/>
       <div className="flex flex-wrap gap-2"><button type="button" disabled={busy||weekDirty||date<today||!parseIntervals(intervals)} onClick={()=>save({action:'day',date,intervals})} className={primary}>Сохранить день</button><button type="button" disabled={busy||weekDirty||date<today} onClick={()=>save({action:'day',date,intervals:[]})} className={btn}>Закрыть день</button><button type="button" disabled={busy||weekDirty||date<today} onClick={()=>save({action:'day',date,intervals:null})} className={btn}>По шаблону</button></div>
     </section>
     <section className={box+' space-y-3'}>
       <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">Дневник записей</h2><button type="button" disabled={busy||dirty||date<today} onClick={()=>{setMoving(null);setManual(v=>!v)}} className={primary}>+ Запись</button></div>
       {data.appointments.length===0&&<p className="text-sm opacity-70">Записей нет.</p>}
       {data.appointments.map(a=><article key={a.id} className="space-y-2 rounded-lg border p-3"><div className="flex flex-wrap justify-between gap-2"><strong>{a.start}–{a.end} · {a.name}</strong><span className="text-xs">{statusLabels[a.status]}</span></div><a href={'tel:'+a.phone} className="text-sm underline">{a.phone}</a>{a.note&&<p className="whitespace-pre-wrap break-words text-sm">{a.note}</p>}{(a.status==='pending'||a.status==='confirmed')&&<div className="flex flex-wrap gap-2">{a.status==='pending'&&<button type="button" disabled={busy||dirty} onClick={()=>save({action:'confirmed',id:a.id})} className={primary}>Подтвердить</button>}<button type="button" disabled={busy||dirty} onClick={()=>{setManual(false);setMoving(a)}} className={btn}>Перенести</button><button type="button" disabled={busy||dirty} onClick={()=>{if(window.confirm('Отменить запись?'))void save({action:'cancelled',id:a.id})}} className={btn}>Отменить</button></div>}</article>)}
       {(manual||moving)&&<form key={moving?.id||'manual'} onSubmit={appointmentForm} className="space-y-3 border-t pt-4"><h3 className="font-semibold">{moving?'Перенести: '+moving.name:'Ручная запись'}</h3><div className="flex flex-wrap gap-2"><label className="text-sm">Дата<input type="date" name="date" defaultValue={moving?.date||date} min={today} max={addDays(today,366)} required className={'block '+input}/></label><label className="text-sm">Время<input type="time" name="start" defaultValue={moving?.start||'09:00'} required className={'block '+input}/></label></div>
       {!moving&&<><label className="block text-sm">Имя<input name="name" required maxLength={80} className={'block w-full '+input}/></label><label className="block text-sm">Телефон<input name="phone" required type="tel" maxLength={24} className={'block w-full '+input}/></label><label className="block text-sm">Комментарий<textarea name="note" maxLength={500} rows={2} className="block w-full rounded-lg border p-3"/></label></>}
       <div className="flex gap-2"><button disabled={busy||dirty} className={primary}>Сохранить</button><button type="button" onClick={()=>{setMoving(null);setManual(false)}} className={btn}>Закрыть</button></div></form>}
     </section>
     <p className="text-xs opacity-70">Часовой пояс Риги. Запись за 2 часа, на 60 дней вперёд. Кабинеты независимы. Уведомления пока не отправляются.</p>
   </>}
 </div>
}
