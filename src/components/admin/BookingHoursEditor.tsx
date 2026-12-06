'use client'

import {useEffect,useRef,useState} from 'react'
import {clock,parseIntervals,type Interval} from '@/lib/booking-model'
import {DEFAULT_HOURS,toHourSlots,fromHourSlots,canPlace,overlaps,sameSlot,remainder,replaceSlot,type HourSlot} from '@/lib/booking-hours'

import {BookingPickerDialog,BookingTimeField,DurationWheel,TimeWheel,visitLength} from './BookingTimePicker'

const filled='min-h-11 rounded-lg bg-[#633b51] px-4 text-sm font-semibold text-white disabled:opacity-45'

type Props={value:Interval[];duration:number;disabled:boolean;reserved?:Interval[];templateHours?:Interval[];onChange:(intervals:Interval[])=>void}
export default function BookingHoursEditor({value,duration,disabled,reserved=[],templateHours=value,onChange}:Props){
  const [template,setTemplate]=useState<Interval>(()=>templateHours.length?{start:templateHours[0].start,end:templateHours[templateHours.length-1].end}:DEFAULT_HOURS)
  const [closed,setClosed]=useState<HourSlot[]>([])
  const [editing,setEditing]=useState<HourSlot|null>(null)
  const [picked,setPicked]=useState<number|null>(null)
  const [length,setLength]=useState(duration)
  const [picker,setPicker]=useState<'time'|'duration'>('time')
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
  const allowed=(start:number)=>canPlace({start,end:start+length},reserved)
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
    setEditing(slot);setLength(slot.end-slot.start);setPicked(slot.start);setPicker('time')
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
        <BookingTimeField label="С" dialogTitle="Начало работы" value={template.start} disabled={disabled} onChange={start=>setTemplate(v=>({...v,start}))}/>
        <BookingTimeField label="До" dialogTitle="Конец работы" value={template.end} disabled={disabled} allowEnd onChange={end=>setTemplate(v=>({...v,end}))}/>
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
            <span>{range}</span><small className="font-normal text-[#5f4b57]">{booked?'Есть запись':enabled?visitLength(slot.end-slot.start):'Закрыто'}</small>
          </button>
          <button type="button" role="switch" aria-label={'Окно '+range} aria-checked={enabled} disabled={disabled||booked&&!enabled} onClick={()=>toggle(slot,enabled)} className="flex h-11 w-11 shrink-0 items-center justify-center disabled:opacity-45">
            <span aria-hidden="true" className={'flex h-6 w-10 items-center rounded-full p-0.5 '+(enabled?'justify-end bg-[#633b51]':'justify-start bg-[#d9cbd2]')}><span className="block h-5 w-5 rounded-full bg-white"/></span>
          </button>
        </li>
      })}
    </ul>
    <BookingPickerDialog title="Изменить окно" dialog={modal} canApply={picked!==null&&canMove(picked)&&!disabled} onApply={accept} onClose={()=>{setEditing(null);setPicked(null)}} applyLabel="Применить к этому окну"
      summary={picked!==null&&allowed(picked)?<>Новое окно: <strong>{clock(picked)}–{clock(picked+length)}</strong></>:<>Это время недоступно для выбранной длительности.</>}>
      {editing!==null&&picked!==null&&<>
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#f5ecf1] p-1" role="group" aria-label="Что изменить">
          <button type="button" aria-label="Изменить начало" aria-pressed={picker==='time'} onClick={()=>setPicker('time')} className={'min-h-11 rounded-lg px-2 py-1 text-left '+(picker==='time'?'bg-white shadow-sm':'')}>
            <span className="block text-xs text-[#5f4b57]">Начало</span><strong className="text-sm tabular-nums">{clock(picked)}</strong>
          </button>
          <button type="button" aria-label="Изменить длительность" aria-pressed={picker==='duration'} onClick={()=>setPicker('duration')} className={'min-h-11 rounded-lg px-2 py-1 text-left '+(picker==='duration'?'bg-white shadow-sm':'')}>
            <span className="block text-xs text-[#5f4b57]">Длительность</span><strong className="text-sm">{visitLength(length)}</strong>
          </button>
        </div>
        {picker==='time'?<TimeWheel value={picked} onChange={setPicked} allowed={allowed}/>:<DurationWheel value={length} onChange={setLength}/>}

      </>}
    </BookingPickerDialog>
  </section>
}
