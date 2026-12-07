import type { Lang } from "./i18n";

/** Copy for the public site shell: header, landing, menu, footer and the Ask AEGIS overlay. */

export type CapabilityKey = "replay" | "agents" | "whatIf" | "city" | "dialect" | "photo" | "guardian";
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
  incidentsTitle: string;
  capabilitiesTitle: string;
  statsLabel: string;
  stats: { agents: string; speed: string; gates: string; languages: string };
  secondsShort: string;
  replayIncident: string;
  deaths: (n: string) => string;
  incidents: Record<IncidentKey, { place: string; did: string }>;
  startCity: string;
  startCityBody: string;
  demo: string;
  liveReport: string;
  demoBody: string;
  footerLinks: { apiDocs: string; licences: string };
  nav: { console: string; modes: string; evaluation: string; city: string; about: string };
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
    micDenied: string;
    micFailed: string;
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
    analysing: string;
    failed: string;
    whatIfSent: string;
    openWhatIf: string;
    guardWithheld: (numbers: string) => string;
    sourceNames: Record<string, string>;
    guardCount: (n: number) => string;
    register: string;
    msa: string;
    dialect: string;
    clear: string;
  };
}

const en: SiteCopy = {
  menu: "Menu",
  closeMenu: "Close menu",
  home: "AEGIS X home",
  positioning: "Verified emergency response plans from the first reports",
  loading: "Loading",
  notFound: { title: "Page not found", body: "There is nothing at this address. It may have moved, or the link may be mistyped.", back: "Back to AEGIS X" },
  failed: { title: "This page did not load", body: "A part of AEGIS X could not be fetched, often because a new version was just released. Reload to get it.", retry: "Reload" },
  language: "Language",
  capabilities: {
    replay: { label: "Replay", name: "Replay Al-Warraq, minute by minute" },
    agents: { label: "Agents", name: "Eleven agents, one plan" },
    whatIf: { label: "What-if", name: "What if the plan had come first" },
    city: { label: "Your city", name: "Run it on your city" },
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
  incidentsTitle: "Incidents it learns from",
  capabilitiesTitle: "What it does",
  statsLabel: "AEGIS X in numbers",
  stats: { agents: "Agents in one graph", speed: "Average time to a plan", gates: "Evaluation runs through all three checks", languages: "Languages" },
  secondsShort: "s",
  replayIncident: "Replay this incident",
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
  liveReport: "Report an incident now",
  demoBody: "The first report of the November 2026 tanker fire goes in, and eleven agents build the plan in front of you.",
  footerLinks: { apiDocs: "API docs", licences: "Licences" },
  nav: { console: "Console", modes: "Modes", evaluation: "Evaluation", city: "Your city", about: "About" },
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
    micDenied: "Allow the microphone to speak your question",
    micFailed: "Didn't catch that. Try again or type it",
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
    analysing: "Analysis running; your question goes in once the plan is ready",
    failed: "The answer did not arrive. Check the connection and try again.",
    whatIfSent: "This question was sent to the what-if agent.",
    guardWithheld: (n) => `The Guardian withheld a worded answer with numbers the plan does not hold (${n}). This answer is read from the plan itself.`,
    sourceNames: {
      "hazard": "Hazard model",
      "exposure": "People exposed",
      "medical": "Hospitals",
      "conditions": "Weather",
      "counterfactual": "What if",
      "record.place": "Location",
      "record.incident_class": "Incident type",
      "record.substance": "Substance",
      "record.un_number": "UN number",
      "record.casualties_reported": "Casualties",
      "record.time_reported": "Report time",
    },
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
  capabilities: {
    replay: { label: "إعادة", name: "إعادة حادث الوراق دقيقة بدقيقة" },
    agents: { label: "الوكلاء", name: "أحد عشر وكيلًا وخطة واحدة" },
    whatIf: { label: "ماذا لو", name: "ماذا لو جاءت الخطة أولًا" },
    city: { label: "مدينتك", name: "شغّله على مدينتك" },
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
  incidentsTitle: "حوادث يتعلم منها",
  capabilitiesTitle: "ما يفعله",
  statsLabel: "AEGIS X بالأرقام",
  stats: { agents: "وكيلًا في مسار واحد", speed: "متوسط الوقت حتى الخطة", gates: "تشغيلات اجتازت الفحوص الثلاثة", languages: "لغات" },
  secondsShort: "ث",
  replayIncident: "أعد تشغيل هذا الحادث",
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
  liveReport: "اعمل بلاغ الآن",
  demoBody: "يدخل أول بلاغ عن حريق الشاحنة في نوفمبر ٢٠٢٦، ويبني أحد عشر وكيلًا الخطة أمامك.",
  footerLinks: { apiDocs: "وثائق الواجهة البرمجية", licences: "التراخيص" },
  nav: { console: "لوحة القيادة", modes: "الأوضاع", evaluation: "التقييم", city: "مدينتك", about: "عن المشروع" },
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
    micDenied: "اسمح باستخدام الميكروفون لتسأل بصوتك",
    micFailed: "لم أسمع جيدًا. حاول مرة أخرى أو اكتب سؤالك",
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
    analysing: "التحليل جارٍ؛ يُرسَل سؤالك حين تجهز الخطة",
    failed: "لم تصل الإجابة. تحقق من الاتصال وحاول مرة أخرى.",
    whatIfSent: "أُرسل هذا السؤال إلى وكيل ماذا لو.",
    guardWithheld: (n) => `حجب الحارس إجابة صاغها النموذج فيها أرقام لا تحملها الخطة (${n}). هذه الإجابة مقروءة من الخطة نفسها.`,
    sourceNames: {
      "hazard": "نموذج الخطر",
      "exposure": "السكان المعرّضون",
      "medical": "المستشفيات",
      "conditions": "الطقس",
      "counterfactual": "ماذا لو",
      "record.place": "الموقع",
      "record.incident_class": "نوع الحادث",
      "record.substance": "المادة",
      "record.un_number": "رقم الأمم المتحدة",
      "record.casualties_reported": "المصابون",
      "record.time_reported": "وقت البلاغ",
    },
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
  analysing: "التحليل شغال؛ سؤالك هيتبعت لما الخطة تجهز",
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
  capabilities: {
    replay: { label: "Rejeu", name: "Rejouer Al-Warraq, minute par minute" },
    agents: { label: "Agents", name: "Onze agents, un seul plan" },
    whatIf: { label: "Scénario", name: "Et si le plan était arrivé en premier" },
    city: { label: "Votre ville", name: "Lancez-le sur votre ville" },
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
  incidentsTitle: "Les incidents dont il apprend",
  capabilitiesTitle: "Ce qu'il fait",
  statsLabel: "AEGIS X en chiffres",
  stats: { agents: "Agents dans un même graphe", speed: "Temps moyen jusqu'au plan", gates: "Évaluations passées par les trois contrôles", languages: "Langues" },
  secondsShort: "s",
  replayIncident: "Rejouer cet incident",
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
  liveReport: "Signaler un incident",
  demoBody: "Le premier signalement de l’incendie du camion-citerne de novembre 2026 arrive, et onze agents construisent le plan sous vos yeux.",
  footerLinks: { apiDocs: "Documentation de l'API", licences: "Licences" },
  nav: { console: "Console", modes: "Modes", evaluation: "Évaluation", city: "Votre ville", about: "À propos" },
  modeNames: { replay: "Rejouer", whatIf: "Et si", city: "Votre ville", alerts: "Alertes" },
  product: "Produit",
  productLine: "Aide à la décision pour les incidents de matières dangereuses, vérifiée chiffre par chiffre.",
  release: "Version",
  releaseNotes: "Nouveautés",
  links: "Liens",
  ask: {
    ...en.ask,
    register: "Style arabe",
    pillPlaceholder: "Demandez à AEGIS à propos de l'incident",
    pillLabel: "Question pour AEGIS",
    mic: "Demander à voix haute",
    micUnavailable: "La saisie vocale n'est pas disponible dans ce navigateur",
    micDenied: "Autorisez le micro pour poser votre question à voix haute",
    micFailed: "Je n'ai pas compris. Réessayez ou tapez la question",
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
    analysing: "Analyse en cours ; votre question partira dès que le plan sera prêt",
    failed: "La réponse n'est pas arrivée. Vérifiez la connexion et réessayez.",
    whatIfSent: "Cette question a été transmise à l'agent « et si ».",
    guardWithheld: (n) => `Le Gardien a retenu une réponse rédigée avec des nombres absents du plan (${n}). Cette réponse est lue dans le plan lui-même.`,
    sourceNames: {
      "hazard": "Modèle de danger",
      "exposure": "Population exposée",
      "medical": "Hôpitaux",
      "conditions": "Météo",
      "counterfactual": "Et si",
      "record.place": "Lieu",
      "record.incident_class": "Type d'incident",
      "record.substance": "Substance",
      "record.un_number": "Numéro ONU",
      "record.casualties_reported": "Victimes",
      "record.time_reported": "Heure du signalement",
    },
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
  capabilities: {
    replay: { label: "Wiedergabe", name: "Al-Warraq Minute für Minute nachspielen" },
    agents: { label: "Agenten", name: "Elf Agenten, ein Plan" },
    whatIf: { label: "Was wäre, wenn", name: "Was wäre, wenn der Plan zuerst gekommen wäre" },
    city: { label: "Ihre Stadt", name: "Für Ihre Stadt ausführen" },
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
  incidentsTitle: "Einsätze, aus denen es lernt",
  capabilitiesTitle: "Was es kann",
  statsLabel: "AEGIS X in Zahlen",
  stats: { agents: "Agenten in einem Graphen", speed: "Durchschnittliche Zeit bis zum Plan", gates: "Auswertungen durch alle drei Prüfungen", languages: "Sprachen" },
  secondsShort: "s",
  replayIncident: "Diesen Einsatz nachspielen",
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
  liveReport: "Vorfall jetzt melden",
  demoBody: "Die erste Meldung des Tanklasterbrands vom November 2026 geht ein, und elf Agenten erstellen den Plan vor Ihren Augen.",
  footerLinks: { apiDocs: "API-Dokumentation", licences: "Lizenzen" },
  nav: { console: "Konsole", modes: "Modi", evaluation: "Auswertung", city: "Ihre Stadt", about: "Über uns" },
  modeNames: { replay: "Rückblick", whatIf: "Szenario", city: "Ihre Stadt", alerts: "Alarme" },
  product: "Produkt",
  productLine: "Entscheidungshilfe bei Gefahrstoffeinsätzen, Zahl für Zahl geprüft.",
  release: "Version",
  releaseNotes: "Neuerungen",
  links: "Links",
  ask: {
    ...en.ask,
    register: "Arabischer Stil",
    pillPlaceholder: "Fragen Sie AEGIS zum Einsatz",
    pillLabel: "Frage an AEGIS",
    mic: "Per Sprache fragen",
    micUnavailable: "Spracheingabe ist in diesem Browser nicht verfügbar",
    micDenied: "Mikrofon erlauben, um die Frage zu sprechen",
    micFailed: "Nicht verstanden. Erneut versuchen oder die Frage tippen",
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
    analysing: "Analyse läuft; Ihre Frage geht raus, sobald der Plan steht",
    failed: "Die Antwort kam nicht an. Prüfen Sie die Verbindung und versuchen Sie es erneut.",
    whatIfSent: "Diese Frage ging an den Was-wäre-wenn-Agenten.",
    guardWithheld: (n) => `Der Guardian hat eine formulierte Antwort mit Zahlen zurückgehalten, die der Plan nicht enthält (${n}). Diese Antwort stammt direkt aus dem Plan.`,
    sourceNames: {
      "hazard": "Gefahrenmodell",
      "exposure": "Betroffene Bevölkerung",
      "medical": "Krankenhäuser",
      "conditions": "Wetter",
      "counterfactual": "Was wäre wenn",
      "record.place": "Ort",
      "record.incident_class": "Ereignisart",
      "record.substance": "Stoff",
      "record.un_number": "UN-Nummer",
      "record.casualties_reported": "Verletzte",
      "record.time_reported": "Meldezeit",
    },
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
  capabilities: {
    replay: { label: "Replay", name: "Rivivere Al-Warraq minuto per minuto" },
    agents: { label: "Agenti", name: "Undici agenti, un solo piano" },
    whatIf: { label: "Scenario", name: "E se il piano fosse arrivato prima" },
    city: { label: "La tua città", name: "Provalo sulla tua città" },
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
  incidentsTitle: "Gli incidenti da cui impara",
  capabilitiesTitle: "Cosa fa",
  statsLabel: "AEGIS X in cifre",
  stats: { agents: "Agenti in un unico grafo", speed: "Tempo medio fino al piano", gates: "Valutazioni passate per tutti e tre i controlli", languages: "Lingue" },
  secondsShort: "s",
  replayIncident: "Rivivi questo incidente",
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
  liveReport: "Segnala un incidente",
  demoBody: "Arriva la prima segnalazione dell’incendio dell’autocisterna di novembre 2026, e undici agenti costruiscono il piano davanti a te.",
  footerLinks: { apiDocs: "Documentazione API", licences: "Licenze" },
  nav: { console: "Console", modes: "Modalità", evaluation: "Valutazione", city: "La tua città", about: "Chi siamo" },
  modeNames: { replay: "Rivivere", whatIf: "E se", city: "La tua città", alerts: "Avvisi" },
  product: "Prodotto",
  productLine: "Supporto decisionale per incidenti con materiali pericolosi, verificato numero per numero.",
  release: "Versione",
  releaseNotes: "Novità",
  links: "Link",
  ask: {
    ...en.ask,
    register: "Stile arabo",
    pillPlaceholder: "Chiedi ad AEGIS dell'incidente",
    pillLabel: "Domanda per AEGIS",
    mic: "Chiedi a voce",
    micUnavailable: "L'input vocale non è disponibile in questo browser",
    micDenied: "Consenti il microfono per fare la domanda a voce",
    micFailed: "Non ho capito. Riprova o scrivi la domanda",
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
    analysing: "Analisi in corso; la domanda partirà appena il piano è pronto",
    failed: "La risposta non è arrivata. Controlla la connessione e riprova.",
    whatIfSent: "Questa domanda è stata inviata all'agente «e se».",
    guardWithheld: (n) => `Il Guardiano ha trattenuto una risposta formulata con numeri assenti dal piano (${n}). Questa risposta è letta dal piano stesso.`,
    sourceNames: {
      "hazard": "Modello di pericolo",
      "exposure": "Popolazione esposta",
      "medical": "Ospedali",
      "conditions": "Meteo",
      "counterfactual": "E se",
      "record.place": "Luogo",
      "record.incident_class": "Tipo di incidente",
      "record.substance": "Sostanza",
      "record.un_number": "Numero ONU",
      "record.casualties_reported": "Feriti",
      "record.time_reported": "Ora della segnalazione",
    },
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
export type CallSign = (typeof CALL_SIGNS)[number];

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
