import { test, expect, type Page } from "@playwright/test";

// Local offline backend only. Use isolated runtime storage for synthetic analysis.
// Run with: npx playwright test tests/screenshots.spec.ts

const LANGS = ["en", "ar"] as const;
const VIEWPORT = { width: 1440, height: 900 };

async function open(page: Page, lang: string, hash: string) {
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (!["localhost", "127.0.0.1"].includes(url.hostname)) return route.abort();
    return route.continue();
  });
  await page.addInitScript((l) => {
    if (!localStorage.getItem("aegis-x-language")) localStorage.setItem("aegis-x-language", l);
  }, lang);
  await page.setViewportSize(VIEWPORT);
  await page.goto(`/${hash}`);
  expect(new URL(page.url()).hostname).toMatch(/^(localhost|127\.0\.0\.1)$/);
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator("html")).toHaveAttribute("dir", lang === "ar" ? "rtl" : "ltr");
}

for (const lang of LANGS) {
  test.describe(`screenshots ${lang}`, () => {
    test(`landing ${lang}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await open(page, lang, "#/");
      await expect(page.locator("#begin")).toBeVisible();
      await expect(page.locator("body")).not.toContainText(/Warraq|الوراق/);
      await expect(page.locator(".ax-numbers bdi")).toHaveText(["122", "123", "180"]);
      await expect(page.locator(".city-plate")).toBeVisible();
      await page.screenshot({ path: `screenshots/landing-${lang}.png` });
      await page.locator(".story-map").scrollIntoViewIfNeeded();
      await expect(page.locator(".story-map .zone-tag").first()).toBeVisible();
      await page.locator(".story-map").screenshot({ path: `screenshots/exercise-${lang}.png` });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: `screenshots/phone-${lang}.png` });
    });

    test(`console ${lang}`, async ({ page }) => {
      await open(page, lang, "#/console");
      await expect(page.locator("#observation")).toBeVisible();
      await page.locator('[data-choice="smoke"]').click();
      await page.locator('[data-choice="seen"]').click();
      await expect(page.locator(".ax-summary")).toContainText(lang === "ar" ? "دخان" : "Smoke");
      await page.screenshot({ path: `screenshots/console-${lang}.png` });
    });

    test(`replay ${lang}`, async ({ page }) => {
      await open(page, lang, "#/console/replay/aqaba-2022");
      await expect(page.locator("#exercise")).toBeVisible();
      await expect(page.locator(".ax-history")).toHaveCount(5);
      await expect(page.locator(".console-report")).toHaveCount(0);
      await page.screenshot({ path: `screenshots/replay-${lang}.png` });
    });

    test(`agents ${lang}`, async ({ page }) => {
      test.setTimeout(240000);
      const report =
        lang === "ar"
          ? "تمرين افتراضي. حريق في ناقلة ديزل."
          : "Fictional exercise. A diesel tanker is on fire.";
      await open(page, lang, "#/console/model");
      const health = await page.request.get("/api/v1/health");
      expect((await health.json()).models.configured).toBe(false);
      await expect(page.locator(".console-agents.is-settled")).toBeVisible({ timeout: 30000 });
      await page.locator("#incident-coordinates").fill("30.050, 31.235");
      await page.locator("#console-report-text").fill(report);
      await expect(page.locator("button.console-start")).toBeEnabled({ timeout: 30000 });
      await page.locator("button.console-start").click();
      const agent = page.locator(".console-agent:not([disabled])").first();
      await expect(agent).toBeVisible({ timeout: 60000 });
      await expect(page.locator(".console-reset")).toBeVisible({ timeout: 180000 });
      await page.waitForTimeout(2500);
      await page.screenshot({ path: `screenshots/agents-${lang}.png` });
      await page.locator(".map-tabs button").nth(1).click();
      await expect(page.locator(".map-route").first()).toBeAttached();
      await expect(page.locator(".street-name").first()).toBeVisible();
      await page.mouse.move(4, 4);
      await page.waitForTimeout(400);
      await page.screenshot({ path: `screenshots/paths-${lang}.png` });
      await agent.click();
      await expect(page.locator(".console-trace")).toBeVisible();
      await page.waitForTimeout(4000);
      await page.screenshot({ path: `screenshots/trace-${lang}.png` });
    });

    for (const view of ["evaluation", "about"] as const) {
      test(`${view} ${lang}`, async ({ page }) => {
        await open(page, lang, `#/${view}`);
        await expect(page.locator("h1")).toBeVisible();
        await page.waitForTimeout(1500);
        await page.screenshot({ path: `screenshots/${view}-${lang}.png` });
      });
    }
  });
}

test("conflicting witnesses, isolated simulation and language-independent snapshot", async ({ page }) => {
  await open(page, "en", "#/");
  await page.locator("#observation").fill("Private draft");
  await page.locator("#nav-practice").click();
  await page.locator("#exercise").click();
  await expect(page.locator("#observation")).toHaveValue("");
  await expect(page.locator('a[href^="tel:"],input[type="file"]')).toHaveCount(0);
  await page.locator("[data-choice=smoke]").click();
  await page.locator("[data-step=place]").click();
  await page.locator("[data-choice=E]").click();
  await page.locator("[data-choice=closed]").click();
  await page.locator("[data-step=brief]").click();
  await page.locator("#snapshot").click();
  await page.getByRole("button", { name: "Save snapshot" }).click();
  await page.locator(".ax-top select").selectOption("ar");
  await expect(page.locator(".ax-change")).toHaveCount(0);
  await page.locator("#witness").click();
  await expect(page.locator(".ax-summary")).toHaveCount(0);
  await page.locator("dialog select").selectOption("en");
  await page.locator("dialog [data-choice=W]").click();
  await page.locator("#accept").click();
  await expect(page.locator(".ax-change").first()).toContainText("غير مؤكد");
  await page.locator("[data-step=review]").click();
  await expect(page.locator(".ax-result")).toContainText("2400 m");
  await page.locator("[data-view=scenario]").click();
  await expect(page.locator(".ax-result").nth(1)).toContainText("900 m");
  await expect(page.locator(".ax-result").nth(1).locator("h3")).toContainText("A");
  await page.locator(".ax-desk section:nth-child(2) .primary").click();
  await expect(page.locator(".ax-result")).toHaveCount(1);
  await page.locator("[data-step=brief]").click();
  await expect(page.locator(".ax-summary")).toContainText("مغلق");
  await page.locator(".ax-top button").click();
  await expect(page.locator("#observation")).toHaveValue("Private draft");
});

for (const lang of ["ar", "en", "fr", "de", "it"]) {
  test("no automatic incident and no WebGL dependency " + lang, async ({ page }) => {
    const posts: string[] = [];
    page.on("request", (r) => {
      if (r.method() === "POST") posts.push(r.url());
    });
    await page.addInitScript(() => {
      const old = HTMLCanvasElement.prototype.getContext;
      Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
        value: function (type: string) {
          return type.startsWith("webgl") ? null : Reflect.apply(old, this, [type]);
        },
      });
    });
    await open(page, lang, "#/");
    await page.setViewportSize({ width: 320, height: 568 });
    await expect(page.locator("body")).not.toContainText(/Warraq|الوراق/);
    await page.locator("#begin").click();
    await expect(page.locator("#observation")).toBeEditable();
    const label = { ar: "حريق", en: "Fire", fr: "Incendie", de: "Brand", it: "Incendio" }[lang]!;
    await page.locator('[data-choice="fire"]').click();
    await expect(page.locator(".ax-summary")).toContainText(label);
    await page.locator(".ax-check input").check();
    await expect(page.locator('a[href="tel:180"]')).toContainText(
      { ar: "الإطفاء", en: "Fire", fr: "Pompiers", de: "Feuerwehr", it: "Vigili del fuoco" }[lang]!,
    );
    expect(
      await page.locator('a[href^="tel:"]').evaluateAll((a) => a.map((x) => x.getAttribute("href"))),
    ).toEqual(["tel:122", "tel:123", "tel:180"]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    await page.goto("/#/console/replay/warraq-2026");
    await expect(page.locator("#exercise")).toBeVisible();
    await page.goto("/#/console/model");
    await expect(page.locator(".map-fallback")).toBeAttached();
    await expect(page.locator("#console-report-text")).toBeEditable();
    expect(posts).toEqual([]);
  });
}

test("private revision review excludes content, highlights only dependent changes", async ({ page }) => {
  await open(page, "en", "#/console");
  await page.locator("#observation").fill("Fictional dark smoke near the bridge.");
  await page.locator('[data-choice="seen"]').click();
  await page.locator('[data-step="place"]').click();
  await page.locator("#landmark").fill("Fictional building");
  await page.locator('[data-choice="E"]').click();
  await page.locator('[data-step="review"]').click();
  const request = page.waitForRequest((r) => r.url().endsWith("/api/v1/review"));
  await page.locator("[data-check]").click();
  expect((await request).postData()).not.toMatch(/Fictional|building|smoke|lat|lon/);
  await expect(page.locator(".ax-basis").first()).toBeVisible();
  await page.locator('[data-step="place"]').click();
  await page.locator("#landmark").fill("Second landmark");
  await page.locator('[data-step="review"]').click();
  await expect(page.locator(".ax-warn").first()).toContainText("Earlier check");
  const comparison = page.waitForResponse((r) => r.url().endsWith("/api/v1/review"));
  await page.locator("[data-check]").click();
  const result = await (await comparison).json();
  expect(result.outputs[1].changed).toEqual(["place"]);
  await page.locator(".ax-basis button").nth(1).click();
  await expect(page.locator(".ax-proof").first()).toContainText("Second landmark");
  await page.screenshot({ path: "screenshots/revision-en.png" });
  await page.route("**/api/v1/review", (route) => route.abort());
  await page.locator("[data-check]").click();
  await expect(page.locator('[role="alert"]').first()).toBeVisible();
  await expect(page.locator(".ax-proof").first()).toContainText("Second landmark");
});
test("manual correction, denied camera and GPS preserve remote observations", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
      value: () => Promise.reject(new DOMException("Denied", "NotAllowedError")),
    });
    Object.defineProperty(navigator.geolocation, "getCurrentPosition", {
      value: (_: unknown, err: () => void) => err(),
    });
  });
  await open(page, "en", "#/console");
  await page
    .locator("#observation")
    .fill("في دخان عند الكوبري، أنا بعيد عن المكان. لا، عند المدخل التاني. مش عارف فيه مصابين ولا لأ");
  await page.getByRole("button", { name: "Photo +" }).click();
  await page.getByRole("button", { name: "Rear camera" }).click();
  await expect(page.locator("dialog [role=alert]")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Voice +" }).click();
  await page.locator("dialog textarea").fill("قصدي تحت الكوبري، مش فوقه");
  await page.getByRole("button", { name: "Apply correction" }).click();
  await expect(page.locator(".ax-summary")).toContainText("Under the bridge");
  await expect(page.locator(".ax-summary")).toContainText("away from");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.locator(".ax-summary")).not.toContainText("Under the bridge");
  await page.locator('[data-step="place"]').click();
  await page.getByRole("button", { name: "Nearby records" }).click();
  await expect(page.getByRole("button", { name: /Use my location/ })).toHaveCount(0);
});

test("city exploration cannot replace the analysis location or load external tiles", async ({ page }) => {
  const tiles: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("openfreemap.org")) tiles.push(r.url());
  });
  await open(page, "en", "#/console/model");
  const incident = page.locator("#incident-coordinates");
  await incident.fill("30,31,32");
  await expect(incident).toHaveAttribute("aria-invalid", "true");
  await incident.fill("٣٠٫٠٥، ٣١٫٢٣٥");
  await expect(incident).toHaveAttribute("aria-invalid", "false");
  await expect(page.locator(".map-intro")).toContainText("30.05000, 31.23500");
  await page.locator('a[href="#/console/city"]').click();
  const city = page.locator("#city-coordinates");
  await expect(city).toHaveValue("");
  await city.fill("0, 0");
  const response = page.waitForResponse((r) => r.url().endsWith("/api/v1/city"));
  await city.press("Enter");
  expect((await response).status()).toBe(200);
  await expect(page.locator(".map-intro")).toContainText("0.00000, 0.00000");
  await page.goto("/#/console/model");
  await expect(incident).toHaveValue("٣٠٫٠٥، ٣١٫٢٣٥");
  await expect(page.locator(".map-intro")).toContainText("30.05000, 31.23500");
  expect(tiles).toEqual([]);
});

test("revision restore keeps monotonic versions and clear removes private history", async ({ page }) => {
  await open(page, "en", "#/console");
  await page.locator("#observation").fill("Fictional first account");
  await page.locator("[data-choice=smoke]").click();
  await page.locator("#observation").fill("Fictional correction");
  await page.locator("#revisions").click();
  await page.locator(".log details[open] button").click();
  await expect(page.locator(".ax-summary")).toContainText("R4");
  await expect(page.locator("#observation")).toHaveValue("Fictional first account");
  await page.locator(".ax-clear").click();
  await expect(page.locator("#revisions")).toHaveCount(0);
  await expect(page.locator("#observation")).toHaveValue("");
  expect(await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]))).not.toContain(
    "Fictional",
  );
});

test("a malformed capabilities response fails closed and can be refreshed", async ({ page }) => {
  await open(page, "en", "#/");
  await page.route("**/api/v1/capabilities", (route) => route.fulfill({ json: { dispatch: true } }), {
    times: 1,
  });
  await page.locator("#system").click();
  await expect(page.locator("dialog [role=status]")).not.toContainText("Loading");
  await expect(page.locator(".capacity")).toHaveCount(0);
  await page.getByRole("button", { name: "Refresh" }).click();
  await expect(page.locator("dialog .capacity").first()).toContainText("Agency dispatchOff");
  await page.keyboard.press("Escape");
  await expect(page.locator("#system")).toBeFocused();
});

test("saved decisions survive reload and revisiting an older plan makes no write", async ({ page }) => {
  test.setTimeout(180000);
  await open(page, "en", "#/console/model");
  const health = await (await page.request.get("/api/v1/health")).json();
  expect(health.models.configured).toBe(false);
  await page.locator("#incident-coordinates").fill("30.050, 31.235");
  await page.locator("#console-report-text").fill("Fictional exercise. A diesel tanker is on fire.");
  await page.locator("button.console-start").click();
  await page.locator(".console-reset").waitFor({ timeout: 120000 });
  await page.goto("/#/console/what-if");
  const writes: string[] = [];
  page.on("request", (r) => {
    if (r.method() === "POST") writes.push(r.url());
  });
  for (const i of [0, 1]) {
    await page.locator(".whatif-card > .whatif-launch").nth(i).click();
    await page.locator(".whatif-result .whatif-launch").click();
    await expect(page.locator(".decisions summary")).toContainText("R" + (i + 1));
  }
  await page.reload();
  await page.locator(".decisions summary").click();
  await expect(page.locator(".decisions li")).toHaveCount(2);
  await page.locator(".decisions li button").last().click();
  await expect(page.locator(".whatif-result .whatif-launch")).toBeEnabled();
  expect(writes).toHaveLength(2);
});

test("a cached help page survives loss of the server without caching a draft", async ({ page, context }) => {
  await open(page, "en", "#/");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.reload();
  await page.locator("#observation").fill("Fictional private note");
  const cached = await page.evaluate(async () =>
    Promise.all(
      (await caches.keys()).map(async (k) =>
        (await (await caches.open(k)).keys()).map((x) => new URL(x.url).pathname),
      ),
    ),
  );
  expect(cached.flat()).toEqual(["/help.html"]);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator("body")).toContainText("122");
  await expect(page.locator("body")).not.toContainText("Fictional private note");
});

test("methodology links, locale persistence and broken links return to a private brief", async ({ page }) => {
  await open(page, "fr", "#/about");
  await expect(page.locator("#about-release")).toContainText(
    (await (await page.request.get("/api/v1/health")).json()).version,
  );
  await expect(page.locator(".about-routes a")).toHaveCount(3);
  await page.locator(".ax-lang").selectOption("ar");
  await page.locator(".about-routes a").first().click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await page.goto("/removed-route");
  await expect(page.locator(".not-found")).toBeVisible();
  await page.locator("#nav-home").click();
  await expect(page.locator("#begin")).toBeVisible();
});

test("a navigation at first render reaches analysis after reload", async ({ page }) => {
  await open(page, "ar", "#/");
  await page.addInitScript(() => {
    const observer = new MutationObserver(() => {
      if (!document.querySelector("#begin")) return;
      observer.disconnect();
      location.hash = "#/analysis";
    });
    observer.observe(document, { subtree: true, childList: true });
  });
  await page.reload();
  await expect(page).toHaveURL(/#\/analysis$/);
  await expect(page.locator(".capacity").first()).toBeVisible();
});
