import { useCallback, useMemo } from 'react';
import { AppShell, useApp } from '@x10/shared/runtime';
import { useAsync } from '@x10/shared/lib';
import { Badge, DataState, PageHeader, Stat, StatStrip, Table, TableWrap, Td, Th, Tr } from '@x10/shared/ui';

import { loadLarder } from '../domain/larder';
import { batchCapacityHours, scoreItems } from '../domain/rules';
import type { Schema } from '../model';

export function StocktakePage() {
  const { store } = useApp<Schema>();
  const load = useCallback(() => loadLarder(store), [store]);
  const state = useAsync(load, [load]);

  const report = useMemo(() => {
    if (!state.data) return null;
    const batch = state.data.batches[0];
    const { scored, duplicateGroups } = scoreItems(
      state.data.items,
      state.data.decisions,
      state.data.approvals,
      Date.now(),
    );
    const byCat = new Map<string, { count: number; hours: number; off: number }>();
    for (const s of scored) {
      const e = byCat.get(s.item.category) ?? { count: 0, hours: 0, off: 0 };
      e.count += 1;
      e.hours += s.item.effortHours;
      if (s.isOff) e.off += 1;
      byCat.set(s.item.category, e);
    }
    return {
      batch,
      capacity: batch ? batchCapacityHours(batch) : 0,
      total: scored.length,
      dupGroups: duplicateGroups.length,
      offCount: scored.filter((s) => s.isOff).length,
      rows: [...byCat.entries()],
    };
  }, [state.data]);

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
        <PageHeader title="Stocktake" subtitle="End-of-batch backlog summary by category" />

        <DataState state={state}>
          {() =>
            report && (
              <>
                <StatStrip>
                  <Stat label="Total jars" value={String(report.total)} />
                  <Stat label="Duplicate groups" value={String(report.dupGroups)} />
                  <Stat label="Past use-by" value={String(report.offCount)} />
                  <Stat label="Weekly capacity" value={`${report.capacity.toFixed(0)}h`} />
                </StatStrip>

                <TableWrap>
                  <Table>
                    <thead>
                      <Tr>
                        <Th>Category</Th>
                        <Th numeric>Items</Th>
                        <Th numeric>Effort hours</Th>
                        <Th numeric>Past use-by</Th>
                      </Tr>
                    </thead>
                    <tbody>
                      {report.rows.map(([cat, v]) => (
                        <Tr key={cat}>
                          <Td><Badge tone="neutral">{cat}</Badge></Td>
                          <Td numeric>{v.count}</Td>
                          <Td numeric>{v.hours.toFixed(1)}h</Td>
                          <Td numeric>{v.off}</Td>
                        </Tr>
                      ))}
                    </tbody>
                  </Table>
                </TableWrap>
              </>
            )
          }
        </DataState>
      </div>
    </AppShell>
  );
}
