export type Certificate = {
  id: string
  group: 'primary' | 'additional'
  image: string
  preview: string
  title: { ru: string; lv: string; en: string }
  institution: string
} & ({ year: string; validUntil?: never } | { validUntil: string; year?: never })

export const CERTIFICATES: Certificate[] = [
  {
    id: 'beauty-school-diploma',
    group: 'primary',
    image: '/certificates/01-beauty-school-diploma.webp',
    preview: '/certificates/01-beauty-school-diploma-preview.webp',
    title: {
      ru: 'Диплом о профессиональном среднем образовании по косметологии',
      lv: 'Profesionālās vidējās izglītības diploms kosmetoloģijā',
      en: 'Vocational secondary education diploma in cosmetology',
    },
    institution: 'Skaistumkopšanas profesionālā vidusskola “BEAUTY SCHOOL”',
    year: '2017',
  },
  {
    id: 'rsu-bachelor-diploma',
    group: 'primary',
    image: '/certificates/02-rsu-bachelor-diploma.webp',
    preview: '/certificates/02-rsu-bachelor-diploma-preview.webp',
    title: {
      ru: 'Диплом профессионального бакалавра в области здравоохранения',
      lv: 'Profesionālā bakalaura diploms veselības aprūpē',
      en: 'Professional bachelor’s diploma in health care',
    },
    institution: 'Rīgas Stradiņa universitāte',
    year: '2021',
  },
  {
    id: 'cosmetician-certificate',
    group: 'primary',
    image: '/certificates/03-cosmetician-certificate.webp',
    preview: '/certificates/03-cosmetician-certificate-preview.webp',
    title: {
      ru: 'Сертификат медицинского специалиста по специальности «косметик»',
      lv: 'Ārstniecības personas sertifikāts kosmētiķa specialitātē',
      en: 'Health care practitioner certificate in cosmetology',
    },
    institution: 'Latvijas Ārstniecības Personu profesionālo organizāciju savienība',
    validUntil: '21.03.2028',
  },
]
