import type { Locale } from '@/lib/i18n'

export type ServiceCopy = readonly [name: string, title: string, description: string, heading1: string, paragraph1: string, heading2: string, paragraph2: string]
export type Service = { slug: string; related: readonly string[] } & Record<Locale, ServiceCopy>

export const SERVICES = [
  {
    "slug": "facial-cleansing",
    "lv": [
      "Sejas ādas tīrīšana",
      "Profesionāla sejas ādas tīrīšana Rīgā",
      "Sejas kopšana pie Svetlanas Petrovas: ādas stāvokļa izvērtēšana un individuāla tīrīšanas metodes izvēle.",
      "Kā izvēlas tīrīšanas veidu?",
      "Paplašinātas poras, taukaina vai jutīga āda prasa atšķirīgu pieeju. Speciāliste izvērtē ādas stāvokli un piemeklē piemērotu kopšanu; agresīva tīrīšana nav nepieciešama ikvienam.",
      "Ko pārrunāt pirms vizītes?",
      "Pastāstiet par pašreizējo mājas kopšanu, jutīgumu un nesen veiktām procedūrām. Varēsiet pārrunāt arī 3D sejas tīrīšanu un turpmāko kopšanas plānu."
    ],
    "ru": [
      "Чистка лица",
      "Профессиональная чистка лица в Риге",
      "Уход за кожей у Светланы Петровой: оценка состояния кожи и индивидуальный выбор метода чистки.",
      "Как выбирается метод чистки?",
      "Расширенные поры, жирная и чувствительная кожа требуют разного подхода. Специалист оценивает состояние кожи и подбирает уход; интенсивная чистка нужна не всем.",
      "Что обсудить перед визитом?",
      "Расскажите о домашнем уходе, чувствительности и недавних процедурах. Можно обсудить 3D-чистку лица и дальнейший план ухода."
    ],
    "en": [
      "Facial cleansing",
      "Professional facial cleansing in Riga",
      "Skincare with Svetlana Petrova: assessment of your skin and individual selection of a cleansing method.",
      "How is the cleansing method chosen?",
      "Visible pores, oily skin and sensitive skin call for different approaches. The specialist assesses your skin and selects suitable care; intensive cleansing is not necessary for everyone.",
      "What should you discuss before visiting?",
      "Tell the specialist about your current skincare, sensitivity and recent treatments. You can also discuss 3D facial cleansing and a follow-up skincare plan."
    ],
    "related": [
      "biorevitalization",
      "mesotherapy"
    ]
  },
  {
    "slug": "biorevitalization",
    "lv": [
      "Biorevitalizācija",
      "Biorevitalizācija Rīgā",
      "Konsultācija par biorevitalizāciju un hialuronskābes preparātiem pie Svetlanas Petrovas Imantā un Rīgas centrā.",
      "Ar ko sākt?",
      "Biorevitalizācija ir estētiskās ādas kopšanas pieeja, kurā bieži izmanto hialuronskābes preparātus. Preparātu, metodi un piemērotību nosaka individuāli.",
      "Kādi jautājumi ir svarīgi?",
      "Pārrunājiet ādas mitruma sajūtu, iepriekšējās injekcijas, alerģijas un iespējamos riskus. Pirms procedūras precizējiet preparātu un atveseļošanās nosacījumus."
    ],
    "ru": [
      "Биоревитализация",
      "Биоревитализация в Риге",
      "Консультация по биоревитализации и препаратам гиалуроновой кислоты у Светланы Петровой в Иманте и центре Риги.",
      "С чего начать?",
      "Биоревитализация относится к эстетическому уходу за кожей; в таких процедурах часто применяют препараты гиалуроновой кислоты. Конкретный препарат, метод и пригодность подбираются индивидуально.",
      "Какие вопросы важны?",
      "Обсудите ощущение обезвоженности кожи, предыдущие инъекции, аллергии и возможные риски. До процедуры уточните название препарата и условия восстановления."
    ],
    "en": [
      "Biorevitalization",
      "Biorevitalization in Riga",
      "Consultation on biorevitalization and hyaluronic acid preparations with Svetlana Petrova in Imanta and central Riga.",
      "Where to start?",
      "Biorevitalization is an aesthetic skincare approach often involving hyaluronic acid preparations. The product, method and suitability are assessed individually.",
      "What questions matter?",
      "Discuss skin dryness, previous injections, allergies and potential risks. Confirm the preparation and recovery requirements before treatment."
    ],
    "related": [
      "mesotherapy",
      "polynucleotides"
    ]
  },
  {
    "slug": "mesotherapy",
    "lv": [
      "Mezoterapija",
      "Mezoterapija Rīgā",
      "Individuāla konsultācija par mezoterapiju un preparātu izvēli pie Svetlanas Petrovas.",
      "Kas atšķir mezoterapiju?",
      "Mezoterapijā izmanto nelielu preparāta daudzumu ievadīšanu ādā. Sastāvs un tehnika var atšķirties, tāpēc procedūras nevar vērtēt tikai pēc nosaukuma.",
      "Pirms procedūras",
      "Noskaidrojiet preparāta sastāvu, paredzēto lietojumu, riskus un sagaidāmo rezultātu. Pierādījumi par efektivitāti atšķiras atkarībā no izmantotās metodes un preparāta."
    ],
    "ru": [
      "Мезотерапия",
      "Мезотерапия в Риге",
      "Индивидуальная консультация по мезотерапии и выбору препаратов у Светланы Петровой.",
      "Чем отличается мезотерапия?",
      "Мезотерапия предполагает введение небольших количеств препарата в кожу. Состав и техника могут различаться, поэтому оценивать процедуру только по названию недостаточно.",
      "Перед процедурой",
      "Уточните состав препарата, его назначение, риски и ожидаемый результат. Доказательность эффективности зависит от конкретной методики и препарата."
    ],
    "en": [
      "Mesotherapy",
      "Mesotherapy in Riga",
      "Individual consultation on mesotherapy and preparation selection with Svetlana Petrova.",
      "What distinguishes mesotherapy?",
      "Mesotherapy involves introducing small amounts of a preparation into the skin. Formulations and techniques vary, so the procedure name alone does not establish suitability.",
      "Before treatment",
      "Discuss the formulation, intended use, risks and expected outcome. Evidence of effectiveness varies with the method and preparation."
    ],
    "related": [
      "biorevitalization",
      "peptides"
    ]
  },
  {
    "slug": "polynucleotides",
    "lv": [
      "Polinukleotīdi",
      "Polinukleotīdi un PDRN Rīgā",
      "Konsultācija pie Svetlanas Petrovas par polinukleotīdiem (PN), PDRN un estētiskajām injekcijām.",
      "PN un PDRN",
      "Polinukleotīdi (PN) un polideoksiribonukleotīdi (PDRN) ir saistītas, bet ne identiskas vielu grupas. Konkrētā preparāta īpašības un lietojums ir jāizvērtē atsevišķi.",
      "Ko noskaidrot?",
      "Pajautājiet par precīzu preparātu, tā izcelsmi, paredzēto lietojumu, kontrindikācijām un atveseļošanos. Pētījumu rezultāti ir daudzsološi, taču pierādījumu apjoms joprojām ir ierobežots."
    ],
    "ru": [
      "Полинуклеотиды",
      "Полинуклеотиды и PDRN в Риге",
      "Консультация Светланы Петровой по полинуклеотидам (PN), PDRN и эстетическим инъекциям.",
      "PN и PDRN",
      "Полинуклеотиды (PN) и полидезоксирибонуклеотиды (PDRN) — родственные, но не идентичные группы веществ. Свойства и назначение конкретного препарата необходимо оценивать отдельно.",
      "Что уточнить?",
      "Уточните название препарата, его происхождение, назначение, противопоказания и восстановление. Результаты исследований перспективны, но объём доказательств пока ограничен."
    ],
    "en": [
      "Polynucleotides",
      "Polynucleotides and PDRN in Riga",
      "Consultation with Svetlana Petrova about polynucleotides (PN), PDRN and aesthetic injections.",
      "PN and PDRN",
      "Polynucleotides (PN) and polydeoxyribonucleotides (PDRN) are related but distinct groups of substances. Each preparation's characteristics and intended use need separate assessment.",
      "What should you clarify?",
      "Ask about the exact product, its origin, intended use, contraindications and recovery. Research findings are promising, but the evidence base remains limited."
    ],
    "related": [
      "biorevitalization",
      "mesotherapy"
    ]
  },
  {
    "slug": "peptides",
    "lv": [
      "Peptīdi",
      "Peptīdi ādas kopšanā Rīgā",
      "Konsultācija pie Svetlanas Petrovas par peptīdus saturošiem līdzekļiem un individuālu ādas kopšanu.",
      "Kas ir peptīdi?",
      "Peptīdi ir īsas aminoskābju ķēdes. Dažādiem peptīdiem un preparātiem ir atšķirīgas īpašības; nosaukums pats par sevi negarantē noteiktu rezultātu.",
      "Līdzekļa izvēle",
      "Pārrunājiet ādas vajadzības, sastāvu, lietošanas veidu un saderību ar pašreizējo kopšanu. Speciāliste precizēs, vai konkrētais līdzeklis ir piemērots."
    ],
    "ru": [
      "Пептиды",
      "Пептиды в косметологии в Риге",
      "Консультация Светланы Петровой по пептидным средствам и индивидуальному уходу за кожей.",
      "Что такое пептиды?",
      "Пептиды — короткие цепочки аминокислот. Разные пептиды и препараты имеют разные свойства; само название не гарантирует определённого результата.",
      "Выбор средства",
      "Обсудите потребности кожи, состав, способ применения и совместимость с текущим уходом. Специалист уточнит пригодность конкретного средства."
    ],
    "en": [
      "Peptides",
      "Peptide skincare in Riga",
      "Consultation with Svetlana Petrova about peptide-containing products and personalised skincare.",
      "What are peptides?",
      "Peptides are short chains of amino acids. Different peptides and formulations have different properties; the name alone does not guarantee a particular outcome.",
      "Selecting a product",
      "Discuss skin needs, formulation, method of use and compatibility with current skincare. The specialist can assess whether a particular product is suitable."
    ],
    "related": [
      "facial-cleansing",
      "mesotherapy"
    ]
  },
  {
    "slug": "exosomes",
    "lv": [
      "Eksosomas",
      "Eksosomas kosmetoloģijā Rīgā",
      "Konsultācija pie Svetlanas Petrovas par eksosomām un ādas kopšanas iespējām.",
      "Kas ir eksosomas?",
      "Eksosomas ir sīkas ārpusšūnu vezikulas, kas piedalās saziņā starp šūnām. To izpēte estētiskajā medicīnā turpinās; dažādi produkti nav savstarpēji aizvietojami.",
      "Drošība un izvēle",
      "Pirms jebkādas lietošanas jāprecizē produkta izcelsme, sastāvs, atļautais lietojums un piemērotība. Konsultācija nav solījums par injekciju veikšanu vai noteiktu rezultātu."
    ],
    "ru": [
      "Экзосомы",
      "Экзосомы в косметологии в Риге",
      "Консультация Светланы Петровой по экзосомам и вариантам ухода за кожей.",
      "Что такое экзосомы?",
      "Экзосомы — небольшие внеклеточные везикулы, участвующие в межклеточной коммуникации. Их применение в эстетической медицине продолжает изучаться; разные продукты не взаимозаменяемы.",
      "Безопасность и выбор",
      "До применения необходимо уточнить происхождение, состав, разрешённый способ использования и пригодность продукта. Консультация не является обещанием инъекций или конкретного результата."
    ],
    "en": [
      "Exosomes",
      "Exosomes in aesthetics in Riga",
      "Consultation with Svetlana Petrova about exosomes and skincare options.",
      "What are exosomes?",
      "Exosomes are small extracellular vesicles involved in cell-to-cell communication. Their aesthetic applications remain under investigation; different products are not interchangeable.",
      "Safety and selection",
      "Before any use, clarify the product's origin, formulation, permitted use and suitability. A consultation is not a promise of injections or a particular outcome."
    ],
    "related": [
      "peptides",
      "polynucleotides"
    ]
  }
] satisfies readonly Service[]

export const SERVICE_PATHS = SERVICES.map(service => '/services/' + service.slug)
export function findService(slug: string): Service | undefined {
  return SERVICES.find(service => service.slug === slug)
}
