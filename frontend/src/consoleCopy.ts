import type { Lang } from "./i18n";
import type { CallSign } from "./site";

/** Words the console uses that the older string table does not carry. */
export interface ConsoleCopy {
  map: string;
  live: string;
  incidentRail: string;
  agentRail: string;
  collapse: string;
  expand: string;
  report: string;
  reportHint: string;
  pinSet: string;
  pinNone: string;
  facts: string;
  zones: string;
  conditions: string;
  temperature: string;
  hospitals: string;
  checks: string;
  caught: (n: string) => string;
  unresolved: string;
  submitFailed: string;
  /** Friendly fallbacks: raw server text never reaches the screen. */
  errors: { busy: string; failed: string; offline: string };
  issues: {
    locationUnknown: string;
    locationOutside: string;
    substanceUnknown: string;
    unUnknown: (un: string) => string;
    unMismatch: (un: string) => string;
    noHospitalPlace: (n: string) => string;
    routeRedZone: string;
    closureOutside: string;
    sectorsShort: string;
    noCommander: string;
    noReceiving: string;
    other: string;
  };
  ledger: string;
  beds: string;
  burn: string;
  people: string;
  state: { idle: string; working: string; done: string; failed: string };
  factStatus: { confirmed: string; reported: string; conflicting: string; unknown: string };
  zoneLevel: { red: string; orange: string; yellow: string; advisory: string };
  legend: {
    title: string;
    incident: string;
    zones: string;
    hospital: string;
    closure: string;
    route: string;
    smoke: string;
  };
  openTrace: string;
  closeTrace: string;
  traceIntro: string;
  traceLoading: string;
  traceError: string;
  traceRetry: string;
  traceSeconds: string;
  traceMs: string;
  /** Plain name and one-line role per agent, keyed by call sign. */
  agents: Record<CallSign, readonly [name: string, role: string]>;
  city: {
    title: string;
    hint: string;
    roads: string;
    roadsNear: string;
    residents: string;
    noResidents: string;
    hospitals: string;
    hospitalsNear: string;
    radius: string;
    twin: string;
    source: string;
    sourceTwin: string;
    sourceOsm: string;
    sourceNone: string;
    nearest: string;
    burn: string;
    outside: string;
    unreachable: string;
    loading: string;
  };
  whatIfWaiting: string;
  replayCta: string;
  planApproved: string;
  planFailed: string;
  alertsWaiting: string;
  photo: {
    attach: string;
    sample: string;
    remove: string;
    uploading: string;
    clear: string;
    unavailable: string;
    fire: string;
    smoke: string;
    alt: string;
  };
  voice: {
    record: string;
    stop: string;
    transcribing: string;
    hint: string;
    done: string;
    empty: string;
    unavailable: string;
    denied: string;
    unsupported: string;
    failed: string;
  };
  /** One-line "last action" summaries, built only from values the run produced. */
  action: {
    intake: (cls: string, substance: string) => string;
    vision: string;
    visionSeen: (photos: string, seen: string) => string;
    context: (speed: string, from: string, stability: string) => string;
    hazard: (zones: string, farthest: string) => string;
    exposure: (low: string, high: string) => string;
    medical: (patients: string, hospitals: string) => string;
    medicalNone: (hospitals: string) => string;
    whatif: (plans: string) => string;
    plan: (closures: string, routes: string) => string;
    comms: (messages: string, langs: string) => string;
    guardian: (passed: string, total: string) => string;
    ledger: (entries: string) => string;
  };
}

export const CONSOLE: Record<Lang, ConsoleCopy> = {
  ar: {
    map: "خريطة الحادث",
    live: "مباشر",
    incidentRail: "الحادث",
    agentRail: "الوكلاء",
    collapse: "طي اللوحة",
    expand: "فتح اللوحة",
    report: "بلاغ جديد",
    reportHint: "صِف الحادث. أضف الإحداثيات لو متأكد منها أو اختار مكان على خريطة الشوارع.",
    pinSet: "الموقع",
    pinNone: "لم يُحدَّد الموقع بعد",
    facts: "الحقائق",
    zones: "المناطق",
    conditions: "الطقس",
    temperature: "الحرارة",
    hospitals: "المستشفيات",
    checks: "فحوص الحارس",
    caught: (n) => `ادعاءات بلا دليل أوقفها الحارس: ${n}`,
    unresolved: "بنود معلقة",
    submitFailed: "تعذّر بدء التحليل. تحقّق من الاتصال وحاول مرة أخرى.",
    errors: {
      busy: "الخدمة مشغولة الآن. حاول مرة أخرى بعد دقيقة.",
      failed: "حدث خطأ. حاول مرة أخرى.",
      offline: "تعذّر الوصول إلى الخادم. تحقّق من الاتصال.",
    },
    issues: {
      locationUnknown: "الموقع غير معروف: اسأل المبلّغ أو ضع دبوسًا على الخريطة",
      locationOutside: "الموقع خارج منطقة النموذج الرقمي",
      substanceUnknown: "المادة غير موجودة في جدول المواد المعتمد",
      unUnknown: (un) => `رقم الأمم المتحدة ${un} غير موجود في جدول المواد`,
      unMismatch: (un) => `رقم الأمم المتحدة ${un} لا يطابق المادة المبلّغ عنها`,
      noHospitalPlace: (n) => `${n} مصابين بلا سرير في مستشفى`,
      routeRedZone: "مسار إسعاف يمر عبر المنطقة الحمراء",
      closureOutside: "نقطة إغلاق خارج المنطقة الحمراء",
      sectorsShort: "عدد القطاعات المكلّفة أقل من مناطق الخطر",
      noCommander: "لم يُعيَّن قائد للحادث",
      noReceiving: "توجد إصابات ولا يستقبل أي مستشفى المرضى",
      other: "بند يحتاج إلى مراجعة بشرية",
    },
    ledger: "السجل",
    beds: "أسرة",
    burn: "حروق",
    people: "نسمة",
    state: { idle: "بانتظار البدء", working: "قيد التنفيذ", done: "اكتمل", failed: "فشل" },
    factStatus: { confirmed: "مؤكد", reported: "مبلغ عنه", conflicting: "متعارض", unknown: "غير معروف" },
    zoneLevel: { red: "ساخنة", orange: "دافئة", yellow: "باردة", advisory: "تحذيرية" },
    legend: {
      title: "مفتاح الخريطة",
      incident: "موقع الحادث",
      zones: "مناطق ساخنة ودافئة وباردة",
      hospital: "مستشفى، بترتيب زمن الوصول",
      closure: "طريق مغلق",
      route: "مسار إلى المستشفى",
      smoke: "اتجاه الدخان",
    },
    openTrace: "عرض أثر الوكيل",
    closeTrace: "إغلاق الأثر",
    traceIntro: "ما استغرقته كل خطوة، وحكم الحارس عند كل نقطة تحقق.",
    traceLoading: "جارٍ تحميل الأثر…",
    traceError: "تعذّر تحميل الأثر.",
    traceRetry: "حاول مرة أخرى",
    traceSeconds: "ث",
    traceMs: "ملّي ث",
    agents: {
      "AEGIS-INTAKE": ["قارئ البلاغ", "يقرأ البلاغ ويستخرج الحقائق"],
      "AEGIS-VISION": ["الرؤية", "يفحص الصور بحثًا عن نار أو دخان"],
      "AEGIS-CONTEXT": ["الطقس", "يجلب الرياح والطقس في الموقع"],
      "AEGIS-HAZARD": ["مناطق الخطر", "يرسم المناطق الساخنة والدافئة والباردة"],
      "AEGIS-EXPOSURE": ["السكان المعرّضون", "يقدّر عدد الناس داخل المناطق"],
      "AEGIS-MED": ["الإسعاف", "يوزّع المصابين على المستشفيات"],
      "AEGIS-WHATIF": ["ماذا لو", "يختبر بدائل مثل تغيّر اتجاه الرياح"],
      "AEGIS-PLAN": ["المخطِّط", "يبني خطة العمل: الإغلاقات والطرق"],
      "AEGIS-COMMS": ["الرسائل", "يكتب إحاطة القائد وتنبيهات الجمهور"],
      "AEGIS-GUARDIAN": ["الحارس", "يتحقق من كل خطوة قبل اعتمادها"],
      "AEGIS-LEDGER": ["السجل", "يدوّن كل قرار في سجل لا يقبل التلاعب"],
    },
    city: {
      title: "توأم المدينة",
      hint: "اختر نقطة على الخريطة لعرض بيانات الموقع من التوأم الرقمي.",
      roads: "مقاطع الطرق في التوأم",
      residents: "السكان داخل نصف القطر",
      hospitals: "المستشفيات في التوأم",
      radius: "نصف القطر",
      twin: "نسخة التوأم",
      roadsNear: "الطرق الرئيسية داخل نصف القطر",
      noResidents: "لا توجد طبقة سكان هنا",
      hospitalsNear: "المستشفيات داخل ١٠ كم",
      source: "المصدر",
      sourceTwin: "توأم مدينة مبني",
      sourceOsm: "أوبن ستريت ماب، مباشرة",
      sourceNone: "تعذّر الوصول إلى أوبن ستريت ماب",
      nearest: "أقرب المستشفيات",
      burn: "وحدة حروق",
      outside:
        "هذه النقطة خارج التوائم المبنية، فالطرق والمستشفيات مقروءة مباشرة من أوبن ستريت ماب. تعمل الخطط على توأم مبني، والتوائم المبنية هي:",
      unreachable:
        "هذه النقطة خارج التوائم المبنية، وتعذّر الوصول إلى أوبن ستريت ماب الآن. التوائم المبنية هي:",
      loading: "جارٍ القراءة… خارج التوائم المبنية يُستعلم أوبن ستريت ماب مباشرة، وقد يستغرق ذلك نصف دقيقة.",
    },
    whatIfWaiting: "يمكنك مقارنة الخطط بعد اكتمال التحليل.",
    replayCta: "تمرين",
    planApproved: "اتحفظت المراجعة. مفيش إرسال.",
    planFailed: "تعذّر تسجيل الاعتماد. حاول مرة أخرى.",
    alertsWaiting: "يظهر موجز قائد الحادث وتنبيهات الجمهور بعد اكتمال التحليل.",
    photo: {
      attach: "إرفاق صورة",
      sample: "تجربة صورة نموذجية",
      remove: "إزالة الصورة",
      uploading: "جار فحص الصورة",
      clear: "لم يكتشف النموذج نارا أو دخانا في الصورة",
      unavailable: "نموذج الرؤية غير مثبت على هذا الخادم",
      fire: "نار",
      smoke: "دخان",
      alt: "الصورة المرفقة بالبلاغ",
    },
    voice: {
      record: "تسجيل بلاغ صوتي",
      stop: "إيقاف التسجيل",
      transcribing: "جار تفريغ التسجيل",
      hint: "تحدث بأي لغة، ويُكتب كلامك كما قلته.",
      done: "أضيف النص إلى البلاغ",
      empty: "لم يُسمع كلام في التسجيل",
      unavailable: "التفريغ الصوتي يحتاج النموذج اللغوي، وهو غير متصل الآن",
      denied: "لم يُسمح باستخدام الميكروفون",
      unsupported: "هذا المتصفح لا يدعم التسجيل الصوتي",
      failed: "تعذر تفريغ التسجيل",
    },
    action: {
      intake: (c, s) => `صنف الحادث ${c}، ${s}`,
      vision: "لا توجد صورة في البلاغ",
      visionSeen: (p, seen) => `${p} صورة: ${seen}`,
      context: (v, d, st) => `رياح ${v} م/ث من ${d}°، ثبات ${st}`,
      hazard: (n, far) => `${n} مناطق، أبعدها ${far} م`,
      exposure: (lo, hi) => `${lo}–${hi} نسمة داخل مناطق الخطر`,
      medical: (p, h) => `${p} مصاب على ${h} مستشفيات`,
      medicalNone: (h) => `لا مصابين مبلَّغ عنهم بعد؛ ${h} مستشفيات مرتبة حسب زمن الوصول`,
      whatif: (n) => `قارن ${n} خطط`,
      plan: (c, r) => `${c} نقاط إغلاق، ${r} مسارات`,
      comms: (m, l) => `${m} رسائل بـ ${l} لغات`,
      guardian: (p, t) => `${p} من ${t} فحوص ناجحة`,
      ledger: (n) => `${n} قيود موقعة`,
    },
  },
  en: {
    map: "Incident map",
    live: "Live",
    incidentRail: "Incident",
    agentRail: "Agents",
    collapse: "Collapse panel",
    expand: "Expand panel",
    report: "New report",
    reportHint: "Describe the incident. Add known coordinates or choose a point on the street map.",
    pinSet: "Location",
    pinNone: "No location set yet",
    facts: "Facts",
    zones: "Zones",
    conditions: "Weather",
    temperature: "Temperature",
    hospitals: "Hospitals",
    checks: "Guardian checks",
    caught: (n) => `Unsupported claims stopped by the Guardian: ${n}`,
    unresolved: "Unresolved",
    submitFailed: "Couldn't start the analysis. Check your connection and try again.",
    errors: {
      busy: "The service is busy. Try again in a minute.",
      failed: "Something went wrong. Try again.",
      offline: "Can't reach the server. Check your connection.",
    },
    issues: {
      locationUnknown: "Location unknown: ask the caller or drop a pin on the map",
      locationOutside: "Location is outside the digital twin area",
      substanceUnknown: "Substance isn't in the approved substance table",
      unUnknown: (un) => `UN number ${un} isn't in the substance table`,
      unMismatch: (un) => `UN number ${un} doesn't match the reported substance`,
      noHospitalPlace: (n) => `${n} casualties without a hospital bed`,
      routeRedZone: "An ambulance route crosses the red zone",
      closureOutside: "A road closure sits outside the red zone",
      sectorsShort: "Fewer sectors assigned than hazard zones",
      noCommander: "No incident commander assigned",
      noReceiving: "Casualties reported but no hospital is receiving",
      other: "An item needs a human check",
    },
    ledger: "Ledger",
    beds: "beds",
    burn: "burn",
    people: "people",
    state: { idle: "Pending", working: "Running", done: "Complete", failed: "Failed" },
    factStatus: {
      confirmed: "confirmed",
      reported: "reported",
      conflicting: "conflicting",
      unknown: "unknown",
    },
    zoneLevel: { red: "hot", orange: "warm", yellow: "cold", advisory: "advisory" },
    legend: {
      title: "Map key",
      incident: "Incident",
      zones: "Hot, warm and cold zones",
      hospital: "Hospital, by travel time",
      closure: "Road closed",
      route: "Route to hospital",
      smoke: "Smoke drift",
    },
    openTrace: "Open agent trace",
    closeTrace: "Close trace",
    traceIntro: "How long each step took, and what the Guardian decided at each check.",
    traceLoading: "Loading the trace…",
    traceError: "Couldn’t load the trace.",
    traceRetry: "Try again",
    traceSeconds: "s",
    traceMs: "ms",
    agents: {
      "AEGIS-INTAKE": ["Report reader", "Reads the report and pulls out the facts"],
      "AEGIS-VISION": ["Photo check", "Looks for fire and smoke in photos"],
      "AEGIS-CONTEXT": ["Weather", "Fetches wind and weather at the scene"],
      "AEGIS-HAZARD": ["Hazard zones", "Draws the hot, warm and cold zones"],
      "AEGIS-EXPOSURE": ["People at risk", "Estimates how many people are in the zones"],
      "AEGIS-MED": ["Medical", "Sends casualties to the right hospitals"],
      "AEGIS-WHATIF": ["What-if", "Tests alternatives, such as a wind shift"],
      "AEGIS-PLAN": ["Planner", "Builds the plan: closures and routes"],
      "AEGIS-COMMS": ["Messages", "Writes the commander brief and public alerts"],
      "AEGIS-GUARDIAN": ["Guardian", "Checks every step before it is approved"],
      "AEGIS-LEDGER": ["Ledger", "Records every decision in a tamper-evident log"],
    },
    city: {
      title: "City twin",
      hint: "Select a point on the map to see local data from the digital twin.",
      roads: "Road segments in the twin",
      residents: "Residents within the radius",
      hospitals: "Hospitals in the twin",
      radius: "Radius",
      twin: "Twin build",
      roadsNear: "Main-road ways within the radius",
      noResidents: "No population layer here",
      hospitalsNear: "Hospitals within 10 km",
      source: "Source",
      sourceTwin: "Built city twin",
      sourceOsm: "OpenStreetMap, live",
      sourceNone: "OpenStreetMap unreachable",
      nearest: "Nearest hospitals",
      burn: "burn unit",
      outside:
        "This point is outside the built twins, so roads and hospitals are read live from OpenStreetMap. Plans run on a built twin; the built twins are:",
      unreachable:
        "This point is outside the built twins, and OpenStreetMap could not be reached just now. The built twins are:",
      loading:
        "Reading… outside the built twins OpenStreetMap is queried live, which can take half a minute.",
    },
    whatIfWaiting: "Compare plans here when the analysis is complete.",
    replayCta: "Practice",
    planApproved: "Review saved. Nothing dispatched.",
    planFailed: "Couldn’t record the approval. Try again.",
    alertsWaiting: "The commander brief and public alerts appear here after analysis.",
    photo: {
      attach: "Attach a photo",
      sample: "Try the sample photo",
      remove: "Remove photo",
      uploading: "Checking the photo",
      clear: "The model found no fire or smoke in the photo",
      unavailable: "The vision model is not installed on this server",
      fire: "fire",
      smoke: "smoke",
      alt: "Photo attached to the report",
    },
    voice: {
      record: "Record a voice report",
      stop: "Stop recording",
      transcribing: "Transcribing the recording",
      hint: "Speak in any language; it is written down as you say it.",
      done: "Transcript added to the report",
      empty: "No speech was heard in the recording",
      unavailable: "Voice reports need the language model, which is offline right now",
      denied: "Microphone access was not allowed",
      unsupported: "This browser cannot record audio",
      failed: "The recording could not be transcribed",
    },
    action: {
      intake: (c, s) => `Classified ${c}, ${s}`,
      vision: "No image in the report",
      visionSeen: (p, seen) => `${p} photo: ${seen}`,
      context: (v, d, st) => `Wind ${v} m/s from ${d}°, class ${st}`,
      hazard: (n, far) => `${n} zones, farthest ${far} m`,
      exposure: (lo, hi) => `${lo}–${hi} people inside the hazard zones`,
      medical: (p, h) => `${p} patients to ${h} hospitals`,
      medicalNone: (h) => `No casualties reported yet; ${h} hospitals ranked by travel time`,
      whatif: (n) => `Compared ${n} plans`,
      plan: (c, r) => `${c} closures, ${r} routes`,
      comms: (m, l) => `${m} messages in ${l} languages`,
      guardian: (p, t) => `${p} of ${t} checks passed`,
      ledger: (n) => `${n} signed entries`,
    },
  },
  fr: {
    map: "Carte de l'incident",
    live: "En direct",
    incidentRail: "Incident",
    agentRail: "Agents",
    collapse: "Replier le panneau",
    expand: "Déplier le panneau",
    report: "Nouveau signalement",
    reportHint: "Décrivez les faits. Ajoutez les coordonnées connues ou choisissez un point sur le plan.",
    pinSet: "Lieu",
    pinNone: "Aucun lieu défini",
    facts: "Faits",
    zones: "Zones",
    conditions: "Météo",
    temperature: "Température",
    hospitals: "Hôpitaux",
    checks: "Contrôles du gardien",
    caught: (n) => `Affirmations sans preuve arrêtées par le Gardien : ${n}`,
    unresolved: "Points ouverts",
    submitFailed: "Impossible de lancer l'analyse. Vérifiez la connexion et réessayez.",
    errors: {
      busy: "Le service est occupé. Réessayez dans une minute.",
      failed: "Une erreur s'est produite. Réessayez.",
      offline: "Serveur injoignable. Vérifiez la connexion.",
    },
    issues: {
      locationUnknown: "Lieu inconnu : demandez à l'appelant ou placez une épingle sur la carte",
      locationOutside: "Le lieu est hors de la zone du jumeau numérique",
      substanceUnknown: "La substance n'est pas dans la table des substances",
      unUnknown: (un) => `Le numéro ONU ${un} n'est pas dans la table des substances`,
      unMismatch: (un) => `Le numéro ONU ${un} ne correspond pas à la substance signalée`,
      noHospitalPlace: (n) => `${n} victimes sans lit d'hôpital`,
      routeRedZone: "Un itinéraire d'ambulance traverse la zone rouge",
      closureOutside: "Un point de fermeture est hors de la zone rouge",
      sectorsShort: "Moins de secteurs attribués que de zones de danger",
      noCommander: "Aucun commandant des opérations désigné",
      noReceiving: "Des victimes signalées mais aucun hôpital ne reçoit",
      other: "Un point nécessite une vérification humaine",
    },
    ledger: "Registre",
    beds: "lits",
    burn: "brûlés",
    people: "personnes",
    state: { idle: "inactif", working: "en cours", done: "terminé", failed: "échec" },
    factStatus: {
      confirmed: "confirmé",
      reported: "signalé",
      conflicting: "contradictoire",
      unknown: "inconnu",
    },
    zoneLevel: { red: "chaude", orange: "tiède", yellow: "froide", advisory: "vigilance" },
    legend: {
      title: "Légende",
      incident: "Incident",
      zones: "Zones chaude, tiède et froide",
      hospital: "Hôpital, par temps de trajet",
      closure: "Route fermée",
      route: "Itinéraire vers l’hôpital",
      smoke: "Dérive de la fumée",
    },
    openTrace: "Ouvrir la trace de l'agent",
    closeTrace: "Fermer la trace",
    traceIntro: "La durée de chaque étape et la décision du Gardien à chaque contrôle.",
    traceLoading: "Chargement de la trace…",
    traceError: "Impossible de charger la trace.",
    traceRetry: "Réessayer",
    traceSeconds: "s",
    traceMs: "ms",
    agents: {
      "AEGIS-INTAKE": ["Lecture", "Lit le signalement et en extrait les faits"],
      "AEGIS-VISION": ["Photos", "Cherche feu et fumée sur les photos"],
      "AEGIS-CONTEXT": ["Météo", "Récupère le vent et la météo sur place"],
      "AEGIS-HAZARD": ["Zones de danger", "Trace les zones chaude, tiède et froide"],
      "AEGIS-EXPOSURE": ["Population exposée", "Estime le nombre de personnes dans les zones"],
      "AEGIS-MED": ["Secours médicaux", "Répartit les blessés entre les hôpitaux"],
      "AEGIS-WHATIF": ["Et si", "Teste d'autres scénarios, comme un vent qui tourne"],
      "AEGIS-PLAN": ["Planification", "Construit le plan : fermetures et itinéraires"],
      "AEGIS-COMMS": ["Messages", "Rédige le briefing et les alertes au public"],
      "AEGIS-GUARDIAN": ["Gardien", "Vérifie chaque étape avant validation"],
      "AEGIS-LEDGER": ["Registre", "Consigne chaque décision dans un journal infalsifiable"],
    },
    city: {
      title: "Jumeau de la ville",
      hint: "Cliquez sur un point de la carte pour lire ce que le jumeau en sait.",
      roads: "Tronçons de route du jumeau",
      residents: "Habitants dans le rayon",
      hospitals: "Hôpitaux du jumeau",
      radius: "Rayon",
      twin: "Version du jumeau",
      roadsNear: "Voies principales dans le rayon",
      noResidents: "Pas de couche de population ici",
      hospitalsNear: "Hôpitaux à moins de 10 km",
      source: "Source",
      sourceTwin: "Jumeau de ville construit",
      sourceOsm: "OpenStreetMap, en direct",
      sourceNone: "OpenStreetMap injoignable",
      nearest: "Hôpitaux les plus proches",
      burn: "unité des brûlés",
      outside:
        "Ce point est hors des jumeaux construits : routes et hôpitaux sont lus en direct dans OpenStreetMap. Les plans tournent sur un jumeau construit ; les jumeaux construits sont :",
      unreachable:
        "Ce point est hors des jumeaux construits et OpenStreetMap est injoignable pour l'instant. Les jumeaux construits sont :",
      loading:
        "Lecture… hors des jumeaux construits, OpenStreetMap est interrogé en direct, ce qui peut prendre une demi-minute.",
    },
    whatIfWaiting: "Comparez les plans ici une fois l’analyse terminée.",
    replayCta: "Exercice",
    planApproved: "Avis enregistré. Aucun envoi.",
    planFailed: "Impossible d’enregistrer l’approbation. Réessayez.",
    alertsWaiting: "Le compte rendu du commandant et les alertes publiques apparaîtront ici après l’analyse.",
    photo: {
      attach: "Joindre une photo",
      sample: "Essayer la photo d’exemple",
      remove: "Retirer la photo",
      uploading: "Analyse de la photo",
      clear: "Le modèle ne voit ni feu ni fumée sur la photo",
      unavailable: "Le modèle de vision n'est pas installé sur ce serveur",
      fire: "feu",
      smoke: "fumée",
      alt: "Photo jointe au signalement",
    },
    voice: {
      record: "Enregistrer un signalement vocal",
      stop: "Arrêter l'enregistrement",
      transcribing: "Transcription en cours",
      hint: "Parlez dans n’importe quelle langue ; c’est écrit tel quel.",
      done: "Transcription ajoutée au signalement",
      empty: "Aucune parole n'a été entendue dans l'enregistrement",
      unavailable: "Les signalements vocaux nécessitent le modèle de langage, actuellement hors ligne",
      denied: "L'accès au microphone a été refusé",
      unsupported: "Ce navigateur ne peut pas enregistrer de son",
      failed: "L'enregistrement n'a pas pu être transcrit",
    },
    action: {
      intake: (c, s) => `Classé ${c}, ${s}`,
      vision: "Aucune image dans le signalement",
      visionSeen: (p, seen) => `${p} photo : ${seen}`,
      context: (v, d, st) => `Vent ${v} m/s du ${d}°, classe ${st}`,
      hazard: (n, far) => `${n} zones, la plus loin à ${far} m`,
      exposure: (lo, hi) => `${lo}–${hi} personnes dans les zones de danger`,
      medical: (p, h) => `${p} patients vers ${h} hôpitaux`,
      medicalNone: (h) => `Aucune victime signalée ; ${h} hôpitaux classés par temps de trajet`,
      whatif: (n) => `${n} plans comparés`,
      plan: (c, r) => `${c} fermetures, ${r} itinéraires`,
      comms: (m, l) => `${m} messages en ${l} langues`,
      guardian: (p, t) => `${p} contrôles réussis sur ${t}`,
      ledger: (n) => `${n} entrées signées`,
    },
  },
  de: {
    map: "Einsatzkarte",
    live: "Live",
    incidentRail: "Einsatz",
    agentRail: "Agenten",
    collapse: "Leiste einklappen",
    expand: "Leiste ausklappen",
    report: "Neue Meldung",
    reportHint:
      "Vorfall beschreiben. Bekannte Koordinaten eingeben oder einen Punkt auf der Straßenkarte wählen.",
    pinSet: "Ort",
    pinNone: "Noch kein Ort gesetzt",
    facts: "Fakten",
    zones: "Zonen",
    conditions: "Wetter",
    temperature: "Temperatur",
    hospitals: "Kliniken",
    checks: "Wächter-Prüfungen",
    caught: (n) => `Vom Wächter gestoppte unbelegte Angaben: ${n}`,
    unresolved: "Offene Punkte",
    submitFailed: "Die Analyse konnte nicht starten. Verbindung prüfen und erneut versuchen.",
    errors: {
      busy: "Der Dienst ist ausgelastet. In einer Minute erneut versuchen.",
      failed: "Etwas ist schiefgelaufen. Erneut versuchen.",
      offline: "Server nicht erreichbar. Verbindung prüfen.",
    },
    issues: {
      locationUnknown: "Ort unbekannt: Anrufer fragen oder eine Nadel auf die Karte setzen",
      locationOutside: "Der Ort liegt außerhalb des digitalen Zwillings",
      substanceUnknown: "Stoff ist nicht in der Stofftabelle",
      unUnknown: (un) => `UN-Nummer ${un} ist nicht in der Stofftabelle`,
      unMismatch: (un) => `UN-Nummer ${un} passt nicht zum gemeldeten Stoff`,
      noHospitalPlace: (n) => `${n} Verletzte ohne Krankenhausbett`,
      routeRedZone: "Eine Rettungsroute führt durch die rote Zone",
      closureOutside: "Eine Sperrstelle liegt außerhalb der roten Zone",
      sectorsShort: "Weniger Abschnitte zugewiesen als Gefahrenzonen",
      noCommander: "Kein Einsatzleiter bestimmt",
      noReceiving: "Verletzte gemeldet, aber kein Krankenhaus nimmt auf",
      other: "Ein Punkt braucht eine menschliche Prüfung",
    },
    ledger: "Protokoll",
    beds: "Betten",
    burn: "Verbrennung",
    people: "Personen",
    state: { idle: "bereit", working: "arbeitet", done: "fertig", failed: "Fehler" },
    factStatus: {
      confirmed: "bestätigt",
      reported: "gemeldet",
      conflicting: "widersprüchlich",
      unknown: "unbekannt",
    },
    zoneLevel: { red: "heiß", orange: "warm", yellow: "kalt", advisory: "Hinweis" },
    legend: {
      title: "Legende",
      incident: "Einsatzort",
      zones: "Heiße, warme und kalte Zone",
      hospital: "Klinik, nach Fahrzeit",
      closure: "Straße gesperrt",
      route: "Route zur Klinik",
      smoke: "Rauchausbreitung",
    },
    openTrace: "Agentenspur öffnen",
    closeTrace: "Spur schließen",
    traceIntro: "Wie lange jeder Schritt dauerte und wie der Wächter bei jeder Prüfung entschied.",
    traceLoading: "Spur wird geladen…",
    traceError: "Die Spur konnte nicht geladen werden.",
    traceRetry: "Erneut versuchen",
    traceSeconds: "s",
    traceMs: "ms",
    agents: {
      "AEGIS-INTAKE": ["Meldung", "Liest die Meldung und zieht die Fakten heraus"],
      "AEGIS-VISION": ["Fotoprüfung", "Sucht auf Fotos nach Feuer und Rauch"],
      "AEGIS-CONTEXT": ["Wetter", "Holt Wind und Wetter am Einsatzort"],
      "AEGIS-HAZARD": ["Gefahrenzonen", "Zeichnet heiße, warme und kalte Zone"],
      "AEGIS-EXPOSURE": ["Betroffene", "Schätzt, wie viele Menschen in den Zonen sind"],
      "AEGIS-MED": ["Rettungsdienst", "Verteilt Verletzte auf die Krankenhäuser"],
      "AEGIS-WHATIF": ["Was wäre, wenn", "Prüft Alternativen, etwa drehenden Wind"],
      "AEGIS-PLAN": ["Einsatzplan", "Erstellt den Plan: Sperrungen und Routen"],
      "AEGIS-COMMS": ["Meldungen", "Schreibt Lagebriefing und Warnungen"],
      "AEGIS-GUARDIAN": ["Wächter", "Prüft jeden Schritt vor der Freigabe"],
      "AEGIS-LEDGER": ["Protokoll", "Hält jede Entscheidung fälschungssicher fest"],
    },
    city: {
      title: "Stadtzwilling",
      hint: "Klicken Sie auf einen Punkt der Karte, um zu sehen, was der Zwilling darüber weiß.",
      roads: "Straßenabschnitte im Zwilling",
      residents: "Einwohner im Radius",
      hospitals: "Krankenhäuser im Zwilling",
      radius: "Radius",
      twin: "Zwilling-Stand",
      roadsNear: "Hauptstraßen im Radius",
      noResidents: "Hier gibt es keine Bevölkerungsebene",
      hospitalsNear: "Krankenhäuser im Umkreis von 10 km",
      source: "Quelle",
      sourceTwin: "Gebauter Stadtzwilling",
      sourceOsm: "OpenStreetMap, live",
      sourceNone: "OpenStreetMap nicht erreichbar",
      nearest: "Nächste Krankenhäuser",
      burn: "Verbrennungsstation",
      outside:
        "Dieser Punkt liegt außerhalb der gebauten Zwillinge, daher werden Straßen und Krankenhäuser live aus OpenStreetMap gelesen. Pläne laufen auf einem gebauten Zwilling; gebaut sind:",
      unreachable:
        "Dieser Punkt liegt außerhalb der gebauten Zwillinge, und OpenStreetMap ist gerade nicht erreichbar. Gebaut sind:",
      loading:
        "Wird gelesen… außerhalb der gebauten Zwillinge wird OpenStreetMap live abgefragt, das kann eine halbe Minute dauern.",
    },
    whatIfWaiting: "Nach der Analyse können Sie hier die Pläne vergleichen.",
    replayCta: "Üben",
    planApproved: "Bewertung gespeichert. Kein Versand.",
    planFailed: "Die Freigabe konnte nicht gespeichert werden. Bitte erneut versuchen.",
    alertsWaiting: "Nach der Analyse erscheinen hier das Lagebild und die öffentlichen Warnungen.",
    photo: {
      attach: "Foto anhängen",
      sample: "Beispielfoto testen",
      remove: "Foto entfernen",
      uploading: "Foto wird geprüft",
      clear: "Das Modell erkennt weder Feuer noch Rauch auf dem Foto",
      unavailable: "Das Bildmodell ist auf diesem Server nicht installiert",
      fire: "Feuer",
      smoke: "Rauch",
      alt: "An die Meldung angehängtes Foto",
    },
    voice: {
      record: "Sprachmeldung aufnehmen",
      stop: "Aufnahme beenden",
      transcribing: "Aufnahme wird transkribiert",
      hint: "Sprechen Sie in jeder Sprache; es wird wörtlich notiert.",
      done: "Transkript zur Meldung hinzugefügt",
      empty: "In der Aufnahme war keine Sprache zu hören",
      unavailable: "Sprachmeldungen brauchen das Sprachmodell, das gerade offline ist",
      denied: "Der Mikrofonzugriff wurde nicht erlaubt",
      unsupported: "Dieser Browser kann keinen Ton aufnehmen",
      failed: "Die Aufnahme konnte nicht transkribiert werden",
    },
    action: {
      intake: (c, s) => `Eingestuft als ${c}, ${s}`,
      vision: "Kein Bild in der Meldung",
      visionSeen: (p, seen) => `${p} Foto: ${seen}`,
      context: (v, d, st) => `Wind ${v} m/s aus ${d}°, Klasse ${st}`,
      hazard: (n, far) => `${n} Zonen, weiteste ${far} m`,
      exposure: (lo, hi) => `${lo}–${hi} Personen in den Gefahrenzonen`,
      medical: (p, h) => `${p} Patienten auf ${h} Kliniken`,
      medicalNone: (h) => `Noch keine Verletzten gemeldet; ${h} Kliniken nach Fahrzeit geordnet`,
      whatif: (n) => `${n} Pläne verglichen`,
      plan: (c, r) => `${c} Sperrungen, ${r} Routen`,
      comms: (m, l) => `${m} Meldungen in ${l} Sprachen`,
      guardian: (p, t) => `${p} von ${t} Prüfungen bestanden`,
      ledger: (n) => `${n} signierte Einträge`,
    },
  },
  it: {
    map: "Mappa dell'incidente",
    live: "Dal vivo",
    incidentRail: "Incidente",
    agentRail: "Agenti",
    collapse: "Comprimi pannello",
    expand: "Espandi pannello",
    report: "Nuova segnalazione",
    reportHint: "Descrivi i fatti. Inserisci le coordinate note o scegli un punto sulla mappa.",
    pinSet: "Luogo",
    pinNone: "Nessun luogo ancora",
    facts: "Fatti",
    zones: "Zone",
    conditions: "Meteo",
    temperature: "Temperatura",
    hospitals: "Ospedali",
    checks: "Controlli del guardiano",
    caught: (n) => `Affermazioni senza prove fermate dal Guardiano: ${n}`,
    unresolved: "Punti aperti",
    submitFailed: "Impossibile avviare l'analisi. Controlla la connessione e riprova.",
    errors: {
      busy: "Il servizio è occupato. Riprova tra un minuto.",
      failed: "Qualcosa è andato storto. Riprova.",
      offline: "Server non raggiungibile. Controlla la connessione.",
    },
    issues: {
      locationUnknown: "Posizione sconosciuta: chiedi a chi chiama o metti un segnaposto sulla mappa",
      locationOutside: "La posizione è fuori dall'area del gemello digitale",
      substanceUnknown: "La sostanza non è nella tabella delle sostanze",
      unUnknown: (un) => `Il numero ONU ${un} non è nella tabella delle sostanze`,
      unMismatch: (un) => `Il numero ONU ${un} non corrisponde alla sostanza segnalata`,
      noHospitalPlace: (n) => `${n} feriti senza posto in ospedale`,
      routeRedZone: "Un percorso di ambulanza attraversa la zona rossa",
      closureOutside: "Un punto di chiusura è fuori dalla zona rossa",
      sectorsShort: "Meno settori assegnati delle zone di pericolo",
      noCommander: "Nessun comandante dell'intervento assegnato",
      noReceiving: "Feriti segnalati ma nessun ospedale li riceve",
      other: "Un elemento richiede un controllo umano",
    },
    ledger: "Registro",
    beds: "letti",
    burn: "ustioni",
    people: "persone",
    state: { idle: "inattivo", working: "al lavoro", done: "fatto", failed: "errore" },
    factStatus: {
      confirmed: "confermato",
      reported: "segnalato",
      conflicting: "in conflitto",
      unknown: "sconosciuto",
    },
    zoneLevel: { red: "calda", orange: "tiepida", yellow: "fredda", advisory: "avviso" },
    legend: {
      title: "Legenda",
      incident: "Incidente",
      zones: "Zone calda, tiepida e fredda",
      hospital: "Ospedale, per tempo di viaggio",
      closure: "Strada chiusa",
      route: "Percorso verso l’ospedale",
      smoke: "Deriva del fumo",
    },
    openTrace: "Apri la traccia dell'agente",
    closeTrace: "Chiudi traccia",
    traceIntro: "Quanto è durato ogni passaggio e cosa ha deciso il Guardiano a ogni controllo.",
    traceLoading: "Caricamento della traccia…",
    traceError: "Impossibile caricare la traccia.",
    traceRetry: "Riprova",
    traceSeconds: "s",
    traceMs: "ms",
    agents: {
      "AEGIS-INTAKE": ["Lettura", "Legge la segnalazione ed estrae i fatti"],
      "AEGIS-VISION": ["Foto", "Cerca fuoco e fumo nelle foto"],
      "AEGIS-CONTEXT": ["Meteo", "Recupera vento e meteo sul posto"],
      "AEGIS-HAZARD": ["Zone di pericolo", "Traccia le zone calda, tiepida e fredda"],
      "AEGIS-EXPOSURE": ["Popolazione esposta", "Stima quante persone sono nelle zone"],
      "AEGIS-MED": ["Soccorso sanitario", "Assegna i feriti agli ospedali"],
      "AEGIS-WHATIF": ["E se", "Prova alternative, come un cambio di vento"],
      "AEGIS-PLAN": ["Pianificazione", "Costruisce il piano: chiusure e percorsi"],
      "AEGIS-COMMS": ["Messaggi", "Scrive il briefing e gli avvisi al pubblico"],
      "AEGIS-GUARDIAN": ["Guardiano", "Verifica ogni passo prima dell'approvazione"],
      "AEGIS-LEDGER": ["Registro", "Annota ogni decisione in un registro a prova di manomissione"],
    },
    city: {
      title: "Gemello della città",
      hint: "Clicca su un punto della mappa per leggere cosa ne sa il gemello.",
      roads: "Tratti stradali nel gemello",
      residents: "Residenti nel raggio",
      hospitals: "Ospedali nel gemello",
      radius: "Raggio",
      twin: "Versione del gemello",
      roadsNear: "Strade principali nel raggio",
      noResidents: "Nessuno strato di popolazione qui",
      hospitalsNear: "Ospedali entro 10 km",
      source: "Fonte",
      sourceTwin: "Gemello della città costruito",
      sourceOsm: "OpenStreetMap, in tempo reale",
      sourceNone: "OpenStreetMap non raggiungibile",
      nearest: "Ospedali più vicini",
      burn: "centro ustioni",
      outside:
        "Questo punto è fuori dai gemelli costruiti, quindi strade e ospedali sono letti in tempo reale da OpenStreetMap. I piani girano su un gemello costruito; i gemelli costruiti sono:",
      unreachable:
        "Questo punto è fuori dai gemelli costruiti e OpenStreetMap non è raggiungibile ora. I gemelli costruiti sono:",
      loading:
        "Lettura… fuori dai gemelli costruiti OpenStreetMap viene interrogato in diretta, può richiedere mezzo minuto.",
    },
    whatIfWaiting: "Al termine dell’analisi potrai confrontare i piani qui.",
    replayCta: "Esercizio",
    planApproved: "Revisione salvata. Nessun invio.",
    planFailed: "Impossibile registrare l’approvazione. Riprova.",
    alertsWaiting: "Dopo l’analisi troverai qui il riepilogo per il comandante e gli avvisi pubblici.",
    photo: {
      attach: "Allega una foto",
      sample: "Prova la foto di esempio",
      remove: "Rimuovi la foto",
      uploading: "Analisi della foto",
      clear: "Il modello non vede fuoco né fumo nella foto",
      unavailable: "Il modello di visione non è installato su questo server",
      fire: "fuoco",
      smoke: "fumo",
      alt: "Foto allegata alla segnalazione",
    },
    voice: {
      record: "Registra una segnalazione vocale",
      stop: "Interrompi la registrazione",
      transcribing: "Trascrizione in corso",
      hint: "Parla in qualsiasi lingua; viene scritto così come lo dici.",
      done: "Trascrizione aggiunta alla segnalazione",
      empty: "Nella registrazione non si sente alcuna voce",
      unavailable: "Le segnalazioni vocali richiedono il modello linguistico, ora offline",
      denied: "L'accesso al microfono non è stato consentito",
      unsupported: "Questo browser non può registrare audio",
      failed: "Non è stato possibile trascrivere la registrazione",
    },
    action: {
      intake: (c, s) => `Classificato ${c}, ${s}`,
      vision: "Nessuna immagine nella segnalazione",
      visionSeen: (p, seen) => `${p} foto: ${seen}`,
      context: (v, d, st) => `Vento ${v} m/s da ${d}°, classe ${st}`,
      hazard: (n, far) => `${n} zone, la più lontana a ${far} m`,
      exposure: (lo, hi) => `${lo}–${hi} persone nelle zone di pericolo`,
      medical: (p, h) => `${p} pazienti verso ${h} ospedali`,
      medicalNone: (h) => `Nessun ferito segnalato; ${h} ospedali in ordine di tempo di arrivo`,
      whatif: (n) => `${n} piani confrontati`,
      plan: (c, r) => `${c} chiusure, ${r} percorsi`,
      comms: (m, l) => `${m} messaggi in ${l} lingue`,
      guardian: (p, t) => `${p} controlli superati su ${t}`,
      ledger: (n) => `${n} voci firmate`,
    },
  },
};
