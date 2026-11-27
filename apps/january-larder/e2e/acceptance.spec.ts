import { expect, test } from '@playwright/test';
import { openApp, watchConsole } from '@x10/shared/e2e';

test('AC5: larder jars and table rows show the same state and score', async ({ page }) => {
  const consoleWatch = watchConsole(page);
  await openApp(page, '/');
  const firstJar = page.locator('[data-testid^="larder-jar-"][data-score]').first();
  await expect(firstJar).toBeVisible();
  const jarId = ((await firstJar.getAttribute('data-testid')) ?? '').replace('larder-jar-', '');
  const jarState = await firstJar.getAttribute('data-state');
  const jarScore = await firstJar.getAttribute('data-score');

  await page.getByRole('radio', { name: 'Table' }).click();
  const row = page.locator(`[data-testid="larder-table"] tbody tr[data-item-id="${jarId}"]`);
  await expect(row).toBeVisible();
  expect(await row.getAttribute('data-state')).toBe(jarState);
  expect(await row.getAttribute('data-score')).toBe(jarScore);
  consoleWatch.assertClean();
});

test('AC4: deferring without a review date within 30 days is refused in Pantry Sort', async ({ page }) => {
  const consoleWatch = watchConsole(page);
  await openApp(page, '/sort');
  await page.getByRole('button', { name: 'Freeze (Defer)' }).click();
  await expect(page.getByText(/review date within 30 days/i)).toBeVisible();
  consoleWatch.assertClean();
});

test('centrepiece lenses, Today panel, and ?nowebgl fallback work cleanly', async ({ page }) => {
  const consoleWatch = watchConsole(page);
  await page.goto('/?nowebgl=1#/');
  await expect(page.getByTestId('larder-svg')).toBeVisible();
  await page.getByRole('radio', { name: /Value density/i }).click();
  await page.locator('[data-testid^="larder-jar-"]').first().click();
  await expect(page.getByRole('button', { name: 'Triage in Pantry' })).toBeVisible();
  consoleWatch.assertClean();
});
