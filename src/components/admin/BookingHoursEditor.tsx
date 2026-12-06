'use client'

import {useEffect,useRef,useState} from 'react'
import {clock,minutes,parseIntervals,type Interval} from '@/lib/booking-model'
import {choicesAround,DEFAULT_HOURS,fitsSlot,hoursFromSlots,occupiedSlots,SLOT_STEP} from '@/lib/booking-hours'

const outline='min-h-11 rounded-lg border border-[#d9bac9] bg-white px-3 text-sm disabled:opacity-45'
const filled='min-h-11 rounded-lg bg-[#633b51] px-4 text-sm font-semibold text-white disabled:opacity-45'

type Props={value:Interval[];duration:number;disabled:boolean;reserved?:Interval[];templateHours?:Interval[];onChange:(intervals:Interval[])=>void}
export default function BookingHoursEditor({value,duration,disabled,reserved=[],templateHours=value,onChange}:Props){
  const [template,setTemplate]=useState<Interval>(()=>templateHours.length?{start:templateHours[0].start,end:templateHours[templateHours.length-1].end}:DEFAULT_HOURS)
  const [closed,setClosed]=useState<number[]>([])
  const [editing,setEditing]=useState<number|null>(null)
  const [picked,setPicked]=useState<number|null>(null)
  const [warning,setWarning]=useState('')
  const modal=useRef<HTMLDialogElement>(null)
  const active=occupiedSlots(value,duration)
  const validTemplate=parseIntervals([template])
  const templateSlots=validTemplate?occupiedSlots(validTemplate,duration):[]
  const rows=[...new Set([...active,...closed,...templateSlots.filter(s=>fitsSlot(s,duration,active))])]
    .filter(s=>s+duration<=1440).sort((a,b)=>a-b)
  const openCount=active.length
  const others=active.filter(s=>s!==editing)
  const canMove=(s:number)=>editing!==null&&s!==editing&&fitsSlot(s,duration,others,reserved)
  const options=editing===null?[]:choicesAround(editing,duration)
  const allOptions=Array.from({length:Math.floor((1440-duration)/SLOT_STEP)+1},(_,i)=>i*SLOT_STEP)
  useEffect(()=>{
    if(editing!==null&&!modal.current?.open)modal.current?.showModal()
  },[editing])
  function apply(starts:number[]){
    setWarning('')
    onChange(hoursFromSlots(starts,duration))
  }
  function toggle(start:number,enabled:boolean){
    if(enabled){
      setClosed(v=>[...new Set([...v,start])])
      apply(active.filter(s=>s!==start))
      return
    }
    if(!fitsSlot(start,duration,active,reserved)){
      setWarning('Это окно пересекается с другим окном или существующей записью.')
      return
    }
    setClosed(v=>v.filter(s=>s!==start))
    apply([...active,start])
  }
  function openTemplate(){
    // Confirm before replacing a non-template day; toggles never cancel appointments.
    if(active.some(s=>!templateSlots.includes(s))&&!window.confirm('Заменить текущие часы шаблоном? Записи клиентов сохранятся.'))return
    setClosed([])
    apply(templateSlots)
  }
  function edit(start:number){
    setEditing(start);setPicked(null)
  }
  function accept(){
    if(editing===null||picked===null||!canMove(picked)||disabled)return
    setClosed(v=>v.filter(s=>s!==picked&&s!==editing))
    apply([...others,picked])
    modal.current?.close()
  }
  return <section aria-label="Окна приёма" className="space-y-3 rounded-xl border border-[#ead6de] bg-[#fdfafb] p-3 font-sans">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div><h3 className="font-sans font-semibold">Часы приёма</h3><p className="text-xs text-[#5f4b57]">{template.start}–{template.end} · {duration} мин на приём</p></div>
      <button type="button" className={filled} disabled={disabled||!templateSlots.length} onClick={openTemplate}>Открыть все часы</button>
    </div>
    <details className="text-sm text-[#5f4b57]">
      <summary className="w-fit cursor-pointer py-1 font-medium">Границы шаблона</summary>
      <div className="mt-2 grid max-w-sm grid-cols-2 gap-2">
        <label className="min-w-0">С<input aria-label="Шаблон: начало" type="time" value={template.start} disabled={disabled} onChange={e=>setTemplate(v=>({...v,start:e.target.value}))} className={outline+' block w-full min-w-0 px-1 text-base'}/></label>
        <label className="min-w-0">До<input aria-label="Шаблон: конец" type="time" value={template.end} disabled={disabled} onChange={e=>setTemplate(v=>({...v,end:e.target.value}))} className={outline+' block w-full min-w-0 px-1 text-base'}/></label>
      </div>
      {!templateSlots.length&&<p className="mt-2 text-[#8e3147]">Укажите начало и конец, между которыми помещается хотя бы один приём.</p>}
    </details>
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
      <strong className="text-sm">Окна</strong><span className="text-xs text-[#5f4b57]">Открыто: {openCount}</span>
    </div>
    <p className="text-xs text-[#5f4b57]">Нажмите на время, чтобы сдвинуть окно, или выключите его переключателем.</p>
    {warning&&<p role="alert" className="rounded-lg bg-[#f9e9ee] p-2 text-sm text-[#79263f]">{warning}</p>}
    {!rows.length&&<p className="text-sm">Нет окон. Задайте границы шаблона.</p>}
    <ul className="space-y-1">
      {rows.map(start=>{
        const enabled=active.includes(start),range=clock(start)+'–'+clock(start+duration)
        const booked=!fitsSlot(start,duration,[],reserved)
        return <li key={start} className="flex min-h-11 items-center gap-1 rounded-lg border border-[#ead6de] bg-white px-2">
          <button type="button" disabled={disabled||!enabled||booked} onClick={()=>edit(start)} aria-label={'Сдвинуть '+range} className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left text-sm font-semibold tabular-nums disabled:opacity-70">
            <span>{range}</span><small className="font-normal text-[#5f4b57]">{booked?'Есть запись':enabled?'›':'Закрыто'}</small>
          </button>
          <button type="button" role="switch" aria-label={'Окно '+range} aria-checked={enabled} disabled={disabled||booked&&!enabled} onClick={()=>toggle(start,enabled)} className="flex h-11 w-11 shrink-0 items-center justify-center disabled:opacity-45">
            <span aria-hidden="true" className={'flex h-6 w-10 items-center rounded-full p-0.5 '+(enabled?'justify-end bg-[#633b51]':'justify-start bg-[#d9cbd2]')}><span className="block h-5 w-5 rounded-full bg-white"/></span>
          </button>
        </li>
      })}
    </ul>
    <dialog ref={modal} aria-label="Сдвинуть окно" onClose={()=>{setEditing(null);setPicked(null)}} className="m-auto max-h-[85dvh] w-[calc(100%_-_24px)] max-w-sm overflow-y-auto rounded-2xl bg-white p-4 text-[#33232b] shadow-xl backdrop:bg-black/40">
      {editing!==null&&<div className="space-y-3">
        <div className="flex items-center justify-between gap-2"><h3 className="font-sans text-lg font-semibold">Сдвинуть окно</h3><button type="button" aria-label="Закрыть" onClick={()=>modal.current?.close()} className={outline}>×</button></div>
        <p className="rounded-lg bg-[#f4e8ee] p-3 text-sm">Сейчас: <strong>{clock(editing)}–{clock(editing+duration)}</strong></p>
        <p className="text-sm">Новое начало · шаг {SLOT_STEP} минут</p>
        <div className="grid gap-1.5">{options.map(start=>{
          const allowed=canMove(start),same=start===editing
          return <button type="button" key={start} aria-pressed={picked===start} disabled={!allowed} onClick={()=>setPicked(start)} className={outline+' flex items-center justify-between gap-2 '+(picked===start?'!border-[#633b51] !bg-[#f4e8ee]':'')}>
            <strong>{clock(start)}</strong><span>{same?'Текущее':allowed?'до '+clock(start+duration):'Пересечение'}</span>
          </button>
        })}</div>
        <label className="block text-sm">Другое начало<select aria-label="Другое начало" value={picked??''} onChange={e=>setPicked(e.target.value?Number(e.target.value):null)} className={outline+' mt-1 block w-full text-base'}><option value="">Выбрать время</option>{allOptions.map(t=><option key={t} value={t} disabled={!canMove(t)}>{clock(t)}{t===editing?' · текущее':canMove(t)?'':' · недоступно'}</option>)}</select></label>
        {picked!==null&&<p className="text-sm font-semibold">Новое окно: {clock(picked)}–{clock(picked+duration)}</p>}
        <button type="button" className={filled+' w-full'} disabled={picked===null||!canMove(picked)||disabled} onClick={accept}>Применить к этому окну</button>
        <p className="text-xs text-[#5f4b57]">Соседние окна и записи не сдвигаются. Сохраните изменения в расписании.</p>
      </div>}
    </dialog>
  </section>
}
