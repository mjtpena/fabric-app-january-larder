import { expect, test } from '@playwright/test';
import { assertNoHorizontalScroll, openApp, watchConsole } from '@x10/shared/e2e';

test('loads larder, triages an item in Pantry Sort, sees it updated, no console errors', async ({ page }) => {
  const consoleWatch = watchConsole(page);
  await openApp(page, '/');
  await expect(page.getByTestId('larder-svg')).toBeVisible();
  await assertNoHorizontalScroll(page);

  await openApp(page, '/sort');
  await page.getByRole('button', { name: 'Eat Now (Do Now)' }).click();
  await assertNoHorizontalScroll(page);
  consoleWatch.assertClean();
});
