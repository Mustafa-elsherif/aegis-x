import { useEffect, useRef, useState, type ReactNode } from "react";
import type { GeoZone, IncidentActionPlan, LatLon, StreetMap } from "./api";
import exerciseUrl from "./assets/exercise.json?url";
import { CONSOLE } from "./consoleCopy";
import { formatNumber, type Lang } from "./i18n";
import { LocalMap } from "./LocalMap";
import { storyWords, type StoryKey } from "./story";
import { Mark } from "./Surface";
import { words } from "./words";
import "./home.css";

/** What backend/scripts/exercise_plate.py saved from one offline run of the engine. */
interface Exercise {
  pin: LatLon;
  zones: GeoZone[];
  closures: IncidentActionPlan["closures"];
  residents: Record<"red" | "orange" | "yellow", [number, number]>;
  closed_segments: number;
  casualties: number;
  hospitals: { name: string; name_en: string; patients: number; minutes: number }[];
  plans: { rank: number; intervention: string; minutes_to_definitive_care: number }[];
  gates: string[];
  agents: { name: string; ms: number }[];
  streets: StreetMap;
}

const REPOSITORY = "https://github.com/Mustafa-elsherif/aegis-x";
const ZONE_COLOUR = { red: "#e0484a", orange: "#f58220", yellow: "#e8c23a" };
/** The order the graph runs in, and the call sign each node reports under. */
const SIGNS = {
  intake: "AEGIS-INTAKE",
  vision: "AEGIS-VISION",
  context: "AEGIS-CONTEXT",
  hazard: "AEGIS-HAZARD",
  exposure: "AEGIS-EXPOSURE",
  medical: "AEGIS-MED",
  counterfactual: "AEGIS-WHATIF",
  planner: "AEGIS-PLAN",
  communications: "AEGIS-COMMS",
} as const;
const GATE_WORD = { gate1: "gate1", gate2: "gate2", gate3: "gate3" } as const;
const nothing = () => undefined;

/** Raises a section the first time it comes into view. */
function Enter({ children, as: Tag = "section", ...rest }: { children: ReactNode; as?: "section" | "div"; className?: string }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node || !("IntersectionObserver" in window)) return;
    node.dataset.enter = "";
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          node.dataset.enter = "in";
          watch.disconnect();
        }
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    watch.observe(node);
    return () => watch.disconnect();
  }, []);
  return (
    <Tag ref={ref as never} {...rest}>
      {children}
    </Tag>
  );
}

export function HomeStory({ lang }: { lang: Lang }) {
  const t = storyWords(lang);
  const w = words(lang);
  const agents = CONSOLE[lang].agents;
  const n = (v: number) => formatNumber(v, lang);
  const [run, set] = useState<Exercise | null>(null);
  useEffect(() => {
    let on = true;
    fetch(exerciseUrl)
      .then((r) => (r.ok ? (r.json() as Promise<Exercise>) : Promise.reject(new Error("exercise"))))
      .then((x) => on && set(x))
      .catch(() => undefined);
    return () => {
      on = false;
    };
  }, []);
  const red = run?.zones.find((z) => z.level === "red")?.distance_m;
  const care = run?.plans[0]?.minutes_to_definitive_care;
  const slowest = Math.max(1, ...(run?.agents ?? []).map((a) => a.ms));
  const whole = (run?.agents ?? []).reduce((sum, a) => sum + a.ms, 0);

  return (
    <div className="story">
      <Enter className="story-call">
        <div className="in">
          <figure>
            <img
              src="/photos/ambulance-123.jpg"
              alt={t("ambulance")}
              width="700"
              height="550"
              loading="lazy"
            />
            <figcaption>
              {t("photoBy")}:{" "}
              <a
                href="https://commons.wikimedia.org/wiki/File:Ambulance_in_Egypt_01.jpg"
                target="_blank"
                rel="noreferrer"
              >
                Dickelbers
              </a>
              , CC BY 4.0
            </figcaption>
          </figure>
          <div>
            <h2>{t("callTitle")}</h2>
            <p>{t("callBody")}</p>
          </div>
        </div>
      </Enter>

      <Enter className="incident">
        <div className="in">
          <div className="incident-words">
            <p className="tag">{t("exercise")}</p>
            <h2>{t("mapTitle")}</h2>
            <p>{t("mapBody")}</p>
            {run && red && (
              <>
                <div className="figures">
                  <Figure label={t("red")} note={t("fromTanker")}>
                    <bdi>{n(Math.round(red))}</bdi> <span>{t("metres")}</span>
                  </Figure>
                  <Figure label={t("residents")}>
                    <bdi>{run.residents.yellow.map(n).join("–")}</bdi>
                  </Figure>
                  <Figure label={t("segments")}>
                    <bdi>{n(run.closed_segments)}</bdi>
                  </Figure>
                  <Figure
                    label={t("patients")}
                    note={t("hospitalsWord").replace("{n}", n(run.hospitals.length))}
                  >
                    <bdi>{n(run.casualties)}</bdi>
                  </Figure>
                  {care ? (
                    <Figure label={t("care")}>
                      <bdi>{formatNumber(care, lang, 1)}</bdi> <span>{t("minutes")}</span>
                    </Figure>
                  ) : null}
                </div>
                <ul className="zone-key">
                  {(["red", "orange", "yellow"] as const).map((level) => (
                    <li key={level}>
                      <i style={{ background: ZONE_COLOUR[level] }} />
                      {t(`key${level[0].toUpperCase()}${level.slice(1)}` as StoryKey)}
                    </li>
                  ))}
                </ul>
                <p className="hero-actions">
                  <a className="btn btn-flare" href="#/analysis">
                    {t("open")} <Mark icon="next" />
                  </a>
                </p>
                <p className="note">{t("mapSource")}</p>
              </>
            )}
          </div>
          <figure className="incident-map">
            {run && (
              <LocalMap
                pin={run.pin}
                zones={run.zones}
                closures={run.closures}
                hospitals={[]}
                routes={[]}
                wind={null}
                label={t("exercise") + ": " + t("mapTitle")}
                lang={lang}
                pickable={false}
                onPick={nothing}
                fixed={run.streets}
              />
            )}
          </figure>
        </div>
      </Enter>

      <Enter className="gates">
        <div className="in">
          <div>
            <h2>{t("gatesTitle")}</h2>
            <p>{t("gatesBody")}</p>
            <dl className="figures">
              <Figure label={t("total")}>
                <bdi>{n(Math.round(whole))}</bdi> <span>ms</span>
              </Figure>
            </dl>
          </div>
          <div>
            <p className="note" id="run-label">
              {t("runLabel")}
            </p>
            <ol className="run" aria-labelledby="run-label">
              {(run?.agents ?? []).map((node, i) => {
                const gate = GATE_WORD[node.name as keyof typeof GATE_WORD];
                const sign = SIGNS[node.name as keyof typeof SIGNS];
                return (
                  <li className={"run-row" + (gate ? " is-gate" : "")} key={node.name}>
                    <span className="no">{String(i + 1).padStart(2, "0")}</span>
                    <b>{gate ? agents["AEGIS-GUARDIAN"][0] : (sign && agents[sign][0]) || node.name}</b>
                    {gate ? (
                      <span className="pass">{t(gate)}</span>
                    ) : (
                      <span className="bar" style={{ width: `${Math.max(4, (node.ms / slowest) * 100)}%` }} />
                    )}
                    <span className="ms">
                      <bdi>{n(node.ms)} ms</bdi>
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </Enter>

      <Enter className="proof">
        <div className="in">
          {([1, 2, 3] as const).map((k) => (
            <article key={k}>
              <h3>{t(`proof${k}Title` as StoryKey)}</h3>
              <p>{t(`proof${k}` as StoryKey)}</p>
            </article>
          ))}
        </div>
      </Enter>

      <Enter className="limits">
        <div className="in">
          <h2>{t("limitsTitle")}</h2>
          <ul>
            {([1, 2, 3, 4] as const).map((k) => (
              <li key={k}>{t(`limit${k}` as StoryKey)}</li>
            ))}
          </ul>
        </div>
      </Enter>

      <Enter className="ending">
        <div className="in">
          <h2>{t("endTitle")}</h2>
          <p className="lede" style={{ marginInline: "auto" }}>
            {t("endBody")}
          </p>
          <p className="hero-actions">
            <a className="btn btn-flare" href="#/demo">
              <Mark icon="practice" />
              {w("practice")}
            </a>
            <a className="btn" href="#/evaluation">
              {t("results")}
            </a>
            <a className="btn" href={REPOSITORY} target="_blank" rel="noreferrer">
              {t("code")}
            </a>
          </p>
          <p className="note story-credit">{t("credit")}</p>
        </div>
      </Enter>
    </div>
  );
}

function Figure({ label, note, children }: { label: string; note?: string; children: ReactNode }) {
  return (
    <div className="readout">
      <dt>{label}</dt>
      <dd>{children}</dd>
      {note && <dd className="note">{note}</dd>}
    </div>
  );
}
