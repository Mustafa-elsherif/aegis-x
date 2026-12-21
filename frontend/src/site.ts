import type { Lang } from "./i18n";

/** Shared language resources for the analytical workspace. */
export interface SiteCopy {
  loading: string;
  notFound: { title: string; body: string; back: string };
  modeNames: { whatIf: string; city: string; alerts: string };
  ask: {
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
  loading: "Loading",
  notFound: {
    title: "Page not found",
    body: "There is nothing at this address. It may have moved, or the link may be mistyped.",
    back: "Back to AEGIS X",
  },
  modeNames: { whatIf: "What-if", city: "Your city", alerts: "Alerts" },
  ask: {
    mic: "Ask by voice",
    micUnavailable: "Voice input is not available in this browser",
    micDenied: "Allow the microphone to speak your question",
    micFailed: "Didn't catch that. Try again or type it",
    listening: "Listening",
    open: "Open Ask AEGIS",
    heading: "Ask AEGIS",
    line: "Answers use current incident data and cite their sources.",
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
    notAttached: "—",
    starting: "…",
    thinking: "Reading the incident state",
    analysing: "Analysis running; your question goes in once the plan is ready",
    failed: "The answer did not arrive. Check the connection and try again.",
    whatIfSent: "This question was sent to the what-if agent.",
    guardWithheld: (n) =>
      `The Guardian withheld a worded answer with numbers the plan does not hold (${n}). This answer is read from the plan itself.`,
    sourceNames: {
      hazard: "Hazard model",
      exposure: "People exposed",
      medical: "Hospitals",
      conditions: "Weather",
      counterfactual: "What if",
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
  loading: "جارٍ التحميل",
  notFound: {
    title: "الصفحة غير موجودة",
    body: "لا يوجد شيء على هذا العنوان. ربما نُقلت الصفحة أو كُتب الرابط بشكل خاطئ.",
    back: "العودة إلى AEGIS X",
  },
  modeNames: { whatIf: "ماذا لو", city: "مدينتك", alerts: "التنبيهات" },
  ask: {
    mic: "اسأل بالصوت",
    micUnavailable: "الإدخال الصوتي غير متاح في هذا المتصفح",
    micDenied: "اسمح باستخدام الميكروفون لتسأل بصوتك",
    micFailed: "لم أسمع جيدًا. حاول مرة أخرى أو اكتب سؤالك",
    listening: "أستمع",
    open: "فتح نافذة الأسئلة",
    heading: "اسأل AEGIS",
    line: "تستند الإجابات إلى آخر بيانات الحادث وتعرض مصادرها.",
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
    notAttached: "—",
    starting: "…",
    thinking: "جارٍ قراءة حالة الحادث",
    analysing: "التحليل جارٍ؛ يُرسَل سؤالك حين تجهز الخطة",
    failed: "لم تصل الإجابة. تحقق من الاتصال وحاول مرة أخرى.",
    whatIfSent: "أُرسل هذا السؤال إلى وكيل ماذا لو.",
    guardWithheld: (n) =>
      `حجب الحارس إجابة صاغها النموذج فيها أرقام لا تحملها الخطة (${n}). هذه الإجابة مقروءة من الخطة نفسها.`,
    sourceNames: {
      hazard: "نموذج الخطر",
      exposure: "السكان المعرّضون",
      medical: "المستشفيات",
      conditions: "الطقس",
      counterfactual: "ماذا لو",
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
  notAttached: "—",
  starting: "…",
  thinking: "بنقرا حالة الحادث",
  analysing: "التحليل شغال؛ سؤالك هيتبعت لما الخطة تجهز",
  failed: "الإجابة موصلتش. اتأكد من الاتصال وجرّب تاني.",
};

const fr: SiteCopy = {
  ...en,
  loading: "Chargement",
  notFound: {
    title: "Page introuvable",
    body: "Il n'y a rien à cette adresse. La page a peut-être été déplacée, ou le lien est mal saisi.",
    back: "Retour à AEGIS X",
  },
  modeNames: { whatIf: "Et si", city: "Votre ville", alerts: "Alertes" },
  ask: {
    ...en.ask,
    register: "Style arabe",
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
    notAttached: "—",
    starting: "…",
    thinking: "Lecture de l'état de l'incident",
    analysing: "Analyse en cours ; votre question partira dès que le plan sera prêt",
    failed: "La réponse n'est pas arrivée. Vérifiez la connexion et réessayez.",
    whatIfSent: "Cette question a été transmise à l'agent « et si ».",
    guardWithheld: (n) =>
      `Le Gardien a retenu une réponse rédigée avec des nombres absents du plan (${n}). Cette réponse est lue dans le plan lui-même.`,
    sourceNames: {
      hazard: "Modèle de danger",
      exposure: "Population exposée",
      medical: "Hôpitaux",
      conditions: "Météo",
      counterfactual: "Et si",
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
  loading: "Wird geladen",
  notFound: {
    title: "Seite nicht gefunden",
    body: "Unter dieser Adresse gibt es nichts. Die Seite wurde vielleicht verschoben, oder der Link ist falsch geschrieben.",
    back: "Zurück zu AEGIS X",
  },
  modeNames: { whatIf: "Szenario", city: "Ihre Stadt", alerts: "Alarme" },
  ask: {
    ...en.ask,
    register: "Arabischer Stil",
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
    notAttached: "—",
    starting: "…",
    thinking: "Lagezustand wird gelesen",
    analysing: "Analyse läuft; Ihre Frage geht raus, sobald der Plan steht",
    failed: "Die Antwort kam nicht an. Prüfen Sie die Verbindung und versuchen Sie es erneut.",
    whatIfSent: "Diese Frage ging an den Was-wäre-wenn-Agenten.",
    guardWithheld: (n) =>
      `Der Guardian hat eine formulierte Antwort mit Zahlen zurückgehalten, die der Plan nicht enthält (${n}). Diese Antwort stammt direkt aus dem Plan.`,
    sourceNames: {
      hazard: "Gefahrenmodell",
      exposure: "Betroffene Bevölkerung",
      medical: "Krankenhäuser",
      conditions: "Wetter",
      counterfactual: "Was wäre wenn",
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
  loading: "Caricamento",
  notFound: {
    title: "Pagina non trovata",
    body: "Non c'è nulla a questo indirizzo. La pagina potrebbe essere stata spostata, o il link è scritto male.",
    back: "Torna ad AEGIS X",
  },
  modeNames: { whatIf: "E se", city: "La tua città", alerts: "Avvisi" },
  ask: {
    ...en.ask,
    register: "Stile arabo",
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
    notAttached: "—",
    starting: "…",
    thinking: "Lettura dello stato dell'incidente",
    analysing: "Analisi in corso; la domanda partirà appena il piano è pronto",
    failed: "La risposta non è arrivata. Controlla la connessione e riprova.",
    whatIfSent: "Questa domanda è stata inviata all'agente «e se».",
    guardWithheld: (n) =>
      `Il Guardiano ha trattenuto una risposta formulata con numeri assenti dal piano (${n}). Questa risposta è letta dal piano stesso.`,
    sourceNames: {
      hazard: "Modello di pericolo",
      exposure: "Popolazione esposta",
      medical: "Ospedali",
      conditions: "Meteo",
      counterfactual: "E se",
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

export const SPEECH_LANG: Record<Lang, string> = {
  ar: "ar-EG",
  en: "en-GB",
  fr: "fr-FR",
  de: "de-DE",
  it: "it-IT",
};
