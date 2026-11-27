import { boolean, date, entity, role, text, uuid } from '@microsoft/rayfin-core';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.reviewerSub) })
export class Approval {
  @uuid() id!: string;
  @uuid() decisionId!: string;
  @uuid() batchId!: string;
  @text({ max: 120 }) reviewerSub!: string;
  @text({ min: 2, max: 100 }) reviewerName!: string;
  @boolean() agree!: boolean;
  @date() at!: Date;
}
