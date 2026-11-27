import { useCallback, useMemo } from 'react';
import { AppShell, useApp } from '@x10/shared/runtime';
import { useAsync } from '@x10/shared/lib';
import { Badge, DataState, PageHeader, Table, TableWrap, Td, Th, Tr } from '@x10/shared/ui';

import { loadLarder } from '../domain/larder';
import { scoreItems } from '../domain/rules';
import type { Schema } from '../model';

export function FreezerPage() {
  const { store } = useApp<Schema>();
  const load = useCallback(() => loadLarder(store), [store]);
  const state = useAsync(load, [load]);

  const deferred = useMemo(() => {
    if (!state.data) return [];
    const { scored } = scoreItems(state.data.items, state.data.decisions, state.data.approvals, Date.now());
    return scored.filter((s) => s.state === 'defer');
  }, [state.data]);

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
        <PageHeader title="Freezer" subtitle="Deferred jars with mandatory review dates within 30 days" />

        <DataState state={state}>
          {() => (
            <TableWrap>
              <Table>
                <thead>
                  <Tr>
                    <Th>Ref</Th>
                    <Th>Title</Th>
                    <Th>Review on</Th>
                    <Th>Reason</Th>
                    <Th>Decided by</Th>
                  </Tr>
                </thead>
                <tbody>
                  {deferred.map((s) => (
                    <Tr key={s.item.id}>
                      <Td className="font-mono text-xs">{s.item.ref}</Td>
                      <Td className="font-medium text-fg">{s.item.title}</Td>
                      <Td>
                        <Badge tone="info">
                          {s.latestDecision?.reviewOn ? s.latestDecision.reviewOn.slice(0, 10) : '—'}
                        </Badge>
                      </Td>
                      <Td className="text-muted">{s.latestDecision?.reason ?? '—'}</Td>
                      <Td>{s.latestDecision?.deciderName ?? '—'}</Td>
                    </Tr>
                  ))}
                </tbody>
              </Table>
            </TableWrap>
          )}
        </DataState>
      </div>
    </AppShell>
  );
}
