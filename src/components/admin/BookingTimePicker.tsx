'use client'

import {useEffect,useId,useRef,useState,type ReactNode,type RefObject} from 'react'
import {clock,minutes} from '@/lib/booking-model'

export const bookingFieldLabel='mb-1.5 block text-sm font-medium leading-5 text-[#594752]'
export const bookingFieldSurface='flex h-12 min-h-12 w-full min-w-0 items-center rounded-xl border border-[#dfcbd5] bg-white px-2.5 text-left text-sm font-semibold tabular-nums text-[#633b51] sm:px-3'
const field='flex min-h-11 w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-[#dfcbd5] bg-white px-3 text-left text-sm font-semibold tabular-nums disabled:opacity-45'
const ROW_PX=48
const SCROLL_PADDING=ROW_PX*2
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

function ScrollWheel({value,options,onChange,label,format}:{value:number;options:number[];onChange:(n:number)=>void;label:string;format:(n:number)=>string}){
  const scroll=useRef<HTMLDivElement>(null)
  const valuesKey=options.join(',')
  const activeIndex=Math.max(0,options.indexOf(value))
  const latestIndex=useRef(activeIndex)
  latestIndex.current=activeIndex
  // Native dialog content may be hidden at mount. Position when it gets a viewport.
  useEffect(()=>{
    const node=scroll.current
    if(!node)return
    const position=()=>{if(node.clientHeight)node.scrollTop=latestIndex.current*ROW_PX}
    position()
    const observer=new ResizeObserver(position)
    observer.observe(node)
    return()=>observer.disconnect()
  },[valuesKey])
  function choose(index:number){
    const next=options[index]
    if(next===undefined)return
    if(scroll.current)scroll.current.scrollTop=index*ROW_PX
    onChange(next)
  }
  return <div className="relative overflow-hidden rounded-2xl border border-[#ebdce4] bg-[#fbf7f9] text-[#633b51]">
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-3 rounded-xl border border-[#dfc6d4] bg-[#f0e2e9]" style={{top:SCROLL_PADDING,height:ROW_PX}}/>
    <div ref={scroll} role="group" aria-label={label} tabIndex={0} style={{height:ROW_PX*5,paddingBlock:SCROLL_PADDING}}
      className="relative snap-y snap-mandatory overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      onScroll={e=>{
        const node=e.currentTarget
        const index=Math.max(0,Math.min(options.length-1,Math.round(node.scrollTop/ROW_PX)))
        const next=options[index]
        if(next!==undefined&&next!==value)onChange(next)
      }}
      onKeyDown={e=>{
        if(e.key!=='ArrowUp'&&e.key!=='ArrowDown')return
        e.preventDefault()
        choose(Math.max(0,Math.min(options.length-1,activeIndex+(e.key==='ArrowDown'?1:-1))))
      }}>
      {options.map((n,i)=><button type="button" key={n} tabIndex={n===value?0:-1} aria-pressed={n===value} onClick={()=>choose(i)} style={{height:ROW_PX,minHeight:ROW_PX}}
        className={'block w-full snap-center text-center font-sans tabular-nums '+(n===value?'text-xl font-semibold text-[#633b51]':'text-base text-[#705c67]')}>{format(n)}</button>)}
    </div>
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-11 bg-gradient-to-b from-[#fbf7f9] to-transparent"/>
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-11 bg-gradient-to-t from-[#fbf7f9] to-transparent"/>
  </div>
}

export function TimeWheel({value,onChange,allowEnd=false,allowed=()=>true}:{value:number;onChange:(minutes:number)=>void;allowEnd?:boolean;allowed?:(value:number)=>boolean}){
  const last=allowEnd?1440:1425
  const options=[...new Set([...Array.from({length:last/15+1},(_,i)=>i*15).filter(allowed),value])].sort((a,b)=>a-b)
  return <ScrollWheel value={value} options={options} onChange={onChange} label="Время" format={clock}/>
}

export function DurationWheel({value,onChange,max=480}:{value:number;onChange:(minutes:number)=>void;max?:number}){
  const options=[...new Set([...Array.from({length:max/15},(_,i)=>(i+1)*15),value])].sort((a,b)=>a-b)
  return <ScrollWheel value={value} options={options} onChange={onChange} label="Длительность" format={visitLength}/>
}

export function BookingTimeField({label,stacked=false,dialogTitle=label,value,onChange,disabled=false,allowEnd=false,name,initial='09:00'}:{
  label:string;stacked?:boolean;dialogTitle?:string;value?:string;onChange?:(value:string)=>void;disabled?:boolean;allowEnd?:boolean;name?:string;initial?:string
}){
  const [uncontrolled,setUncontrolled]=useState(initial)
  const current=value??uncontrolled
  const [draft,setDraft]=useState(minutes(current,allowEnd))
  const dialog=useRef<HTMLDialogElement>(null)
  const [opened,setOpened]=useState(false)
  function apply(){const t=clock(draft);setUncontrolled(t);onChange?.(t);dialog.current?.close()}
  return <div className="min-w-0">
    {stacked&&<span className={bookingFieldLabel}>{label}</span>}
    {name&&<input type="hidden" name={name} value={current}/>}
    <button type="button" aria-label={label+': '+current} disabled={disabled} onClick={()=>{setDraft(Math.max(0,minutes(current,allowEnd)));setOpened(true);dialog.current?.showModal()}} className={stacked?bookingFieldSurface+' justify-between gap-1':field}>
      {!stacked&&<span className="min-w-0">{label}</span>}<span className="shrink-0 text-[#633b51]">{current}</span>{stacked&&<span aria-hidden="true" className="ml-1 text-[#927587]">⌄</span>}
    </button>
    <BookingPickerDialog title={dialogTitle} dialog={dialog} canApply={!disabled&&draft>=0&&(draft<1440||allowEnd)} onApply={apply} onClose={()=>setOpened(false)}>
      {opened&&<TimeWheel value={draft} onChange={setDraft} allowEnd={allowEnd}/>}
    </BookingPickerDialog>
  </div>
}

export function BookingDurationField({label,stacked=false,value,onChange,initial=60,name,disabled=false,max=480}:{
  label:string;stacked?:boolean;value?:number;onChange?:(n:number)=>void;initial?:number;name?:string;disabled?:boolean;max?:number
}){
  const [uncontrolled,setUncontrolled]=useState(initial),[draft,setDraft]=useState(initial)
  const current=value??uncontrolled
  const [opened,setOpened]=useState(false)
  const dialog=useRef<HTMLDialogElement>(null)
  return <div className="min-w-0">
    {stacked&&<span className={bookingFieldLabel}>{label}</span>}
    {name&&<input type="hidden" name={name} value={current}/>}
    <button type="button" aria-label={label+': '+visitLength(current)} disabled={disabled} onClick={()=>{setDraft(current);setOpened(true);dialog.current?.showModal()}} className={stacked?bookingFieldSurface+' justify-between gap-1':field}>
      {!stacked&&<span className="min-w-0">{label}</span>}<span className="shrink-0 text-[#633b51]">{visitLength(current)}</span>{stacked&&<span aria-hidden="true" className="ml-1 text-[#927587]">⌄</span>}
    </button>
    <BookingPickerDialog title={label} dialog={dialog} canApply={!disabled&&draft>=15&&draft<=max} onApply={()=>{setUncontrolled(draft);onChange?.(draft);dialog.current?.close()}} onClose={()=>setOpened(false)}>
      {opened&&<DurationWheel value={draft} onChange={setDraft} max={max}/>}
    </BookingPickerDialog>
  </div>
}
