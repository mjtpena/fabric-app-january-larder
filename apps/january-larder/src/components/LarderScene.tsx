import { useMemo } from 'react';
import { useThemeColors } from '@x10/shared/ui';

import type { ScoredItem } from '../domain/rules';

export type LarderLens = 'use-by' | 'value' | 'effort' | 'category' | 'active';

interface Props {
  items: readonly ScoredItem[];
  lens: LarderLens;
  focusedId: string | null;
  onSelect: (id: string) => void;
  capacityHours: number;
  doNowHours: number;
  viewRole: 'triager' | 'reviewer' | 'lead';
}

const CAT_COLORS: Record<string, string> = {
  access: '#84cc16',
  hardware: '#eab308',
  software: '#38bdf8',
  data: '#a855f7',
  network: '#f97316',
  other: '#94a3b8',
};

export function LarderScene({
  items,
  lens,
  focusedId,
  onSelect,
  capacityHours,
  doNowHours,
  viewRole,
}: Props) {
  const colors = useThemeColors();
  const isDark = colors.dark;
  const limeAccent = (Array.isArray(colors.accent) ? colors.accent[8] : colors.accent) || '#84cc16';

  const wallBg = isDark ? '#111411' : '#f1f3ee';
  const slateShelf = isDark ? '#272c28' : '#4a524c';
  const slateTop = isDark ? '#353c36' : '#5e6860';
  const glassFill = isDark ? 'rgba(220, 235, 220, 0.14)' : 'rgba(255, 255, 255, 0.65)';
  const glassStroke = isDark ? '#8ba18c' : '#6c7a6e';
  const labelPaper = isDark ? '#e6e2d3' : '#fbf8ef';
  const labelInk = '#21241f';

  const eatNow = useMemo(() => items.filter((s) => s.state === 'do-now'), [items]);
  const unsorted = useMemo(() => items.filter((s) => s.state === 'unsorted').slice(0, 24), [items]);
  const deferred = useMemo(() => items.filter((s) => s.state === 'defer'), [items]);
  const closed = useMemo(() => items.filter((s) => s.state === 'close' || s.state === 'merge'), [items]);

  function lidColor(s: ScoredItem): string {
    if (lens === 'category') return CAT_COLORS[s.item.category] ?? '#94a3b8';
    if (lens === 'active') return s.item.requesterActive ? limeAccent : '#78716c';
    if (lens === 'value') return s.valueDensity >= 1.5 ? limeAccent : s.valueDensity >= 0.7 ? '#eab308' : '#78716c';
    if (s.isOff) return '#8c6d46';
    if (s.daysUntilUseBy <= 10) return '#d97706';
    return limeAccent;
  }

  const platePct = capacityHours > 0 ? Math.min(1, doNowHours / capacityHours) : 0;
  const plateR = 54;
  const plateCirc = 2 * Math.PI * plateR;

  return (
    <div
      className="relative flex h-full w-[calc(100%-var(--side-w,0px))] items-center justify-center overflow-hidden select-none"
      style={{ background: wallBg }}
    >
      <svg
        viewBox="0 0 1120 620"
        className="h-full w-full max-w-[1220px] object-contain px-4 py-5"
        role="img"
        aria-label="Cold larder with slate shelves, glass jars for backlog tickets, and capacity plate"
        data-testid="larder-svg"
      >
        <defs>
          <radialGradient id="larderBulb" cx="50%" cy="4%" r="65%">
            <stop offset="0%" stopColor="#fff3c4" stopOpacity={isDark ? '0.28' : '0.52'} />
            <stop offset="55%" stopColor={limeAccent} stopOpacity="0.06" />
            <stop offset="100%" stopColor={wallBg} stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect x="0" y="0" width="1120" height="620" fill={wallBg} />
        <rect x="0" y="0" width="1120" height="620" fill="url(#larderBulb)" />

        {/* Warm bulb fixture */}
        <line x1="560" y1="0" x2="560" y2="24" stroke="#78716c" strokeWidth="2" />
        <circle cx="560" cy="30" r="8" fill="#fef08a" stroke="#ca8a04" strokeWidth="1.5" />
        <text x="560" y="54" textAnchor="middle" fill={isDark ? '#b5c2b4' : '#4a554c'} fontSize="11" fontWeight="600" letterSpacing="3">
          COLD LARDER · {viewRole.toUpperCase()} VIEW · {items.length} JARS
        </text>

        {/* Left Shelf: Eat Now (do-now) */}
        <g transform="translate(36, 76)">
          <text x="0" y="-8" fill={limeAccent} fontSize="11" fontWeight="700" letterSpacing="1.5">
            EAT NOW ({eatNow.length})
          </text>
          <rect x="0" y="138" width="210" height="14" rx="3" fill={slateShelf} />
          <rect x="0" y="135" width="210" height="4" rx="2" fill={slateTop} />
          {eatNow.slice(0, 4).map((s, i) => {
            const jh = Math.min(92, Math.max(46, 36 + s.item.effortHours * 10));
            const x = 14 + i * 48;
            const y = 135 - jh;
            const isFocused = focusedId === s.item.id;
            return (
              <g
                key={s.item.id}
                transform={`translate(${x}, ${y})`}
                onClick={() => onSelect(s.item.id)}
                className="cursor-pointer"
                data-testid={`larder-jar-${s.item.id}`}
                data-state={s.state}
              >
                <rect x="2" y="10" width="38" height={jh - 10} rx="7" fill={glassFill} stroke={isFocused ? limeAccent : glassStroke} strokeWidth={isFocused ? 2.4 : 1.3} />
                <rect x="6" y="2" width="30" height="9" rx="3" fill={lidColor(s)} />
                <rect x="6" y={jh - 32} width="30" height="18" rx="2" fill={labelPaper} />
                <text x="21" y={jh - 20} textAnchor="middle" fill={labelInk} fontSize="7.5" fontWeight="700" fontFamily="monospace">
                  {s.item.ref.replace('JNL-', '')}
                </text>
              </g>
            );
          })}
        </g>

        {/* Main Slate Shelves (2 rows of 12 unsorted jars ordered by use-by date) */}
        {[0, 1].map((rowIdx) => {
          const rowItems = unsorted.slice(rowIdx * 12, rowIdx * 12 + 12);
          const shelfY = rowIdx === 0 ? 214 : 374;
          return (
            <g key={rowIdx} transform="translate(274, 0)">
              {rowIdx === 0 && (
                <text x="0" y="68" fill={isDark ? '#c6d1c6' : '#3a423b'} fontSize="11" fontWeight="700" letterSpacing="1.5">
                  MAIN SLATE SHELVES · ORDERED BY USE-BY DATE →
                </text>
              )}
              <rect x="0" y={shelfY} width="810" height="14" rx="3" fill={slateShelf} />
              <rect x="0" y={shelfY - 3} width="810" height="4" rx="2" fill={slateTop} />
              {rowItems.map((s, idx) => {
                const jh = Math.min(108, Math.max(48, 38 + s.item.effortHours * 11));
                const x = 14 + idx * 66;
                const y = shelfY - 3 - jh;
                const isFocused = focusedId === s.item.id;
                return (
                  <g
                    key={s.item.id}
                    transform={`translate(${x}, ${y})`}
                    onClick={() => onSelect(s.item.id)}
                    className="cursor-pointer"
                    role="button"
                    tabIndex={0}
                    aria-label={`${s.item.ref} ${s.item.title}`}
                    data-testid={`larder-jar-${s.item.id}`}
                    data-state={s.state}
                    data-score={s.valueDensity.toFixed(2)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelect(s.item.id);
                      }
                    }}
                  >
                    {/* Nested duplicate ghost jar behind keeper */}
                    {s.isDuplicateKeeper && (
                      <rect x="8" y="6" width="44" height={jh - 8} rx="7" fill="none" stroke={limeAccent} strokeWidth="1.2" strokeDasharray="3 2" opacity="0.7" />
                    )}
                    {/* Mould edge when past use-by */}
                    {s.isOff && (
                      <rect x="-2" y="8" width="48" height={jh - 6} rx="9" fill="none" stroke="#8c6d46" strokeWidth="2.5" strokeDasharray="4 3" opacity="0.75" />
                    )}
                    {/* Glass jar */}
                    <rect
                      x="2"
                      y="10"
                      width="44"
                      height={jh - 10}
                      rx="7"
                      fill={glassFill}
                      stroke={isFocused ? limeAccent : glassStroke}
                      strokeWidth={isFocused ? 2.5 : 1.3}
                    />
                    {/* Lid */}
                    <rect x="7" y="2" width="34" height="9" rx="3" fill={lidColor(s)} />
                    {/* Hand-written label tag */}
                    <rect x="6" y={jh - 36} width="36" height="22" rx="2" fill={labelPaper} />
                    <text x="24" y={jh - 24} textAnchor="middle" fill={labelInk} fontSize="7.5" fontWeight="700" fontFamily="monospace">
                      {s.item.ref.replace('JNL-', '')}
                    </text>
                    <text x="24" y={jh - 16} textAnchor="middle" fill="#57534e" fontSize="6.5" fontFamily="monospace">
                      {s.isOff ? 'OFF' : `${Math.round(s.daysUntilUseBy)}d`}
                    </text>
                  </g>
                );
              })}
            </g>
          );
        })}

        {/* Counter bottom: Capacity Plate + Freezer Drawer + Compost Bin */}
        <g transform="translate(36, 430)">
          {/* Capacity Plate */}
          <rect x="0" y="0" width="320" height="164" rx="12" fill={isDark ? '#1b201c' : '#e6ebe2'} stroke={slateTop} strokeWidth="1.2" />
          <text x="18" y="26" fill={isDark ? '#d4ded3' : '#2d352e'} fontSize="11" fontWeight="700" letterSpacing="1.5">
            CAPACITY PLATE
          </text>
          <g transform="translate(92, 96)">
            <circle cx="0" cy="0" r={plateR} fill="none" stroke={isDark ? '#333d35' : '#cbd5c8'} strokeWidth="10" />
            <circle
              cx="0"
              cy="0"
              r={plateR}
              fill="none"
              stroke={limeAccent}
              strokeWidth="10"
              strokeDasharray={`${plateCirc * platePct} ${plateCirc}`}
              transform="rotate(-90)"
              strokeLinecap="round"
            />
            <text x="0" y="-2" textAnchor="middle" fill={isDark ? '#f2f7f2' : '#1b211c'} fontSize="16" fontWeight="700" fontFamily="monospace">
              {doNowHours.toFixed(1)}h
            </text>
            <text x="0" y="14" textAnchor="middle" fill={isDark ? '#98a699' : '#58635a'} fontSize="9.5" fontFamily="monospace">
              of {capacityHours.toFixed(0)}h
            </text>
          </g>
          <text x="172" y="82" fill={isDark ? '#c6d1c6' : '#3a423b'} fontSize="12" fontWeight="600">
            {Math.round(platePct * 100)}% filled
          </text>
          <text x="172" y="102" fill={isDark ? '#8c9a8d' : '#5b665d'} fontSize="10.5">
            {(Math.max(0, capacityHours - doNowHours)).toFixed(1)}h remaining
          </text>
          <text x="172" y="122" fill={isDark ? '#8c9a8d' : '#5b665d'} fontSize="10">
            0/1 knapsack optimal
          </text>

          {/* Freezer Drawer (Deferred) */}
          <g transform="translate(346, 0)">
            <rect x="0" y="0" width="340" height="164" rx="12" fill={isDark ? '#182228' : '#e4eef2'} stroke="#64748b" strokeWidth="1.2" />
            <text x="18" y="26" fill={isDark ? '#bae6fd' : '#0369a1'} fontSize="11" fontWeight="700" letterSpacing="1.5">
              FREEZER DRAWER · DEFERRED ({deferred.length})
            </text>
            <rect x="130" y="42" width="80" height="6" rx="3" fill="#94a3b8" opacity="0.6" />
            {deferred.slice(0, 3).map((s, i) => (
              <g key={s.item.id} transform={`translate(18, ${62 + i * 30})`} onClick={() => onSelect(s.item.id)} className="cursor-pointer">
                <text x="0" y="14" fill={isDark ? '#e2e8f0' : '#1e293b'} fontSize="11" fontFamily="monospace" fontWeight="600">
                  {s.item.ref}
                </text>
                <text x="72" y="14" fill={isDark ? '#94a3b8' : '#475569'} fontSize="11">
                  {s.item.title.slice(0, 28)}
                </text>
              </g>
            ))}
          </g>

          {/* Compost Bin (Closed / Merged) */}
          <g transform="translate(712, 0)">
            <rect x="0" y="0" width="336" height="164" rx="12" fill={isDark ? '#1e1c18' : '#ece9e1'} stroke="#78716c" strokeWidth="1.2" />
            <text x="18" y="26" fill={isDark ? '#d6d3d1' : '#57534e'} fontSize="11" fontWeight="700" letterSpacing="1.5">
              COMPOST BIN · CLOSED ({closed.length})
            </text>
            {closed.slice(0, 3).map((s, i) => (
              <g key={s.item.id} transform={`translate(18, ${62 + i * 30})`} onClick={() => onSelect(s.item.id)} className="cursor-pointer">
                <text x="0" y="14" fill={isDark ? '#d6d3d1' : '#44403c'} fontSize="11" fontFamily="monospace" fontWeight="600">
                  {s.item.ref}
                </text>
                <text x="72" y="14" fill={isDark ? '#a8a29e' : '#78716c'} fontSize="11">
                  {s.approval ? 'Approved' : 'Awaiting 2nd review'}
                </text>
              </g>
            ))}
          </g>
        </g>
      </svg>
    </div>
  );
}
