import { AppShell } from '@x10/shared/runtime';
import { Card, PageHeader, Table, TableWrap, Td, Th, Tr } from '@x10/shared/ui';

import {
  ACTIVE_BOOST,
  BULK_MAX,
  DUPLICATE_JACCARD_THRESHOLD,
  HALF_LIFE_DAYS,
  MAX_DEFER_DAYS,
  REOPEN_WINDOW_DAYS,
  SAFE_CLOSE_INACTIVE_DAYS,
  SHELF_LIFE_DAYS,
} from '../domain/config';

export function AboutPage() {
  return (
    <AppShell>
      <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
        <PageHeader title="About January Larder" subtitle="Post-holiday backlog triage with honest capacity" />

        <Card>
          <h2 className="text-base font-semibold text-fg">Why January Larder exists</h2>
          <p className="mt-2 text-sm text-muted">
            On 2 January the service desk opens to hundreds of tickets: a few urgent, many duplicates, and dozens of
            stale requests nobody closed. January Larder scores each item for value density, groups duplicates,
            proposes safe bulk closes with second-person approval, and fits the week&apos;s work to real capacity.
          </p>
        </Card>

        <Card>
          <h2 className="text-base font-semibold text-fg">Rules &amp; thresholds</h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-muted">
            <li>
              Value density: <span className="font-mono text-fg">impact × 0.5^(age / {HALF_LIFE_DAYS}d) × {ACTIVE_BOOST} (if active) / effortHours</span>;
              items past use-by score half.
            </li>
            <li>Duplicates: within a category, token Jaccard ≥ {DUPLICATE_JACCARD_THRESHOLD} joins items by union-find; oldest is keeper.</li>
            <li>Safe closes: {SAFE_CLOSE_INACTIVE_DAYS}+ days inactive, impact ≤ 2, inactive requester or 2+ unanswered pings; max {BULK_MAX} per bulk action, second-person approval required, reopenable for {REOPEN_WINDOW_DAYS} days.</li>
            <li>Capacity plate: exact 0/1 knapsack in tenths of an hour; deferrals require a review date within {MAX_DEFER_DAYS} days.</li>
          </ul>
        </Card>

        <TableWrap>
          <Table>
            <thead>
              <Tr>
                <Th numeric>Impact</Th>
                <Th numeric>Shelf life (days)</Th>
              </Tr>
            </thead>
            <tbody>
              {Object.entries(SHELF_LIFE_DAYS).map(([imp, days]) => (
                <Tr key={imp}>
                  <Td numeric>{imp}</Td>
                  <Td numeric>{days}d</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </TableWrap>

        <p className="text-xs text-muted">
          January Larder supports IT service backlog triage and capacity planning; it is not legal, compliance, or contractual advice.
        </p>
      </div>
    </AppShell>
  );
}
