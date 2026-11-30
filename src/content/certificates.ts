export type Certificate = {
  id: string
  group: 'primary' | 'additional'
  image: string
  preview: string
  title: { ru: string; lv: string; en: string }
  institution: string
  completedOn?: string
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
  {
    id: 'beautytech',
    group: 'additional',
    image: '/certificates/beautytech.webp',
    preview: '/certificates/beautytech-preview.webp',
    title: {
      ru: 'BeautyTech: лаборатория эстетических инноваций',
      lv: 'BeautyTech: estētisko inovāciju laboratorija',
      en: 'BeautyTech: Aesthetic Innovation Lab',
    },
    institution: 'Inomedis Academy',
    year: '2026',
    completedOn: '24.01.2026',
  },
  {
    id: 'skin-tech-spanish-glow',
    group: 'additional',
    image: '/certificates/skin-tech-spanish-glow.webp',
    preview: '/certificates/skin-tech-spanish-glow-preview.webp',
    title: {
      ru: 'Конференция RRS® Spanish Glow и антивозрастные инъекционные методики',
      lv: 'Konference RRS® Spanish Glow un pretnovecošanās injekciju metodes',
      en: 'RRS® Spanish Glow and anti-age injection methods conference',
    },
    institution: 'Skin Tech Pharma Group',
    year: '2025',
    completedOn: '23.05.2025',
  },
  {
    id: 'venus-legacy',
    group: 'additional',
    image: '/certificates/venus-legacy.webp',
    preview: '/certificates/venus-legacy-preview.webp',
    title: {
      ru: 'Клиническое обучение работе с Venus Legacy™',
      lv: 'Klīniskā apmācība darbam ar Venus Legacy™',
      en: 'Clinical training on Venus Legacy™',
    },
    institution: 'Inomedis Academy',
    year: '2025',
    completedOn: '22.05.2025',
  },
  {
    id: 'ultraformer-mpt',
    group: 'additional',
    image: '/certificates/ultraformer-mpt.webp',
    preview: '/certificates/ultraformer-mpt-preview.webp',
    title: {
      ru: 'Обучение HIFU для лица и тела: Ultraformer MPT',
      lv: 'HIFU apmācība sejai un ķermenim: Ultraformer MPT',
      en: 'HIFU face and body training: Ultraformer MPT',
    },
    institution: 'VARIO SIA',
    year: '2024',
    completedOn: '30.05.2024',
  },
  {
    id: 'rsu-anti-aging',
    group: 'additional',
    image: '/certificates/rsu-anti-aging.webp',
    preview: '/certificates/rsu-anti-aging-preview.webp',
    title: {
      ru: 'Антивозрастная эстетическая и функциональная медицина, RRS® Long Lasting',
      lv: 'Anti-aging estētiskā un funkcionālā medicīna, RRS® Long Lasting',
      en: 'Anti-aging aesthetic and functional medicine, RRS® Long Lasting',
    },
    institution: 'Rīgas Stradiņa universitāte',
    year: '2024',
    completedOn: '17.05.2024',
  },
  {
    id: 'prof-skin-experts',
    group: 'additional',
    image: '/certificates/prof-skin-experts.webp',
    preview: '/certificates/prof-skin-experts-preview.webp',
    title: {
      ru: 'Конференция «Академия экспертов по коже»',
      lv: 'Konference “Ādas ekspertu akadēmija”',
      en: 'Skin Experts Academy conference',
    },
    institution: 'SIA “Prof-K”',
    year: '2024',
    completedOn: '28.04.2024',
  },
  {
    id: 'rsu-problem-skin',
    group: 'additional',
    image: '/certificates/rsu-problem-skin.webp',
    preview: '/certificates/rsu-problem-skin-preview.webp',
    title: {
      ru: 'Современный подход к лечению проблемной кожи, Innoaesthetics',
      lv: 'Mūsdienīga pieeja problemātiskās ādas ārstēšanai, Innoaesthetics',
      en: 'Modern approaches to problem skin treatment, Innoaesthetics',
    },
    institution: 'Rīgas Stradiņa universitāte',
    year: '2024',
    completedOn: '16.04.2024',
  },
  {
    id: 'morpheus8-lumecca',
    group: 'additional',
    image: '/certificates/morpheus8-lumecca.webp',
    preview: '/certificates/morpheus8-lumecca-preview.webp',
    title: {
      ru: 'Клиническое обучение работе с Morpheus8 и Lumecca',
      lv: 'Klīniskā apmācība darbam ar Morpheus8 un Lumecca',
      en: 'Clinical training on Morpheus8 and Lumecca',
    },
    institution: 'Inomedis Academy',
    year: '2023',
    completedOn: '12.09.2023',
  },
  {
    id: 'rsu-dermatology',
    group: 'additional',
    image: '/certificates/rsu-dermatology.webp',
    preview: '/certificates/rsu-dermatology-preview.webp',
    title: {
      ru: 'Актуальные вопросы дерматологии',
      lv: 'Dermatoloģijas aktualitātes',
      en: 'Current topics in dermatology',
    },
    institution: 'Rīgas Stradiņa universitāte',
    year: '2022',
    completedOn: '05.11.2022',
  },
]
