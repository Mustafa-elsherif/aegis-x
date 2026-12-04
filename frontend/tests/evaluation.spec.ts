import { test, expect } from '@playwright/test';

test.describe('Evaluation View Screenshots', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    // Wait for the app to load
    await page.waitForSelector('main', { timeout: 10000 });
    // Click evaluation button in nav
    await page.click('button:has-text("Evaluation"), button:has-text("التقييم")');
    await page.waitForSelector('.evaluation-view', { timeout: 10000 });
  });

  test('Evaluation page - English LTR', async ({ page }) => {
    await page.screenshot({ path: 'screenshots/evaluation-en.png', fullPage: true });
  });

  test('Evaluation page - Arabic RTL', async ({ page }) => {
    // Switch to Arabic
    await page.click('button:has-text("العربية")');
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'screenshots/evaluation-ar.png', fullPage: true });
  });
});

test.describe('Landing Page Screenshots', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForSelector('main', { timeout: 10000 });
    // Should show landing by default
    await page.waitForSelector('.landing-view, .shell.landing-shell', { timeout: 10000 });
  });

  test('Landing page - English LTR', async ({ page }) => {
    await page.screenshot({ path: 'screenshots/landing-en.png', fullPage: true });
  });

  test('Landing page - Arabic RTL', async ({ page }) => {
    await page.click('button:has-text("العربية")');
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'screenshots/landing-ar.png', fullPage: true });
  });
});

test.describe('About Page Screenshots', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForSelector('main', { timeout: 10000 });
    // Click about button in nav
    await page.click('button:has-text("About"), button:has-text("حول")');
    await page.waitForSelector('.about-view, .shell.landing-shell', { timeout: 10000 });
  });

  test('About page - English LTR', async ({ page }) => {
    await page.screenshot({ path: 'screenshots/about-en.png', fullPage: true });
  });

  test('About page - Arabic RTL', async ({ page }) => {
    await page.click('button:has-text("العربية")');
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'screenshots/about-ar.png', fullPage: true });
  });
});

test.describe('Operations Page Screenshots', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForSelector('main', { timeout: 10000 });
    // Click "Start Report" to go to operations
    await page.click('button:has-text("Start Report"), button:has-text("بدء البلاغ")');
    await page.waitForSelector('.operations-view, main', { timeout: 10000 });
  });

  test('Operations page - English LTR', async ({ page }) => {
    await page.screenshot({ path: 'screenshots/operations-en.png', fullPage: true });
  });

  test('Operations page - Arabic RTL', async ({ page }) => {
    await page.click('button:has-text("العربية")');
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'screenshots/operations-ar.png', fullPage: true });
  });
});

test.describe('Replay Page Screenshots', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForSelector('main', { timeout: 10000 });
    // Click "Replay" to go to operations with replay
    await page.click('button:has-text("Replay"), button:has-text("إعادة")');
    await page.waitForSelector('.operations-view, main', { timeout: 10000 });
  });

  test('Replay page - English LTR', async ({ page }) => {
    await page.screenshot({ path: 'screenshots/replay-en.png', fullPage: true });
  });

  test('Replay page - Arabic RTL', async ({ page }) => {
    await page.click('button:has-text("العربية")');
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'screenshots/replay-ar.png', fullPage: true });
  });
});
