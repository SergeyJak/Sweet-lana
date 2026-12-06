'use client'

import {useId,useRef,useState,type ReactNode,type RefObject} from 'react'
import {clock,minutes} from '@/lib/booking-model'

const surface='rounded-xl border border-[#ebdce4] bg-[#fbf7f9]'
const chip='min-h-11 min-w-0 rounded-lg border px-1 text-center text-sm font-medium tabular-nums transition-colors disabled:opacity-40'
const colors=(selected:boolean)=>selected?'border-[#633b51] bg-[#633b51] text-white':'border-[#ead6de] bg-white text-[#392831] hover:bg-[#f2e5ec]'
const field='flex min-h-11 w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-[#dfcbd5] bg-white px-3 text-left text-sm font-semibold tabular-nums disabled:opacity-45'
const time=(n:number)=>String(n).padStart(2,'0')
export function visitLength(n:number){
  return n<60?n+' мин':Math.floor(n/60)+' ч'+(n%60?' '+n%60+' мин':'')
}

export function BookingPickerDialog({title,dialog,summary,children,canApply,onApply,onClose,applyLabel='Готово'}:{
  title:string;dialog:RefObject<HTMLDialogElement>;summary?:ReactNode;children:ReactNode;canApply:boolean;onApply:()=>void;onClose?:()=>void;applyLabel?:string
}){
  const titleId=useId()
  return <dialog ref={dialog} aria-labelledby={titleId} onClose={onClose} onClick={e=>{if(e.target===e.currentTarget)dialog.current?.close()}}
    className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[92dvh] w-full max-w-none overflow-hidden rounded-t-2xl bg-white p-0 text-[#33232b] shadow-2xl backdrop:bg-[#31212b]/55 sm:inset-0 sm:m-auto sm:w-[calc(100%_-_24px)] sm:max-w-sm sm:rounded-2xl">
    <div className="flex max-h-[92dvh] flex-col font-sans">
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[#f0e2e9] px-4 py-2">
        <h3 id={titleId} className="font-sans text-lg font-semibold">{title}</h3>
        <button type="button" autoFocus aria-label="Закрыть" onClick={()=>dialog.current?.close()} className="h-11 w-11 shrink-0 rounded-lg text-xl hover:bg-[#f5e9ef]">×</button>
      </header>
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-3">{children}</div>
      <footer className="shrink-0 space-y-2 border-t border-[#f0e2e9] bg-white px-4 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {summary&&<div className="text-sm text-[#594752]" aria-live="polite">{summary}</div>}
        <button type="button" disabled={!canApply} onClick={onApply} className="min-h-11 w-full rounded-lg bg-[#633b51] px-4 text-sm font-semibold text-white disabled:opacity-45">{applyLabel}</button>
      </footer>
    </div>
  </dialog>
}

export function TimeGrid({value,onChange,allowEnd=false,allowed=()=>true}:{value:number;onChange:(minutes:number)=>void;allowEnd?:boolean;allowed?:(value:number)=>boolean}){
  const hour=Math.floor(value/60),minute=value%60
  const getMinutes=(h:number)=>[...new Set([0,15,30,45,...(h===hour?[minute]:[])])].sort((a,b)=>a-b)
  return <div className={surface+' space-y-2 p-2.5'}>
    <div className="flex items-center justify-between gap-2"><strong className="text-sm">Время</strong><span className="rounded-md bg-[#f0e0e9] px-2 py-0.5 text-sm font-semibold tabular-nums text-[#633b51]">{clock(value)}</span></div>
    <div className="grid grid-cols-6 gap-1" role="group" aria-label="Часы">
      {Array.from({length:24},(_,h)=>{
        const possible=getMinutes(h).filter(m=>allowed(h*60+m))
        const next=possible.includes(minute)?minute:possible[0]
        return <button type="button" key={h} disabled={!possible.length} aria-pressed={h===hour} aria-label={'Час '+time(h)} onClick={()=>{if(next!==undefined)onChange(h*60+next)}} className={chip+' '+colors(h===hour)}>{time(h)}</button>
      })}
    </div>
    <div className="flex flex-wrap gap-1" role="group" aria-label="Минуты">
      {hour<24&&getMinutes(hour).map(m=><button type="button" key={m} disabled={!allowed(hour*60+m)} aria-pressed={m===minute} aria-label={'Минуты '+time(m)} onClick={()=>onChange(hour*60+m)} className={chip+' flex-1 px-2 '+colors(m===minute)}>{time(m)}</button>)}
      {allowEnd&&<button type="button" disabled={!allowed(1440)} aria-pressed={value===1440} aria-label="Конец дня 24:00" onClick={()=>onChange(1440)} className={chip+' px-2 '+colors(value===1440)}>24:00</button>}
    </div>
  </div>
}

export function DurationGrid({value,onChange,max=480}:{value:number;onChange:(minutes:number)=>void;max?:number}){
  return <div className={surface+' space-y-2 p-2.5'}>
    <div className="flex items-center justify-between gap-2"><strong className="text-sm">Длительность</strong><span className="text-sm font-semibold text-[#633b51]">{visitLength(value)}</span></div>
    <div className="grid grid-cols-4 gap-1" role="group" aria-label="Длительность приёма">
      {[15,30,45,60,90,120,180,240].filter(n=>n<=max).map(n=><button type="button" key={n} aria-label={'Длительность '+visitLength(n)} aria-pressed={n===value} onClick={()=>onChange(n)} className={chip+' '+colors(n===value)}>{visitLength(n)}</button>)}
    </div>
    <div className="grid grid-cols-2 gap-1">
      <button type="button" disabled={value<=15} onClick={()=>onChange(Math.max(15,value-15))} className={chip+' '+colors(false)}>− 15 мин</button>
      <button type="button" disabled={value>=max} onClick={()=>onChange(Math.min(max,value+15))} className={chip+' '+colors(false)}>+ 15 мин</button>
    </div>
  </div>
}

export function BookingTimeField({label,value,onChange,disabled=false,allowEnd=false,name,initial='09:00'}:{
  label:string;value?:string;onChange?:(value:string)=>void;disabled?:boolean;allowEnd?:boolean;name?:string;initial?:string
}){
  const [uncontrolled,setUncontrolled]=useState(initial)
  const current=value??uncontrolled
  const [draft,setDraft]=useState(minutes(current,allowEnd))
  const dialog=useRef<HTMLDialogElement>(null)
  function apply(){const t=clock(draft);setUncontrolled(t);onChange?.(t);dialog.current?.close()}
  return <div className="min-w-0">
    {name&&<input type="hidden" name={name} value={current}/>}
    <button type="button" aria-label={label+': '+current} disabled={disabled} onClick={()=>{setDraft(Math.max(0,minutes(current,allowEnd)));dialog.current?.showModal()}} className={field}>
      <span className="min-w-0">{label}</span><span className="shrink-0 text-[#633b51]">{current}</span>
    </button>
    <BookingPickerDialog title={label} dialog={dialog} canApply={!disabled&&draft>=0&&(draft<1440||allowEnd)} onApply={apply}>
      <TimeGrid value={draft} onChange={setDraft} allowEnd={allowEnd}/>
    </BookingPickerDialog>
  </div>
}

export function BookingDurationField({label,value,onChange,initial=60,name,disabled=false,max=480}:{
  label:string;value?:number;onChange?:(n:number)=>void;initial?:number;name?:string;disabled?:boolean;max?:number
}){
  const [uncontrolled,setUncontrolled]=useState(initial),[draft,setDraft]=useState(initial)
  const current=value??uncontrolled
  const dialog=useRef<HTMLDialogElement>(null)
  return <div className="min-w-0">
    {name&&<input type="hidden" name={name} value={current}/>}
    <button type="button" aria-label={label+': '+visitLength(current)} disabled={disabled} onClick={()=>{setDraft(current);dialog.current?.showModal()}} className={field}>
      <span className="min-w-0">{label}</span><span className="shrink-0 text-[#633b51]">{visitLength(current)}</span>
    </button>
    <BookingPickerDialog title={label} dialog={dialog} canApply={!disabled&&draft>=15&&draft<=max} onApply={()=>{setUncontrolled(draft);onChange?.(draft);dialog.current?.close()}}>
      <DurationGrid value={draft} onChange={setDraft} max={max}/>
    </BookingPickerDialog>
  </div>
}
