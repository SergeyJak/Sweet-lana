'use client'

import {useEffect,useRef,useState} from 'react'
import {clock,minutes,parseIntervals,type Interval} from '@/lib/booking-model'
import {choicesAround,DEFAULT_HOURS,toHourSlots,fromHourSlots,canPlace,overlaps,sameSlot,remainder,replaceSlot,SLOT_STEP,type HourSlot} from '@/lib/booking-hours'

const outline='min-h-11 rounded-lg border border-[#d9bac9] bg-white px-3 text-sm disabled:opacity-45'
const filled='min-h-11 rounded-lg bg-[#633b51] px-4 text-sm font-semibold text-white disabled:opacity-45'

type Props={value:Interval[];duration:number;disabled:boolean;reserved?:Interval[];templateHours?:Interval[];onChange:(intervals:Interval[])=>void}
export default function BookingHoursEditor({value,duration,disabled,reserved=[],templateHours=value,onChange}:Props){
  const [template,setTemplate]=useState<Interval>(()=>templateHours.length?{start:templateHours[0].start,end:templateHours[templateHours.length-1].end}:DEFAULT_HOURS)
  const [closed,setClosed]=useState<HourSlot[]>([])
  const [editing,setEditing]=useState<HourSlot|null>(null)
  const [picked,setPicked]=useState<number|null>(null)
  const [length,setLength]=useState(duration)
  const [warning,setWarning]=useState('')
  const modal=useRef<HTMLDialogElement>(null)
  const active=toHourSlots(value,duration)
  const validTemplate=parseIntervals([template])
  const templateSlots=validTemplate?toHourSlots(validTemplate,duration):[]
  const inactive=[...closed,...templateSlots].flatMap(slot=>active.reduce<HourSlot[]>((parts,open)=>parts.flatMap(part=>remainder(part,open)),[slot]))
  const unmerged=[...active,...inactive.filter((slot,i)=>inactive.findIndex(s=>sameSlot(s,slot))===i)]
  const rows=unmerged.filter((slot,i)=>active.some(s=>sameSlot(s,slot))||!unmerged.slice(active.length,i).some(s=>overlaps(s,slot))).sort((a,b)=>a.start-b.start)
  const openCount=active.length
  const canMove=(start:number)=>editing!==null&&(start!==editing.start||length!==editing.end-editing.start)&&canPlace({start,end:start+length},reserved)
  const options=editing===null?[]:choicesAround(editing.start,length)
  const allOptions=Array.from({length:Math.floor((1440-length)/SLOT_STEP)+1},(_,i)=>i*SLOT_STEP)
  const durationOptions=[...new Set([...Array.from({length:32},(_,i)=>(i+1)*SLOT_STEP),length])].sort((a,b)=>a-b)
  const fmtLength=(n:number)=>n<60?n+' мин':Math.floor(n/60)+' ч'+(n%60?' '+n%60+' мин':'')
  useEffect(()=>{
    if(editing!==null&&!modal.current?.open)modal.current?.showModal()
  },[editing])
  function apply(slots:HourSlot[]){
    setWarning('')
    onChange(fromHourSlots(slots))
  }
  function toggle(slot:HourSlot,enabled:boolean){
    if(enabled){
      setClosed(v=>[...v,slot])
      apply(active.filter(s=>!sameSlot(s,slot)))
      return
    }
    if(!canPlace(slot,reserved)||active.some(s=>overlaps(s,slot))){
      setWarning('Это окно пересекается с другим окном или существующей записью.')
      return
    }
    setClosed(v=>v.filter(s=>!sameSlot(s,slot)))
    apply([...active,slot])
  }
  function openTemplate(){
    if(active.some(s=>!templateSlots.some(t=>sameSlot(t,s)))&&!window.confirm('Заменить текущие часы шаблоном? Записи клиентов сохранятся.'))return
    setClosed([])
    apply(templateSlots)
  }
  function edit(slot:HourSlot){
    setEditing(slot);setLength(slot.end-slot.start);setPicked(slot.start)
  }
  function accept(){
    if(editing===null||picked===null||!canMove(picked)||disabled)return
    const next=replaceSlot(active,editing,{start:picked,end:picked+length},reserved)
    if(!next)return
    setClosed(v=>v.filter(s=>!sameSlot(s,editing)))
    apply(next)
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
    <p className="text-xs text-[#5f4b57]">Нажмите на время, чтобы изменить начало или длительность. Ненужное окно можно выключить.</p>
    {warning&&<p role="alert" className="rounded-lg bg-[#f9e9ee] p-2 text-sm text-[#79263f]">{warning}</p>}
    {!rows.length&&<p className="text-sm">Нет окон. Задайте границы шаблона.</p>}
    <ul className="space-y-1">
      {rows.map(slot=>{
        const enabled=active.some(s=>sameSlot(s,slot)),range=clock(slot.start)+'–'+clock(slot.end)
        const booked=!canPlace(slot,reserved)
        return <li key={range} className="flex min-h-11 items-center gap-1 rounded-lg border border-[#ead6de] bg-white px-2">
          <button type="button" disabled={disabled||!enabled||booked} onClick={()=>edit(slot)} aria-label={'Изменить '+range} className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left text-sm font-semibold tabular-nums disabled:opacity-70">
            <span>{range}</span><small className="font-normal text-[#5f4b57]">{booked?'Есть запись':enabled?fmtLength(slot.end-slot.start):'Закрыто'}</small>
          </button>
          <button type="button" role="switch" aria-label={'Окно '+range} aria-checked={enabled} disabled={disabled||booked&&!enabled} onClick={()=>toggle(slot,enabled)} className="flex h-11 w-11 shrink-0 items-center justify-center disabled:opacity-45">
            <span aria-hidden="true" className={'flex h-6 w-10 items-center rounded-full p-0.5 '+(enabled?'justify-end bg-[#633b51]':'justify-start bg-[#d9cbd2]')}><span className="block h-5 w-5 rounded-full bg-white"/></span>
          </button>
        </li>
      })}
    </ul>
    <dialog ref={modal} aria-label="Изменить окно" onClose={()=>{setEditing(null);setPicked(null)}} className="m-auto max-h-[85dvh] w-[calc(100%_-_24px)] max-w-sm overflow-y-auto rounded-2xl bg-white p-4 text-[#33232b] shadow-xl backdrop:bg-black/40">
      {editing!==null&&<div className="space-y-3">
        <div className="flex items-center justify-between gap-2"><h3 className="font-sans text-lg font-semibold">Изменить окно</h3><button type="button" aria-label="Закрыть" onClick={()=>modal.current?.close()} className={outline}>×</button></div>
        <p className="rounded-lg bg-[#f4e8ee] p-3 text-sm">Сейчас: <strong>{clock(editing.start)}–{clock(editing.end)}</strong></p>
        <label className="block text-sm">Длительность этого приёма<select aria-label="Длительность этого приёма" value={length} onChange={e=>setLength(Number(e.target.value))} className={outline+' mt-1 block w-full text-base'}>{durationOptions.map(n=><option key={n} value={n}>{fmtLength(n)}</option>)}</select></label>
        <p className="text-sm">Новое начало · шаг {SLOT_STEP} минут</p>
        <div className="grid gap-1.5">{options.map(start=>{
          const allowed=canMove(start),same=start===editing.start&&length===editing.end-editing.start
          return <button type="button" key={start} aria-pressed={picked===start} disabled={!allowed} onClick={()=>setPicked(start)} className={outline+' flex items-center justify-between gap-2 '+(picked===start?'!border-[#633b51] !bg-[#f4e8ee]':'')}>
            <strong>{clock(start)}</strong><span>{same?'Текущее':allowed?'до '+clock(start+length):'Недоступно'}</span>
          </button>
        })}</div>
        <label className="block text-sm">Другое начало<select aria-label="Другое начало" value={picked??''} onChange={e=>setPicked(e.target.value?Number(e.target.value):null)} className={outline+' mt-1 block w-full text-base'}><option value="">Выбрать время</option>{allOptions.map(t=><option key={t} value={t} disabled={!canMove(t)}>{clock(t)}{t===editing.start&&length===editing.end-editing.start?' · текущее':canMove(t)?'':' · недоступно'}</option>)}</select></label>
        {picked!==null&&picked+length<=1440&&<p className="text-sm font-semibold">Новое окно: {clock(picked)}–{clock(picked+length)}</p>}
        <button type="button" className={filled+' w-full'} disabled={picked===null||!canMove(picked)||disabled} onClick={accept}>Применить к этому окну</button>
        <p className="text-xs text-[#5f4b57]">Перекрытые окна сократятся или исчезнут. Существующие записи не меняются.</p>
      </div>}
    </dialog>
  </section>
}
