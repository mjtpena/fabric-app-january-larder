import { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppShell, useApp } from '@x10/shared/runtime';
import { useAsync, usePolling } from '@x10/shared/lib';
import {
  Badge,
  Button,
  DataState,
  FloatingPanel,
  Legend,
  LensBar,
  StagePage,
  Table,
  TableWrap,
  Td,
  Th,
  TodayPanel,
  Tr,
  ViewAsSwitch,
  ViewToggle,
  useHotkeys,
  type LensOption,
  type TodayItem,
} from '@x10/shared/ui';

import { LarderScene, type LarderLens } from '../components/LarderScene';
import { loadLarder } from '../domain/larder';
import { batchCapacityHours, scoreItems } from '../domain/rules';
import type { Schema } from '../model';

const LENSES: LensOption<LarderLens>[] = [
  { value: 'use-by', label: 'Use-by' },
  { value: 'value', label: 'Value density' },
  { value: 'effort', label: 'Effort' },
  { value: 'category', label: 'Category' },
  { value: 'active', label: 'Requester active' },
];

const VIEW_ROLES = [
  { value: 'triager', label: 'Triager' },
  { value: 'reviewer', label: 'Reviewer' },
  { value: 'lead', label: 'Lead' },
] as const;

type ViewRole = (typeof VIEW_ROLES)[number]['value'];

export function HomePage() {
  const { store } = useApp<Schema>();
  const navigate = useNavigate();
  const [view, setView] = useState<'stage' | 'list'>('stage');
  const [lens, setLens] = useState<LarderLens>('use-by');
  const [viewRole, setViewRole] = useState<ViewRole>('lead');
  const [focusedId, setFocusedId] = useState<string | null>(null);

  const load = useCallback(() => loadLarder(store), [store]);
  const state = useAsync(load, [load]);
  usePolling(state.reload, 5000);

  useHotkeys({ Escape: () => setFocusedId(null) });

  const derived = useMemo(() => {
    if (!state.data) return null;
    const nowMs = Date.now();
    const batch = state.data.batches[0];
    const capacityHours = batch ? batchCapacityHours(batch) : 110;
    const { scored, duplicateGroups } = scoreItems(
      state.data.items,
      state.data.decisions,
      state.data.approvals,
      nowMs,
    );

    const doNowHours = scored
      .filter((s) => s.state === 'do-now')
      .reduce((sum, s) => sum + s.item.effortHours, 0);
    const pastUseBy = scored.filter((s) => s.isOff && s.state === 'unsorted');
    const pendingApprovals = scored.filter((s) => s.state === 'close' && !s.approval);

    const today: TodayItem[] = [];
    if (pastUseBy[0]) {
      today.push({
        id: pastUseBy[0].item.id,
        title: `${pastUseBy.length} jars past use-by`,
        meta: `Oldest: ${pastUseBy[0].item.ref} (${Math.round(pastUseBy[0].inactiveDays)}d idle)`,
        severity: 'bad',
      });
    }
    if (duplicateGroups.length > 0) {
      today.push({
        id: duplicateGroups[0]!.keeperId,
        title: `${duplicateGroups.length} duplicate groups`,
        meta: 'Jaccard ≥ 0.6 within category',
        severity: 'warn',
      });
    }
    today.push({
      id: 'capacity-plate',
      title: `${Math.max(0, capacityHours - doNowHours).toFixed(1)}h plate capacity left`,
      meta: `${doNowHours.toFixed(1)}h / ${capacityHours.toFixed(0)}h committed`,
      severity: 'info',
    });
    if (pendingApprovals.length > 0) {
      today.push({
        id: 'pending-compost',
        title: `${pendingApprovals.length} closes awaiting 2nd review`,
        meta: 'Second reviewer required in Compost',
        severity: 'warn',
      });
    }

    return { batch, scored, duplicateGroups, capacityHours, doNowHours, today };
  }, [state.data]);

  const focusedItem = useMemo(
    () => derived?.scored.find((s) => s.item.id === focusedId) ?? null,
    [derived, focusedId],
  );

  const legendItems = [
    { label: 'Fresh jar', color: '#84cc16' },
    { label: 'Near use-by (≤10d)', color: '#d97706' },
    { label: 'Past use-by (off)', color: '#8c6d46' },
  ];

  return (
    <AppShell immersive>
      <DataState state={state}>
        {() =>
          derived && (
            <StagePage
              label="Cold larder"
              view={view}
              title="January Larder"
              meta={`${derived.scored.length} jars · ${derived.duplicateGroups.length} duplicate groups · ${derived.capacityHours}h plate`}
              breadcrumb={
                focusedItem
                  ? [
                      { label: 'Larder', onClick: () => setFocusedId(null) },
                      { label: focusedItem.item.ref },
                    ]
                  : [{ label: 'Larder' }]
              }
              topRight={
                <ViewToggle
                  value={view}
                  onChange={setView}
                  stageLabel="Larder"
                  listLabel="Table"
                  glass={view === 'stage'}
                />
              }
              lenses={<LensBar lenses={LENSES} value={lens} onChange={setLens} />}
              legend={<Legend title="Jar lids" items={legendItems} collapsible />}
              bottomRight={
                <ViewAsSwitch
                  options={[...VIEW_ROLES]}
                  value={viewRole}
                  onChange={(v) => setViewRole(v as ViewRole)}
                />
              }
              side={
                <TodayPanel
                  bare
                  items={derived.today}
                  activeId={focusedId ?? undefined}
                  onSelect={(item) => {
                    if (item.id === 'capacity-plate') navigate('/plate');
                    else if (item.id === 'pending-compost') navigate('/compost');
                    else setFocusedId(item.id);
                  }}
                />
              }
              sideCount={derived.today.length}
              stage={
                <div className="relative h-full w-full">
                  <LarderScene
                    items={derived.scored}
                    lens={lens}
                    focusedId={focusedId}
                    onSelect={(id) => setFocusedId(id)}
                    capacityHours={derived.capacityHours}
                    doNowHours={derived.doNowHours}
                    viewRole={viewRole}
                  />
                  {focusedItem && (
                    <div className="pointer-events-auto absolute bottom-20 left-6 z-20 w-80 max-w-[calc(100%-3rem)]">
                      <FloatingPanel>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-xs font-semibold uppercase tracking-wider text-accent-11">
                              {focusedItem.item.ref} · {focusedItem.item.category}
                            </div>
                            <div className="mt-0.5 text-sm font-semibold text-fg">{focusedItem.item.title}</div>
                          </div>
                          <Badge tone={focusedItem.isOff ? 'bad' : 'ok'}>{focusedItem.state}</Badge>
                        </div>
                        <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-muted">
                          <div>Score: <span className="font-mono text-fg">{focusedItem.valueDensity.toFixed(2)}</span></div>
                          <div>Effort: <span className="font-mono text-fg">{focusedItem.item.effortHours}h</span></div>
                          <div>Impact: <span className="font-mono text-fg">{focusedItem.item.impact}/5</span></div>
                          <div>Use-by: <span className="font-mono text-fg">{focusedItem.isOff ? 'Off' : `${Math.round(focusedItem.daysUntilUseBy)}d`}</span></div>
                        </div>
                        <div className="mt-3 flex gap-2">
                          <Button size="sm" variant="primary" onClick={() => navigate('/sort')}>
                            Triage in Pantry
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setFocusedId(null)}>
                            Close
                          </Button>
                        </div>
                      </FloatingPanel>
                    </div>
                  )}
                </div>
              }
              list={
                <div className="mx-auto max-w-6xl p-4 sm:p-6">
                  <TableWrap>
                    <Table data-testid="larder-table">
                      <thead>
                        <Tr>
                          <Th>Ref</Th>
                          <Th>Title</Th>
                          <Th>Category</Th>
                          <Th>State</Th>
                          <Th numeric>Impact</Th>
                          <Th numeric>Effort</Th>
                          <Th numeric>Use-by</Th>
                          <Th numeric>Score</Th>
                        </Tr>
                      </thead>
                      <tbody>
                        {derived.scored.map((s) => (
                          <Tr
                            key={s.item.id}
                            data-item-id={s.item.id}
                            data-state={s.state}
                            data-score={s.valueDensity.toFixed(2)}
                          >
                            <Td className="font-mono text-xs">{s.item.ref}</Td>
                            <Td className="font-medium text-fg">{s.item.title}</Td>
                            <Td><Badge tone="neutral">{s.item.category}</Badge></Td>
                            <Td>
                              <Badge tone={s.state === 'do-now' ? 'ok' : s.state === 'close' ? 'warn' : 'info'}>
                                {s.state}
                              </Badge>
                            </Td>
                            <Td numeric>{s.item.impact}</Td>
                            <Td numeric>{s.item.effortHours.toFixed(1)}h</Td>
                            <Td numeric>{s.isOff ? 'Off' : `${Math.round(s.daysUntilUseBy)}d`}</Td>
                            <Td numeric>{s.valueDensity.toFixed(2)}</Td>
                          </Tr>
                        ))}
                      </tbody>
                    </Table>
                  </TableWrap>
                </div>
              }
            />
          )
        }
      </DataState>
    </AppShell>
  );
}
