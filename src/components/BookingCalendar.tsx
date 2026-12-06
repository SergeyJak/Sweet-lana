'use client'
import {monthDays,weekday,moveMonth} from '@/lib/booking-model'
import type {Locale} from '@/lib/i18n'
export default function BookingCalendar({month,locale,selected,active,onSelect,onMonth,min,max,counts,disabled=false}:{month:string;locale:Locale;selected:string;active:(d:string)=>boolean;onSelect:(d:string)=>void;onMonth:(m:string)=>void;min:string;max:string;counts?:Record<string,number>;disabled?:boolean}){
  const days=monthDays(month),lang=locale==='lv'?'lv-LV':locale==='ru'?'ru-RU':'en-GB'
  const title=new Intl.DateTimeFormat(lang,{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(month+'-01T12:00:00Z'))
  const weekdays={lv:['Pr','Ot','Tr','Ce','Pk','Se','Sv'],ru:['Пн','Вт','Ср','Чт','Пт','Сб','Вс'],en:['Mo','Tu','We','Th','Fr','Sa','Su']}[locale]
  return <div className="space-y-3">
    <div className="flex items-center justify-between gap-2"><button type="button" aria-label={{lv:'Iepriekšējais mēnesis',ru:'Предыдущий месяц',en:'Previous month'}[locale]} disabled={disabled||month<=min} onClick={()=>onMonth(moveMonth(month,-1))} className="h-11 w-11 rounded-lg border disabled:opacity-30">‹</button><strong className="capitalize">{title}</strong><button type="button" aria-label={{lv:'Nākamais mēnesis',ru:'Следующий месяц',en:'Next month'}[locale]} disabled={disabled||month>=max} onClick={()=>onMonth(moveMonth(month,1))} className="h-11 w-11 rounded-lg border disabled:opacity-30">›</button></div>
    <div className="grid grid-cols-7 gap-1">
      {weekdays.map(d=><span key={d} className="py-1 text-center text-xs opacity-70">{d}</span>)}
      {Array.from({length:weekday(month+'-01')},(_,i)=><span key={'blank'+i}/>)}
      {days.map(d=><button type="button" key={d} aria-label={d} aria-pressed={selected===d} disabled={disabled||!active(d)} onClick={()=>onSelect(d)} className={'min-h-11 rounded-lg text-sm font-medium disabled:opacity-35 '+(selected===d?'bg-[#633b51] text-white':active(d)?'bg-[#f3e3eb] text-[#513047]':'bg-transparent')}><span>{Number(d.slice(-2))}</span>{Boolean(counts?.[d])&&<small className="block text-[10px]">{counts?.[d]}</small>}</button>)}
    </div>
  </div>
}
