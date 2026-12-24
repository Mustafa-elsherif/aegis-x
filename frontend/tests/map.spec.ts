import { test, expect, type Page } from "@playwright/test";

// The page draws its own maps. Nothing here may leave the machine.

async function open(page: Page, lang: string, hash: string) {
  const outside: string[] = [];
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (["localhost", "127.0.0.1"].includes(url.hostname)) return route.continue();
    outside.push(url.href);
    return route.abort();
  });
  await page.addInitScript((l) => localStorage.setItem("aegis-x-language", l), lang);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`/${hash}`);
  return outside;
}

test("the entry page shows the city, a real photograph and a recorded run", async ({ page }) => {
  const posts: string[] = [];
  page.on("request", (r) => {
    if (r.method() === "POST") posts.push(r.url());
  });
  const outside = await open(page, "en", "#/");
  const plan = page.locator(".hero-plan img");
  await expect.poll(() => plan.evaluate((x: HTMLImageElement) => x.naturalWidth)).toBeGreaterThan(1000);
  await expect(page.locator(".plate-note")).toContainText("Cairo");
  await expect(page.locator(".hero-call .ax-plate bdi")).toHaveText(["122", "123", "180"]);

  const photo = page.locator(".story-call img");
  await photo.scrollIntoViewIfNeeded();
  await expect.poll(() => photo.evaluate((x: HTMLImageElement) => x.naturalWidth)).toBeGreaterThan(400);

  const figure = page.locator(".incident");
  await expect(figure).toContainText("Fictional exercise");
  await expect(figure.locator(".zone-tag text")).toHaveText(["94 m", "64 m", "51 m"]);
  await expect(figure.locator(".map-closure")).toHaveCount(4);
  await expect(figure.locator("button")).toHaveCount(0);
  await expect(page.locator(".run-row.is-gate")).toHaveCount(3);
  await expect(page.locator(".run-row")).toHaveCount(12);
  await expect(page.locator(".incident .readout dd").first()).toContainText("51");
  await expect(page.locator(".story-credit")).toContainText("Mustafa ElSherif");

  await page.goto("/#/demo");
  const bridge = page.locator(".ax-library figure img");
  await expect.poll(() => bridge.evaluate((x: HTMLImageElement) => x.naturalWidth)).toBeGreaterThan(400);
  expect(posts).toEqual([]);
  expect(outside).toEqual([]);
});

test("a click on the city chooses the point and brings its streets", async ({ page }) => {
  const outside = await open(page, "en", "#/console/model");
  const map = page.locator(".ax-map > svg");
  await expect(map.locator(".plate-marks")).toBeVisible();
  const streets = page.waitForResponse((r) => r.url().endsWith("/api/v1/streets"));
  const box = (await map.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  const answer = await streets;
  expect(answer.status()).toBe(200);
  expect((await answer.json()).twin_id).toBe("cairo");
  await expect(page.locator("#incident-coordinates")).toHaveValue(/^30\.0\d+, 31\.2\d+$/);
  await expect(map.locator(".street").first()).toBeAttached();
  await expect(map.locator(".street-name").first()).toBeVisible();
  await expect(map.locator(".map-incident")).toBeVisible();

  const scale = map.locator(".map-scale text");
  const before = await scale.textContent();
  await page.getByRole("button", { name: "Zoom out" }).click();
  await page.getByRole("button", { name: "Zoom out" }).click();
  await expect(scale).not.toHaveText(before!);
  await page.getByRole("button", { name: "Back to the incident" }).click();
  await expect(scale).toHaveText(before!);
  await map.focus();
  await page.keyboard.press("+");
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("button", { name: "Back to the incident" })).toBeVisible();
  expect(outside).toEqual([]);
});

test("a point without an installed twin says so instead of drawing streets", async ({ page }) => {
  await open(page, "ar", "#/console/model");
  await page.locator("#incident-coordinates").fill("38.7223, -9.1393");
  await expect(page.locator(".map-intro")).toContainText("مفيش شوارع مسجّلة هنا");
  await expect(page.locator(".ax-map .street")).toHaveCount(0);
});

test("the vanished network leaves the coordinate field usable", async ({ page }) => {
  await open(page, "en", "#/console/model");
  await page.route("**/api/v1/streets", (route) => route.fulfill({ status: 503, body: "{}" }));
  await page.locator("#incident-coordinates").fill("30.05, 31.235");
  await expect(page.locator(".map-incident")).toBeVisible();
  await expect(page.locator(".map-intro")).toContainText("30.05000, 31.23500");
  await expect(page.locator("#console-report-text")).toBeEditable();
});
