import { useCallback, useMemo, useState } from 'react';
import { AppShell, useApp } from '@x10/shared/runtime';
import { useAsync } from '@x10/shared/lib';
import {
  Badge,
  Button,
  DataState,
  PageHeader,
  Stat,
  StatStrip,
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import { loadLarder, recordDecision } from '../domain/larder';
import { batchCapacityHours, scoreItems, solveCapacityKnapsack } from '../domain/rules';
import type { Schema } from '../model';

export function PlatePage() {
  const { store, me } = useApp<Schema>();
  const load = useCallback(() => loadLarder(store), [store]);
  const state = useAsync(load, [load]);
  const [busy, setBusy] = useState(false);

  const plan = useMemo(() => {
    if (!state.data) return null;
    const batch = state.data.batches[0];
    const capacity = batch ? batchCapacityHours(batch) : 110;
    const { scored } = scoreItems(state.data.items, state.data.decisions, state.data.approvals, Date.now());
    const eligible = scored.filter((s) => s.state === 'unsorted' || s.state === 'do-now');
    const knapsack = solveCapacityKnapsack(eligible, capacity);
    const chosenSet = new Set(knapsack.selectedIds);
    const chosenItems = eligible.filter((s) => chosenSet.has(s.item.id));
    return { batch, capacity, knapsack, chosenItems };
  }, [state.data]);

  async function applyKnapsack() {
    if (!me || !plan) return;
    setBusy(true);
    try {
      for (const s of plan.chosenItems) {
        if (s.state !== 'do-now') {
          await recordDecision(store, me, {
            itemId: s.item.id,
            batchId: s.item.batchId,
            to: 'do-now',
            reason: 'Selected by 0/1 knapsack capacity plate.',
          });
        }
      }
      await state.reload();
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
        <PageHeader
          title="Capacity Plate"
          subtitle="Exact 0/1 knapsack maximizing value under real weekly capacity"
          actions={
            <Button variant="primary" size="sm" disabled={busy || !plan} onClick={applyKnapsack}>
              {busy ? 'Applying…' : 'Apply knapsack to Eat Now'}
            </Button>
          }
        />

        <DataState state={state}>
          {() =>
            plan && (
              <>
                <StatStrip>
                  <Stat label="Team capacity" value={`${plan.capacity.toFixed(1)}h`} />
                  <Stat label="Knapsack effort" value={`${plan.knapsack.totalEffortHours.toFixed(1)}h`} />
                  <Stat label="Selected jars" value={String(plan.chosenItems.length)} />
                  <Stat label="Total value" value={plan.knapsack.totalValue.toFixed(1)} />
                </StatStrip>

                <TableWrap>
                  <Table>
                    <thead>
                      <Tr>
                        <Th>Ref</Th>
                        <Th>Title</Th>
                        <Th>Category</Th>
                        <Th numeric>Impact</Th>
                        <Th numeric>Effort</Th>
                        <Th numeric>Density</Th>
                        <Th>Status</Th>
                      </Tr>
                    </thead>
                    <tbody>
                      {plan.chosenItems.map((s) => (
                        <Tr key={s.item.id}>
                          <Td className="font-mono text-xs">{s.item.ref}</Td>
                          <Td className="font-medium text-fg">{s.item.title}</Td>
                          <Td><Badge tone="neutral">{s.item.category}</Badge></Td>
                          <Td numeric>{s.item.impact}</Td>
                          <Td numeric>{s.item.effortHours.toFixed(1)}h</Td>
                          <Td numeric>{s.valueDensity.toFixed(2)}</Td>
                          <Td><Badge tone={s.state === 'do-now' ? 'ok' : 'info'}>{s.state}</Badge></Td>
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
