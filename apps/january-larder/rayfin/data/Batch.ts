import { date, decimal, entity, int, role, text, uuid } from '@microsoft/rayfin-core';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.leadSub) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.leadSub),
  exclude: ['leadSub', 'openedOn'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.leadSub) })
export class Batch {
  @uuid() id!: string;
  @text({ min: 3, max: 60 }) name!: string;
  @date() openedOn!: Date;
  @text({ max: 120 }) leadSub!: string;
  @int() people!: number;
  @int() days!: number;
  @decimal() focusHours!: number;
}
