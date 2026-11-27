import { useCallback, useMemo, useState } from 'react';
import { AppShell, useApp } from '@x10/shared/runtime';
import { useAsync } from '@x10/shared/lib';
import {
  Badge,
  Button,
  DataState,
  InlineError,
  PageHeader,
  Stat,
  StatStrip,
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import { BULK_MAX } from '../domain/config';
import { approveCloseDecision, loadLarder, proposeBulkClose } from '../domain/larder';
import { scoreItems } from '../domain/rules';
import type { Schema } from '../model';

export function CompostPage() {
  const { store, me } = useApp<Schema>();
  const load = useCallback(() => loadLarder(store), [store]);
  const state = useAsync(load, [load]);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const data = useMemo(() => {
    if (!state.data) return null;
    const { scored } = scoreItems(state.data.items, state.data.decisions, state.data.approvals, Date.now());
    const candidates = scored.filter((s) => s.safeCloseCandidate);
    const awaitingReview = scored.filter((s) => s.state === 'close' && s.latestDecision && !s.approval);
    const approved = scored.filter((s) => s.state === 'close' && s.approval);
    return { batchId: state.data.batches[0]?.id ?? '', candidates, awaitingReview, approved };
  }, [state.data]);

  async function onProposeAll() {
    if (!me || !data) return;
    setBusy(true);
    setErr(null);
    try {
      const ids = data.candidates.slice(0, BULK_MAX).map((c) => c.item.id);
      await proposeBulkClose(store, me, { batchId: data.batchId, itemIds: ids });
      await state.reload();
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : String(ex));
    } finally {
      setBusy(false);
    }
  }

  async function onApprove(decisionId: string) {
    if (!me) return;
    setBusy(true);
    setErr(null);
    try {
      await approveCloseDecision(store, me, { decisionId, agree: true });
      await state.reload();
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : String(ex));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
        <PageHeader
          title="Compost"
          subtitle="Safe-close proposals (max 25) and second-person review"
          actions={
            <Button
              variant="primary"
              size="sm"
              disabled={busy || !data || data.candidates.length === 0}
              onClick={onProposeAll}
            >
              Propose safe close ({Math.min(BULK_MAX, data?.candidates.length ?? 0)})
            </Button>
          }
        />

        <InlineError error={err} />

        <DataState state={state}>
          {() =>
            data && (
              <>
                <StatStrip>
                  <Stat label="Safe-close candidates" value={String(data.candidates.length)} />
                  <Stat label="Awaiting 2nd review" value={String(data.awaitingReview.length)} />
                  <Stat label="Approved closes" value={String(data.approved.length)} />
                  <Stat label="Bulk cap" value={String(BULK_MAX)} />
                </StatStrip>

                <div>
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-muted">
                    Awaiting second-person approval
                  </h2>
                  <TableWrap className="mt-2">
                    <Table>
                      <thead>
                        <Tr>
                          <Th>Ref</Th>
                          <Th>Title</Th>
                          <Th>Proposed by</Th>
                          <Th>Action</Th>
                        </Tr>
                      </thead>
                      <tbody>
                        {data.awaitingReview.map((s) => (
                          <Tr key={s.item.id}>
                            <Td className="font-mono text-xs">{s.item.ref}</Td>
                            <Td className="font-medium text-fg">{s.item.title}</Td>
                            <Td>{s.latestDecision?.deciderName}</Td>
                            <Td>
                              <Button
                                size="sm"
                                variant="secondary"
                                disabled={busy}
                                onClick={() => s.latestDecision && onApprove(s.latestDecision.id)}
                              >
                                Approve close
                              </Button>
                            </Td>
                          </Tr>
                        ))}
                      </tbody>
                    </Table>
                  </TableWrap>
                </div>

                <div>
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-muted">
                    Safe-close candidates (45+ days idle, impact ≤ 2)
                  </h2>
                  <TableWrap className="mt-2">
                    <Table>
                      <thead>
                        <Tr>
                          <Th>Ref</Th>
                          <Th>Title</Th>
                          <Th numeric>Idle days</Th>
                          <Th numeric>Impact</Th>
                          <Th>Requester</Th>
                        </Tr>
                      </thead>
                      <tbody>
                        {data.candidates.map((s) => (
                          <Tr key={s.item.id}>
                            <Td className="font-mono text-xs">{s.item.ref}</Td>
                            <Td>{s.item.title}</Td>
                            <Td numeric>{Math.round(s.inactiveDays)}d</Td>
                            <Td numeric>{s.item.impact}</Td>
                            <Td>
                              <Badge tone={s.item.requesterActive ? 'warn' : 'neutral'}>
                                {s.item.requesterActive ? `${s.item.unansweredPings} pings` : 'Inactive'}
                              </Badge>
                            </Td>
                          </Tr>
                        ))}
                      </tbody>
                    </Table>
                  </TableWrap>
                </div>
              </>
            )
          }
        </DataState>
      </div>
    </AppShell>
  );
}
