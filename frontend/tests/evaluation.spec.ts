import { test, expect } from '@playwright/test';

test.describe('Evaluation View Screenshots', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate directly to evaluation view using URL param
    await page.goto('/?view=evaluation');
    await page.waitForSelector('main', { timeout: 15000 });
    await page.waitForSelector('.evaluation-view', { timeout: 10000 });
  });

  test('Evaluation page - English LTR', async ({ page }) => {
    await page.click('button.quiet:has-text("English")');
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'screenshots/evaluation-en.png', fullPage: true });
  });

  test('Evaluation page - Arabic RTL', async ({ page }) => {
    // Default is Arabic
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'screenshots/evaluation-ar.png', fullPage: true });
  });
});

test.describe('About Page Screenshots', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate directly to about view using URL param
    await page.goto('/?view=about');
    await page.waitForSelector('main', { timeout: 15000 });
    await page.waitForSelector('.about-view', { timeout: 10000 });
  });

  test('About page - English LTR', async ({ page }) => {
    await page.click('button.quiet:has-text("English")');
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'screenshots/about-en.png', fullPage: true });
  });

  test('About page - Arabic RTL', async ({ page }) => {
    // Default is Arabic
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'screenshots/about-ar.png', fullPage: true });
  });
});

test.describe('Operations Page Screenshots', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate directly to operations view using URL param
    await page.goto('/?view=operations');
    await page.waitForSelector('main', { timeout: 15000 });
    // Click "Start new report" button on landing page
    await page.click('button.landing-btn--primary:has-text("Start new report"), button.landing-btn--primary:has-text("بدء بلاغ جديد")');
    await page.waitForTimeout(1000);
  });

  test('Operations page - English LTR', async ({ page }) => {
    await page.click('button.quiet:has-text("English")');
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'screenshots/operations-en.png', fullPage: true });
  });

  test('Operations page - Arabic RTL', async ({ page }) => {
    // Default is Arabic
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'screenshots/operations-ar.png', fullPage: true });
  });
});
