import fs from 'node:fs';
import path from 'node:path';
import { test } from '@playwright/test';
import { openApp } from '@x10/shared/e2e';

const OUT = path.resolve(process.cwd(), 'docs/redesign');

test.describe('screenshots', () => {
  test.skip(!process.env.SCREENSHOTS, 'Set SCREENSHOTS=1 to capture screenshots');

  test('capture 6 high-signal PNGs', async ({ page }, testInfo) => {
    fs.mkdirSync(OUT, { recursive: true });
    const isDesktop = testInfo.project.name === 'desktop';

    async function setTheme(theme: 'light' | 'dark') {
      await page.evaluate((t) => {
        localStorage.setItem('x10:theme', t);
        document.documentElement.dataset.theme = t;
        document.documentElement.classList.toggle('dark', t === 'dark');
      }, theme);
      await page.waitForTimeout(200);
    }

    if (isDesktop) {
      await openApp(page, '/');
      await setTheme('light');
      await page.screenshot({ path: path.join(OUT, 'desktop-light-stage.png') });

      await setTheme('dark');
      await page.screenshot({ path: path.join(OUT, 'desktop-dark-stage.png') });

      await setTheme('light');
      await page.getByRole('radio', { name: /Category/i }).click();
      await page.locator('[data-testid^="larder-jar-"]').first().click();
      await page.waitForTimeout(200);
      await page.screenshot({ path: path.join(OUT, 'desktop-lens.png') });

      await openApp(page, '/plate');
      await setTheme('light');
      await page.waitForTimeout(200);
      await page.screenshot({ path: path.join(OUT, 'desktop-tool.png') });
    } else {
      await openApp(page, '/');
      await setTheme('light');
      await page.screenshot({ path: path.join(OUT, 'phone-light-stage.png') });

      await setTheme('dark');
      await page.screenshot({ path: path.join(OUT, 'phone-dark-stage.png') });
    }
  });
});
