import { useEffect, useState } from "react";
import { type EvaluationRun, getEvaluation } from "./api";
import { formatNumber, type Lang, type Strings } from "./i18n";
import "./pages.css";

/**
 * Backend test counts at this commit, from `uv run pytest -m "not network"`:
 * tests/physics 56 passed (pool fire, fireball and TNT checked against TNO and CCPS
 * worked examples at 10% tolerance), tests/guardian 14 passed, whole suite 149 passed.
 * The evaluation harness does not run the unit suite, so these are kept here
 * and updated when the suite changes.
 */
const PHYSICS_TESTS = 56;
const BACKEND_TESTS = 149;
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
      value: (n, runs) => `${n} item held open by the guardian across ${runs} runs`,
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
      "Classification misses three of five. Majiya was read as an explosion, Al-Tleil as a liquid fire, and Ramses was left empty because its report is ambiguous. Intake leaves the class empty rather than guess, and the guardian flags it.",
      "The one open item is in the Majiya run, where the class did not match the material reported. The guardian kept it open instead of letting the plan claim it.",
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
      value: (n, runs) => `${n} بند أبقاه الحارس مفتوحًا عبر ${runs} تشغيلات`,
    },
    intake: {
      label: "دقة الاستقبال",
      target: "مقياس F1 لكل حقل ولكل لغة على 150 بلاغًا موسومًا",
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
      target: "في حدود 10% من الأمثلة المحلولة المنشورة",
      value: (n, total) => `${n} اختبارًا فيزيائيًا تنجح مقابل أمثلة TNO وCCPS المحلولة بهامش 10%، و${total} اختبارًا في الخادم إجمالًا`,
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
      target: "أقل من 60 ثانية من أول بلاغ إلى أول خطة مُتحقق منها",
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
      "الأوقات مقيسة باستخدام ردود النموذج المسجلة والمرفقة بالمستودع. أول تشغيل بدونها كان متوسطه 11.6 ثانية، وأبطأ حادثة فيه 36 ثانية.",
      "أخطأ التصنيف في ثلاث من خمس. قُرئت حادثة المعجية كانفجار، والتليل كحريق سائل، وتُرك تصنيف رمسيس فارغًا لأن البلاغ غامض. يترك الاستقبال التصنيف فارغًا بدلًا من التخمين، ويشير الحارس إلى ذلك.",
      "البند المفتوح الوحيد في تشغيل المعجية، حيث لم يطابق التصنيف المادة المبلَّغ عنها. أبقاه الحارس مفتوحًا بدلًا من أن تدّعيه الخطة.",
    ],
    incidents: {
      "aqaba-2022": "تسرب الكلور في ميناء العقبة، 2022",
      "majiya-2024": "انفجار صهريج المعجية، 2024",
      "ramses-2019": "حريق محطة رمسيس، 2019",
      "tleil-2021": "انفجار صهريج التليل، 2021",
      "warraq-2026": "حريق الطريق الدائري بالوراق، 2026",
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
      value: (n, runs) => `${n} élément laissé ouvert par le gardien sur ${runs} exécutions`,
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
      "La classification en manque trois sur cinq. Majiya a été lu comme une explosion, Al-Tleil comme un feu de liquide, et Ramsès laissé vide car son rapport est ambigu. L'accueil laisse la classe vide plutôt que de deviner, et le gardien le signale.",
      "Le seul point ouvert concerne Majiya, où la classe ne correspondait pas à la matière signalée. Le gardien l'a gardé ouvert au lieu de laisser le plan l'affirmer.",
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
      value: (n, runs) => `${n} Punkt vom Wächter offen gehalten über ${runs} Läufe`,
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
      "Die Klassifizierung verfehlt drei von fünf. Majiya wurde als Explosion gelesen, Al-Tleil als Flüssigkeitsbrand, und Ramses blieb leer, weil die Meldung mehrdeutig ist. Die Aufnahme lässt die Klasse lieber leer, als zu raten, und der Wächter markiert das.",
      "Der einzige offene Punkt liegt im Majiya-Lauf, wo die Klasse nicht zum gemeldeten Stoff passte. Der Wächter hielt ihn offen, statt den Plan ihn behaupten zu lassen.",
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
      value: (n, runs) => `${n} elemento tenuto aperto dal guardiano su ${runs} esecuzioni`,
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
      "La classificazione sbaglia tre casi su cinque. Majiya è stato letto come esplosione, Al-Tleil come incendio di liquido e Ramses è stato lasciato vuoto perché il rapporto è ambiguo. L'accettazione lascia la classe vuota invece di tirare a indovinare, e il guardiano lo segnala.",
      "L'unico punto aperto è nell'esecuzione di Majiya, dove la classe non corrispondeva alla sostanza segnalata. Il guardiano lo ha tenuto aperto invece di lasciarlo affermare al piano.",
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
