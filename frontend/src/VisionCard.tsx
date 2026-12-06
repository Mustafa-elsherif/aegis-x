import { useEffect, useState } from "react";
import { type VisionCard as Card, getVisionModel } from "./api";
import { type Lang, formatNumber } from "./i18n";

type Copy = {
  title: string;
  intro: string;
  loading: string;
  unavailable: string;
  dataset: string;
  images: (train: string, val: string) => string;
  training: (epochs: string, size: string) => string;
  trained: string;
  validated: string;
  overall: string;
  head: [string, string, string, string, string];
  classes: Record<string, string>;
};

const COPY: Record<Lang, Copy> = {
  ar: {
    title: "نموذج الرؤية: كشف الحريق والدخان",
    intro: "يفحص وكيل AEGIS-VISION الصور المرفقة بالبلاغات. الأرقام أدناه مقاسة على مجموعة الاختبار في D-Fire، ولم يرها النموذج أثناء التدريب.",
    loading: "جارٍ تحميل بطاقة النموذج…",
    unavailable: "نموذج الرؤية غير مثبت على هذا الخادم، لذا يمتنع وكيل الرؤية عن الحكم على الصور.",
    dataset: "مجموعة البيانات",
    images: (train, val) => `${train} صورة تدريب، ${val} صورة اختبار`,
    training: (epochs, size) => `${epochs} دورة تدريب، دقة إدخال ${size} بكسل`,
    trained: "تاريخ التدريب",
    validated: "بيانات القياس",
    overall: "الكل",
    head: ["الفئة", "الدقة", "الاستدعاء", "mAP50", "mAP50-95"],
    classes: { smoke: "دخان", fire: "حريق" },
  },
  en: {
    title: "Vision model: fire and smoke detection",
    intro: "AEGIS-VISION checks the photos attached to reports. The numbers below were measured on the D-Fire test split, which the model never saw in training.",
    loading: "Loading the model card…",
    unavailable: "The vision model is not installed on this server, so the vision agent abstains on photos.",
    dataset: "Dataset",
    images: (train, val) => `${train} training images, ${val} test images`,
    training: (epochs, size) => `${epochs} epochs at ${size} px input`,
    trained: "Trained",
    validated: "Measured on",
    overall: "All",
    head: ["Class", "Precision", "Recall", "mAP50", "mAP50-95"],
    classes: { smoke: "Smoke", fire: "Fire" },
  },
  fr: {
    title: "Modèle de vision : détection du feu et de la fumée",
    intro: "AEGIS-VISION examine les photos jointes aux signalements. Les chiffres ci-dessous ont été mesurés sur la partie test de D-Fire, que le modèle n'a jamais vue à l'entraînement.",
    loading: "Chargement de la fiche du modèle…",
    unavailable: "Le modèle de vision n'est pas installé sur ce serveur ; l'agent de vision s'abstient donc sur les photos.",
    dataset: "Jeu de données",
    images: (train, val) => `${train} images d'entraînement, ${val} images de test`,
    training: (epochs, size) => `${epochs} époques, entrée de ${size} px`,
    trained: "Entraîné le",
    validated: "Mesuré sur",
    overall: "Tout",
    head: ["Classe", "Précision", "Rappel", "mAP50", "mAP50-95"],
    classes: { smoke: "Fumée", fire: "Feu" },
  },
  de: {
    title: "Bildmodell: Erkennung von Feuer und Rauch",
    intro: "AEGIS-VISION prüft die Fotos, die Meldungen beiliegen. Die Zahlen unten wurden auf dem Testteil von D-Fire gemessen, den das Modell im Training nie gesehen hat.",
    loading: "Modellkarte wird geladen…",
    unavailable: "Das Bildmodell ist auf diesem Server nicht installiert, daher enthält sich der Bildagent bei Fotos.",
    dataset: "Datensatz",
    images: (train, val) => `${train} Trainingsbilder, ${val} Testbilder`,
    training: (epochs, size) => `${epochs} Epochen, ${size} px Eingabe`,
    trained: "Trainiert am",
    validated: "Gemessen auf",
    overall: "Alle",
    head: ["Klasse", "Präzision", "Recall", "mAP50", "mAP50-95"],
    classes: { smoke: "Rauch", fire: "Feuer" },
  },
  it: {
    title: "Modello di visione: rilevamento di fuoco e fumo",
    intro: "AEGIS-VISION esamina le foto allegate alle segnalazioni. I numeri qui sotto sono misurati sulla parte di test di D-Fire, che il modello non ha mai visto in addestramento.",
    loading: "Caricamento della scheda del modello…",
    unavailable: "Il modello di visione non è installato su questo server, quindi l'agente di visione si astiene sulle foto.",
    dataset: "Dataset",
    images: (train, val) => `${train} immagini di addestramento, ${val} immagini di test`,
    training: (epochs, size) => `${epochs} epoche, ingresso di ${size} px`,
    trained: "Addestrato il",
    validated: "Misurato su",
    overall: "Tutte",
    head: ["Classe", "Precisione", "Richiamo", "mAP50", "mAP50-95"],
    classes: { smoke: "Fumo", fire: "Fuoco" },
  },
};

type Metrics = { precision: number; recall: number; map50: number; map50_95: number };

export function VisionModelCard({ lang }: { lang: Lang }) {
  const c = COPY[lang];
  const [state, setState] = useState<{ card: Card | null; available: boolean } | null>(null);

  useEffect(() => {
    let live = true;
    getVisionModel()
      .then((r) => live && setState({ card: r.card, available: r.available }))
      .catch(() => live && setState({ card: null, available: false }));
    return () => {
      live = false;
    };
  }, []);

  const pct = (v: number) => `${formatNumber(v * 100, lang, 1)}%`;
  const row = (name: string, m: Metrics) => (
    <tr key={name}>
      <th scope="row">{name}</th>
      <td className="num">{pct(m.precision)}</td>
      <td className="num">{pct(m.recall)}</td>
      <td className="num">{pct(m.map50)}</td>
      <td className="num">{pct(m.map50_95)}</td>
    </tr>
  );

  const card = state?.card;
  return (
    <section className="about-section" aria-labelledby="about-vision">
      <h2 id="about-vision">{c.title}</h2>
      <p className="about-note">{c.intro}</p>
      {state === null && <p className="about-note">{c.loading}</p>}
      {state !== null && (!state.available || !card) && <p className="about-note">{c.unavailable}</p>}
      {state?.available && card && (
        <>
          <dl className="about-list">
            <div>
              <dt>{c.dataset}</dt>
              <dd>
                {card.dataset}. {c.images(formatNumber(card.images.train, lang), formatNumber(card.images.val, lang))}
              </dd>
            </div>
            <div>
              <dt>{card.architecture}</dt>
              <dd>{c.training(formatNumber(card.epochs, lang), formatNumber(card.imgsz, lang))}</dd>
            </div>
            <div>
              <dt>{c.validated}</dt>
              <dd>{card.validated_on}</dd>
            </div>
            <div>
              <dt>{c.trained}</dt>
              <dd>{new Date(card.trained_at).toLocaleDateString(lang === "ar" ? "ar-EG" : lang)}</dd>
            </div>
          </dl>
          <div className="about-table-wrap">
            <table className="about-table">
              <thead>
                <tr>
                  {c.head.map((h) => (
                    <th key={h} scope="col">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {row(c.overall, card)}
                {Object.entries(card.per_class).map(([name, m]) => row(c.classes[name] ?? name, m))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
