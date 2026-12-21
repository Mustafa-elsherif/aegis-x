import { useEffect, useState, type ReactNode } from "react";
import { LogoMark } from "./Logo";
import { areaName, languages, words, type Translate } from "./words";
import type { Lang } from "./i18n";
import { getCoverage, type Coverage } from "./availability";

const paths = {
  home: "M3 10 12 3l9 7v11H3z M9 21v-8h6v8",
  practice: "M5 3v18l15-9z",
  review: "m2 7 10-5 10 5-10 5z M2 12l10 5 10-5 M2 17l10 5 10-5",
  location: "M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0 M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  event: "M5 2h10l5 5v15H5z M14 2v6h6 M9 12h7 M9 16h5",
  brief: "M6 5H3v17h18V5h-3 M8 2h8v6H8z M7 14l3 3 6-6",
  call: "M4 3h4l2 5-3 2q2 5 7 7l2-3 5 2v4q0 2-3 2Q3 19 2 6q0-3 2-3",
  next: "M4 12h16m-7-7 7 7-7 7",
  lock: "M5 10h14v11H5z M8 10V7a4 4 0 1 1 8 0v3 M12 15v2",
  globe: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20",
  smoke: "M3 20q-1-5 6-6t4-6M10 21q-1-3 5-5t3-9M2 12q6 0 5-4T10 2",
  fire: "M13 2q0 6-6 10l-1-4C-3 25 26 27 19 10q-1-4-6-8M12 14q-5 7 0 8 5-1 0-8",
  injury: "M8 3h8v5h5v8h-5v5H8v-5H3V8h5z",
  other: "M4 12h.5 M12 12h.5 M20 12h.5",
  "?": "M8 8a4 4 0 1 1 6 3q-2 1-2 4 M12 19v.3",
  voice: "M9 5a3 3 0 1 1 6 0v7a3 3 0 1 1-6 0z M5 10v2a7 7 0 0 0 14 0v-2M12 19v3",
  photo: "M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
  status: "M2 12h5l3-8 4 16 3-8h5",
  time: "M3 12a9 9 0 1 0 2-6L2 9m0-5v5h5M12 7v5l4 3",
  choices: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
};
export function Mark({ icon }: { icon: keyof typeof paths }) {
  return (
    <svg
      aria-hidden="true"
      className={"symbol sym-" + icon}
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={icon === "other" ? 3 : 1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[icon]} />
    </svg>
  );
}
type HeaderProps = {
  lang: Lang;
  setLang: (l: Lang) => void;
  page: string;
  leave?: () => void;
  children?: ReactNode;
};
export function Masthead({ lang, setLang, page, leave, children }: HeaderProps) {
  const t = words(lang);
  return (
    <header className={"ax-top" + (leave ? " rehearsal" : "")}>
      <a className="ax-brand" href={leave ? "#/exercise" : page === "not-found" ? "/#/" : "#/"} dir="ltr">
        <LogoMark size={34} />
        <span>
          AEGIS <b>X</b>
        </span>
      </a>
      {leave ? (
        <>
          <span className="ax-badge">{t("safe")}</span>
          <button onClick={leave}>{t("exit")}</button>
        </>
      ) : (
        (children ?? (
          <nav aria-label={t("routes")}>
            {(["home", "practice", "review"] as const).map((id, i) => (
              <a
                key={id}
                id={"nav-" + id}
                aria-current={page === ["home", "demo", "analysis"][i] ? "page" : undefined}
                href={(page === "not-found" ? "/" : "") + ["#/", "#/demo", "#/analysis"][i]}
              >
                <Mark icon={id} />
                {t(id)}
              </a>
            ))}
          </nav>
        ))
      )}
      <label className="ax-locale">
        <Mark icon="globe" />
        <select
          className="ax-lang"
          aria-label={t("language")}
          value={lang}
          onChange={(e) => setLang(e.target.value as Lang)}
        >
          {Object.entries(languages).map(([id, name]) => (
            <option key={id} lang={id} dir="auto" value={id}>
              {name}
            </option>
          ))}
        </select>
      </label>
    </header>
  );
}
export function Availability({ t }: { t: Translate }) {
  const [value, set] = useState<Coverage>(),
    [fail, error] = useState(false),
    [tick, retry] = useState(0);
  useEffect(() => {
    const a = new AbortController();
    getCoverage(a.signal)
      .then((x) => {
        if (!a.signal.aborted) set(x);
      })
      .catch(() => {
        if (!a.signal.aborted) error(true);
      });
    return () => a.abort();
  }, [tick]);
  return (
    <div className="ax-stack">
      <p>{t("localBrief")}</p>
      {value ? (
        <>
          <dl className="capacity">
            {(
              [
                ["provider", value.provider_configured],
                ["detector", value.vision_installed],
                ["dispatch", value.dispatch],
              ] as const
            ).map(([key, enabled]) => (
              <div key={key}>
                <dt>{t(key)}</dt>
                <dd>{t(enabled ? "configured" : "disabled")}</dd>
              </div>
            ))}
          </dl>
          <h3>{t("coverage")}</h3>
          <small>{t("coverageNote")}</small>
          {(value.partial || value.loading) && (
            <p role="status">{t(value.loading ? "loadingNow" : "partial")}</p>
          )}
          {value.snapshots.map((x) => (
            <details key={x.id}>
              <summary>
                <bdi>{areaName(x.id, t)}</bdi> · <bdi>{x.built.slice(0, 10)}</bdi>
              </summary>
              <dl className="capacity">
                {(
                  [
                    ["hospital", "hospital"],
                    ["ambulance_station", "ambulance"],
                    ["fire_station", "fireService"],
                    ["police", "police"],
                  ] as const
                ).map(([id, k]) => (
                  <div key={id}>
                    <dt>{t(k)}</dt>
                    <dd>{x.counts[id]}</dd>
                  </div>
                ))}
              </dl>
            </details>
          ))}
        </>
      ) : (
        <p role="status">{t(fail ? "unavailable" : "loadingNow")}</p>
      )}
      <button
        onClick={() => {
          set(undefined);
          error(false);
          retry((v) => v + 1);
        }}
      >
        {t("refresh")}
      </button>
    </div>
  );
}
export function BridgeDrawing() {
  return (
    <svg
      viewBox="0 0 540 200"
      fill="none"
      className="bridge-drawing"
      stroke="currentColor"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {Array.from({ length: 14 }, (_, i) => (
        <path
          key={i}
          opacity={0.28 - i * 0.012}
          d={"M0 " + (159 + i * 3) + " q110 -16 201 0 t170 -1 t177 -2"}
        />
      ))}
      {[12, 0].map((k) => (
        <g key={k} transform={"translate(" + k + " " + -k * 0.5 + ")"} opacity={k ? 0.45 : 1}>
          <path d="M0 114Q90 115 152 24Q265 151 378 24Q435 112 540 114M0 119H540V126H0" strokeWidth="2" />
          {[152, 378].map((x) => (
            <g key={x}>
              <path
                d={"M" + (x - 3) + " 160V19h6v141M" + (x - 13) + " 165v-5h26v5"}
                fill="var(--surface-1)"
              />
            </g>
          ))}
          {Array.from({ length: 41 }, (_, i) => {
            const x = 5 + 13 * i,
              y =
                x < 152
                  ? 114 - 90 * (x / 152) ** 2
                  : x > 378
                    ? 114 - 90 * ((540 - x) / 162) ** 2
                    : 87 - 63 * ((x - 265) / 113) ** 2;
            return <path key={i} d={"M" + x + " " + y + "V119"} opacity=".6" />;
          })}
        </g>
      ))}
    </svg>
  );
}
