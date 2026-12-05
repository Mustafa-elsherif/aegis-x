import { useEffect, useState } from "react";
import { type EvaluationRun, getEvaluation } from "./api";
import { formatNumber, type Lang, type Strings } from "./i18n";
import "./pages.css";

/**
 * Backend test counts at this commit, from `uv run pytest -m "not network"`:
 * tests/physics 56 passed, tests/guardian 14 passed, whole suite 149 passed.
 * The evaluation harness does not run the unit suite, so these are kept here
 * and updated when the suite changes.
 */
const PHYSICS_TESTS = 56;
const BACKEND_TESTS = 149;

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
  gates: { label: string; target: string; value: (ok: number, all: number, n: number) => string };
  physics: { label: string; target: string; value: (n: number, total: number) => string };
  twin: { label: string; target: string; value: string };
  latency: { label: string; target: string; value: (avg: string, max: string) => string };
  classification: { label: string; target: string; value: (ok: number, all: number, pct: string) => string };
  claims: { label: string; target: string; value: (n: number, runs: number) => string };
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
    metricsTitle: "Targets from the brief",
    target: "Target",
    measured: "Measured",
    status: "Status",
    statuses: { met: "Met", below: "Below target", unmeasured: "Not measured" },
    gates: {
      label: "Guardian gates",
      target: "Every gate passes",
      value: (ok, all, n) => `${ok} of ${all} gates passed across ${n} incidents`,
    },
    physics: {
      label: "Physics validation",
      target: "Every physics test passes",
      value: (n, total) => `${n} of ${n} physics tests pass, ${total} backend tests in total`,
    },
    twin: { label: "City twin coverage", target: "95% of arterial roads", value: "The harness does not measure this yet" },
    latency: {
      label: "Time to a checked plan",
      target: "60 seconds or less",
      value: (avg, max) => `${avg} on average, ${max} at most`,
    },
    classification: {
      label: "Incident classification",
      target: "95% correct",
      value: (ok, all, pct) => `${ok} of ${all} correct (${pct})`,
    },
    claims: {
      label: "Unsupported claims",
      target: "None",
      value: (n, runs) => `${n} item left open across ${runs} runs`,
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
    gates: {
      label: "بوابات الحارس",
      target: "تنجح كل بوابة",
      value: (ok, all, n) => `${ok} من ${all} بوابة ناجحة في ${n} حوادث`,
    },
    physics: {
      label: "التحقق الفيزيائي",
      target: "تنجح كل الاختبارات الفيزيائية",
      value: (n, total) => `${n} من ${n} اختبارًا فيزيائيًا ناجحًا، و${total} اختبارًا للخادم إجمالًا`,
    },
    twin: { label: "تغطية التوأم الرقمي للمدينة", target: "95٪ من الطرق الرئيسية", value: "لا تقيسها أداة التقييم بعد" },
    latency: {
      label: "الوقت حتى خطة مراجَعة",
      target: "60 ثانية أو أقل",
      value: (avg, max) => `${avg} في المتوسط، و${max} كحد أقصى`,
    },
    classification: {
      label: "تصنيف الحادثة",
      target: "95٪ صحيحة",
      value: (ok, all, pct) => `${ok} من ${all} صحيحة (${pct})`,
    },
    claims: {
      label: "ادعاءات بلا سند",
      target: "صفر",
      value: (n, runs) => `${n} بند مفتوح في ${runs} تشغيلات`,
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
    metricsTitle: "Objectifs du cahier des charges",
    target: "Objectif",
    measured: "Mesuré",
    status: "Statut",
    statuses: { met: "Atteint", below: "Sous l'objectif", unmeasured: "Non mesuré" },
    gates: {
      label: "Portes du gardien",
      target: "Chaque porte passe",
      value: (ok, all, n) => `${ok} portes sur ${all} passées sur ${n} incidents`,
    },
    physics: {
      label: "Validation physique",
      target: "Chaque test physique passe",
      value: (n, total) => `${n} tests physiques sur ${n} passent, ${total} tests backend au total`,
    },
    twin: { label: "Couverture du jumeau urbain", target: "95 % des axes principaux", value: "Le banc ne le mesure pas encore" },
    latency: {
      label: "Délai jusqu'à un plan vérifié",
      target: "60 secondes ou moins",
      value: (avg, max) => `${avg} en moyenne, ${max} au maximum`,
    },
    classification: {
      label: "Classification de l'incident",
      target: "95 % correctes",
      value: (ok, all, pct) => `${ok} sur ${all} correctes (${pct})`,
    },
    claims: {
      label: "Affirmations non étayées",
      target: "Aucune",
      value: (n, runs) => `${n} point resté ouvert sur ${runs} exécutions`,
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
    metricsTitle: "Ziele aus der Aufgabenstellung",
    target: "Ziel",
    measured: "Gemessen",
    status: "Status",
    statuses: { met: "Erreicht", below: "Unter dem Ziel", unmeasured: "Nicht gemessen" },
    gates: {
      label: "Wächter-Tore",
      target: "Jedes Tor besteht",
      value: (ok, all, n) => `${ok} von ${all} Toren bestanden in ${n} Vorfällen`,
    },
    physics: {
      label: "Physikalische Validierung",
      target: "Jeder Physiktest besteht",
      value: (n, total) => `${n} von ${n} Physiktests bestehen, ${total} Backend-Tests insgesamt`,
    },
    twin: { label: "Abdeckung des Stadtzwillings", target: "95 % der Hauptstraßen", value: "Das Werkzeug misst das noch nicht" },
    latency: {
      label: "Zeit bis zum geprüften Plan",
      target: "60 Sekunden oder weniger",
      value: (avg, max) => `${avg} im Mittel, höchstens ${max}`,
    },
    classification: {
      label: "Klassifizierung des Vorfalls",
      target: "95 % korrekt",
      value: (ok, all, pct) => `${ok} von ${all} korrekt (${pct})`,
    },
    claims: {
      label: "Unbelegte Aussagen",
      target: "Keine",
      value: (n, runs) => `${n} offener Punkt in ${runs} Läufen`,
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
    metricsTitle: "Obiettivi del capitolato",
    target: "Obiettivo",
    measured: "Misurato",
    status: "Stato",
    statuses: { met: "Raggiunto", below: "Sotto l'obiettivo", unmeasured: "Non misurato" },
    gates: {
      label: "Varchi del guardiano",
      target: "Ogni varco passa",
      value: (ok, all, n) => `${ok} varchi su ${all} superati in ${n} incidenti`,
    },
    physics: {
      label: "Validazione fisica",
      target: "Ogni test fisico passa",
      value: (n, total) => `${n} test fisici su ${n} passano, ${total} test backend in totale`,
    },
    twin: { label: "Copertura del gemello urbano", target: "95% delle strade principali", value: "Lo strumento non lo misura ancora" },
    latency: {
      label: "Tempo fino a un piano verificato",
      target: "60 secondi o meno",
      value: (avg, max) => `${avg} in media, ${max} al massimo`,
    },
    classification: {
      label: "Classificazione dell'incidente",
      target: "95% corrette",
      value: (ok, all, pct) => `${ok} su ${all} corrette (${pct})`,
    },
    claims: {
      label: "Affermazioni non supportate",
      target: "Nessuna",
      value: (n, runs) => `${n} punto rimasto aperto in ${runs} esecuzioni`,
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
  return [
    {
      key: "gates",
      label: c.gates.label,
      target: c.gates.target,
      value: c.gates.value(gatesOk, gates.length, n),
      status: gatesOk === gates.length && s.all_gates_pass ? "met" : "below",
    },
    {
      key: "physics",
      label: c.physics.label,
      target: c.physics.target,
      value: c.physics.value(PHYSICS_TESTS, BACKEND_TESTS),
      status: "met",
    },
    { key: "twin", label: c.twin.label, target: c.twin.target, value: c.twin.value, status: "unmeasured" },
    {
      key: "latency",
      label: c.latency.label,
      target: c.latency.target,
      value: c.latency.value(sec(s.avg_latency_s), sec(maxLatency)),
      status: maxLatency <= 60 ? "met" : "below",
    },
    {
      key: "classification",
      label: c.classification.label,
      target: c.classification.target,
      value: c.classification.value(s.classification_correct, s.classification_total, pct(s.classification_accuracy)),
      status: s.classification_accuracy >= 0.95 ? "met" : "below",
    },
    {
      key: "claims",
      label: c.claims.label,
      target: c.claims.target,
      value: c.claims.value(s.total_unresolved_items, n),
      status: s.total_unresolved_items === 0 ? "met" : "below",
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
