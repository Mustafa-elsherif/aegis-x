import { useEffect, useState } from "react";
import type { GeoZone, IncidentActionPlan, LatLon, StreetMap } from "./api";
import exerciseUrl from "./assets/exercise.json?url";
import { CONSOLE } from "./consoleCopy";
import { formatNumber, type Lang } from "./i18n";
import { LocalMap } from "./LocalMap";
import { storyWords } from "./story";
import "./story.css";

/** What backend/scripts/exercise_plate.py saved from one offline run of the engine. */
interface Exercise {
  pin: LatLon;
  zones: GeoZone[];
  closures: IncidentActionPlan["closures"];
  residents: Record<"red" | "orange" | "yellow", [number, number]>;
  closed_segments: number;
  streets: StreetMap;
}

const REPOSITORY = "https://github.com/Mustafa-elsherif/aegis-x";
const LEGS = [
  ["AEGIS-INTAKE", "AEGIS-VISION", "AEGIS-CONTEXT"],
  ["AEGIS-HAZARD", "AEGIS-EXPOSURE", "AEGIS-MED"],
  ["AEGIS-WHATIF", "AEGIS-PLAN"],
  ["AEGIS-COMMS"],
] as const;
const GATES = ["gate1", "gate2", "gate3"] as const;
const nothing = () => undefined;

export function HomeStory({ lang }: { lang: Lang }) {
  const t = storyWords(lang);
  const agents = CONSOLE[lang].agents;
  const n = (v: number) => formatNumber(v, lang);
  const [exercise, set] = useState<Exercise | null>(null);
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
  const red = exercise?.zones.find((z) => z.level === "red")?.distance_m;
  return (
    <div className="story">
      <section className="story-call">
        <figure>
          <img src="/photos/ambulance-123.jpg" alt={t("ambulance")} width="700" height="550" loading="lazy" />
          <figcaption>
            {t("photoBy")}:{" "}
            <a href="https://commons.wikimedia.org/wiki/File:Ambulance_in_Egypt_01.jpg" target="_blank" rel="noreferrer">
              Dickelbers
            </a>
            , CC BY 4.0
          </figcaption>
        </figure>
        <div>
          <h2>{t("callTitle")}</h2>
          <p>{t("callBody")}</p>
        </div>
      </section>

      <section className="story-map">
        <div className="story-map-text">
          <p className="story-tag">{t("exercise")}</p>
          <h2>{t("mapTitle")}</h2>
          <p>{t("mapBody")}</p>
          {exercise && red && (
            <dl>
              <div>
                <dt>{t("red")}</dt>
                <dd>
                  <bdi>{n(Math.round(red)) + (lang === "ar" ? " م" : " m")}</bdi> <small>{t("from")}</small>
                </dd>
              </div>
              <div>
                <dt>{t("residents")}</dt>
                <dd>
                  <bdi>{exercise.residents.yellow.map(n).join(" – ")}</bdi>
                </dd>
              </div>
              <div>
                <dt>{t("segments")}</dt>
                <dd>
                  <bdi>{n(exercise.closed_segments)}</bdi>
                </dd>
              </div>
            </dl>
          )}
          <a className="primary" href="#/analysis">
            {t("open")}
          </a>
          <small>{t("mapSource")}</small>
        </div>
        <div className="story-map-figure">
          {exercise && (
            <LocalMap
              pin={exercise.pin}
              zones={exercise.zones}
              closures={exercise.closures}
              hospitals={[]}
              routes={[]}
              wind={null}
              label={t("exercise") + ": " + t("mapTitle")}
              lang={lang}
              pickable={false}
              onPick={nothing}
              fixed={exercise.streets}
            />
          )}
        </div>
      </section>

      <section className="story-gates">
        <h2>{t("gatesTitle")}</h2>
        <p>{t("gatesBody")}</p>
        <ol>
          {LEGS.map((leg, i) => (
            <li key={leg[0]}>
              <ul>
                {leg.map((sign) => (
                  <li key={sign}>
                    <strong>{agents[sign][0]}</strong>
                    <span>{agents[sign][1]}</span>
                  </li>
                ))}
              </ul>
              {i < GATES.length && (
                <p className="barrier">
                  <span aria-hidden="true" />
                  {t(GATES[i])}
                </p>
              )}
            </li>
          ))}
        </ol>
      </section>

      <section className="story-results">
        <h2>{t("resultsTitle")}</h2>
        <p>{t("resultsBody")}</p>
        <p className="story-links">
          <a href="#/evaluation">{t("results")}</a>
          <a href={REPOSITORY} target="_blank" rel="noreferrer">
            {t("code")}
          </a>
        </p>
        <p className="story-credit">{t("credit")}</p>
      </section>
    </div>
  );
}
