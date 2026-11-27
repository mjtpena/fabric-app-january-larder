/**
 * App configuration. No React imports here: tools/seed-fabric.mjs loads this file in Node.
 */
import type { Persona } from '@x10/shared/identity';
import type { AppConfig } from '@x10/shared/runtime';

import { defs, type Schema } from './model';
import { seed } from './seed';

export const personas: Persona[] = [
  { sub: 'demo-lead', name: 'Maren Lind', email: 'maren@example.com', isAdmin: true, role: 'Desk lead' },
  { sub: 'demo-triager', name: 'Toby Alvarez', email: 'toby@example.com', isAdmin: false, role: 'Triager' },
  { sub: 'demo-reviewer', name: 'Niamh Byrne', email: 'niamh@example.com', isAdmin: false, role: 'Reviewer' },
];

export const config: AppConfig<Schema> = {
  appId: 'january-larder',
  title: 'January Larder',
  tagline: 'Post-Holiday Backlog',
  accent: 'lime',
  logoPaths: [
    'M7 4h10v3H7z',
    'M6 7h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z',
    'M8 12h8',
  ],
  defs,
  personas,
  seed,
  nav: [
    { to: '/', label: 'Larder', end: true },
    { to: '/sort', label: 'Pantry Sort' },
    { to: '/plate', label: 'Plate' },
    { to: '/compost', label: 'Compost' },
    { to: '/freezer', label: 'Freezer' },
    { to: '/stocktake', label: 'Stocktake' },
    { to: '/about', label: 'About' },
  ],
};
