import type { Approval, Batch, Decision, DecisionTarget, Item } from '../model';
import {
  ACTIVE_BOOST,
  DUPLICATE_JACCARD_THRESHOLD,
  HALF_LIFE_DAYS,
  PAST_USE_BY_MULTIPLIER,
  REOPEN_WINDOW_DAYS,
  SAFE_CLOSE_INACTIVE_DAYS,
  SAFE_CLOSE_MAX_IMPACT,
  SAFE_CLOSE_MIN_PINGS,
  SHELF_LIFE_DAYS,
} from './config';

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from', 'in', 'is', 'it', 'of', 'on', 'or', 'the', 'to', 'with',
]);

export type ItemState = 'unsorted' | DecisionTarget;

export interface ScoredItem {
  item: Item;
  ageDays: number;
  inactiveDays: number;
  useByAt: string;
  daysUntilUseBy: number;
  isOff: boolean;
  freshness: number;
  valueDensity: number;
  totalValue: number;
  state: ItemState;
  latestDecision: Decision | null;
  approval: Approval | null;
  safeCloseCandidate: boolean;
  canReopen: boolean;
  duplicateGroupId: string | null;
  isDuplicateKeeper: boolean;
  mergeKeeperId: string | null;
}

export function shelfLifeForImpact(impact: number): number {
  const clamped = Math.max(1, Math.min(5, Math.round(impact)));
  return SHELF_LIFE_DAYS[clamped] ?? 45;
}

export function tokenizeTitle(title: string): Set<string> {
  const tokens = title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));
  return new Set(tokens);
}

export function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 0;
  let inter = 0;
  for (const t of a) if (b.has(t)) inter++;
  const union = a.size + b.size - inter;
  return union === 0 ? 0 : inter / union;
}

export interface DuplicateGroup {
  groupId: string;
  keeperId: string;
  memberIds: string[];
  category: string;
}

/** Rule 3: Within a category, token Jaccard >= 0.6 joins items by union-find; oldest is keeper. */
export function findDuplicateGroups(items: readonly Item[]): DuplicateGroup[] {
  const parent = new Map<string, string>();
  const find = (x: string): string => {
    let cur = x;
    while (parent.get(cur) !== cur) cur = parent.get(cur)!;
    let node = x;
    while (node !== cur) {
      const next = parent.get(node)!;
      parent.set(node, cur);
      node = next;
    }
    return cur;
  };
  const unite = (a: string, b: string) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent.set(rb, ra);
  };

  for (const it of items) parent.set(it.id, it.id);

  const byCat = new Map<string, Array<{ item: Item; tokens: Set<string> }>>();
  for (const it of items) {
    const arr = byCat.get(it.category) ?? [];
    arr.push({ item: it, tokens: tokenizeTitle(it.title) });
    byCat.set(it.category, arr);
  }

  for (const list of byCat.values()) {
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        if (jaccardSimilarity(list[i]!.tokens, list[j]!.tokens) >= DUPLICATE_JACCARD_THRESHOLD) {
          unite(list[i]!.item.id, list[j]!.item.id);
        }
      }
    }
  }

  const buckets = new Map<string, Item[]>();
  for (const it of items) {
    const r = find(it.id);
    const arr = buckets.get(r) ?? [];
    arr.push(it);
    buckets.set(r, arr);
  }

  const groups: DuplicateGroup[] = [];
  for (const members of buckets.values()) {
    if (members.length < 2) continue;
    members.sort((a, b) => Date.parse(a.openedAt) - Date.parse(b.openedAt) || a.id.localeCompare(b.id));
    const keeper = members[0]!;
    groups.push({
      groupId: `dup-${keeper.id}`,
      keeperId: keeper.id,
      memberIds: members.map((m) => m.id),
      category: keeper.category,
    });
  }
  return groups;
}

export function scoreItems(
  items: readonly Item[],
  decisions: readonly Decision[],
  approvals: readonly Approval[],
  nowMs: number,
): { scored: ScoredItem[]; duplicateGroups: DuplicateGroup[] } {
  const duplicateGroups = findDuplicateGroups(items);
  const dupByItem = new Map<string, DuplicateGroup>();
  for (const g of duplicateGroups) {
    for (const id of g.memberIds) dupByItem.set(id, g);
  }

  const latestByItem = new Map<string, Decision>();
  for (const d of decisions) {
    const cur = latestByItem.get(d.itemId);
    if (!cur || Date.parse(d.at) >= Date.parse(cur.at)) {
      latestByItem.set(d.itemId, d);
    }
  }

  const approvalByDecision = new Map<string, Approval>();
  for (const a of approvals) {
    const cur = approvalByDecision.get(a.decisionId);
    if (!cur || Date.parse(a.at) >= Date.parse(cur.at)) {
      approvalByDecision.set(a.decisionId, a);
    }
  }

  const scored: ScoredItem[] = items.map((item) => {
    const openedMs = Date.parse(item.openedAt);
    const lastMs = Date.parse(item.lastActivityAt);
    const ageDays = Math.max(0, (nowMs - openedMs) / 86_400_000);
    const inactiveDays = Math.max(0, (nowMs - lastMs) / 86_400_000);
    const shelfDays = shelfLifeForImpact(item.impact);
    const useByMs = lastMs + shelfDays * 86_400_000;
    const daysUntilUseBy = (useByMs - nowMs) / 86_400_000;
    const isOff = nowMs > useByMs;

    const freshness = Math.pow(0.5, ageDays / HALF_LIFE_DAYS);
    const activeBoost = item.requesterActive ? ACTIVE_BOOST : 1;
    const offMult = isOff ? PAST_USE_BY_MULTIPLIER : 1;
    const effort = Math.max(0.1, item.effortHours);
    const valueDensity = (item.impact * freshness * activeBoost * offMult) / effort;
    const totalValue = valueDensity * effort;

    const latestDecision = latestByItem.get(item.id) ?? null;
    const approval = latestDecision ? approvalByDecision.get(latestDecision.id) ?? null : null;

    // Rule 5: Deferred items past their review date return to the shelf (unsorted).
    let state: ItemState = 'unsorted';
    if (latestDecision) {
      if (latestDecision.to === 'defer' && latestDecision.reviewOn && Date.parse(latestDecision.reviewOn) < nowMs) {
        state = 'unsorted';
      } else {
        state = latestDecision.to;
      }
    }

    const safeCloseCandidate =
      state === 'unsorted' &&
      inactiveDays >= SAFE_CLOSE_INACTIVE_DAYS &&
      item.impact <= SAFE_CLOSE_MAX_IMPACT &&
      (!item.requesterActive || item.unansweredPings >= SAFE_CLOSE_MIN_PINGS);

    const canReopen =
      state === 'close' &&
      latestDecision !== null &&
      (nowMs - Date.parse(latestDecision.at)) / 86_400_000 <= REOPEN_WINDOW_DAYS;

    const dup = dupByItem.get(item.id) ?? null;

    return {
      item,
      ageDays,
      inactiveDays,
      useByAt: new Date(useByMs).toISOString(),
      daysUntilUseBy,
      isOff,
      freshness,
      valueDensity,
      totalValue,
      state,
      latestDecision,
      approval,
      safeCloseCandidate,
      canReopen,
      duplicateGroupId: dup?.groupId ?? null,
      isDuplicateKeeper: dup ? dup.keeperId === item.id : false,
      mergeKeeperId: dup && dup.keeperId !== item.id ? dup.keeperId : null,
    };
  });

  scored.sort((a, b) => Date.parse(a.useByAt) - Date.parse(b.useByAt) || a.item.ref.localeCompare(b.item.ref));
  return { scored, duplicateGroups };
}

export function batchCapacityHours(batch: Pick<Batch, 'people' | 'days' | 'focusHours'>): number {
  return Math.max(0, batch.people * batch.days * batch.focusHours);
}

export interface KnapsackResult {
  selectedIds: string[];
  totalEffortHours: number;
  totalValue: number;
  capacityHours: number;
}

/**
 * Rule 5: Exact 0/1 knapsack (DP in tenths of an hour) maximizing summed valueDensity * effort
 * under capacity, over items scored above zero.
 */
export function solveCapacityKnapsack(
  candidates: readonly Pick<ScoredItem, 'item' | 'valueDensity' | 'totalValue'>[],
  capacityHours: number,
): KnapsackResult {
  const capUnits = Math.max(0, Math.floor(capacityHours * 10 + 1e-9));
  const valid = candidates.filter((c) => c.totalValue > 0 && c.item.effortHours > 0);
  const n = valid.length;
  if (n === 0 || capUnits === 0) {
    return { selectedIds: [], totalEffortHours: 0, totalValue: 0, capacityHours };
  }

  const weights = valid.map((c) => Math.max(1, Math.round(c.item.effortHours * 10)));
  const values = valid.map((c) => c.totalValue);

  const dp = new Float64Array(capUnits + 1);
  const keep: Uint8Array[] = Array.from({ length: n }, () => new Uint8Array(capUnits + 1));

  for (let i = 0; i < n; i++) {
    const w = weights[i]!;
    const v = values[i]!;
    const row = keep[i]!;
    for (let cap = capUnits; cap >= w; cap--) {
      const cand = dp[cap - w]! + v;
      if (cand > dp[cap]! + 1e-12) {
        dp[cap] = cand;
        row[cap] = 1;
      }
    }
  }

  const selectedIds: string[] = [];
  let rem = capUnits;
  let totalEffortUnits = 0;
  for (let i = n - 1; i >= 0; i--) {
    if (keep[i]![rem] === 1) {
      selectedIds.push(valid[i]!.item.id);
      totalEffortUnits += weights[i]!;
      rem -= weights[i]!;
    }
  }
  selectedIds.reverse();

  return {
    selectedIds,
    totalEffortHours: totalEffortUnits / 10,
    totalValue: dp[capUnits]!,
    capacityHours,
  };
}
