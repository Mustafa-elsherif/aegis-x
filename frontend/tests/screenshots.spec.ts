import { test, expect } from '@playwright/test';

test.describe('Core View Screenshots', () => {
  test('Landing page - English LTR', async ({ page }) => {
    await page.goto('/?view=operations');
    await page.waitForSelector('main', { timeout: 15000 });
    // Switch to English first (default is Arabic)
    await page.click('button.quiet:has-text("English")');
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'screenshots/landing-en.png', fullPage: true });
  });

  test('Landing page - Arabic RTL', async ({ page }) => {
    await page.goto('/?view=operations');
    await page.waitForSelector('main', { timeout: 15000 });
    // Default is Arabic, just wait and screenshot
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'screenshots/landing-ar.png', fullPage: true });
  });

  test('Operations page - English LTR', async ({ page }) => {
    await page.goto('/?view=operations');
    await page.waitForSelector('main', { timeout: 15000 });
    // Switch to English first
    await page.click('button.quiet:has-text("English")');
    await page.waitForTimeout(500);
    // Click "Start new report" button on landing page
    await page.click('button.landing-btn--primary:has-text("Start new report")');
    await page.waitForTimeout(1000);
    await page.screenshot({ path: 'screenshots/operations-en.png', fullPage: true });
  });

  test('Operations page - Arabic RTL', async ({ page }) => {
    await page.goto('/?view=operations');
    await page.waitForSelector('main', { timeout: 15000 });
    // Default is Arabic
    // Click "Start new report" button on landing page (in Arabic: "بدء بلاغ جديد")
    await page.click('button.landing-btn--primary:has-text("بدء بلاغ جديد")');
    await page.waitForTimeout(1000);
    await page.screenshot({ path: 'screenshots/operations-ar.png', fullPage: true });
  });

  test('Evaluation page - English LTR', async ({ page }) => {
    await page.goto('/?view=evaluation');
    await page.waitForSelector('main', { timeout: 15000 });
    // Switch to English first
    await page.click('button.quiet:has-text("English")');
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'screenshots/evaluation-en.png', fullPage: true });
  });

  test('Evaluation page - Arabic RTL', async ({ page }) => {
    await page.goto('/?view=evaluation');
    await page.waitForSelector('main', { timeout: 15000 });
    // Default is Arabic
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'screenshots/evaluation-ar.png', fullPage: true });
  });

  test('About page - English LTR', async ({ page }) => {
    await page.goto('/?view=about');
    await page.waitForSelector('main', { timeout: 15000 });
    // Switch to English first
    await page.click('button.quiet:has-text("English")');
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'screenshots/about-en.png', fullPage: true });
  });

  test('About page - Arabic RTL', async ({ page }) => {
    await page.goto('/?view=about');
    await page.waitForSelector('main', { timeout: 15000 });
    // Default is Arabic
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'screenshots/about-ar.png', fullPage: true });
  });
});
