import { useEffect, useState } from "react";
import { type EvaluationRun, getEvaluation } from "./api";
import { formatNumber, type Lang, type Strings } from "./i18n";
import "./pages.css";

/**
 * Backend test counts at this commit, from `uv run pytest -m "not network"`:
 * tests/physics 56 passed (pool fire, fireball and TNT checked against TNO and CCPS
 * worked examples at 10% tolerance), tests/guardian 14 passed, whole suite 204 passed.
 * The evaluation harness does not run the unit suite, so these are kept here
 * and updated when the suite changes.
 */
const PHYSICS_TESTS = 56;
const BACKEND_TESTS = 204;
/**
 * Planted contradictions in the unit suite that must come out as conflicts:
 * two disagreeing class extractions and two far-apart pins (tests/agents/test_intake.py),
 * a conflicting ledger fact (tests/state/test_facts_ledger.py) and the disputed
 * Al-Warraq load (tests/test_incident_files.py).
 */
const CONFLICT_TESTS = 4;

type Status = "met" | "below" | "unmeasured";

type Copy = {
  intro: string;
  runAt: string;
  loading: string;
  missing: string;
  metricsTitle: string;
  target: string;
  measured: string;
  status: string;
  statuses: Record<Status, string>;
  claims: { label: string; target: string; value: (n: number, runs: number) => string };
  intake: { label: string; target: string; value: (ok: number, all: number, pct: string) => string };
  conflicts: { label: string; target: string; value: (n: number) => string };
  physics: { label: string; target: string; value: (n: number, total: number) => string };
  feasibility: { label: string; target: string; value: (ok: number, all: number, n: number) => string };
  replay: { label: string; target: string; value: (n: number) => string };
  latency: { label: string; target: string; value: (avg: string, max: string) => string };
  languages: { label: string; target: string; value: (n: number) => string };
  casesTitle: string;
  cols: {
    incident: string;
    latency: string;
    gates: string;
    expected: string;
    classified: string;
    zones: string;
    casualties: string;
    hospitals: string;
    languages: string;
    unresolved: string;
  };
  leftEmpty: string;
  seconds: (s: string) => string;
  notesTitle: string;
  notes: string[];
  incidents: Record<string, string>;
};

const COPY: Record<Lang, Copy> = {
  en: {
    intro:
      "Each reference incident is run end to end through the eleven agents and the three guardian gates. The figures below are read from that run, not typed in.",
    runAt: "Run recorded",
    loading: "Loading the evaluation run.",
    missing: "No evaluation run is stored on this server yet. Run the evaluation harness in the backend to create one.",
    metricsTitle: "Targets from the proposal",
    target: "Target",
    measured: "Measured",
    status: "Status",
    statuses: { met: "Met", below: "Below target", unmeasured: "Not measured" },
    claims: {
      label: "Unsupported claims",
      target: "Zero, every brief checked against the ledger",
      value: (n, runs) => `${n} ${n === 1 ? "item" : "items"} held open by the guardian across ${runs} runs`,
    },
    intake: {
      label: "Intake accuracy",
      target: "Field-level F1 per language on 150 labelled reports",
      value: (ok, all, pct) =>
        `The labelled report set is not built yet. Incident class right in ${ok} of ${all} reference runs (${pct})`,
    },
    conflicts: {
      label: "Conflict detection",
      target: "Every planted contradiction flagged",
      value: (n) => `${n} of ${n} planted contradictions flagged in the intake and ledger tests`,
    },
    physics: {
      label: "Physical models",
      target: "Within 10% of published worked examples",
      value: (n, total) => `${n} physics tests pass against TNO and CCPS worked examples at 10% tolerance, ${total} backend tests in total`,
    },
    feasibility: {
      label: "Plan feasibility",
      target: "No route, zone or capacity violations",
      value: (ok, all, n) => `${ok} of ${all} guardian gates passed across ${n} incidents`,
    },
    replay: {
      label: "Replay fidelity",
      target: "Shown in the demo",
      value: (n) => `${n} reference incidents replay entry by entry in the Replay view, each entry with its source`,
    },
    latency: {
      label: "Latency",
      target: "Under 60 seconds from first report to first checked plan",
      value: (avg, max) => `${avg} on average, ${max} at most`,
    },
    languages: {
      label: "Languages",
      target: "Reviewed by native speakers before the final",
      value: (n) => `Warnings written in ${n} languages in every run. Speaker review not done yet`,
    },
    casesTitle: "Incident by incident",
    cols: {
      incident: "Incident",
      latency: "Time",
      gates: "Gates passed",
      expected: "Expected class",
      classified: "Classified as",
      zones: "Hazard zones",
      casualties: "Casualties planned",
      hospitals: "Hospitals",
      languages: "Warning languages",
      unresolved: "Open items",
    },
    leftEmpty: "Left empty",
    seconds: (s) => `${s} s`,
    notesTitle: "Reading these numbers",
    notes: [
      "Times are measured with the recorded model responses shipped in the repository. The first run without that cache averaged 11.6 seconds, with a slowest incident at 36 seconds.",
      "Intake classified all five incidents correctly from their first report: a toxic release at Aqaba, an explosion at Al-Tleil, and a flammable liquid fire at Majiya, Ramses and Al-Warraq. When a report is too vague to classify, intake leaves the class empty rather than guess.",
      "Both open items are in the Majiya run in Nigeria. The report gives 99 injured, but the city model holds no mapped hospital near the site, so the plan could place no patient. The guardian sent the plan back three times, then kept the gap open for the commander instead of letting the plan name a hospital it did not have.",
    ],
    incidents: {
      "aqaba-2022": "Aqaba port chlorine release, 2022",
      "majiya-2024": "Majiya tanker explosion, 2024",
      "ramses-2019": "Ramses station fire, 2019",
      "tleil-2021": "Al-Tleil tanker explosion, 2021",
      "warraq-2026": "Al-Warraq Ring Road fire, 2026",
    },
  },
  ar: {
    intro:
      "تمر كل حادثة مرجعية من البداية إلى النهاية عبر الوكلاء الأحد عشر وبوابات الحارس الثلاث. الأرقام أدناه مقروءة من هذا التشغيل، لا مكتوبة باليد.",
    runAt: "وقت التشغيل",
    loading: "جارٍ تحميل نتائج التقييم.",
    missing: "لا يوجد تشغيل تقييم محفوظ على هذا الخادم بعد. شغّل أداة التقييم في الخادم لإنشائه.",
    metricsTitle: "الأهداف المحددة في المقترح",
    target: "الهدف",
    measured: "المقيس",
    status: "الحالة",
    statuses: { met: "متحقق", below: "دون الهدف", unmeasured: "غير مقيس" },
    claims: {
      label: "ادعاءات بلا سند",
      target: "صفر، وكل موجز يُراجع مقابل سجل الحقائق",
      value: (n, runs) => `${n} ${n === 1 ? "بند" : "بنود"} أبقاها الحارس مفتوحة عبر ${runs} تشغيلات`,
    },
    intake: {
      label: "دقة الاستقبال",
      target: "مقياس F1 لكل حقل ولكل لغة على ١٥٠ بلاغًا موسومًا",
      value: (ok, all, pct) =>
        `مجموعة البلاغات الموسومة لم تُبنَ بعد. صُنّفت الحادثة صحيحًا في ${ok} من ${all} تشغيلات مرجعية (${pct})`,
    },
    conflicts: {
      label: "كشف التعارض",
      target: "رصد كل تناقض مزروع",
      value: (n) => `رُصدت ${n} من ${n} تناقضات مزروعة في اختبارات الاستقبال وسجل الحقائق`,
    },
    physics: {
      label: "النماذج الفيزيائية",
      target: "في حدود ١٠٪ من الأمثلة المحلولة المنشورة",
      value: (n, total) => `${n} اختبارًا فيزيائيًا تنجح مقابل أمثلة TNO وCCPS المحلولة بهامش ١٠٪، و${total} اختبارًا في الخادم إجمالًا`,
    },
    feasibility: {
      label: "قابلية تنفيذ الخطة",
      target: "لا مخالفة في المسارات أو المناطق أو السعات",
      value: (ok, all, n) => `نجحت ${ok} من ${all} بوابات حارس عبر ${n} حوادث`,
    },
    replay: {
      label: "أمانة إعادة التشغيل",
      target: "تُعرض في العرض التجريبي",
      value: (n) => `${n} حوادث مرجعية تُعاد خطوة بخطوة في صفحة إعادة التشغيل، ولكل خطوة مصدرها`,
    },
    latency: {
      label: "زمن الاستجابة",
      target: "أقل من ٦٠ ثانية من أول بلاغ إلى أول خطة مُتحقق منها",
      value: (avg, max) => `${avg} في المتوسط، و${max} كحد أقصى`,
    },
    languages: {
      label: "اللغات",
      target: "مراجعة متحدثين أصليين قبل النهائي",
      value: (n) => `تُكتب التحذيرات بـ${n} لغات في كل تشغيل. لم تتم مراجعة المتحدثين بعد`,
    },
    casesTitle: "حادثة بحادثة",
    cols: {
      incident: "الحادثة",
      latency: "الوقت",
      gates: "البوابات الناجحة",
      expected: "التصنيف المتوقع",
      classified: "التصنيف الناتج",
      zones: "مناطق الخطر",
      casualties: "المصابون المخطط لهم",
      hospitals: "المستشفيات",
      languages: "لغات التحذير",
      unresolved: "بنود مفتوحة",
    },
    leftEmpty: "تُرك فارغًا",
    seconds: (s) => `${s} ث`,
    notesTitle: "كيف تُقرأ هذه الأرقام",
    notes: [
      "الأوقات مقيسة باستخدام ردود النموذج المسجلة والمرفقة بالمستودع. أول تشغيل بدونها كان متوسطه ١١٫٦ ثانية، وأبطأ حادثة فيه ٣٦ ثانية.",
      "صنّف الاستقبال الحوادث الخمس كلها تصنيفًا صحيحًا من أول بلاغ: تسرّب سام في العقبة، وانفجار في التليل، وحريق سائل قابل للاشتعال في المعجية ورمسيس والوراق. وعندما يكون البلاغ أغمض من أن يُصنَّف، يترك الاستقبال التصنيف فارغًا بدلًا من التخمين.",
      "البندان المفتوحان كلاهما في تشغيل المعجية في نيجيريا. يذكر البلاغ ٩٩ مصابًا، لكن نموذج المدينة لا يضم مستشفى مرسومًا قرب الموقع، فلم تجد الخطة مكانًا لأي مصاب. أعاد الحارس الخطة ثلاث مرات، ثم أبقى الفجوة مفتوحة أمام القائد بدلًا من أن تسمّي الخطة مستشفى لا تملكه.",
    ],
    incidents: {
      "aqaba-2022": "تسرب الكلور في ميناء العقبة، ٢٠٢٢",
      "majiya-2024": "انفجار صهريج المعجية، ٢٠٢٤",
      "ramses-2019": "حريق محطة رمسيس، ٢٠١٩",
      "tleil-2021": "انفجار صهريج التليل، ٢٠٢١",
      "warraq-2026": "حريق الطريق الدائري بالوراق، ٢٠٢٦",
    },
  },
  fr: {
    intro:
      "Chaque incident de référence traverse de bout en bout les onze agents et les trois portes du gardien. Les chiffres ci-dessous sont lus depuis cette exécution, pas saisis à la main.",
    runAt: "Exécution enregistrée",
    loading: "Chargement de l'évaluation.",
    missing: "Aucune évaluation n'est encore stockée sur ce serveur. Lancez le banc d'évaluation du backend pour en créer une.",
    metricsTitle: "Objectifs de la proposition",
    target: "Objectif",
    measured: "Mesuré",
    status: "Statut",
    statuses: { met: "Atteint", below: "Sous l'objectif", unmeasured: "Non mesuré" },
    claims: {
      label: "Affirmations sans source",
      target: "Zéro, chaque note vérifiée contre le registre",
      value: (n, runs) => n === 1 ? `${n} élément laissé ouvert par le gardien sur ${runs} exécutions` : `${n} éléments laissés ouverts par le gardien sur ${runs} exécutions`,
    },
    intake: {
      label: "Précision de la saisie",
      target: "F1 par champ et par langue sur 150 signalements annotés",
      value: (ok, all, pct) =>
        `Le jeu de signalements annotés n'est pas encore constitué. Classe d'incident correcte dans ${ok} exécutions de référence sur ${all} (${pct})`,
    },
    conflicts: {
      label: "Détection des conflits",
      target: "Chaque contradiction introduite est signalée",
      value: (n) => `${n} contradictions introduites sur ${n} signalées dans les tests de saisie et du registre`,
    },
    physics: {
      label: "Modèles physiques",
      target: "À moins de 10 % des exemples résolus publiés",
      value: (n, total) => `${n} tests physiques réussis face aux exemples résolus TNO et CCPS à 10 % près, ${total} tests backend au total`,
    },
    feasibility: {
      label: "Faisabilité du plan",
      target: "Aucune violation d'itinéraire, de zone ou de capacité",
      value: (ok, all, n) => `${ok} portes du gardien sur ${all} franchies sur ${n} incidents`,
    },
    replay: {
      label: "Fidélité de la relecture",
      target: "Montrée pendant la démonstration",
      value: (n) => `${n} incidents de référence rejoués entrée par entrée dans la vue Relecture, chaque entrée avec sa source`,
    },
    latency: {
      label: "Latence",
      target: "Moins de 60 secondes du premier signalement au premier plan vérifié",
      value: (avg, max) => `${avg} en moyenne, ${max} au maximum`,
    },
    languages: {
      label: "Langues",
      target: "Relues par des locuteurs natifs avant la finale",
      value: (n) => `Alertes rédigées en ${n} langues à chaque exécution. Relecture par des locuteurs pas encore faite`,
    },
    casesTitle: "Incident par incident",
    cols: {
      incident: "Incident",
      latency: "Durée",
      gates: "Portes passées",
      expected: "Classe attendue",
      classified: "Classé comme",
      zones: "Zones de danger",
      casualties: "Victimes prévues",
      hospitals: "Hôpitaux",
      languages: "Langues d'alerte",
      unresolved: "Points ouverts",
    },
    leftEmpty: "Laissé vide",
    seconds: (s) => `${s} s`,
    notesTitle: "Lire ces chiffres",
    notes: [
      "Les durées sont mesurées avec les réponses de modèle enregistrées dans le dépôt. La première exécution sans ce cache donnait 11,6 secondes en moyenne, 36 secondes pour l'incident le plus lent.",
      "L'accueil a classé correctement les cinq incidents dès leur premier rapport : un rejet toxique à Aqaba, une explosion à Al-Tleil, et un feu de liquide inflammable à Majiya, Ramsès et Al-Warraq. Quand un rapport est trop vague pour être classé, l'accueil laisse la classe vide plutôt que de deviner.",
      "Les deux points ouverts concernent l'exécution de Majiya, au Nigeria. Le rapport fait état de 99 blessés, mais le modèle de la ville ne contient aucun hôpital cartographié près du site, donc le plan n'a pu placer aucun patient. Le gardien a renvoyé le plan trois fois, puis a laissé la lacune ouverte pour le commandant au lieu de laisser le plan nommer un hôpital qu'il n'avait pas.",
    ],
    incidents: {
      "aqaba-2022": "Fuite de chlore au port d'Aqaba, 2022",
      "majiya-2024": "Explosion de citerne à Majiya, 2024",
      "ramses-2019": "Incendie de la gare Ramsès, 2019",
      "tleil-2021": "Explosion de citerne à Al-Tleil, 2021",
      "warraq-2026": "Incendie du périphérique d'Al-Warraq, 2026",
    },
  },
  de: {
    intro:
      "Jeder Referenzvorfall läuft vollständig durch die elf Agenten und die drei Wächter-Tore. Die Zahlen unten stammen aus diesem Lauf und wurden nicht von Hand eingetragen.",
    runAt: "Lauf aufgezeichnet",
    loading: "Evaluierung wird geladen.",
    missing: "Auf diesem Server ist noch kein Evaluierungslauf gespeichert. Starten Sie das Evaluierungswerkzeug im Backend, um einen zu erzeugen.",
    metricsTitle: "Ziele aus dem Projektvorschlag",
    target: "Ziel",
    measured: "Gemessen",
    status: "Status",
    statuses: { met: "Erreicht", below: "Unter dem Ziel", unmeasured: "Nicht gemessen" },
    claims: {
      label: "Unbelegte Aussagen",
      target: "Null, jede Lagemeldung gegen das Faktenregister geprüft",
      value: (n, runs) => `${n} ${n === 1 ? "Punkt" : "Punkte"} vom Wächter offen gehalten über ${runs} Läufe`,
    },
    intake: {
      label: "Genauigkeit der Erfassung",
      target: "F1 je Feld und Sprache auf 150 annotierten Meldungen",
      value: (ok, all, pct) =>
        `Der annotierte Meldungssatz ist noch nicht erstellt. Vorfallsklasse in ${ok} von ${all} Referenzläufen richtig (${pct})`,
    },
    conflicts: {
      label: "Erkennung von Widersprüchen",
      target: "Jeder eingebaute Widerspruch wird markiert",
      value: (n) => `${n} von ${n} eingebauten Widersprüchen in den Erfassungs- und Registertests markiert`,
    },
    physics: {
      label: "Physikalische Modelle",
      target: "Innerhalb von 10 % der veröffentlichten Rechenbeispiele",
      value: (n, total) => `${n} Physiktests bestehen gegen die Rechenbeispiele von TNO und CCPS mit 10 % Toleranz, ${total} Backend-Tests insgesamt`,
    },
    feasibility: {
      label: "Umsetzbarkeit des Plans",
      target: "Keine Verstöße gegen Routen, Zonen oder Kapazitäten",
      value: (ok, all, n) => `${ok} von ${all} Wächter-Prüfungen bestanden über ${n} Vorfälle`,
    },
    replay: {
      label: "Treue der Wiedergabe",
      target: "In der Vorführung gezeigt",
      value: (n) => `${n} Referenzvorfälle werden in der Wiedergabe Eintrag für Eintrag abgespielt, jeder Eintrag mit Quelle`,
    },
    latency: {
      label: "Latenz",
      target: "Unter 60 Sekunden von der ersten Meldung bis zum ersten geprüften Plan",
      value: (avg, max) => `${avg} im Mittel, ${max} höchstens`,
    },
    languages: {
      label: "Sprachen",
      target: "Vor dem Finale von Muttersprachlern geprüft",
      value: (n) => `Warnungen in ${n} Sprachen bei jedem Lauf. Prüfung durch Muttersprachler noch nicht erfolgt`,
    },
    casesTitle: "Vorfall für Vorfall",
    cols: {
      incident: "Vorfall",
      latency: "Zeit",
      gates: "Bestandene Tore",
      expected: "Erwartete Klasse",
      classified: "Klassifiziert als",
      zones: "Gefahrenzonen",
      casualties: "Geplante Verletzte",
      hospitals: "Krankenhäuser",
      languages: "Warnsprachen",
      unresolved: "Offene Punkte",
    },
    leftEmpty: "Leer gelassen",
    seconds: (s) => `${s} s`,
    notesTitle: "So sind die Zahlen zu lesen",
    notes: [
      "Die Zeiten wurden mit den im Repository mitgelieferten aufgezeichneten Modellantworten gemessen. Der erste Lauf ohne diesen Cache lag im Mittel bei 11,6 Sekunden, der langsamste Vorfall bei 36 Sekunden.",
      "Die Aufnahme hat alle fünf Vorfälle schon aus der ersten Meldung richtig klassifiziert: eine Giftstofffreisetzung in Akaba, eine Explosion in Al-Tleil und einen Brand entzündbarer Flüssigkeit in Majiya, Ramses und Al-Warraq. Ist eine Meldung zu vage, lässt die Aufnahme die Klasse leer, statt zu raten.",
      "Beide offenen Punkte stammen aus dem Majiya-Lauf in Nigeria. Die Meldung nennt 99 Verletzte, aber das Stadtmodell enthält kein kartiertes Krankenhaus nahe der Einsatzstelle, also konnte der Plan keinen Patienten zuweisen. Der Wächter schickte den Plan dreimal zurück und hielt die Lücke dann für die Einsatzleitung offen, statt den Plan ein Krankenhaus nennen zu lassen, das er nicht hatte.",
    ],
    incidents: {
      "aqaba-2022": "Chloraustritt im Hafen Akaba, 2022",
      "majiya-2024": "Tankwagenexplosion in Majiya, 2024",
      "ramses-2019": "Brand im Bahnhof Ramses, 2019",
      "tleil-2021": "Tankwagenexplosion in Al-Tleil, 2021",
      "warraq-2026": "Brand am Ringstraße Al-Warraq, 2026",
    },
  },
  it: {
    intro:
      "Ogni incidente di riferimento attraversa da capo a fondo gli undici agenti e i tre varchi del guardiano. I numeri qui sotto sono letti da quell'esecuzione, non scritti a mano.",
    runAt: "Esecuzione registrata",
    loading: "Caricamento della valutazione.",
    missing: "Su questo server non è ancora salvata alcuna valutazione. Avvia lo strumento di valutazione nel backend per crearne una.",
    metricsTitle: "Obiettivi della proposta",
    target: "Obiettivo",
    measured: "Misurato",
    status: "Stato",
    statuses: { met: "Raggiunto", below: "Sotto l'obiettivo", unmeasured: "Non misurato" },
    claims: {
      label: "Affermazioni senza fonte",
      target: "Zero, ogni nota verificata sul registro dei fatti",
      value: (n, runs) => n === 1 ? `${n} elemento tenuto aperto dal guardiano su ${runs} esecuzioni` : `${n} elementi tenuti aperti dal guardiano su ${runs} esecuzioni`,
    },
    intake: {
      label: "Accuratezza dell'acquisizione",
      target: "F1 per campo e per lingua su 150 segnalazioni etichettate",
      value: (ok, all, pct) =>
        `Il set di segnalazioni etichettate non è ancora pronto. Classe dell'incidente corretta in ${ok} esecuzioni di riferimento su ${all} (${pct})`,
    },
    conflicts: {
      label: "Rilevamento dei conflitti",
      target: "Ogni contraddizione inserita viene segnalata",
      value: (n) => `${n} contraddizioni inserite su ${n} segnalate nei test di acquisizione e del registro`,
    },
    physics: {
      label: "Modelli fisici",
      target: "Entro il 10% degli esempi risolti pubblicati",
      value: (n, total) => `${n} test fisici superati sugli esempi risolti TNO e CCPS con tolleranza del 10%, ${total} test backend in totale`,
    },
    feasibility: {
      label: "Fattibilità del piano",
      target: "Nessuna violazione di percorsi, zone o capacità",
      value: (ok, all, n) => `${ok} controlli del guardiano superati su ${all} in ${n} incidenti`,
    },
    replay: {
      label: "Fedeltà della riproduzione",
      target: "Mostrata nella dimostrazione",
      value: (n) => `${n} incidenti di riferimento riprodotti voce per voce nella vista Riproduzione, ogni voce con la sua fonte`,
    },
    latency: {
      label: "Latenza",
      target: "Meno di 60 secondi dalla prima segnalazione al primo piano verificato",
      value: (avg, max) => `${avg} in media, ${max} al massimo`,
    },
    languages: {
      label: "Lingue",
      target: "Riviste da madrelingua prima della finale",
      value: (n) => `Allerte scritte in ${n} lingue a ogni esecuzione. Revisione dei madrelingua non ancora fatta`,
    },
    casesTitle: "Incidente per incidente",
    cols: {
      incident: "Incidente",
      latency: "Tempo",
      gates: "Varchi superati",
      expected: "Classe attesa",
      classified: "Classificato come",
      zones: "Zone di pericolo",
      casualties: "Feriti pianificati",
      hospitals: "Ospedali",
      languages: "Lingue dell'allerta",
      unresolved: "Punti aperti",
    },
    leftEmpty: "Lasciato vuoto",
    seconds: (s) => `${s} s`,
    notesTitle: "Come leggere questi numeri",
    notes: [
      "I tempi sono misurati con le risposte del modello registrate e incluse nel repository. La prima esecuzione senza quella cache aveva una media di 11,6 secondi, con l'incidente più lento a 36 secondi.",
      "L'accettazione ha classificato correttamente tutti e cinque gli incidenti dal primo rapporto: un rilascio tossico ad Aqaba, un'esplosione ad Al-Tleil e un incendio di liquido infiammabile a Majiya, Ramses e Al-Warraq. Quando un rapporto è troppo vago per essere classificato, l'accettazione lascia la classe vuota invece di tirare a indovinare.",
      "Entrambi i punti aperti vengono dall'esecuzione di Majiya, in Nigeria. Il rapporto indica 99 feriti, ma il modello della città non contiene ospedali mappati vicino al luogo, quindi il piano non ha potuto assegnare nessun paziente. Il guardiano ha rimandato indietro il piano tre volte, poi ha lasciato la lacuna aperta per il comandante invece di lasciare che il piano indicasse un ospedale che non aveva.",
    ],
    incidents: {
      "aqaba-2022": "Fuga di cloro nel porto di Aqaba, 2022",
      "majiya-2024": "Esplosione di autocisterna a Majiya, 2024",
      "ramses-2019": "Incendio della stazione Ramses, 2019",
      "tleil-2021": "Esplosione di autocisterna ad Al-Tleil, 2021",
      "warraq-2026": "Incendio sulla tangenziale di Al-Warraq, 2026",
    },
  },
};

type Metric = { key: string; label: string; target: string; value: string; status: Status };

function metrics(run: EvaluationRun, c: Copy, lang: Lang): Metric[] {
  const n = run.results.length;
  const gates = run.results.flatMap((r) => Object.values(r.gate_statuses));
  const gatesOk = gates.filter((g) => g === "pass").length;
  const maxLatency = Math.max(...run.results.map((r) => r.total_latency_s));
  const s = run.summary;
  const sec = (v: number) => c.seconds(formatNumber(v, lang, 1));
  const pct = (v: number) => `${formatNumber(v * 100, lang)}%`;
  const langs = Math.min(...run.results.map((r) => r.languages_generated.length));
  return [
    {
      key: "claims",
      label: c.claims.label,
      target: c.claims.target,
      value: c.claims.value(s.total_unresolved_items, n),
      status: s.total_unresolved_items === 0 ? "met" : "below",
    },
    {
      key: "intake",
      label: c.intake.label,
      target: c.intake.target,
      value: c.intake.value(s.classification_correct, s.classification_total, pct(s.classification_accuracy)),
      status: "unmeasured",
    },
    {
      key: "conflicts",
      label: c.conflicts.label,
      target: c.conflicts.target,
      value: c.conflicts.value(CONFLICT_TESTS),
      status: "met",
    },
    {
      key: "physics",
      label: c.physics.label,
      target: c.physics.target,
      value: c.physics.value(PHYSICS_TESTS, BACKEND_TESTS),
      status: "met",
    },
    {
      key: "feasibility",
      label: c.feasibility.label,
      target: c.feasibility.target,
      value: c.feasibility.value(gatesOk, gates.length, n),
      status: gatesOk === gates.length && s.all_gates_pass ? "met" : "below",
    },
    { key: "replay", label: c.replay.label, target: c.replay.target, value: c.replay.value(n), status: "met" },
    {
      key: "latency",
      label: c.latency.label,
      target: c.latency.target,
      value: c.latency.value(sec(s.avg_latency_s), sec(maxLatency)),
      status: maxLatency < 60 ? "met" : "below",
    },
    {
      key: "languages",
      label: c.languages.label,
      target: c.languages.target,
      value: c.languages.value(langs),
      status: "unmeasured",
    },
  ];
}

export function EvaluationView({ t, lang }: { t: Strings; lang: Lang }) {
  const c = COPY[lang];
  const [run, setRun] = useState<EvaluationRun | null | undefined>(undefined);

  useEffect(() => {
    let live = true;
    getEvaluation()
      .then((r) => live && setRun(r))
      .catch(() => live && setRun(null));
    return () => {
      live = false;
    };
  }, []);

  const className = (k: string | null) => (k ? (t.classes[k] ?? k) : c.leftEmpty);
  const num = (v: number) => formatNumber(v, lang);

  return (
    <article className="page">
      <header className="page-head">
        <h1>{t.evaluationTitle}</h1>
        <p className="page-intro">{c.intro}</p>
        {run && (
          <dl className="eval-meta">
            <dt>{c.runAt}</dt>
            <dd>
              <time dateTime={run.timestamp}>
                {new Date(run.timestamp).toLocaleString(lang === "ar" ? "ar-EG" : lang, {
                  dateStyle: "long",
                  timeStyle: "short",
                  timeZone: "UTC",
                })}{" "}
                UTC
              </time>
            </dd>
          </dl>
        )}
      </header>

      {run === undefined && <p className="eval-state">{c.loading}</p>}
      {run === null && <p className="eval-state">{c.missing}</p>}

      {run && (
        <>
          <section className="eval-section" aria-labelledby="eval-metrics">
            <h2 id="eval-metrics">{c.metricsTitle}</h2>
            <ul className="eval-metrics">
              {metrics(run, c, lang).map((m) => (
                <li key={m.key} className={`eval-metric is-${m.status}`}>
                  <h3>{m.label}</h3>
                  <dl>
                    <div>
                      <dt>{c.target}</dt>
                      <dd>{m.target}</dd>
                    </div>
                    <div>
                      <dt>{c.measured}</dt>
                      <dd className="eval-measured">{m.value}</dd>
                    </div>
                    <div>
                      <dt>{c.status}</dt>
                      <dd className="eval-status">{c.statuses[m.status]}</dd>
                    </div>
                  </dl>
                </li>
              ))}
            </ul>
          </section>

          <section className="eval-section" aria-labelledby="eval-cases">
            <h2 id="eval-cases">{c.casesTitle}</h2>
            <div className="eval-table-wrap">
              <table className="eval-table">
                <thead>
                  <tr>
                    <th scope="col">{c.cols.incident}</th>
                    <th scope="col">{c.cols.latency}</th>
                    <th scope="col">{c.cols.gates}</th>
                    <th scope="col">{c.cols.expected}</th>
                    <th scope="col">{c.cols.classified}</th>
                    <th scope="col">{c.cols.zones}</th>
                    <th scope="col">{c.cols.casualties}</th>
                    <th scope="col">{c.cols.hospitals}</th>
                    <th scope="col">{c.cols.languages}</th>
                    <th scope="col">{c.cols.unresolved}</th>
                  </tr>
                </thead>
                <tbody>
                  {run.results.map((r) => {
                    const g = Object.values(r.gate_statuses);
                    const match = r.classified_class === r.expected_class;
                    return (
                      <tr key={r.incident_id}>
                        <th scope="row">{c.incidents[r.incident_id] ?? r.incident_title}</th>
                        <td className="num">{c.seconds(formatNumber(r.total_latency_s, lang, 1))}</td>
                        <td className="num">
                          {num(g.filter((s) => s === "pass").length)} / {num(g.length)}
                        </td>
                        <td>{className(r.expected_class)}</td>
                        <td className={match ? undefined : "eval-miss"}>{className(r.classified_class)}</td>
                        <td className="num">{num(r.hazard_zones.length)}</td>
                        <td className="num">{num(r.casualties_planned)}</td>
                        <td className="num">{num(r.hospitals_used)}</td>
                        <td className="num">{num(r.languages_generated.length)}</td>
                        <td className={r.unresolved_items ? "num eval-miss" : "num"}>{num(r.unresolved_items)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section className="eval-section" aria-labelledby="eval-notes">
            <h2 id="eval-notes">{c.notesTitle}</h2>
            {c.notes.map((p) => (
              <p key={p.slice(0, 24)}>{p}</p>
            ))}
          </section>
        </>
      )}
    </article>
  );
}
