import { date, entity, role, set, text, uuid } from '@microsoft/rayfin-core';

export type DecisionTarget = 'do-now' | 'defer' | 'close' | 'merge';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.deciderSub) })
export class Decision {
  @uuid() id!: string;
  @uuid() itemId!: string;
  @uuid() batchId!: string;
  @text({ max: 120 }) deciderSub!: string;
  @text({ min: 2, max: 100 }) deciderName!: string;
  @set('do-now', 'defer', 'close', 'merge') to!: DecisionTarget;
  @uuid({ optional: true }) mergeIntoId?: string;
  @date({ optional: true }) reviewOn?: Date;
  @text({ max: 200, optional: true }) reason?: string;
  @date() at!: Date;
}
