import { useCallback, useMemo, useState } from 'react';
import { AppShell, useApp } from '@x10/shared/runtime';
import { useAsync } from '@x10/shared/lib';
import {
  Badge,
  Button,
  Card,
  DataState,
  Field,
  InlineError,
  Input,
  PageHeader,
  Stat,
  StatStrip,
} from '@x10/shared/ui';

import { loadLarder, recordDecision } from '../domain/larder';
import { scoreItems } from '../domain/rules';
import type { Schema } from '../model';

export function PantrySortPage() {
  const { store, me } = useApp<Schema>();
  const load = useCallback(() => loadLarder(store), [store]);
  const state = useAsync(load, [load]);

  const [reviewDate, setReviewDate] = useState('');
  const [reason, setReason] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const derived = useMemo(() => {
    if (!state.data) return null;
    const { scored } = scoreItems(state.data.items, state.data.decisions, state.data.approvals, Date.now());
    const unsorted = scored.filter((s) => s.state === 'unsorted');
    return { scored, unsorted, current: unsorted[0] ?? null };
  }, [state.data]);

  async function decide(to: 'do-now' | 'defer' | 'close' | 'merge') {
    if (!me || !derived?.current) return;
    setBusy(true);
    setErr(null);
    try {
      await recordDecision(store, me, {
        itemId: derived.current.item.id,
        batchId: derived.current.item.batchId,
        to,
        mergeIntoId: to === 'merge' ? derived.current.mergeKeeperId : null,
        reviewOn: to === 'defer' ? (reviewDate ? new Date(reviewDate).toISOString() : null) : null,
        reason,
      });
      setReason('');
      setReviewDate('');
      await state.reload();
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : String(ex));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
        <PageHeader title="Pantry Sort" subtitle="Triage unsorted jars one by one" />

        <DataState state={state}>
          {() =>
            derived && (
              <>
                <StatStrip>
                  <Stat label="Unsorted" value={String(derived.unsorted.length)} />
                  <Stat label="Eat now" value={String(derived.scored.filter((s) => s.state === 'do-now').length)} />
                  <Stat label="Freezer" value={String(derived.scored.filter((s) => s.state === 'defer').length)} />
                  <Stat label="Compost" value={String(derived.scored.filter((s) => s.state === 'close' || s.state === 'merge').length)} />
                </StatStrip>

                {derived.current ? (
                  <Card>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-semibold uppercase tracking-wider text-accent-11">
                          {derived.current.item.ref} · {derived.current.item.category}
                        </div>
                        <h2 className="mt-1 text-lg font-semibold text-fg">{derived.current.item.title}</h2>
                        <p className="mt-1 text-sm text-muted">{derived.current.item.body}</p>
                      </div>
                      <Badge tone={derived.current.isOff ? 'bad' : 'ok'}>
                        {derived.current.isOff ? 'Past use-by' : `${Math.round(derived.current.daysUntilUseBy)}d left`}
                      </Badge>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3 border-y border-border py-3 text-sm sm:grid-cols-4">
                      <div><span className="text-xs text-muted">Impact</span><div className="font-mono font-semibold">{derived.current.item.impact} / 5</div></div>
                      <div><span className="text-xs text-muted">Effort</span><div className="font-mono font-semibold">{derived.current.item.effortHours}h</div></div>
                      <div><span className="text-xs text-muted">Value density</span><div className="font-mono font-semibold">{derived.current.valueDensity.toFixed(2)}</div></div>
                      <div><span className="text-xs text-muted">Requester</span><div className="font-medium">{derived.current.item.requesterName}</div></div>
                    </div>

                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      <Field label="Review date (required for Defer, ≤ 30 days)" htmlFor="defer-date">
                        <Input
                          id="defer-date"
                          type="date"
                          value={reviewDate}
                          onChange={(e) => setReviewDate(e.target.value)}
                        />
                      </Field>
                      <Field label="Reason (optional)" htmlFor="triage-reason">
                        <Input
                          id="triage-reason"
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                          placeholder="Short note for the log"
                        />
                      </Field>
                    </div>

                    <div className="mt-3"><InlineError error={err} /></div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button variant="primary" disabled={busy} onClick={() => decide('do-now')}>
                        Eat Now (Do Now)
                      </Button>
                      <Button variant="secondary" disabled={busy} onClick={() => decide('defer')}>
                        Freeze (Defer)
                      </Button>
                      <Button variant="secondary" disabled={busy} onClick={() => decide('close')}>
                        Compost (Close)
                      </Button>
                      {derived.current.mergeKeeperId && (
                        <Button variant="secondary" disabled={busy} onClick={() => decide('merge')}>
                          Merge into Keeper
                        </Button>
                      )}
                    </div>
                  </Card>
                ) : (
                  <Card>
                    <p className="text-sm text-muted">Every jar in the larder has been sorted.</p>
                  </Card>
                )}
              </>
            )
          }
        </DataState>
      </div>
    </AppShell>
  );
}
