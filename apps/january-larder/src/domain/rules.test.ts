import { describe, expect, it } from 'vitest';
import { createMemoryStore, PermissionError, RuleError } from '@x10/shared/data';

import { defs, type Item, type Schema } from '../model';
import { approveCloseDecision, proposeBulkClose, recordDecision } from './larder';
import { findDuplicateGroups, scoreItems, solveCapacityKnapsack } from './rules';

const NOW = Date.parse('2027-01-04T09:00:00.000Z');

describe('Rule 5: Exact 0/1 knapsack vs greedy baseline', () => {
  it('AC1: knapsack respects capacity and beats or matches greedy baseline', () => {
    const items: Item[] = [
      { id: 'a', batchId: 'b1', leadSub: 'lead', ref: 'T-1', title: 'Item A', body: '', category: 'software', requesterName: 'R1', requesterActive: true, openedAt: new Date(NOW - 5 * 86_400_000).toISOString(), lastActivityAt: new Date(NOW - 2 * 86_400_000).toISOString(), impact: 5, effortHours: 6.0, unansweredPings: 0 },
      { id: 'b', batchId: 'b1', leadSub: 'lead', ref: 'T-2', title: 'Item B', body: '', category: 'software', requesterName: 'R2', requesterActive: true, openedAt: new Date(NOW - 5 * 86_400_000).toISOString(), lastActivityAt: new Date(NOW - 2 * 86_400_000).toISOString(), impact: 4, effortHours: 5.0, unansweredPings: 0 },
      { id: 'c', batchId: 'b1', leadSub: 'lead', ref: 'T-3', title: 'Item C', body: '', category: 'software', requesterName: 'R3', requesterActive: true, openedAt: new Date(NOW - 5 * 86_400_000).toISOString(), lastActivityAt: new Date(NOW - 2 * 86_400_000).toISOString(), impact: 4, effortHours: 5.0, unansweredPings: 0 },
    ];
    const { scored } = scoreItems(items, [], [], NOW);
    const res = solveCapacityKnapsack(scored, 10.0);
    expect(res.totalEffortHours).toBeLessThanOrEqual(10.0);

    // Greedy by valueDensity picks 'a' (6h, impact 5) and cannot fit 'b' or 'c'; exact knapsack picks 'b' + 'c' (10h, impact 8)
    const greedy = [...scored].sort((x, y) => y.valueDensity - x.valueDensity);
    let gEffort = 0;
    let gVal = 0;
    for (const g of greedy) {
      if (gEffort + g.item.effortHours <= 10.0) {
        gEffort += g.item.effortHours;
        gVal += g.totalValue;
      }
    }
    expect(res.totalValue).toBeGreaterThanOrEqual(gVal);
    expect(res.selectedIds).toEqual(['b', 'c']);
  });
});

describe('Rule 3: Duplicate grouping by Jaccard >= 0.6', () => {
  it('AC2: groups near-duplicate titles within a category with oldest as keeper', () => {
    const items: Item[] = [
      { id: 'old', batchId: 'b1', leadSub: 'lead', ref: 'T-10', title: 'VPN token expired on MacBook', body: '', category: 'access', requesterName: 'A', requesterActive: true, openedAt: new Date(NOW - 20 * 86_400_000).toISOString(), lastActivityAt: new Date(NOW - 5 * 86_400_000).toISOString(), impact: 3, effortHours: 1, unansweredPings: 0 },
      { id: 'new', batchId: 'b1', leadSub: 'lead', ref: 'T-11', title: 'VPN token expired on MacBook Pro', body: '', category: 'access', requesterName: 'B', requesterActive: true, openedAt: new Date(NOW - 4 * 86_400_000).toISOString(), lastActivityAt: new Date(NOW - 2 * 86_400_000).toISOString(), impact: 3, effortHours: 1, unansweredPings: 0 },
      { id: 'diff', batchId: 'b1', leadSub: 'lead', ref: 'T-12', title: 'Monitor arm loose on desk 14', body: '', category: 'hardware', requesterName: 'C', requesterActive: true, openedAt: new Date(NOW - 3 * 86_400_000).toISOString(), lastActivityAt: new Date(NOW - 2 * 86_400_000).toISOString(), impact: 2, effortHours: 0.5, unansweredPings: 0 },
    ];
    const groups = findDuplicateGroups(items);
    expect(groups).toHaveLength(1);
    expect(groups[0]!.keeperId).toBe('old');
    expect(groups[0]!.memberIds).toEqual(['old', 'new']);
  });
});

describe('Rule 4 & 5: Bulk close SoD, BULK_MAX, and deferral review date', () => {
  it('AC3: decider cannot approve their own bulk close; bulk close above 25 is refused', async () => {
    const store = createMemoryStore<Schema>(defs);
    const triager = { id: 'p1', sub: 'triager-1', displayName: 'Sam', email: 's@example.com', isAdmin: false, createdAt: new Date(NOW).toISOString() };

    await expect(
      proposeBulkClose(store, triager, {
        batchId: 'b1',
        itemIds: Array.from({ length: 26 }, (_, i) => `item-${i}`),
      }),
    ).rejects.toThrow(RuleError);

    const [dec] = await proposeBulkClose(store, triager, { batchId: 'b1', itemIds: ['item-1'] });
    await expect(approveCloseDecision(store, triager, { decisionId: dec!.id, agree: true })).rejects.toThrow(PermissionError);
  });

  it('AC4: deferral without a review date within 30 days is refused', async () => {
    const store = createMemoryStore<Schema>(defs);
    const triager = { id: 'p1', sub: 'triager-1', displayName: 'Sam', email: 's@example.com', isAdmin: false, createdAt: new Date(NOW).toISOString() };

    await expect(
      recordDecision(store, triager, { itemId: 'item-1', batchId: 'b1', to: 'defer', reviewOn: null, now: new Date(NOW) }),
    ).rejects.toThrow(RuleError);

    await expect(
      recordDecision(store, triager, {
        itemId: 'item-1',
        batchId: 'b1',
        to: 'defer',
        reviewOn: new Date(NOW + 45 * 86_400_000).toISOString(),
        now: new Date(NOW),
      }),
    ).rejects.toThrow(RuleError);
  });
});
