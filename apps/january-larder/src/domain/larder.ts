import { PermissionError, RuleError, type DataStore } from '@x10/shared/data';
import type { Person } from '@x10/shared/identity';

import { limits, type Approval, type Batch, type Decision, type DecisionTarget, type Item, type Schema } from '../model';
import { BULK_MAX, MAX_DEFER_DAYS } from './config';

export interface LarderSnapshot {
  batches: Batch[];
  items: Item[];
  decisions: Decision[];
  approvals: Approval[];
}

export async function loadLarder(store: DataStore<Schema>): Promise<LarderSnapshot> {
  const [batches, items, decisions, approvals] = await Promise.all([
    store.repo('Batch').list(),
    store.repo('Item').list(),
    store.repo('Decision').list(),
    store.repo('Approval').list(),
  ]);
  return { batches, items, decisions, approvals };
}

export async function recordDecision(
  store: DataStore<Schema>,
  actor: Person,
  input: {
    itemId: string;
    batchId: string;
    to: DecisionTarget;
    mergeIntoId?: string | null;
    reviewOn?: string | null;
    reason?: string | null;
    now?: Date;
  },
): Promise<Decision> {
  const now = input.now ?? new Date();
  if (input.to === 'defer') {
    if (!input.reviewOn) {
      throw new RuleError(`Deferred items must carry a review date within ${MAX_DEFER_DAYS} days.`);
    }
    const reviewMs = Date.parse(input.reviewOn);
    if (Number.isNaN(reviewMs)) {
      throw new RuleError('Review date is invalid.');
    }
    const diffDays = (reviewMs - now.getTime()) / 86_400_000;
    if (diffDays <= 0 || diffDays > MAX_DEFER_DAYS) {
      throw new RuleError(`Review date must be between 1 and ${MAX_DEFER_DAYS} days from today.`);
    }
  }
  if (input.to === 'merge' && !input.mergeIntoId) {
    throw new RuleError('Merge decision requires a keeper item.');
  }
  const reason = input.reason?.trim() ? input.reason.trim().slice(0, limits.reason.max) : null;
  return store.repo('Decision').create({
    itemId: input.itemId,
    batchId: input.batchId,
    deciderSub: actor.sub,
    deciderName: actor.displayName,
    to: input.to,
    mergeIntoId: input.mergeIntoId ?? null,
    reviewOn: input.reviewOn ?? null,
    reason,
    at: now.toISOString(),
  });
}

/** Rule 4: Bulk close at most BULK_MAX (25) items with a templated note. */
export async function proposeBulkClose(
  store: DataStore<Schema>,
  actor: Person,
  input: { batchId: string; itemIds: string[]; reason?: string },
): Promise<Decision[]> {
  if (input.itemIds.length === 0) {
    throw new RuleError('Select at least one item to propose for bulk close.');
  }
  if (input.itemIds.length > BULK_MAX) {
    throw new RuleError(`Bulk close is limited to ${BULK_MAX} items at a time (got ${input.itemIds.length}).`);
  }
  const reason =
    input.reason?.trim() ||
    'Auto-proposed safe close: 45+ days inactive, low impact, and no active requester response.';
  const now = new Date().toISOString();
  const created: Decision[] = [];
  for (const itemId of input.itemIds) {
    created.push(
      await store.repo('Decision').create({
        itemId,
        batchId: input.batchId,
        deciderSub: actor.sub,
        deciderName: actor.displayName,
        to: 'close',
        mergeIntoId: null,
        reviewOn: null,
        reason: reason.slice(0, limits.reason.max),
        at: now,
      }),
    );
  }
  return created;
}

/** Rule 4: Second-person approval — decider cannot approve their own close. */
export async function approveCloseDecision(
  store: DataStore<Schema>,
  actor: Person,
  input: { decisionId: string; agree: boolean },
): Promise<Approval> {
  const decision = await store.repo('Decision').get(input.decisionId);
  if (!decision) throw new RuleError('Decision not found.');
  if (decision.to !== 'close') throw new RuleError('Only close decisions require second-person approval.');
  if (decision.deciderSub === actor.sub) {
    throw new PermissionError('A decider cannot approve their own bulk close; a second reviewer is required.');
  }
  return store.repo('Approval').create({
    decisionId: decision.id,
    batchId: decision.batchId,
    reviewerSub: actor.sub,
    reviewerName: actor.displayName,
    agree: input.agree,
    at: new Date().toISOString(),
  });
}

export async function updateBatchCapacity(
  store: DataStore<Schema>,
  actor: Person,
  input: { batchId: string; people: number; days: number; focusHours: number },
): Promise<Batch> {
  if (!actor.isAdmin) throw new PermissionError('Only the Desk lead can edit batch capacity.');
  if (input.people < 1 || input.days < 1 || input.focusHours <= 0) {
    throw new RuleError('Capacity inputs must be positive numbers.');
  }
  return store.repo('Batch').update(input.batchId, {
    people: Math.round(input.people),
    days: Math.round(input.days),
    focusHours: input.focusHours,
  });
}
