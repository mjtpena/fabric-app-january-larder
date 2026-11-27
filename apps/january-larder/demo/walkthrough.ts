import type { DemoScript } from '@x10/shared/demo';

export const script: DemoScript = {
  appId: 'january-larder',
  title: 'January Larder — Post-Holiday Backlog',
  scenes: [
    {
      name: 'larder-stage',
      say: 'On 2 January the service desk opens to hundreds of stale, duplicate, and urgent tickets with no honest plan for the week.',
      run: async ({ page }) => {
        await page.goto('/#/');
        await page.getByTestId('larder-svg').waitFor();
      },
    },
    {
      name: 'larder-lenses',
      say: 'Switch lenses across use-by date, value density, effort, category, and requester activity to spot what spoils first.',
      run: async ({ page }) => {
        await page.getByRole('button', { name: /Value density/i }).click();
        await page.getByRole('button', { name: /Category/i }).click();
      },
    },
    {
      name: 'capacity-plate',
      say: 'The Capacity Plate runs an exact 0/1 knapsack in tenths of an hour to pack the highest-value work into the week.',
      run: async ({ page }) => {
        await page.goto('/#/plate');
        await page.getByRole('heading', { name: 'Capacity Plate' }).waitFor();
      },
    },
    {
      name: 'compost-review',
      say: 'In Compost, safe-close proposals cap at 25 items and require a second reviewer who is not the decider.',
      run: async ({ page }) => {
        await page.goto('/#/compost');
        await page.getByRole('heading', { name: 'Compost' }).waitFor();
      },
    },
    {
      name: 'pantry-sort-defer',
      say: 'In Pantry Sort, deferring an item without a review date within 30 days is refused so nothing disappears into the freezer.',
      run: async ({ page }) => {
        await page.goto('/#/sort');
        await page.getByRole('button', { name: 'Freeze (Defer)' }).click();
      },
    },
  ],
};
