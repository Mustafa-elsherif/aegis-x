import { test, expect, type Page } from "@playwright/test";

// Captures the README screenshots from the running app (Vite on :5173, backend on :8000).
// Run with: npx playwright test tests/screenshots.spec.ts

const LANGS = ["en", "ar"] as const;
const VIEWPORT = { width: 1440, height: 900 };

async function open(page: Page, lang: string, hash: string) {
  await page.addInitScript((l) => localStorage.setItem("aegis-x-language", l), lang);
  await page.setViewportSize(VIEWPORT);
  await page.goto(`/${hash}`);
  await expect(page.locator("html")).toHaveAttribute("dir", lang === "ar" ? "rtl" : "ltr");
}

for (const lang of LANGS) {
  test.describe(`screenshots ${lang}`, () => {
    test(`landing ${lang}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await open(page, lang, "#/");
      await page.waitForTimeout(1500);
      await page.screenshot({ path: `screenshots/landing-${lang}.png` });
    });

    test(`console ${lang}`, async ({ page }) => {
      await open(page, lang, "#/console");
      await expect(page.locator(".console-agent").first()).toBeVisible({ timeout: 20000 });
      await page.waitForTimeout(6000);
      await page.screenshot({ path: `screenshots/console-${lang}.png` });
    });

    test(`replay ${lang}`, async ({ page }) => {
      await open(page, lang, "#/console/replay/aqaba-2022");
      await page.waitForTimeout(9000);
      await page.screenshot({ path: `screenshots/replay-${lang}.png` });
    });

    test(`agents ${lang}`, async ({ page }) => {
      test.setTimeout(240000);
      // A real run: the first published report of the Al-Warraq tanker fire, sent through the console.
      const report =
        lang === "ar"
          ? "اشتعلت النيران في شاحنة محملة بمواد بترولية أعلى نفق عشرة على الطريق الدائري، وامتد الحريق إلى سيارات ودراجات نارية."
          : "A tanker carrying petroleum products caught fire above Nafaq 10 on the Ring Road and the fire spread to cars and motorcycles.";
      page.on("pageerror", (e) => console.log(`pageerror: ${e.message}`));
      await open(page, lang, "#/console");
      await expect(page.locator(".console-agents.is-settled")).toBeVisible({ timeout: 30000 });
      // The operator drops a pin where the map opens: the Ring Road at Al-Warraq.
      await page.mouse.click(720, 430);
      await page.locator("#console-report-text").fill(report);
      await expect(page.locator("button.console-start")).toBeEnabled({ timeout: 30000 });
      await page.locator("button.console-start").click();
      const agent = page.locator(".console-agent:not([disabled])").first();
      await expect(agent).toBeVisible({ timeout: 60000 });
      await expect(page.locator(".console-reset")).toBeVisible({ timeout: 180000 });
      await page.waitForTimeout(2500);
      await page.screenshot({ path: `screenshots/agents-${lang}.png` });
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
        if (view === "about") await page.screenshot({ path: `screenshots/${view}-${lang}-full.png`, fullPage: true });
      });
    }
  });
}
