import { createContext, useContext, useEffect, useState } from "react";
import type { Health, useRun } from "./api";
import type { Copy } from "./copy";
import type { Lang, Strings } from "./i18n";

export type Route =
  | "home"
  | "console"
  | "whatIf"
  | "replay"
  | "alerts"
  | "city"
  | "evaluation"
  | "how"
  | "about";

export const ROUTES: { route: Route; path: string }[] = [
  { route: "home", path: "/" },
  { route: "console", path: "/console" },
  { route: "whatIf", path: "/what-if" },
  { route: "replay", path: "/replay" },
  { route: "alerts", path: "/alerts" },
  { route: "city", path: "/city" },
  { route: "evaluation", path: "/evaluation" },
  { route: "how", path: "/how" },
  { route: "about", path: "/about" },
];

export const href = (route: Route): string =>
  `#${ROUTES.find((r) => r.route === route)?.path ?? "/"}`;

function parse(): Route | null {
  const path = window.location.hash.replace(/^#/, "").split("?")[0] || "/";
  return ROUTES.find((r) => r.path === path)?.route ?? null;
}

/** Hash router: returns the current route, or null for an unknown path. */
export function useRoute(): Route | null {
  const [route, setRoute] = useState<Route | null>(parse);
  useEffect(() => {
    const on = () => {
      setRoute(parse());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return route;
}

/** Reads one query parameter from the hash, e.g. #/replay?id=warraq-2026. */
export function hashParam(name: string): string | null {
  const q = window.location.hash.split("?")[1];
  return q ? new URLSearchParams(q).get(name) : null;
}

export function go(route: Route): void {
  window.location.hash = href(route).slice(1);
}

export interface Shell {
  lang: Lang;
  t: Copy;
  s: Strings;
  runId: string | null;
  setRunId: (id: string | null) => void;
  health: Health | null;
  online: boolean;
  run: ReturnType<typeof useRun>;
}

export const ShellContext = createContext<Shell | null>(null);

export function useShell(): Shell {
  const shell = useContext(ShellContext);
  if (!shell) throw new Error("useShell outside the app shell");
  return shell;
}

/** Picks the Arabic or English text of a bilingual value; other languages read English. */
export const pick = (text: { en: string; ar: string }, lang: Lang): string =>
  lang === "ar" ? text.ar : text.en;
