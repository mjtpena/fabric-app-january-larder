import type { EntityDefs } from '@x10/shared/data';
import { AppMarkerDef, PersonDef, type AppMarker, type Person } from '@x10/shared/identity';

export type ItemCategory = 'access' | 'hardware' | 'software' | 'data' | 'network' | 'other';
export type DecisionTarget = 'do-now' | 'defer' | 'close' | 'merge';

export const limits = {
  batchName: { min: 3, max: 60 },
  ref: { min: 2, max: 30 },
  title: { min: 5, max: 100 },
  body: { min: 0, max: 600 },
  requesterName: { min: 2, max: 100 },
  reason: { min: 0, max: 200 },
} as const;

export interface Batch {
  id: string;
  name: string;
  openedOn: string;
  leadSub: string;
  people: number;
  days: number;
  focusHours: number;
}

export interface Item {
  id: string;
  batchId: string;
  leadSub: string;
  ref: string;
  title: string;
  body: string;
  category: ItemCategory;
  requesterName: string;
  requesterActive: boolean;
  openedAt: string;
  lastActivityAt: string;
  impact: number;
  effortHours: number;
  unansweredPings: number;
}

export interface Decision {
  id: string;
  itemId: string;
  batchId: string;
  deciderSub: string;
  deciderName: string;
  to: DecisionTarget;
  mergeIntoId: string | null;
  reviewOn: string | null;
  reason: string | null;
  at: string;
}

export interface Approval {
  id: string;
  decisionId: string;
  batchId: string;
  reviewerSub: string;
  reviewerName: string;
  agree: boolean;
  at: string;
}

export type Schema = {
  Person: Person;
  AppMarker: AppMarker;
  Batch: Batch;
  Item: Item;
  Decision: Decision;
  Approval: Approval;
};

export const defs: EntityDefs<Schema> = {
  Person: PersonDef,
  AppMarker: AppMarkerDef,
  Batch: {
    name: 'Batch',
    fields: { id: 'uuid', name: 'text', openedOn: 'date', leadSub: 'text', people: 'int', days: 'int', focusHours: 'decimal' },
  },
  Item: {
    name: 'Item',
    fields: {
      id: 'uuid',
      batchId: 'uuid',
      leadSub: 'text',
      ref: 'text',
      title: 'text',
      body: 'text',
      category: 'set',
      requesterName: 'text',
      requesterActive: 'bool',
      openedAt: 'date',
      lastActivityAt: 'date',
      impact: 'int',
      effortHours: 'decimal',
      unansweredPings: 'int',
    },
  },
  Decision: {
    name: 'Decision',
    fields: {
      id: 'uuid',
      itemId: 'uuid',
      batchId: 'uuid',
      deciderSub: 'text',
      deciderName: 'text',
      to: 'set',
      mergeIntoId: 'uuid',
      reviewOn: 'date',
      reason: 'text',
      at: 'date',
    },
  },
  Approval: {
    name: 'Approval',
    fields: {
      id: 'uuid',
      decisionId: 'uuid',
      batchId: 'uuid',
      reviewerSub: 'text',
      reviewerName: 'text',
      agree: 'bool',
      at: 'date',
    },
  },
};
