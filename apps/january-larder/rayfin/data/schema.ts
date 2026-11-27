import { AppMarker } from './AppMarker.js';
import { Approval } from './Approval.js';
import { Batch } from './Batch.js';
import { Decision } from './Decision.js';
import { Item } from './Item.js';
import { Person } from './Person.js';

export type AppSchema = {
  Person: Person;
  AppMarker: AppMarker;
  Batch: Batch;
  Item: Item;
  Decision: Decision;
  Approval: Approval;
};

export const schema = [Person, AppMarker, Batch, Item, Decision, Approval];
