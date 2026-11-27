import type { DataStore } from '@x10/shared/data';
import type { SeedContext } from '@x10/shared/runtime';

import type { ItemCategory, Schema } from './model';

const LEAD_SUB = 'demo-lead';

function mulberry32(seedVal: number) {
  let a = seedVal >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function daysAgo(now: Date, days: number): string {
  return new Date(now.getTime() - days * 86_400_000).toISOString();
}

function daysFromNow(now: Date, days: number): string {
  return new Date(now.getTime() + days * 86_400_000).toISOString();
}

const CATEGORIES: ItemCategory[] = ['access', 'hardware', 'software', 'data', 'network', 'other'];
const REQUESTERS = [
  'Avery Brooks', 'Jordan Patel', 'Casey Lin', 'Morgan Reed', 'Riley Novak',
  'Quinn Sato', 'Taylor Cho', 'Devon Frost', 'Harper Bell', 'Rowan Doyle',
];

const DUP_TEMPLATES: Array<{ cat: ItemCategory; base: string; variants: string[] }> = [
  { cat: 'access', base: 'VPN token expired on MacBook', variants: ['VPN token expired on MacBook Pro'] },
  { cat: 'access', base: 'SSO login loop on payroll portal', variants: ['SSO login loop on payroll portal Chrome'] },
  { cat: 'hardware', base: 'Docking station USB-C monitor flicker', variants: ['Docking station USB-C monitor flicker desk'] },
  { cat: 'hardware', base: 'Laptop battery swollen on ThinkPad', variants: ['Laptop battery swollen on ThinkPad X1'] },
  { cat: 'software', base: 'Excel PowerQuery refresh timeout error', variants: ['Excel PowerQuery refresh timeout error workbook'] },
  { cat: 'software', base: 'Teams audio echo in conference room', variants: ['Teams audio echo in conference room 3B'] },
  { cat: 'data', base: 'Warehouse nightly ETL schema mismatch', variants: ['Warehouse nightly ETL schema mismatch table'] },
  { cat: 'data', base: 'Power BI gateway credential expired', variants: ['Power BI gateway credential expired dataset'] },
  { cat: 'network', base: 'Guest Wi-Fi captive portal blank page', variants: ['Guest Wi-Fi captive portal blank page lobby'] },
  { cat: 'network', base: 'Floor 5 printer offline after switch reboot', variants: ['Floor 5 printer offline after switch reboot east'] },
  { cat: 'other', base: 'New starter badge activation missing access', variants: ['New starter badge activation missing access gate'] },
];

const GENERAL_TITLES: Record<ItemCategory, string[]> = {
  access: ['SharePoint folder permission request', 'MFA hardware key replacement', 'Contractor AD account extension', 'Git repo write access for analytics', 'Shared mailbox delegate update'],
  hardware: ['Ergonomic keyboard replacement request', 'Second monitor arm installation', 'Webcam autofocus stuck on blur', 'Headset mute button unresponsive', 'Desk power strip tripped breaker'],
  software: ['Adobe Acrobat license renewal', 'VS Code extension proxy blocked', 'Slack notification delay on iOS', 'Outlook calendar sync lag', 'Zoom plugin crash on screen share'],
  data: ['Quarterly revenue export CSV encoding', 'SQL read-only role for finance analyst', 'Lakehouse table partition compaction', 'Dashboard filter reset on drilldown', 'Audit log retention archive check'],
  network: ['Branch office VPN split-tunnel route', 'VoIP desk phone firmware rollback', 'DNS internal lookup latency spike', 'VLAN port patch in studio bay', 'Firewall rule for staging webhook'],
  other: ['Meeting room booking display dim', 'Asset tag inventory reconciliation', 'Holiday out-of-office auto-reply cleanup', 'Visitor kiosk label roll replacement', 'Equipment return shipping label'],
};

export async function seed(store: DataStore<Schema>, ctx: SeedContext): Promise<void> {
  const rand = mulberry32(20270102);
  const batchRepo = store.repo('Batch');
  const itemRepo = store.repo('Item');
  const decisionRepo = store.repo('Decision');

  const batch = await batchRepo.create({
    name: 'January 2 Post-Holiday Triage',
    openedOn: ctx.now.toISOString(),
    leadSub: LEAD_SUB,
    people: 4,
    days: 5,
    focusHours: 5.5,
  });

  const createdItems = [];
  let refNum = 1001;

  // 1) 11 duplicate groups (22 items)
  for (let g = 0; g < DUP_TEMPLATES.length; g++) {
    const tpl = DUP_TEMPLATES[g]!;
    const keeperAge = 18 + (g % 12);
    const keeper = await itemRepo.create({
      batchId: batch.id,
      leadSub: LEAD_SUB,
      ref: `JNL-${refNum++}`,
      title: tpl.base,
      body: 'Reported before the holiday break; awaiting triage.',
      category: tpl.cat,
      requesterName: REQUESTERS[g % REQUESTERS.length]!,
      requesterActive: true,
      openedAt: daysAgo(ctx.now, keeperAge),
      lastActivityAt: daysAgo(ctx.now, Math.max(4, keeperAge - 6)),
      impact: 3 + (g % 2),
      effortHours: Number((1.5 + (g % 4) * 0.5).toFixed(1)),
      unansweredPings: 0,
    });
    createdItems.push(keeper);

    for (const v of tpl.variants) {
      const dup = await itemRepo.create({
        batchId: batch.id,
        leadSub: LEAD_SUB,
        ref: `JNL-${refNum++}`,
        title: v,
        body: 'Duplicate report logged during holiday cover.',
        category: tpl.cat,
        requesterName: REQUESTERS[(g + 3) % REQUESTERS.length]!,
        requesterActive: true,
        openedAt: daysAgo(ctx.now, Math.max(2, keeperAge - 10)),
        lastActivityAt: daysAgo(ctx.now, Math.max(1, keeperAge - 11)),
        impact: 3,
        effortHours: 1.5,
        unansweredPings: 0,
      });
      createdItems.push(dup);
    }
  }

  // 2) 18 safe-close candidates (inactive >= 45d, impact <= 2, inactive requester or >= 2 unanswered pings)
  for (let i = 0; i < 18; i++) {
    const cat = CATEGORIES[i % CATEGORIES.length]!;
    const inactiveDays = 48 + Math.floor(rand() * 35);
    const item = await itemRepo.create({
      batchId: batch.id,
      leadSub: LEAD_SUB,
      ref: `JNL-${refNum++}`,
      title: `Resolved-maybe: ${GENERAL_TITLES[cat][i % 5]} (#${i + 1})`,
      body: 'No response after two follow-up pings before the holidays.',
      category: cat,
      requesterName: REQUESTERS[(i + 2) % REQUESTERS.length]!,
      requesterActive: i % 2 === 0 ? false : true,
      openedAt: daysAgo(ctx.now, inactiveDays + 12),
      lastActivityAt: daysAgo(ctx.now, inactiveDays),
      impact: (i % 2) + 1,
      effortHours: Number((0.5 + (i % 3) * 0.5).toFixed(1)),
      unansweredPings: i % 2 === 0 ? 1 : 2,
    });
    createdItems.push(item);
  }

  // 3) 6 high-impact items near use-by (impact 5 -> 90d shelf life, last activity 82–88d ago)
  for (let i = 0; i < 6; i++) {
    const cat = CATEGORIES[i % CATEGORIES.length]!;
    const inactive = 82 + i;
    const item = await itemRepo.create({
      batchId: batch.id,
      leadSub: LEAD_SUB,
      ref: `JNL-${refNum++}`,
      title: `Priority ${cat} remediation: ${GENERAL_TITLES[cat][i % 5]}`,
      body: 'High-impact item approaching its 90-day use-by date.',
      category: cat,
      requesterName: REQUESTERS[i % REQUESTERS.length]!,
      requesterActive: true,
      openedAt: daysAgo(ctx.now, inactive + 5),
      lastActivityAt: daysAgo(ctx.now, inactive),
      impact: 5,
      effortHours: Number((3.0 + (i % 3) * 1.5).toFixed(1)),
      unansweredPings: 0,
    });
    createdItems.push(item);
  }

  // 4) Remaining 74 general items -> total 120 items
  for (let i = 0; i < 74; i++) {
    const cat = CATEGORIES[i % CATEGORIES.length]!;
    const impact = 1 + Math.floor(rand() * 5);
    const opened = 4 + Math.floor(rand() * 65);
    const lastAct = Math.max(1, opened - Math.floor(rand() * 14));
    const effort = Number((0.5 + Math.floor(rand() * 11) * 0.5).toFixed(1));
    const item = await itemRepo.create({
      batchId: batch.id,
      leadSub: LEAD_SUB,
      ref: `JNL-${refNum++}`,
      title: `${GENERAL_TITLES[cat][i % 5]} — batch ${Math.floor(i / 6) + 1}`,
      body: 'Post-holiday backlog ticket ready for triage.',
      category: cat,
      requesterName: REQUESTERS[Math.floor(rand() * REQUESTERS.length)]!,
      requesterActive: rand() > 0.22,
      openedAt: daysAgo(ctx.now, opened),
      lastActivityAt: daysAgo(ctx.now, lastAct),
      impact,
      effortHours: effort,
      unansweredPings: rand() > 0.75 ? 1 : 0,
    });
    createdItems.push(item);
  }

  // Seed a few decisions so Eat-Now, Freezer, and Compost bins are immediately visible
  for (let i = 0; i < 4; i++) {
    await decisionRepo.create({
      itemId: createdItems[40 + i]!.id,
      batchId: batch.id,
      deciderSub: 'demo-triager',
      deciderName: 'Toby Alvarez',
      to: 'do-now',
      mergeIntoId: null,
      reviewOn: null,
      reason: 'High value density for week 1 plate.',
      at: daysAgo(ctx.now, 0),
    });
  }
  for (let i = 0; i < 3; i++) {
    await decisionRepo.create({
      itemId: createdItems[46 + i]!.id,
      batchId: batch.id,
      deciderSub: 'demo-triager',
      deciderName: 'Toby Alvarez',
      to: 'defer',
      mergeIntoId: null,
      reviewOn: daysFromNow(ctx.now, 10 + i * 5),
      reason: 'Waiting on vendor January release window.',
      at: daysAgo(ctx.now, 0),
    });
  }
  for (let i = 0; i < 3; i++) {
    await decisionRepo.create({
      itemId: createdItems[22 + i]!.id,
      batchId: batch.id,
      deciderSub: 'demo-triager',
      deciderName: 'Toby Alvarez',
      to: 'close',
      mergeIntoId: null,
      reviewOn: null,
      reason: 'Auto-proposed safe close: 45+ days inactive and low impact.',
      at: daysAgo(ctx.now, 0),
    });
  }
}
