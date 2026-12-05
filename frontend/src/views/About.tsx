import { pick, useShell } from "../shell";
import { PageHead } from "../ui";

export const TEAM = [
  "Mustafa Nabil Abdelraheem",
  "Mahmoud Hesham",
  "Hazem Hisham Ibrahim",
  "Malak Tamer",
  "Yassin Osama",
];

export const SUPERVISOR = { en: "Dr. Nehal Anees", ar: "د. نهال أنيس" };
const SUPERVISOR_ROLE = {
  en: "Head of the Data Science and AI Program",
  ar: "رئيسة برنامج علوم البيانات والذكاء الاصطناعي",
};
const INSTITUTION = {
  en: "Elsewedy University of Technology (SUT), Polytechnic of Egypt",
  ar: "جامعة السويدي للتكنولوجيا، بوليتكنك مصر",
};

const LICENCES = [
  { name: "OpenStreetMap data", licence: "ODbL 1.0", url: "https://www.openstreetmap.org/copyright" },
  { name: "OpenFreeMap tiles", licence: "OpenMapTiles / ODbL", url: "https://openfreemap.org" },
  { name: "WorldPop population grid", licence: "CC BY 4.0", url: "https://www.worldpop.org" },
  { name: "Open-Meteo weather", licence: "CC BY 4.0", url: "https://open-meteo.com" },
  { name: "MapLibre GL JS", licence: "BSD-3-Clause", url: "https://maplibre.org" },
  { name: "Readex Pro", licence: "SIL OFL 1.1", url: "/licences/OFL-ReadexPro.txt" },
  { name: "IBM Plex Mono", licence: "SIL OFL 1.1", url: "/licences/OFL-IBMPlexMono.txt" },
];

export function About() {
  const { t, lang } = useShell();
  return (
    <div className="page">
      <PageHead title={t.nav.about} intro={t.aboutIntro} />
      <section className="panel">
        <h2>{t.team}</h2>
        <ul className="plain">
          {TEAM.map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
      </section>
      <section className="panel">
        <h2>{t.supervisor}</h2>
        <p>{pick(SUPERVISOR, lang)}</p>
        <p className="muted">{pick(SUPERVISOR_ROLE, lang)}</p>
      </section>
      <section className="panel">
        <h2>{t.institution}</h2>
        <p>{pick(INSTITUTION, lang)}</p>
      </section>
      <section className="panel">
        <h2>{t.licences}</h2>
        <ul className="plain">
          {LICENCES.map((l) => (
            <li key={l.name}>
              <a className="link" href={l.url} target="_blank" rel="noreferrer">
                {l.name}
              </a>{" "}
              <span className="muted">{l.licence}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
