import type { Lang } from "./i18n";

/** Copy for the public site shell: header, landing, menu, footer and the Ask AEGIS overlay. */

export type CapabilityKey = "replay" | "agents" | "whatIf" | "city" | "dialect" | "photo" | "guardian";
export type InsideFilter = "all" | "agents" | "modes" | "tools" | "evaluation" | "data" | "deployment";
export type IncidentKey = "warraq-2026" | "aqaba-2022" | "tleil-2021" | "majiya-2024";

export interface SiteCopy {
  menu: string;
  closeMenu: string;
  home: string;
  /** One line on what the product is: the page title and the landing page's heading. */
  positioning: string;
  loading: string;
  notFound: { title: string; body: string; back: string };
  failed: { title: string; body: string; retry: string };
  language: string;
  driftLabel: string;
  toolsLabel: string;
  pause: string;
  play: string;
  capabilities: Record<CapabilityKey, { label: string; name: string }>;
  photoNote: string;
  photoSmoke: string;
  photoFire: string;
  agentsNote: string;
  whatIfNote: string;
  cityRoads: string;
  cityHospitals: string;
  cityTwin: string;
  guardianNote: string;
  tools: Record<string, string>;
  statement: string;
  mission: string;
  incidentsTitle: string;
  previous: string;
  next: string;
  wouldHave: string;
  deaths: (n: string) => string;
  incidents: Record<IncidentKey, { place: string; did: string }>;
  startCity: string;
  startCityBody: string;
  demo: string;
  demoBody: string;
  insideTitle: string;
  insideLead: string;
  pipelineAlt: string;
  pipelineCaption: string;
  filters: Record<InsideFilter, string>;
  inside: { key: string; filter: Exclude<InsideFilter, "all">; title: string; body: string }[];
  footerLinks: { apiDocs: string; licences: string };
  nav: { console: string; modes: string; agents: string; evaluation: string; city: string; deployment: string; about: string };
  modeNames: { replay: string; whatIf: string; city: string; alerts: string };
  product: string;
  productLine: string;
  release: string;
  releaseNotes: string;
  links: string;
  ask: {
    pillPlaceholder: string;
    pillLabel: string;
    mic: string;
    micUnavailable: string;
    listening: string;
    open: string;
    heading: string;
    line: string;
    close: string;
    suggestionsLabel: string;
    suggestions: string[];
    inputLabel: string;
    placeholder: string;
    send: string;
    you: string;
    aegis: string;
    sources: string;
    attached: string;
    notAttached: string;
    starting: string;
    thinking: string;
    failed: string;
    whatIfSent: string;
    openWhatIf: string;
    guardWithheld: (numbers: string) => string;
    guardCount: (n: number) => string;
    register: string;
    msa: string;
    dialect: string;
    clear: string;
  };
}

const TOOL_KEYS = ["LangGraph", "Gemini", "OSMnx", "NetworkX", "GeoPandas", "MapLibre", "FastAPI", "Docker"] as const;
export const TOOL_TAGS: readonly string[] = TOOL_KEYS;

const en: SiteCopy = {
  menu: "Menu",
  closeMenu: "Close menu",
  home: "AEGIS X home",
  positioning: "Verified emergency response plans from the first reports",
  loading: "Loading",
  notFound: { title: "Page not found", body: "There is nothing at this address. It may have moved, or the link may be mistyped.", back: "Back to AEGIS X" },
  failed: { title: "This page did not load", body: "A part of AEGIS X could not be fetched, often because a new version was just released. Reload to get it.", retry: "Reload" },
  language: "Language",
  driftLabel: "What AEGIS X does",
  toolsLabel: "What it is built with",
  pause: "Pause the moving rows",
  play: "Play the moving rows",
  capabilities: {
    replay: { label: "Mode", name: "Replay Al-Warraq, minute by minute" },
    agents: { label: "Agents", name: "Eleven agents, one plan" },
    whatIf: { label: "Mode", name: "What if the plan had come first" },
    city: { label: "Mode", name: "Run it on your city" },
    dialect: { label: "Voice", name: "Ask in Egyptian Arabic" },
    photo: { label: "Vision", name: "Photo report" },
    guardian: { label: "Guardian", name: "Every plan checked before it goes out" },
  },
  photoNote: "YOLO11n trained on D-Fire, mAP50 on the held-out split",
  photoSmoke: "smoke",
  photoFire: "fire",
  agentsNote: "Call signs in one graph",
  whatIfNote: "Ambulances in the record: first wave, then in total",
  cityRoads: "road segments",
  cityHospitals: "hospitals",
  cityTwin: "Greater Cairo twin",
  guardianNote: "Evaluation runs that passed all three gates",
  tools: {
    LangGraph: "Runs the eleven agents as one graph",
    Gemini: "Reads reports and answers questions",
    OSMnx: "Builds the road network of any city",
    NetworkX: "Finds routes around the danger zones",
    GeoPandas: "Draws the zones and counts who lives inside",
    MapLibre: "Draws the live map",
    FastAPI: "Serves the incident state",
    Docker: "Ships it as one container",
  },
  statement: "When a tanker of petrol burned at Al-Warraq, the first plan came too late. AEGIS X makes one in seconds.",
  mission:
    "Eleven agents read the reports, map the danger zones, route the injured and write the warnings, and a guardian checks every plan before it goes out.",
  incidentsTitle: "Incidents it learns from",
  previous: "Previous incident",
  next: "Next incident",
  wouldHave: "What AEGIS X would have done",
  deaths: (n) => `${n} dead`,
  incidents: {
    "warraq-2026": {
      place: "Ring Road, Al-Warraq, Giza",
      did: "A plan in seconds: a hot zone on the Ring Road, burn patients split across three hospitals, and a warning in Arabic and English.",
    },
    "aqaba-2022": {
      place: "Port of Aqaba, Jordan",
      did: "A downwind evacuation zone and a shelter-in-place warning for the port and the town.",
    },
    "tleil-2021": {
      place: "Al-Tleil, Akkar, Lebanon",
      did: "Keep the crowd away: a cordon set before anyone gathers to collect fuel.",
    },
    "majiya-2024": {
      place: "Majiya, Jigawa, Nigeria",
      did: "Keep the crowd away: a cordon set before anyone gathers to collect fuel.",
    },
  },
  startCity: "Start one in your city",
  startCityBody: "Pick a place on the map and AEGIS X builds its roads, hospitals and people.",
  demo: "Replay Al-Warraq",
  demoBody: "The first report of the November 2026 tanker fire goes in, and eleven agents build the plan in front of you.",
  insideTitle: "Inside AEGIS X",
  insideLead: "The parts that make one plan, and how well they work.",
  pipelineAlt: "The AEGIS X pipeline: reports go to three reading agents in parallel, then hazard, exposure and medical models, then the what-if and planning agents, then communications. Guardian gates 1, 2 and 3 sit between the stages and send failed work back at most twice. Every step is written to an append-only evidence ledger.",
  pipelineCaption: "Eleven agents, three Guardian gates, one ledger. A plan reaches the commander only through all three gates, with anything still failing named on it.",
  filters: { all: "All", agents: "Agents", modes: "Modes", tools: "Tools", evaluation: "Evaluation", data: "Data", deployment: "Deployment" },
  inside: [
    { key: "agents", filter: "agents", title: "Eleven call signs", body: "Nine agents do the work, a guardian checks it at three gates and a ledger keeps every step." },
    { key: "gates", filter: "agents", title: "Three gates", body: "The guardian stops a plan that sends people into a zone or past a full hospital." },
    { key: "replay", filter: "modes", title: "Replay", body: "Feed the real reports from Al-Warraq in the order they came and watch the plan form." },
    { key: "whatif", filter: "modes", title: "What-if", body: "Change the wind or close a road and see the plan change with it." },
    { key: "city", filter: "modes", title: "Your city", body: "Click any point on Earth: inside a built twin you see its roads, residents and hospitals; anywhere else roads and hospitals are read live from OpenStreetMap." },
    { key: "tools", filter: "tools", title: "Built on open tools", body: "Graph agents, open maps and an open road network." },
    { key: "speed", filter: "evaluation", title: "Seconds to a plan", body: "Average time from first report to a checked plan." },
    { key: "safety", filter: "evaluation", title: "All three gates", body: "Every run in the evaluation passed the three guardian checks." },
    { key: "class", filter: "evaluation", title: "Hazard class", body: "Reports named the right hazard class in two of five cases. This is the weak spot we are fixing." },
    { key: "data", filter: "data", title: "Open data", body: "OpenStreetMap roads and hospitals, WorldPop population, Open-Meteo weather, and five reference incidents." },
    { key: "deploy", filter: "deployment", title: "One container", body: "Docker image, an open API with docs, and a console that runs in a browser." },
  ],
  footerLinks: { apiDocs: "API docs", licences: "Licences" },
  nav: { console: "Console", modes: "Modes", agents: "Agents", evaluation: "Evaluation", city: "Your city", deployment: "Path to deployment", about: "About" },
  modeNames: { replay: "Replay", whatIf: "What-if", city: "Your city", alerts: "Alerts" },
  product: "Product",
  productLine: "Decision support for hazardous-materials incidents, checked number by number.",
  release: "Release",
  releaseNotes: "What's new",
  links: "Links",
  ask: {
    pillPlaceholder: "Ask AEGIS about the incident",
    pillLabel: "Question for AEGIS",
    mic: "Ask by voice",
    micUnavailable: "Voice input is not available in this browser",
    listening: "Listening",
    open: "Open Ask AEGIS",
    heading: "Ask AEGIS",
    line: "Answers come from the live incident state and cite their source",
    close: "Close",
    suggestionsLabel: "Suggested questions",
    suggestions: [
      "What is the biggest danger right now?",
      "Which hospital takes the burn patients?",
      "What if the wind changes direction?",
      "Which roads are closed?",
    ],
    inputLabel: "Your question",
    placeholder: "Ask about the zones, hospitals, roads or warnings",
    send: "Send",
    you: "You",
    aegis: "AEGIS",
    sources: "Sources",
    attached: "Answering from",
    notAttached: "No incident open yet. Your first question opens the Al-Warraq replay.",
    starting: "Opening the Al-Warraq replay",
    thinking: "Reading the incident state",
    failed: "The answer did not arrive. Check the connection and try again.",
    whatIfSent: "This question was sent to the what-if agent.",
    guardWithheld: (n) => `The Guardian withheld a worded answer with numbers the plan does not hold (${n}). This answer is read from the plan itself.`,
    guardCount: (n) => `Unsupported claims blocked this session: ${n}`,
    openWhatIf: "Open what-if",
    register: "Arabic style",
    msa: "فصحى",
    dialect: "عامية مصرية",
    clear: "New conversation",
  },
};

const ar: SiteCopy = {
  menu: "القائمة",
  closeMenu: "إغلاق القائمة",
  home: "الصفحة الرئيسية لـ AEGIS X",
  positioning: "خطط استجابة للطوارئ مُتحقَّق منها منذ البلاغات الأولى",
  loading: "جارٍ التحميل",
  notFound: { title: "الصفحة غير موجودة", body: "لا يوجد شيء على هذا العنوان. ربما نُقلت الصفحة أو كُتب الرابط بشكل خاطئ.", back: "العودة إلى AEGIS X" },
  failed: { title: "تعذّر تحميل الصفحة", body: "لم يصل جزء من AEGIS X، وغالبًا لأن نسخة جديدة صدرت للتو. أعد التحميل للحصول عليها.", retry: "إعادة التحميل" },
  language: "اللغة",
  driftLabel: "ما يفعله AEGIS X",
  toolsLabel: "ما بُني به",
  pause: "إيقاف الصفوف المتحركة",
  play: "تشغيل الصفوف المتحركة",
  capabilities: {
    replay: { label: "وضع", name: "إعادة حادث الوراق دقيقة بدقيقة" },
    agents: { label: "الوكلاء", name: "أحد عشر وكيلًا وخطة واحدة" },
    whatIf: { label: "وضع", name: "ماذا لو جاءت الخطة أولًا" },
    city: { label: "وضع", name: "شغّله على مدينتك" },
    dialect: { label: "الصوت", name: "اسأل بالعامية المصرية" },
    photo: { label: "الرؤية", name: "بلاغ بالصورة" },
    guardian: { label: "الحارس", name: "كل خطة تُفحص قبل أن تخرج" },
  },
  photoNote: "YOLO11n مدرَّب على D-Fire، ودقة mAP50 على بيانات الاختبار",
  photoSmoke: "دخان",
  photoFire: "نار",
  agentsNote: "نداءات في رسم واحد",
  whatIfNote: "سيارات الإسعاف في السجل: الموجة الأولى ثم الإجمالي",
  cityRoads: "مقطع طريق",
  cityHospitals: "مستشفى",
  cityTwin: "توأم القاهرة الكبرى",
  guardianNote: "تشغيلات تقييم عبرت البوابات الثلاث",
  tools: {
    LangGraph: "يشغّل الوكلاء الأحد عشر كرسم واحد",
    Gemini: "يقرأ البلاغات ويجيب عن الأسئلة",
    OSMnx: "يبني شبكة طرق أي مدينة",
    NetworkX: "يجد طرقًا تتجنب مناطق الخطر",
    GeoPandas: "يرسم المناطق ويعدّ من يسكن داخلها",
    MapLibre: "يرسم الخريطة الحية",
    FastAPI: "يقدّم حالة الحادث",
    Docker: "يشحنه في حاوية واحدة",
  },
  statement: "حين احترقت شاحنة بنزين في الوراق، جاءت الخطة الأولى متأخرة. AEGIS X يضع خطة في ثوانٍ.",
  mission:
    "أحد عشر وكيلًا يقرؤون البلاغات، ويرسمون مناطق الخطر، ويوجّهون المصابين، ويكتبون التحذيرات، وحارس يفحص كل خطة قبل أن تخرج.",
  incidentsTitle: "حوادث يتعلم منها",
  previous: "الحادث السابق",
  next: "الحادث التالي",
  wouldHave: "ما كان سيفعله AEGIS X",
  deaths: (n) => `${n} وفاة`,
  incidents: {
    "warraq-2026": {
      place: "الطريق الدائري، الوراق، الجيزة",
      did: "خطة في ثوانٍ: منطقة ساخنة على الطريق الدائري، وتوزيع مصابي الحروق على ثلاث مستشفيات، وتحذير بالعربية والإنجليزية.",
    },
    "aqaba-2022": {
      place: "ميناء العقبة، الأردن",
      did: "منطقة إخلاء في اتجاه الريح، وتحذير بالبقاء في الأماكن المغلقة للميناء والمدينة.",
    },
    "tleil-2021": {
      place: "التليل، عكار، لبنان",
      did: "إبعاد الحشود: طوق يُفرض قبل أن يتجمع أحد لجمع الوقود.",
    },
    "majiya-2024": {
      place: "ماجيا، جيغاوا، نيجيريا",
      did: "إبعاد الحشود: طوق يُفرض قبل أن يتجمع أحد لجمع الوقود.",
    },
  },
  startCity: "ابدأ واحدًا في مدينتك",
  startCityBody: "اختر مكانًا على الخريطة وسيبني AEGIS X طرقه ومستشفياته وسكانه.",
  demo: "أعد تشغيل حادث الوراق",
  demoBody: "يدخل أول بلاغ عن حريق الشاحنة في نوفمبر 2026، ويبني أحد عشر وكيلًا الخطة أمامك.",
  insideTitle: "داخل AEGIS X",
  insideLead: "الأجزاء التي تصنع خطة واحدة، ومدى جودة عملها.",
  pipelineAlt: "مسار عمل AEGIS X: تصل البلاغات إلى ثلاثة وكلاء يقرؤونها بالتوازي، ثم نماذج الخطر والتعرض والإسعاف، ثم وكيلا تحليل البدائل والتخطيط، ثم الاتصالات. بين المراحل ثلاث بوابات للحارس تعيد العمل المرفوض مرتين على الأكثر. وكل خطوة تُكتب في سجل أدلة لا يقبل إلا الإضافة.",
  pipelineCaption: "أحد عشر وكيلًا، وثلاث بوابات للحارس، وسجل واحد. لا تصل الخطة إلى القائد إلا عبر البوابات الثلاث، وأي مشكلة لم تُحل تُذكر فيها بالاسم.",
  filters: { all: "الكل", agents: "الوكلاء", modes: "الأوضاع", tools: "الأدوات", evaluation: "التقييم", data: "البيانات", deployment: "النشر" },
  inside: [
    { key: "agents", filter: "agents", title: "أحد عشر نداءً", body: "تسعة وكلاء يعملون، وحارس يفحص عملهم عند ثلاث بوابات، وسجل يحفظ كل خطوة." },
    { key: "gates", filter: "agents", title: "ثلاث بوابات", body: "يوقف الحارس أي خطة ترسل الناس إلى منطقة خطر أو إلى مستشفى ممتلئ." },
    { key: "replay", filter: "modes", title: "إعادة الحادث", body: "تُدخل البلاغات الحقيقية من الوراق بترتيب وصولها فتتشكل الخطة أمامك." },
    { key: "whatif", filter: "modes", title: "ماذا لو", body: "غيّر اتجاه الريح أو أغلق طريقًا وشاهد الخطة تتغير معه." },
    { key: "city", filter: "modes", title: "مدينتك", body: "اضغط على أي نقطة في العالم: داخل توأم مبني ترى طرقه وسكانه ومستشفياته، وفي أي مكان آخر تُقرأ الطرق والمستشفيات مباشرة من أوبن ستريت ماب." },
    { key: "tools", filter: "tools", title: "مبني على أدوات مفتوحة", body: "وكلاء على شكل رسم، وخرائط مفتوحة، وشبكة طرق مفتوحة." },
    { key: "speed", filter: "evaluation", title: "ثوانٍ حتى الخطة", body: "متوسط الزمن من أول بلاغ حتى خطة مفحوصة." },
    { key: "safety", filter: "evaluation", title: "البوابات الثلاث", body: "عبر كل تشغيل في التقييم فحوص الحارس الثلاثة." },
    { key: "class", filter: "evaluation", title: "فئة الخطر", body: "حدّدت البلاغات فئة الخطر الصحيحة في حالتين من خمس. هذه نقطة الضعف التي نعمل عليها." },
    { key: "data", filter: "data", title: "بيانات مفتوحة", body: "طرق ومستشفيات OpenStreetMap، وسكان WorldPop، وطقس Open-Meteo، وخمس حوادث مرجعية." },
    { key: "deploy", filter: "deployment", title: "حاوية واحدة", body: "صورة Docker، وواجهة برمجية مفتوحة بوثائقها، ولوحة تعمل في المتصفح." },
  ],
  footerLinks: { apiDocs: "وثائق الواجهة البرمجية", licences: "التراخيص" },
  nav: { console: "لوحة القيادة", modes: "الأوضاع", agents: "الوكلاء", evaluation: "التقييم", city: "مدينتك", deployment: "الطريق إلى النشر", about: "عن المشروع" },
  modeNames: { replay: "إعادة الحادث", whatIf: "ماذا لو", city: "مدينتك", alerts: "التحذيرات" },
  product: "المنتج",
  productLine: "دعم القرار في حوادث المواد الخطرة، مع التحقق من كل رقم.",
  release: "الإصدار",
  releaseNotes: "ما الجديد",
  links: "روابط",
  ask: {
    pillPlaceholder: "اسأل AEGIS عن الحادث",
    pillLabel: "سؤال إلى AEGIS",
    mic: "اسأل بالصوت",
    micUnavailable: "الإدخال الصوتي غير متاح في هذا المتصفح",
    listening: "أستمع",
    open: "افتح اسأل AEGIS",
    heading: "اسأل AEGIS",
    line: "الإجابات مأخوذة من حالة الحادث الحية وتذكر مصدرها",
    close: "إغلاق",
    suggestionsLabel: "أسئلة مقترحة",
    suggestions: [
      "ما أخطر ما في الحادث الآن؟",
      "أي مستشفى يستقبل حالات الحروق؟",
      "ماذا لو تغيّر اتجاه الريح؟",
      "ما الطرق المغلقة؟",
    ],
    inputLabel: "سؤالك",
    placeholder: "اسأل عن المناطق أو المستشفيات أو الطرق أو التحذيرات",
    send: "إرسال",
    you: "أنت",
    aegis: "AEGIS",
    sources: "المصادر",
    attached: "الإجابة من",
    notAttached: "لا يوجد حادث مفتوح بعد. سؤالك الأول يفتح إعادة حادث الوراق.",
    starting: "جارٍ فتح إعادة حادث الوراق",
    thinking: "جارٍ قراءة حالة الحادث",
    failed: "لم تصل الإجابة. تحقق من الاتصال وحاول مرة أخرى.",
    whatIfSent: "أُرسل هذا السؤال إلى وكيل ماذا لو.",
    guardWithheld: (n) => `حجب الحارس إجابة صاغها النموذج فيها أرقام لا تحملها الخطة (${n}). هذه الإجابة مقروءة من الخطة نفسها.`,
    guardCount: (n) => `ادعاءات غير مسندة حُجبت في هذه الجلسة: ${n}`,
    openWhatIf: "افتح ماذا لو",
    register: "أسلوب العربية",
    msa: "فصحى",
    dialect: "عامية مصرية",
    clear: "محادثة جديدة",
  },
};

/** Egyptian-dialect overrides for the overlay, used when the Arabic style is set to dialect. */
export const DIALECT: Partial<SiteCopy["ask"]> = {
  line: "الإجابات جاية من حالة الحادث دلوقتي وبتقول مصدرها",
  suggestions: [
    "إيه أخطر حاجة دلوقتي؟",
    "مين المستشفى اللي هتاخد حالات الحروق؟",
    "طب لو الريح غيرت اتجاهها، مين يتنقل الأول؟",
    "الطرق المقفولة فين؟",
  ],
  placeholder: "اسأل عن المناطق أو المستشفيات أو الطرق أو التحذيرات",
  notAttached: "مفيش حادث مفتوح لسه. أول سؤال هيفتح إعادة حادث الوراق.",
  starting: "بنفتح إعادة حادث الوراق",
  thinking: "بنقرا حالة الحادث",
  failed: "الإجابة موصلتش. اتأكد من الاتصال وجرّب تاني.",
};

const fr: SiteCopy = {
  ...en,
  menu: "Menu",
  closeMenu: "Fermer le menu",
  home: "Accueil AEGIS X",
  positioning: "Des plans d'intervention d'urgence vérifiés dès les premiers signalements",
  loading: "Chargement",
  notFound: { title: "Page introuvable", body: "Il n'y a rien à cette adresse. La page a peut-être été déplacée, ou le lien est mal saisi.", back: "Retour à AEGIS X" },
  failed: { title: "La page ne s'est pas chargée", body: "Une partie d'AEGIS X n'a pas pu être récupérée, souvent parce qu'une nouvelle version vient de sortir. Rechargez pour l'obtenir.", retry: "Recharger" },
  language: "Langue",
  driftLabel: "Ce que fait AEGIS X",
  toolsLabel: "Avec quoi il est construit",
  pause: "Mettre en pause les rangées",
  play: "Relancer les rangées",
  capabilities: {
    replay: { label: "Mode", name: "Rejouer Al-Warraq, minute par minute" },
    agents: { label: "Agents", name: "Onze agents, un seul plan" },
    whatIf: { label: "Mode", name: "Et si le plan était arrivé en premier" },
    city: { label: "Mode", name: "Lancez-le sur votre ville" },
    dialect: { label: "Voix", name: "Demandez en arabe égyptien" },
    photo: { label: "Vision", name: "Signalement par photo" },
    guardian: { label: "Gardien", name: "Chaque plan vérifié avant de partir" },
  },
  photoNote: "YOLO11n entraîné sur D-Fire, mAP50 sur le jeu de test",
  photoSmoke: "fumée",
  photoFire: "feu",
  agentsNote: "Indicatifs dans un seul graphe",
  whatIfNote: "Ambulances dans le registre : première vague, puis au total",
  cityRoads: "tronçons de route",
  cityHospitals: "hôpitaux",
  cityTwin: "Jumeau du Grand Caire",
  guardianNote: "Exécutions d'évaluation passées par les trois portes",
  tools: {
    LangGraph: "Fait tourner les onze agents comme un seul graphe",
    Gemini: "Lit les signalements et répond aux questions",
    OSMnx: "Construit le réseau routier de n'importe quelle ville",
    NetworkX: "Trouve des itinéraires qui évitent les zones",
    GeoPandas: "Trace les zones et compte qui y vit",
    MapLibre: "Dessine la carte en direct",
    FastAPI: "Sert l'état de l'incident",
    Docker: "Le livre en un seul conteneur",
  },
  statement: "Quand un camion d'essence a brûlé à Al-Warraq, le premier plan est arrivé trop tard. AEGIS X en fait un en quelques secondes.",
  mission:
    "Onze agents lisent les signalements, cartographient les zones de danger, orientent les blessés et rédigent les alertes, et un gardien vérifie chaque plan avant qu'il parte.",
  incidentsTitle: "Les incidents dont il apprend",
  previous: "Incident précédent",
  next: "Incident suivant",
  wouldHave: "Ce qu'AEGIS X aurait fait",
  deaths: (n) => `${n} morts`,
  incidents: {
    "warraq-2026": {
      place: "Périphérique, Al-Warraq, Gizeh",
      did: "Un plan en quelques secondes : une zone chaude sur le périphérique, les brûlés répartis entre trois hôpitaux et une alerte en arabe et en anglais.",
    },
    "aqaba-2022": { place: "Port d'Aqaba, Jordanie", did: "Une zone d'évacuation sous le vent et une consigne de confinement pour le port et la ville." },
    "tleil-2021": { place: "Al-Tleil, Akkar, Liban", did: "Tenir la foule à distance : un cordon posé avant que quiconque vienne recueillir du carburant." },
    "majiya-2024": { place: "Majiya, Jigawa, Nigeria", did: "Tenir la foule à distance : un cordon posé avant que quiconque vienne recueillir du carburant." },
  },
  startCity: "Lancez-en un dans votre ville",
  startCityBody: "Choisissez un lieu sur la carte et AEGIS X construit ses routes, ses hôpitaux et sa population.",
  demo: "Rejouer Al-Warraq",
  demoBody: "Le premier signalement de l’incendie du camion-citerne de novembre 2026 arrive, et onze agents construisent le plan sous vos yeux.",
  insideTitle: "Dans AEGIS X",
  insideLead: "Les pièces qui font un plan, et ce qu'elles valent.",
  pipelineAlt: "La chaîne AEGIS X : les signalements passent à trois agents de lecture en parallèle, puis aux modèles de danger, d'exposition et médical, puis aux agents d'alternatives et de planification, puis aux communications. Les portes 1, 2 et 3 du Guardian se placent entre les étapes et renvoient un travail refusé deux fois au plus. Chaque étape est inscrite dans un registre de preuves en ajout seul.",
  pipelineCaption: "Onze agents, trois portes du Guardian, un registre. Un plan n'atteint le commandant qu'après les trois portes, et tout problème non résolu y est nommé.",
  filters: { all: "Tout", agents: "Agents", modes: "Modes", tools: "Outils", evaluation: "Évaluation", data: "Données", deployment: "Déploiement" },
  inside: [
    { key: "agents", filter: "agents", title: "Onze indicatifs", body: "Neuf agents travaillent, un gardien vérifie à trois portes et un registre garde chaque étape." },
    { key: "gates", filter: "agents", title: "Trois portes", body: "Le gardien bloque un plan qui envoie des gens dans une zone ou vers un hôpital plein." },
    { key: "replay", filter: "modes", title: "Rejouer", body: "Les vrais signalements d'Al-Warraq arrivent dans l'ordre et le plan se forme." },
    { key: "whatif", filter: "modes", title: "Et si", body: "Changez le vent ou fermez une route et le plan change avec." },
    { key: "city", filter: "modes", title: "Votre ville", body: "Cliquez n'importe où sur la Terre : dans un jumeau construit, vous voyez ses routes, ses habitants et ses hôpitaux ; ailleurs, routes et hôpitaux sont lus en direct depuis OpenStreetMap." },
    { key: "tools", filter: "tools", title: "Des outils ouverts", body: "Agents en graphe, cartes ouvertes et réseau routier ouvert." },
    { key: "speed", filter: "evaluation", title: "Secondes jusqu'au plan", body: "Temps moyen du premier signalement à un plan vérifié." },
    { key: "safety", filter: "evaluation", title: "Les trois portes", body: "Chaque exécution de l'évaluation a passé les trois contrôles du gardien." },
    { key: "class", filter: "evaluation", title: "Classe de danger", body: "La bonne classe a été trouvée dans deux cas sur cinq. C'est le point faible que nous corrigeons." },
    { key: "data", filter: "data", title: "Données ouvertes", body: "Routes et hôpitaux OpenStreetMap, population WorldPop, météo Open-Meteo et cinq incidents de référence." },
    { key: "deploy", filter: "deployment", title: "Un conteneur", body: "Une image Docker, une API ouverte documentée et une console dans le navigateur." },
  ],
  footerLinks: { apiDocs: "Documentation de l'API", licences: "Licences" },
  nav: { console: "Console", modes: "Modes", agents: "Agents", evaluation: "Évaluation", city: "Votre ville", deployment: "Vers le déploiement", about: "À propos" },
  modeNames: { replay: "Rejouer", whatIf: "Et si", city: "Votre ville", alerts: "Alertes" },
  product: "Produit",
  productLine: "Aide à la décision pour les incidents de matières dangereuses, vérifiée chiffre par chiffre.",
  release: "Version",
  releaseNotes: "Nouveautés",
  links: "Liens",
  ask: {
    ...en.ask,
    pillPlaceholder: "Demandez à AEGIS à propos de l'incident",
    pillLabel: "Question pour AEGIS",
    mic: "Demander à voix haute",
    micUnavailable: "La saisie vocale n'est pas disponible dans ce navigateur",
    listening: "À l'écoute",
    open: "Ouvrir Demandez à AEGIS",
    heading: "Demandez à AEGIS",
    line: "Les réponses viennent de l'état en direct de l'incident et citent leur source",
    close: "Fermer",
    suggestionsLabel: "Questions suggérées",
    suggestions: [
      "Quel est le plus grand danger en ce moment ?",
      "Quel hôpital reçoit les brûlés ?",
      "Et si le vent change de direction ?",
      "Quelles routes sont fermées ?",
    ],
    inputLabel: "Votre question",
    placeholder: "Posez une question sur les zones, hôpitaux, routes ou alertes",
    send: "Envoyer",
    you: "Vous",
    sources: "Sources",
    attached: "Réponses tirées de",
    notAttached: "Aucun incident ouvert. Votre première question ouvre le rejeu d'Al-Warraq.",
    starting: "Ouverture du rejeu d'Al-Warraq",
    thinking: "Lecture de l'état de l'incident",
    failed: "La réponse n'est pas arrivée. Vérifiez la connexion et réessayez.",
    whatIfSent: "Cette question a été transmise à l'agent « et si ».",
    guardWithheld: (n) => `Le Gardien a retenu une réponse rédigée avec des nombres absents du plan (${n}). Cette réponse est lue dans le plan lui-même.`,
    guardCount: (n) => `Affirmations non étayées bloquées pendant cette session : ${n}`,
    openWhatIf: "Ouvrir « et si »",
    clear: "Nouvelle conversation",
  },
};

const de: SiteCopy = {
  ...en,
  menu: "Menü",
  closeMenu: "Menü schließen",
  home: "AEGIS X Startseite",
  positioning: "Geprüfte Einsatzpläne für Notfälle ab den ersten Meldungen",
  loading: "Wird geladen",
  notFound: { title: "Seite nicht gefunden", body: "Unter dieser Adresse gibt es nichts. Die Seite wurde vielleicht verschoben, oder der Link ist falsch geschrieben.", back: "Zurück zu AEGIS X" },
  failed: { title: "Die Seite wurde nicht geladen", body: "Ein Teil von AEGIS X konnte nicht abgerufen werden, oft weil gerade eine neue Version erschienen ist. Laden Sie neu, um sie zu erhalten.", retry: "Neu laden" },
  language: "Sprache",
  driftLabel: "Was AEGIS X macht",
  toolsLabel: "Womit es gebaut ist",
  pause: "Bewegte Reihen anhalten",
  play: "Bewegte Reihen abspielen",
  capabilities: {
    replay: { label: "Modus", name: "Al-Warraq Minute für Minute nachspielen" },
    agents: { label: "Agenten", name: "Elf Agenten, ein Plan" },
    whatIf: { label: "Modus", name: "Was wäre, wenn der Plan zuerst gekommen wäre" },
    city: { label: "Modus", name: "Für Ihre Stadt ausführen" },
    dialect: { label: "Stimme", name: "Auf Ägyptisch-Arabisch fragen" },
    photo: { label: "Vision", name: "Fotomeldung" },
    guardian: { label: "Wächter", name: "Jeder Plan geprüft, bevor er rausgeht" },
  },
  photoNote: "YOLO11n auf D-Fire trainiert, mAP50 auf dem Testsatz",
  photoSmoke: "Rauch",
  photoFire: "Feuer",
  agentsNote: "Rufzeichen in einem Graphen",
  whatIfNote: "Rettungswagen laut Protokoll: erste Welle, dann insgesamt",
  cityRoads: "Straßenabschnitte",
  cityHospitals: "Krankenhäuser",
  cityTwin: "Zwilling Großraum Kairo",
  guardianNote: "Auswertungsläufe, die alle drei Tore bestanden",
  tools: {
    LangGraph: "Führt die elf Agenten als einen Graphen aus",
    Gemini: "Liest Meldungen und beantwortet Fragen",
    OSMnx: "Baut das Straßennetz jeder Stadt",
    NetworkX: "Findet Wege um die Gefahrenzonen",
    GeoPandas: "Zeichnet die Zonen und zählt, wer darin wohnt",
    MapLibre: "Zeichnet die Live-Karte",
    FastAPI: "Liefert den Lagezustand",
    Docker: "Liefert alles in einem Container",
  },
  statement: "Als in Al-Warraq ein Benzintanker brannte, kam der erste Plan zu spät. AEGIS X erstellt einen in Sekunden.",
  mission:
    "Elf Agenten lesen die Meldungen, kartieren die Gefahrenzonen, leiten die Verletzten und schreiben die Warnungen, und ein Wächter prüft jeden Plan, bevor er rausgeht.",
  incidentsTitle: "Einsätze, aus denen es lernt",
  previous: "Vorheriger Einsatz",
  next: "Nächster Einsatz",
  wouldHave: "Was AEGIS X getan hätte",
  deaths: (n) => `${n} Tote`,
  incidents: {
    "warraq-2026": {
      place: "Ringstraße, Al-Warraq, Gizeh",
      did: "Ein Plan in Sekunden: eine heiße Zone auf der Ringstraße, Brandverletzte auf drei Krankenhäuser verteilt und eine Warnung auf Arabisch und Englisch.",
    },
    "aqaba-2022": { place: "Hafen Akaba, Jordanien", did: "Eine Evakuierungszone in Windrichtung und eine Warnung, in Gebäuden zu bleiben, für Hafen und Stadt." },
    "tleil-2021": { place: "Al-Tleil, Akkar, Libanon", did: "Die Menge fernhalten: eine Absperrung, bevor sich jemand zum Treibstoffsammeln versammelt." },
    "majiya-2024": { place: "Majiya, Jigawa, Nigeria", did: "Die Menge fernhalten: eine Absperrung, bevor sich jemand zum Treibstoffsammeln versammelt." },
  },
  startCity: "Starten Sie einen in Ihrer Stadt",
  startCityBody: "Wählen Sie einen Ort auf der Karte und AEGIS X baut seine Straßen, Krankenhäuser und Bevölkerung.",
  demo: "Al-Warraq abspielen",
  demoBody: "Die erste Meldung des Tanklasterbrands vom November 2026 geht ein, und elf Agenten erstellen den Plan vor Ihren Augen.",
  insideTitle: "In AEGIS X",
  insideLead: "Die Teile, die einen Plan ergeben, und wie gut sie arbeiten.",
  pipelineAlt: "Die AEGIS-X-Kette: Meldungen gehen parallel an drei lesende Agenten, dann an die Modelle für Gefahr, Exposition und Medizin, dann an die Agenten für Alternativen und Planung, dann an die Kommunikation. Die Guardian-Tore 1, 2 und 3 stehen zwischen den Stufen und schicken abgelehnte Arbeit höchstens zweimal zurück. Jeder Schritt wird in ein reines Anhänge-Beweisprotokoll geschrieben.",
  pipelineCaption: "Elf Agenten, drei Guardian-Tore, ein Protokoll. Ein Plan erreicht die Einsatzleitung erst nach allen drei Toren; jedes offene Problem wird darin benannt.",
  filters: { all: "Alle", agents: "Agenten", modes: "Modi", tools: "Werkzeuge", evaluation: "Auswertung", data: "Daten", deployment: "Bereitstellung" },
  inside: [
    { key: "agents", filter: "agents", title: "Elf Rufzeichen", body: "Neun Agenten arbeiten, ein Wächter prüft an drei Toren und ein Protokoll hält jeden Schritt fest." },
    { key: "gates", filter: "agents", title: "Drei Tore", body: "Der Wächter stoppt einen Plan, der Menschen in eine Zone oder zu einem vollen Krankenhaus schickt." },
    { key: "replay", filter: "modes", title: "Nachspielen", body: "Die echten Meldungen aus Al-Warraq kommen in ihrer Reihenfolge und der Plan entsteht." },
    { key: "whatif", filter: "modes", title: "Was wäre, wenn", body: "Ändern Sie den Wind oder sperren Sie eine Straße und der Plan ändert sich mit." },
    { key: "city", filter: "modes", title: "Ihre Stadt", body: "Klicken Sie auf einen beliebigen Punkt der Erde: In einem gebauten Zwilling sehen Sie Straßen, Einwohner und Krankenhäuser; überall sonst werden Straßen und Krankenhäuser live aus OpenStreetMap gelesen." },
    { key: "tools", filter: "tools", title: "Offene Werkzeuge", body: "Graph-Agenten, offene Karten und ein offenes Straßennetz." },
    { key: "speed", filter: "evaluation", title: "Sekunden bis zum Plan", body: "Mittlere Zeit von der ersten Meldung bis zum geprüften Plan." },
    { key: "safety", filter: "evaluation", title: "Alle drei Tore", body: "Jeder Lauf der Auswertung bestand die drei Prüfungen des Wächters." },
    { key: "class", filter: "evaluation", title: "Gefahrenklasse", body: "Die richtige Klasse wurde in zwei von fünf Fällen erkannt. Daran arbeiten wir." },
    { key: "data", filter: "data", title: "Offene Daten", body: "Straßen und Krankenhäuser aus OpenStreetMap, Bevölkerung aus WorldPop, Wetter von Open-Meteo und fünf Referenzeinsätze." },
    { key: "deploy", filter: "deployment", title: "Ein Container", body: "Ein Docker-Image, eine offene, dokumentierte API und eine Konsole im Browser." },
  ],
  footerLinks: { apiDocs: "API-Dokumentation", licences: "Lizenzen" },
  nav: { console: "Konsole", modes: "Modi", agents: "Agenten", evaluation: "Auswertung", city: "Ihre Stadt", deployment: "Weg zur Bereitstellung", about: "Über uns" },
  modeNames: { replay: "Nachspielen", whatIf: "Was wäre, wenn", city: "Ihre Stadt", alerts: "Warnungen" },
  product: "Produkt",
  productLine: "Entscheidungshilfe bei Gefahrstoffeinsätzen, Zahl für Zahl geprüft.",
  release: "Version",
  releaseNotes: "Neuerungen",
  links: "Links",
  ask: {
    ...en.ask,
    pillPlaceholder: "Fragen Sie AEGIS zum Einsatz",
    pillLabel: "Frage an AEGIS",
    mic: "Per Sprache fragen",
    micUnavailable: "Spracheingabe ist in diesem Browser nicht verfügbar",
    listening: "Hört zu",
    open: "Fragen Sie AEGIS öffnen",
    heading: "Fragen Sie AEGIS",
    line: "Antworten stammen aus dem aktuellen Lagezustand und nennen ihre Quelle",
    close: "Schließen",
    suggestionsLabel: "Vorgeschlagene Fragen",
    suggestions: [
      "Was ist gerade die größte Gefahr?",
      "Welches Krankenhaus nimmt die Brandverletzten auf?",
      "Was wäre, wenn der Wind dreht?",
      "Welche Straßen sind gesperrt?",
    ],
    inputLabel: "Ihre Frage",
    placeholder: "Fragen Sie nach Zonen, Krankenhäusern, Straßen oder Warnungen",
    send: "Senden",
    you: "Sie",
    sources: "Quellen",
    attached: "Antworten aus",
    notAttached: "Noch kein Einsatz offen. Ihre erste Frage öffnet die Wiedergabe von Al-Warraq.",
    starting: "Wiedergabe von Al-Warraq wird geöffnet",
    thinking: "Lagezustand wird gelesen",
    failed: "Die Antwort kam nicht an. Prüfen Sie die Verbindung und versuchen Sie es erneut.",
    whatIfSent: "Diese Frage ging an den Was-wäre-wenn-Agenten.",
    guardWithheld: (n) => `Der Guardian hat eine formulierte Antwort mit Zahlen zurückgehalten, die der Plan nicht enthält (${n}). Diese Antwort stammt direkt aus dem Plan.`,
    guardCount: (n) => `In dieser Sitzung blockierte unbelegte Angaben: ${n}`,
    openWhatIf: "Was wäre, wenn öffnen",
    clear: "Neues Gespräch",
  },
};

const it: SiteCopy = {
  ...en,
  menu: "Menu",
  closeMenu: "Chiudi il menu",
  home: "Home di AEGIS X",
  positioning: "Piani di risposta alle emergenze verificati fin dalle prime segnalazioni",
  loading: "Caricamento",
  notFound: { title: "Pagina non trovata", body: "Non c'è nulla a questo indirizzo. La pagina potrebbe essere stata spostata, o il link è scritto male.", back: "Torna ad AEGIS X" },
  failed: { title: "La pagina non si è caricata", body: "Una parte di AEGIS X non è stata scaricata, spesso perché è appena uscita una nuova versione. Ricarica per ottenerla.", retry: "Ricarica" },
  language: "Lingua",
  driftLabel: "Cosa fa AEGIS X",
  toolsLabel: "Con cosa è costruito",
  pause: "Metti in pausa le righe in movimento",
  play: "Riavvia le righe in movimento",
  capabilities: {
    replay: { label: "Modalità", name: "Rivivere Al-Warraq minuto per minuto" },
    agents: { label: "Agenti", name: "Undici agenti, un solo piano" },
    whatIf: { label: "Modalità", name: "E se il piano fosse arrivato prima" },
    city: { label: "Modalità", name: "Provalo sulla tua città" },
    dialect: { label: "Voce", name: "Chiedi in arabo egiziano" },
    photo: { label: "Visione", name: "Segnalazione con foto" },
    guardian: { label: "Guardiano", name: "Ogni piano controllato prima di uscire" },
  },
  photoNote: "YOLO11n addestrato su D-Fire, mAP50 sul set di test",
  photoSmoke: "fumo",
  photoFire: "fuoco",
  agentsNote: "Nominativi in un solo grafo",
  whatIfNote: "Ambulanze nel registro: prima ondata, poi in totale",
  cityRoads: "tratti stradali",
  cityHospitals: "ospedali",
  cityTwin: "Gemello del Grande Cairo",
  guardianNote: "Esecuzioni di valutazione che hanno superato le tre porte",
  tools: {
    LangGraph: "Esegue gli undici agenti come un solo grafo",
    Gemini: "Legge le segnalazioni e risponde alle domande",
    OSMnx: "Costruisce la rete stradale di qualsiasi città",
    NetworkX: "Trova percorsi che evitano le zone",
    GeoPandas: "Disegna le zone e conta chi ci vive",
    MapLibre: "Disegna la mappa dal vivo",
    FastAPI: "Fornisce lo stato dell'incidente",
    Docker: "Lo distribuisce in un solo container",
  },
  statement: "Quando un'autocisterna di benzina è bruciata ad Al-Warraq, il primo piano è arrivato troppo tardi. AEGIS X ne fa uno in pochi secondi.",
  mission:
    "Undici agenti leggono le segnalazioni, mappano le zone di pericolo, indirizzano i feriti e scrivono gli avvisi, e un guardiano controlla ogni piano prima che esca.",
  incidentsTitle: "Gli incidenti da cui impara",
  previous: "Incidente precedente",
  next: "Incidente successivo",
  wouldHave: "Cosa avrebbe fatto AEGIS X",
  deaths: (n) => `${n} morti`,
  incidents: {
    "warraq-2026": {
      place: "Tangenziale, Al-Warraq, Giza",
      did: "Un piano in pochi secondi: una zona calda sulla tangenziale, gli ustionati divisi tra tre ospedali e un avviso in arabo e in inglese.",
    },
    "aqaba-2022": { place: "Porto di Aqaba, Giordania", did: "Una zona di evacuazione sottovento e un avviso di riparo al chiuso per il porto e la città." },
    "tleil-2021": { place: "Al-Tleil, Akkar, Libano", did: "Tenere lontana la folla: un cordone prima che qualcuno si raduni a raccogliere carburante." },
    "majiya-2024": { place: "Majiya, Jigawa, Nigeria", did: "Tenere lontana la folla: un cordone prima che qualcuno si raduni a raccogliere carburante." },
  },
  startCity: "Avviane uno nella tua città",
  startCityBody: "Scegli un luogo sulla mappa e AEGIS X costruisce strade, ospedali e popolazione.",
  demo: "Rivivi Al-Warraq",
  demoBody: "Arriva la prima segnalazione dell’incendio dell’autocisterna di novembre 2026, e undici agenti costruiscono il piano davanti a te.",
  insideTitle: "Dentro AEGIS X",
  insideLead: "I pezzi che fanno un piano, e quanto funzionano.",
  pipelineAlt: "La catena AEGIS X: le segnalazioni vanno a tre agenti di lettura in parallelo, poi ai modelli di pericolo, esposizione e sanitario, poi agli agenti delle alternative e del piano, poi alle comunicazioni. Le porte 1, 2 e 3 del Guardian stanno tra le fasi e rimandano indietro un lavoro respinto al massimo due volte. Ogni passo è scritto in un registro di prove a sola aggiunta.",
  pipelineCaption: "Undici agenti, tre porte del Guardian, un registro. Un piano arriva al comandante solo dopo tutte e tre le porte, con ogni problema irrisolto indicato per nome.",
  filters: { all: "Tutto", agents: "Agenti", modes: "Modalità", tools: "Strumenti", evaluation: "Valutazione", data: "Dati", deployment: "Distribuzione" },
  inside: [
    { key: "agents", filter: "agents", title: "Undici nominativi", body: "Nove agenti lavorano, un guardiano controlla a tre cancelli e un registro conserva ogni passo." },
    { key: "gates", filter: "agents", title: "Tre cancelli", body: "Il guardiano ferma un piano che manda persone in una zona o verso un ospedale pieno." },
    { key: "replay", filter: "modes", title: "Rivivere", body: "Le vere segnalazioni di Al-Warraq arrivano in ordine e il piano prende forma." },
    { key: "whatif", filter: "modes", title: "E se", body: "Cambia il vento o chiudi una strada e il piano cambia con loro." },
    { key: "city", filter: "modes", title: "La tua città", body: "Fai clic su qualsiasi punto della Terra: dentro un gemello costruito vedi strade, residenti e ospedali; altrove strade e ospedali vengono letti in diretta da OpenStreetMap." },
    { key: "tools", filter: "tools", title: "Strumenti aperti", body: "Agenti a grafo, mappe aperte e una rete stradale aperta." },
    { key: "speed", filter: "evaluation", title: "Secondi per un piano", body: "Tempo medio dalla prima segnalazione a un piano controllato." },
    { key: "safety", filter: "evaluation", title: "Le tre porte", body: "Ogni esecuzione della valutazione ha superato i tre controlli del guardiano." },
    { key: "class", filter: "evaluation", title: "Classe di pericolo", body: "La classe giusta è stata trovata in due casi su cinque. È il punto debole che stiamo correggendo." },
    { key: "data", filter: "data", title: "Dati aperti", body: "Strade e ospedali da OpenStreetMap, popolazione da WorldPop, meteo da Open-Meteo e cinque incidenti di riferimento." },
    { key: "deploy", filter: "deployment", title: "Un container", body: "Un'immagine Docker, un'API aperta e documentata e una console nel browser." },
  ],
  footerLinks: { apiDocs: "Documentazione API", licences: "Licenze" },
  nav: { console: "Console", modes: "Modalità", agents: "Agenti", evaluation: "Valutazione", city: "La tua città", deployment: "Verso la distribuzione", about: "Chi siamo" },
  modeNames: { replay: "Rivivere", whatIf: "E se", city: "La tua città", alerts: "Avvisi" },
  product: "Prodotto",
  productLine: "Supporto decisionale per incidenti con materiali pericolosi, verificato numero per numero.",
  release: "Versione",
  releaseNotes: "Novità",
  links: "Link",
  ask: {
    ...en.ask,
    pillPlaceholder: "Chiedi ad AEGIS dell'incidente",
    pillLabel: "Domanda per AEGIS",
    mic: "Chiedi a voce",
    micUnavailable: "L'input vocale non è disponibile in questo browser",
    listening: "In ascolto",
    open: "Apri Chiedi ad AEGIS",
    heading: "Chiedi ad AEGIS",
    line: "Le risposte vengono dallo stato in tempo reale dell'incidente e citano la fonte",
    close: "Chiudi",
    suggestionsLabel: "Domande suggerite",
    suggestions: [
      "Qual è il pericolo più grande adesso?",
      "Quale ospedale accoglie gli ustionati?",
      "E se il vento cambia direzione?",
      "Quali strade sono chiuse?",
    ],
    inputLabel: "La tua domanda",
    placeholder: "Chiedi di zone, ospedali, strade o avvisi",
    send: "Invia",
    you: "Tu",
    sources: "Fonti",
    attached: "Risposte da",
    notAttached: "Nessun incidente aperto. La tua prima domanda apre la ricostruzione di Al-Warraq.",
    starting: "Apertura della ricostruzione di Al-Warraq",
    thinking: "Lettura dello stato dell'incidente",
    failed: "La risposta non è arrivata. Controlla la connessione e riprova.",
    whatIfSent: "Questa domanda è stata inviata all'agente «e se».",
    guardWithheld: (n) => `Il Guardiano ha trattenuto una risposta formulata con numeri assenti dal piano (${n}). Questa risposta è letta dal piano stesso.`,
    guardCount: (n) => `Affermazioni non supportate bloccate in questa sessione: ${n}`,
    openWhatIf: "Apri «e se»",
    clear: "Nuova conversazione",
  },
};

export const SITE: Record<Lang, SiteCopy> = { ar, en, fr, de, it };

export const LANGUAGES: { code: Lang; name: string }[] = [
  { code: "ar", name: "العربية" },
  { code: "en", name: "English" },
  { code: "fr", name: "Français" },
  { code: "de", name: "Deutsch" },
  { code: "it", name: "Italiano" },
];

export const LANGUAGE_KEY = "aegis-x-language";

export const CALL_SIGNS = [
  "AEGIS-INTAKE",
  "AEGIS-VISION",
  "AEGIS-CONTEXT",
  "AEGIS-HAZARD",
  "AEGIS-EXPOSURE",
  "AEGIS-MED",
  "AEGIS-WHATIF",
  "AEGIS-PLAN",
  "AEGIS-COMMS",
  "AEGIS-GUARDIAN",
  "AEGIS-LEDGER",
] as const;

export const INCIDENTS: { id: IncidentKey; un: string; date: string; deaths: number }[] = [
  { id: "warraq-2026", un: "1203", date: "2026-11-25", deaths: 31 },
  { id: "aqaba-2022", un: "1017", date: "2022-06-27", deaths: 13 },
  { id: "tleil-2021", un: "1203", date: "2021-08-15", deaths: 28 },
  { id: "majiya-2024", un: "1203", date: "2024-10-15", deaths: 209 },
];

export const API_DOCS_URL = "/api/v1/docs";

/** Formats an ISO date for display; Arabic uses Egyptian Arabic-Indic digits. */
export function formatDate(iso: string, lang: Lang): string {
  const locale = lang === "ar" ? "ar-EG" : lang === "en" ? "en-GB" : lang;
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${iso}T00:00:00Z`),
  );
}

/** BCP-47 tag for Web Speech recognition. */
export const SPEECH_LANG: Record<Lang, string> = { ar: "ar-EG", en: "en-GB", fr: "fr-FR", de: "de-DE", it: "it-IT" };
