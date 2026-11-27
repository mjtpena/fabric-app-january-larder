import { boolean, date, decimal, entity, int, role, set, text, uuid } from '@microsoft/rayfin-core';

export type ItemCategory = 'access' | 'hardware' | 'software' | 'data' | 'network' | 'other';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.leadSub) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.leadSub),
  exclude: ['leadSub', 'batchId', 'openedAt'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.leadSub) })
export class Item {
  @uuid() id!: string;
  @uuid() batchId!: string;
  @text({ max: 120 }) leadSub!: string;
  @text({ min: 2, max: 30 }) ref!: string;
  @text({ min: 5, max: 100 }) title!: string;
  @text({ max: 600 }) body!: string;
  @set('access', 'hardware', 'software', 'data', 'network', 'other') category!: ItemCategory;
  @text({ min: 2, max: 100 }) requesterName!: string;
  @boolean() requesterActive!: boolean;
  @date() openedAt!: Date;
  @date() lastActivityAt!: Date;
  @int() impact!: number;
  @decimal() effortHours!: number;
  @int() unansweredPings!: number;
}
