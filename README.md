# January Larder

A post-holiday backlog triage session: score each ticket for value against effort and freshness, group duplicates, propose safe bulk-closes that need a second pair of eyes, and fit the week's work to real capacity.

![Screenshot](apps/january-larder/docs/screenshot.png)


## This repository

```text
apps/january-larder/   the app: React + Vite frontend, Rayfin data model (rayfin/), tests, demo walkthrough
shared/         shared package (@x10/shared): data store, sign-in runtime, UI kit, charts
tools/          deploy, seed, SQL and secrets-check scripts
```

Quick start (no Fabric tenant needed, runs in demo mode with sample data):

```bash
npm install
npm run dev
```

## The problem & standard

On 2 January the desk has hundreds of open tickets: a few urgent, many duplicates, a lot of "thanks, sorted already" that nobody closed, and no honest idea of what the team can clear this week. January Larder supports ITIL backlog governance with value-density scoring (`impact × 0.5^(age / 30d) × activeBoost / effortHours`, halved past use-by), impact-tiered shelf life (5: 90d, 4: 60d, 3: 45d, 2: 30d, 1: 21d), union-find duplicate detection (within-category title token Jaccard ≥ 0.6, oldest keeper), safe-close proposals (45+ days idle, impact ≤ 2, inactive or 2+ unanswered pings, capped at 25, second-person approval, 14-day reopen window), and an exact 0/1 knapsack capacity plate in tenths of an hour with mandatory ≤ 30-day deferral review dates.

## What it looks like

A cold larder with slate shelves and a warm bulb (SVG): every item is a glass jar whose lid colour runs from fresh to past use-by, jar height reflects effort hours, and a hand-written label tag carries the ticket ref. Duplicates nest behind their keeper, jars past use-by grow a soft mould edge, the left shelf holds Eat Now, a freezer drawer holds deferred items, a compost bin holds closed items, and a circular capacity plate fills toward the weekly limit. Five lenses, View-As switch, Today panel, and an accessible Table view mirror the exact same state, use-by, and score. Tools: **Pantry Sort**, **Plate**, **Compost**, **Freezer**, **Stocktake**, and **About**.

## Prerequisites

- Microsoft Fabric Apps workload enabled in a workspace on a capacity
- Workspace Edit permission
- Node 20+

## Run locally

```bash
npm install # at repo root
npm run dev --workspace=@x10/january-larder
```

`npm run dev` runs in demo mode with 120 seeded items and a persona switcher. Use `npm run dev:fabric` to run against Fabric.

## Deploy

```bash
cd apps/january-larder
npx rayfin up --workspace-id <id>
```

## Seed

```bash
npm run seed:fabric -- --admin-email you@org.com
```

## How it works

| Entity | Purpose | Row security |
| --- | --- | --- |
| `Batch` | Triage session & weekly capacity | `read` authenticated; `create`/`update`/`delete` `claims.sub.eq(item.leadSub)` |
| `Item` | Backlog tickets imported by lead | `read` authenticated; `create`/`update`/`delete` `claims.sub.eq(item.leadSub)` |
| `Decision` | Append-only triage decisions | `read` authenticated; `create` `claims.sub.eq(item.deciderSub)` |
| `Approval` | Append-only second-person close approvals | `read` authenticated; `create` `claims.sub.eq(item.reviewerSub)` |

## Known limits

- Separation-of-duties approval checks (`deciderSub !== reviewerSub`), the 25-item bulk-close cap, and the 30-day deferral review window are enforced in `src/domain/larder.ts` alongside Rayfin RLS policies.

## Later

- Direct ITSM CSV import wizard and bulk write-back to ticket systems.

## Gallery

**Title:** 12 Days of Fabric Apps: Day 8.8 – January Larder

**Blurb:** Built for AI at Work, January Larder turns the post-holiday ticket backlog into a calm, honest triage session. Every ticket sits as a glass jar on slate shelves — sized by effort, coloured by use-by freshness, nested with duplicates, and paired with a circular capacity plate backed by an exact 0/1 knapsack solver. Safe bulk closes cap at 25 and require a second pair of eyes, while deferred items must carry a review date within 30 days.

**Tags:** `Partner | 12 Days of Fabric Apps`

## License

MIT. See [LICENSE](LICENSE).
