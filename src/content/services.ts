import type { Locale } from '@/lib/i18n'

export type ServiceCopy = readonly [name: string, title: string, description: string, heading1: string, paragraph1: string, heading2: string, paragraph2: string]
export type Service = { slug: string; related: readonly string[] } & Record<Locale, ServiceCopy>

export const SERVICES = [
  {
    "slug": "facial-cleansing",
    "lv": [
      "Sejas ādas tīrīšana",
      "Sejas ādas tīrīšana: ko ņemt vērā",
      "Kā atšķiras sejas tīrīšanas pieejas, kam pievērst uzmanību jutīgas ādas gadījumā un ko noskaidrot pirms procedūras.",
      "Kā izvēlas tīrīšanas veidu?",
      "Paplašinātas poras, taukaina vai jutīga āda prasa atšķirīgu pieeju. Speciāliste izvērtē ādas stāvokli un piemeklē piemērotu kopšanu; agresīva tīrīšana nav nepieciešama ikvienam.",
      "Ko pārrunāt pirms vizītes?",
      "Pastāstiet par pašreizējo mājas kopšanu, jutīgumu un nesen veiktām procedūrām. Pajautājiet, kā metode atšķiras no ikdienas sejas mazgāšanas."
    ],
    "ru": [
      "Чистка лица",
      "Чистка лица: что важно знать",
      "Чем отличаются подходы к чистке лица, что учитывать при чувствительной коже и какие вопросы стоит задать перед процедурой.",
      "Как выбирается метод чистки?",
      "Расширенные поры, жирная и чувствительная кожа требуют разного подхода. Специалист оценивает состояние кожи и подбирает уход; интенсивная чистка нужна не всем.",
      "Что обсудить перед визитом?",
      "Расскажите о домашнем уходе, чувствительности и недавних процедурах. Уточните, чем выбранный метод отличается от обычного очищения кожи."
    ],
    "en": [
      "Facial cleansing",
      "Facial cleansing: what to know",
      "How facial cleansing approaches differ, considerations for sensitive skin and questions to ask before a treatment.",
      "How is the cleansing method chosen?",
      "Visible pores, oily skin and sensitive skin call for different approaches. The specialist assesses your skin and selects suitable care; intensive cleansing is not necessary for everyone.",
      "What should you discuss before visiting?",
      "Tell the specialist about your current skincare, sensitivity and recent treatments. Ask how the proposed method differs from routine cleansing."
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
      "Biorevitalizācija un hialuronskābe",
      "Informācija par biorevitalizāciju, hialuronskābes preparātiem un jautājumiem, ko pārrunāt pirms estētiskām injekcijām.",
      "Ar ko sākt?",
      "Biorevitalizācija ir estētiskās ādas kopšanas pieeja, kurā bieži izmanto hialuronskābes preparātus. Preparātu, metodi un piemērotību nosaka individuāli.",
      "Kādi jautājumi ir svarīgi?",
      "Pārrunājiet ādas mitruma sajūtu, iepriekšējās injekcijas, alerģijas un iespējamos riskus. Pirms procedūras precizējiet preparātu un atveseļošanās nosacījumus."
    ],
    "ru": [
      "Биоревитализация",
      "Биоревитализация и гиалуроновая кислота",
      "Информация о биоревитализации, препаратах гиалуроновой кислоты и вопросах перед эстетическими инъекциями.",
      "С чего начать?",
      "Биоревитализация относится к эстетическому уходу за кожей; в таких процедурах часто применяют препараты гиалуроновой кислоты. Конкретный препарат, метод и пригодность подбираются индивидуально.",
      "Какие вопросы важны?",
      "Обсудите ощущение обезвоженности кожи, предыдущие инъекции, аллергии и возможные риски. До процедуры уточните название препарата и условия восстановления."
    ],
    "en": [
      "Biorevitalization",
      "Biorevitalization and hyaluronic acid",
      "Information about biorevitalization, hyaluronic acid preparations and questions to discuss before aesthetic injections.",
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
      "Mezoterapija: metodes un jautājumi",
      "Kas ir mezoterapija, kā var atšķirties preparāti un kādi jautājumi jānoskaidro pirms procedūras.",
      "Kas atšķir mezoterapiju?",
      "Mezoterapijā izmanto nelielu preparāta daudzumu ievadīšanu ādā. Sastāvs un tehnika var atšķirties, tāpēc procedūras nevar vērtēt tikai pēc nosaukuma.",
      "Pirms procedūras",
      "Noskaidrojiet preparāta sastāvu, paredzēto lietojumu, riskus un sagaidāmo rezultātu. Pierādījumi par efektivitāti atšķiras atkarībā no izmantotās metodes un preparāta."
    ],
    "ru": [
      "Мезотерапия",
      "Мезотерапия: методы и вопросы",
      "Что такое мезотерапия, чем могут различаться препараты и что стоит уточнить перед процедурой.",
      "Чем отличается мезотерапия?",
      "Мезотерапия предполагает введение небольших количеств препарата в кожу. Состав и техника могут различаться, поэтому оценивать процедуру только по названию недостаточно.",
      "Перед процедурой",
      "Уточните состав препарата, его назначение, риски и ожидаемый результат. Доказательность эффективности зависит от конкретной методики и препарата."
    ],
    "en": [
      "Mesotherapy",
      "Mesotherapy: methods and questions",
      "What mesotherapy is, how formulations differ and what to clarify before considering treatment.",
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
      "Polinukleotīdi un PDRN: kāda ir atšķirība?",
      "Informācija par polinukleotīdiem (PN), PDRN un estētiskajām injekcijām: atšķirības un pierādījumu ierobežojumi.",
      "PN un PDRN",
      "Polinukleotīdi (PN) un polideoksiribonukleotīdi (PDRN) ir saistītas, bet ne identiskas vielu grupas. Konkrētā preparāta īpašības un lietojums ir jāizvērtē atsevišķi.",
      "Ko noskaidrot?",
      "Pajautājiet par precīzu preparātu, tā izcelsmi, paredzēto lietojumu, kontrindikācijām un atveseļošanos. Pētījumu rezultāti ir daudzsološi, taču pierādījumu apjoms joprojām ir ierobežots."
    ],
    "ru": [
      "Полинуклеотиды",
      "Полинуклеотиды и PDRN: в чём отличие?",
      "Информация о полинуклеотидах (PN), PDRN и эстетических инъекциях: отличия и ограничения доказательств.",
      "PN и PDRN",
      "Полинуклеотиды (PN) и полидезоксирибонуклеотиды (PDRN) — родственные, но не идентичные группы веществ. Свойства и назначение конкретного препарата необходимо оценивать отдельно.",
      "Что уточнить?",
      "Уточните название препарата, его происхождение, назначение, противопоказания и восстановление. Результаты исследований перспективны, но объём доказательств пока ограничен."
    ],
    "en": [
      "Polynucleotides",
      "Polynucleotides and PDRN: what differs?",
      "Information about polynucleotides (PN), PDRN and aesthetic injections: differences and limits of current evidence.",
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
      "Peptīdi ādas kopšanā",
      "Kas ir peptīdi, kā var atšķirties peptīdus saturoši līdzekļi un ko ņemt vērā, izvēloties ādas kopšanu.",
      "Kas ir peptīdi?",
      "Peptīdi ir īsas aminoskābju ķēdes. Dažādiem peptīdiem un preparātiem ir atšķirīgas īpašības; nosaukums pats par sevi negarantē noteiktu rezultātu.",
      "Līdzekļa izvēle",
      "Pārrunājiet ādas vajadzības, sastāvu, lietošanas veidu un saderību ar pašreizējo kopšanu. Speciāliste precizēs, vai konkrētais līdzeklis ir piemērots."
    ],
    "ru": [
      "Пептиды",
      "Пептиды в косметологии и уходе за кожей",
      "Что такое пептиды, чем отличаются пептидные средства и что учитывать при выборе ухода за кожей.",
      "Что такое пептиды?",
      "Пептиды — короткие цепочки аминокислот. Разные пептиды и препараты имеют разные свойства; само название не гарантирует определённого результата.",
      "Выбор средства",
      "Обсудите потребности кожи, состав, способ применения и совместимость с текущим уходом. Специалист уточнит пригодность конкретного средства."
    ],
    "en": [
      "Peptides",
      "Peptides in skincare and aesthetics",
      "What peptides are, how peptide-containing preparations differ and what to consider when choosing skincare.",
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
      "Eksosomas kosmetoloģijā: ko zinām?",
      "Kas ir eksosomas, ko pēta estētiskajā medicīnā un kādi ir pašreizējo pierādījumu un drošības ierobežojumi.",
      "Kas ir eksosomas?",
      "Eksosomas ir sīkas ārpusšūnu vezikulas, kas piedalās saziņā starp šūnām. To izpēte estētiskajā medicīnā turpinās; dažādi produkti nav savstarpēji aizvietojami.",
      "Drošība un izvēle",
      "Klīnisko pētījumu vēl ir maz. Jānoskaidro produkta izcelsme, sastāvs, paredzētais un atļautais lietojums. Šis materiāls nav aicinājums veikt injekcijas."
    ],
    "ru": [
      "Экзосомы",
      "Экзосомы в косметологии: что известно?",
      "Что такое экзосомы, что изучают в эстетической медицине и какие ограничения есть у доказательств и данных о безопасности.",
      "Что такое экзосомы?",
      "Экзосомы — небольшие внеклеточные везикулы, участвующие в межклеточной коммуникации. Их применение в эстетической медицине продолжает изучаться; разные продукты не взаимозаменяемы.",
      "Безопасность и выбор",
      "Клинических исследований пока мало. Важно уточнять происхождение, состав, назначение и разрешённое применение продукта. Этот материал не является приглашением на инъекции."
    ],
    "en": [
      "Exosomes",
      "Exosomes in aesthetics: what is known?",
      "What exosomes are, what researchers are studying in aesthetic medicine and the limits of current clinical and safety evidence.",
      "What are exosomes?",
      "Exosomes are small extracellular vesicles involved in cell-to-cell communication. Their aesthetic applications remain under investigation; different products are not interchangeable.",
      "Safety and selection",
      "Clinical studies remain limited. Product origin, formulation, intended and permitted use need clarification. This material is not an invitation to receive injections."
    ],
    "related": [
      "peptides",
      "polynucleotides"
    ]
  }
] satisfies readonly Service[]

export const SERVICE_PATHS = SERVICES.map(service => '/guides/' + service.slug)
export function findService(slug: string): Service | undefined {
  return SERVICES.find(service => service.slug === slug)
}
