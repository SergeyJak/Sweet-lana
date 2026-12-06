export const sections=[
 {id:'booking',label:'Онлайн-запись',description:'Календарь, график работы и записи клиентов',ready:true},
 {id:'overview',label:'Обзор',description:'Посещаемость и динамика сайта',ready:true},
 {id:'procedures',label:'Процедуры',description:'Услуги, описания, длительность и цены по кабинетам',ready:false},
 {id:'content',label:'Содержание сайта',description:'Тексты и SEO на LV, RU, EN',ready:false},
 {id:'photos',label:'Фотографии',description:'Галереи, фото до и после, документы',ready:false},
 {id:'reviews',label:'Отзывы',description:'Публикация и модерация отзывов',ready:true},
 {id:'notifications',label:'Оповещения',description:'Подтверждения и напоминания о визитах',ready:false},
] as const
export type Section=typeof sections[number]['id']
export const DEFAULT_ADMIN_SECTION:Section='booking'
export function resolveAdminSection(value: string | string[] | null | undefined): Section {
  return typeof value === 'string' && sections.some(s=>s.id===value) ? value as Section : DEFAULT_ADMIN_SECTION
}
export function adminSectionUrl(section:Section) { return '/admin?section='+section }
