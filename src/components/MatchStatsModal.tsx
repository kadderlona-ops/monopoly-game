import React, { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Building2, Crown, TrendingUp, X } from 'lucide-react';
import { TranslationBundle } from '../i18n/translations';
import { STARTING_CASH } from '../shared/gameEngine';
import {
  buildAssetBreakdownSeries,
  buildNetWorthSeries,
  buildPropertyAcquiredSeries,
  buildPropertyOwnedSeries,
  computeMatchSummaryStats,
  formatCurrencyCompact,
  formatMatchDuration,
} from '../shared/matchStats';
import { GameState, ThemeMode } from '../shared/types';
import { AvatarBadge } from './AvatarBadge';

interface MatchStatsModalProps {
  state: GameState;
  t: TranslationBundle['results'];
  theme: ThemeMode;
  onClose: () => void;
}

type PropertyChartMode = 'owned' | 'acquired' | 'mix';

interface CustomTooltipPayloadItem {
  dataKey?: unknown;
  name?: string | number;
  value?: unknown;
  color?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  label?: string | number;
  payload?: readonly CustomTooltipPayloadItem[];
  isCurrency?: boolean;
  playerMap: Record<string, { nickname: string; color: string }>;
}

const ChartTooltipCard: React.FC<CustomTooltipProps> = ({
  active,
  label,
  payload,
  isCurrency = false,
  playerMap,
}) => {
  if (!active || !payload || payload.length === 0) return null;

  const sorted = [...payload].sort((a, b) => Number(b.value ?? 0) - Number(a.value ?? 0));

  return (
    <div className="rounded-xl bg-[#FFFDF9]/95 dark:bg-[#0B1220]/95 border border-slate-200 dark:border-[#243258] shadow-xl px-3.5 py-2.5 text-xs min-w-[168px]">
      <div className="font-mono font-semibold text-slate-500 dark:text-slate-400 pb-1.5 mb-1.5 border-b border-slate-200/80 dark:border-[#243258]">
        {label}
      </div>
      <div className="space-y-1">
        {sorted.map((entry, idx) => {
          const key =
            typeof entry.dataKey === 'string' || typeof entry.dataKey === 'number'
              ? String(entry.dataKey)
              : String(entry.name ?? idx);
          const playerInfo = playerMap[key];
          const displayName = playerInfo?.nickname ?? String(entry.name ?? key);
          const dotColor = playerInfo?.color ?? entry.color ?? '#06B6D4';
          const val = Number(entry.value ?? 0);
          return (
            <div key={key} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200 font-medium truncate max-w-[120px]">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: dotColor }}
                />
                <span className="truncate">{displayName}</span>
              </span>
              <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-[#F8FAFC]">
                {isCurrency ? `$${val.toLocaleString()}` : val}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const MatchStatsModal: React.FC<MatchStatsModalProps> = ({
  state,
  t,
  theme,
  onClose,
}) => {
  const [propertyMode, setPropertyMode] = useState<PropertyChartMode>('owned');
  const [selectedIds, setSelectedIds] = useState<string[] | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const reducedMotion =
    typeof document !== 'undefined' &&
    (document.documentElement.classList.contains('reduced-motion') ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

  const summary = useMemo(() => computeMatchSummaryStats(state), [state]);
  const netWorthSeries = useMemo(
    () => buildNetWorthSeries(state, t.startLabel),
    [state, t.startLabel]
  );
  const ownedSeries = useMemo(
    () => buildPropertyOwnedSeries(state, t.startLabel),
    [state, t.startLabel]
  );
  const acquiredSeries = useMemo(
    () => buildPropertyAcquiredSeries(state, t.startLabel),
    [state, t.startLabel]
  );
  const assetMixSeries = useMemo(() => buildAssetBreakdownSeries(state), [state]);

  const playerMap = useMemo(() => {
    const map: Record<string, { nickname: string; color: string }> = {};
    for (const p of state.players) {
      map[p.id] = { nickname: p.nickname, color: p.color };
    }
    return map;
  }, [state.players]);

  const activePlayerIds = useMemo(() => {
    if (!selectedIds || selectedIds.length === 0) {
      return state.players.map((p) => p.id);
    }
    return selectedIds;
  }, [selectedIds, state.players]);

  const visiblePlayers = useMemo(
    () => summary.players.filter((p) => activePlayerIds.includes(p.id)),
    [summary.players, activePlayerIds]
  );

  const togglePlayerFilter = (playerId: string) => {
    if (!selectedIds) {
      setSelectedIds([playerId]);
      return;
    }
    if (selectedIds.includes(playerId)) {
      const next = selectedIds.filter((id) => id !== playerId);
      setSelectedIds(next.length === 0 || next.length === state.players.length ? null : next);
    } else {
      const next = [...selectedIds, playerId];
      setSelectedIds(next.length === state.players.length ? null : next);
    }
  };

  const isDark = theme === 'dark';
  const gridStroke = isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(148, 163, 184, 0.28)';
  const tickColor = isDark ? '#94A3B8' : '#64748B';
  const refStroke = isDark ? 'rgba(245, 196, 81, 0.45)' : 'rgba(217, 119, 6, 0.5)';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#060B18]/80"
      role="dialog"
      aria-modal="true"
      aria-labelledby="match-stats-title"
      data-testid="match-stats-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-5xl max-h-[92vh] rounded-3xl bg-[#FFFDF9] dark:bg-[#101B36] border border-slate-200 dark:border-[#243258] shadow-2xl flex flex-col overflow-hidden text-slate-900 dark:text-[#F8FAFC]">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-200 dark:border-[#243258] flex items-start sm:items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-[#06B6D4] shrink-0" />
              <h2
                id="match-stats-title"
                className="text-base sm:text-xl font-bold font-display leading-snug"
              >
                {t.statsModalTitle}
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-[#94A3B8] mt-0.5 leading-snug">
              {t.statsModalSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeModal}
            data-testid="close-stats-btn"
            className="p-2 rounded-xl border border-slate-200 dark:border-[#243258] text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#192852] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-6 space-y-4 overflow-y-auto">
          {/* KPI Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-slate-200 dark:bg-[#243258] rounded-2xl overflow-hidden border border-slate-200 dark:border-[#243258]">
            <div className="p-3 sm:p-3.5 space-y-1 bg-slate-50 dark:bg-[#0C142B]">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
                <TrendingUp className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                <span className="truncate">{t.peakNetWorth}</span>
              </div>
              <div className="text-base sm:text-xl font-mono font-bold tabular-nums text-[#10B981]">
                ${(summary.peakWorthLeader?.value ?? STARTING_CASH).toLocaleString()}
              </div>
              {summary.peakWorthLeader && (
                <div className="text-xs text-slate-600 dark:text-slate-300 truncate flex items-center gap-1.5">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: summary.peakWorthLeader.color }}
                  />
                  <span className="truncate">{summary.peakWorthLeader.nickname}</span>
                </div>
              )}
            </div>

            <div className="p-3 sm:p-3.5 space-y-1 bg-slate-50 dark:bg-[#0C142B]">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
                <Building2 className="w-3.5 h-3.5 text-[#06B6D4] shrink-0" />
                <span className="truncate">{t.mostProperties}</span>
              </div>
              <div className="text-base sm:text-xl font-mono font-bold tabular-nums">
                {summary.mostPropertiesLeader?.value ?? 0}{' '}
                <span className="text-xs font-sans font-medium text-slate-500 dark:text-slate-400">
                  {t.propertiesOwned}
                </span>
              </div>
              {summary.mostPropertiesLeader && (
                <div className="text-xs text-slate-600 dark:text-slate-300 truncate flex items-center gap-1.5">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: summary.mostPropertiesLeader.color }}
                  />
                  <span className="truncate">{summary.mostPropertiesLeader.nickname}</span>
                </div>
              )}
            </div>

            <div className="p-3 sm:p-3.5 space-y-1 bg-slate-50 dark:bg-[#0C142B]">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
                <Crown className="w-3.5 h-3.5 text-[#F5C451] shrink-0" />
                <span className="truncate">{t.topLandlord}</span>
              </div>
              <div className="text-base sm:text-xl font-mono font-bold tabular-nums text-[#F5C451]">
                ${(summary.topLandlord?.value ?? 0).toLocaleString()}
              </div>
              {summary.topLandlord && (
                <div className="text-xs text-slate-600 dark:text-slate-300 truncate flex items-center gap-1.5">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: summary.topLandlord.color }}
                  />
                  <span className="truncate">{summary.topLandlord.nickname}</span>
                </div>
              )}
            </div>

            <div className="p-3 sm:p-3.5 space-y-1 bg-slate-50 dark:bg-[#0C142B]">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8] truncate">
                {t.matchActivity}
              </div>
              <div className="text-base sm:text-xl font-mono font-bold tabular-nums">
                {summary.totalTurns}{' '}
                <span className="text-xs font-sans font-medium text-slate-500 dark:text-slate-400">
                  {t.turnsPlayed}
                </span>
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums truncate">
                {formatMatchDuration(summary.durationMs)} · {summary.totalHousesBuilt}{' '}
                {t.buildingsLabel} · {summary.totalTrades} {t.tradesLabel}
              </div>
            </div>
          </div>

          {/* Player Series Filter Bar */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedIds(null)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                !selectedIds
                  ? 'bg-[#7C3AED]/15 border-[#7C3AED] text-[#7C3AED] dark:text-[#C4B5FD]'
                  : 'border-slate-200 dark:border-[#243258] text-slate-600 dark:text-slate-300 hover:border-slate-400 dark:hover:border-slate-500'
              }`}
            >
              {t.allPlayers}
            </button>
            {summary.players.map((p) => {
              const isSelected = activePlayerIds.includes(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => togglePlayerFilter(p.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'border-slate-300 dark:border-[#334579] bg-slate-100/80 dark:bg-[#162347] text-slate-900 dark:text-[#F8FAFC]'
                      : 'border-slate-200/70 dark:border-[#243258]/60 opacity-45 hover:opacity-80 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: p.color }}
                  />
                  <span>{p.nickname}</span>
                  <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                    ${p.finalNetWorth.toLocaleString()}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Net Worth Growth Over Time */}
            <section
              data-testid="net-worth-chart"
              className="rounded-2xl border border-slate-200 dark:border-[#243258] bg-slate-50/50 dark:bg-[#0A1124]/60 p-3.5 sm:p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-bold text-slate-800 dark:text-[#F8FAFC]">
                  {t.netWorthOverTime}
                </h3>
                <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-[#94A3B8] shrink-0">
                  {t.startingBaseline}
                </span>
              </div>

              <div className="h-[215px] sm:h-[235px] w-full min-w-0" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={netWorthSeries}
                    margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
                  >
                    <defs>
                      {visiblePlayers.map((p) => (
                        <linearGradient
                          key={`nw-grad-${p.id}`}
                          id={`nw-grad-${p.id}`}
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop offset="5%" stopColor={p.color} stopOpacity={0.22} />
                          <stop offset="95%" stopColor={p.color} stopOpacity={0.01} />
                        </linearGradient>
                      ))}
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: tickColor, fontSize: 11 }}
                      tickLine={false}
                      axisLine={{ stroke: gridStroke }}
                      padding={{ left: 8, right: 8 }}
                      interval="preserveStartEnd"
                      minTickGap={14}
                    />
                    <YAxis
                      tickFormatter={formatCurrencyCompact}
                      tick={{ fill: tickColor, fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                      width={50}
                    />
                    <ReferenceLine
                      y={STARTING_CASH}
                      stroke={refStroke}
                      strokeDasharray="4 4"
                    />
                    <Tooltip
                      content={({ active, payload, label }) => (
                        <ChartTooltipCard
                          active={active}
                          label={label}
                          payload={payload}
                          isCurrency
                          playerMap={playerMap}
                        />
                      )}
                    />
                    {visiblePlayers.map((p) => (
                      <Area
                        key={p.id}
                        type="monotone"
                        dataKey={p.id}
                        name={p.nickname}
                        stroke={p.color}
                        strokeWidth={p.isWinner ? 2.8 : 2}
                        fillOpacity={1}
                        fill={`url(#nw-grad-${p.id})`}
                        dot={netWorthSeries.length <= 16 ? { r: 2.5, fill: p.color } : false}
                        activeDot={{ r: 4.5, strokeWidth: 0, fill: p.color }}
                        isAnimationActive={!reducedMotion}
                      />
                    ))}
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </section>

            {/* Property Acquisitions Over Time */}
            <section
              data-testid="properties-chart"
              className="rounded-2xl border border-slate-200 dark:border-[#243258] bg-slate-50/50 dark:bg-[#0A1124]/60 p-3.5 sm:p-4 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-800 dark:text-[#F8FAFC]">
                  {t.propertiesOverTime}
                </h3>
                <div className="inline-flex rounded-lg border border-slate-200 dark:border-[#243258] p-0.5 bg-white dark:bg-[#101B36]">
                  {(
                    [
                      ['owned', t.ownedTimelineMode],
                      ['acquired', t.acquiredCumulativeMode],
                      ['mix', t.assetMixMode],
                    ] as const
                  ).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setPropertyMode(mode)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        propertyMode === mode
                          ? 'bg-[#06B6D4] text-white'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="h-[215px] sm:h-[235px] w-full min-w-0" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  {propertyMode === 'mix' ? (
                    <BarChart
                      data={assetMixSeries.filter((row) => activePlayerIds.includes(row.playerId))}
                      margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                      <XAxis
                        dataKey="nickname"
                        tick={{ fill: tickColor, fontSize: 11 }}
                        tickLine={false}
                        axisLine={{ stroke: gridStroke }}
                      />
                      <YAxis
                        tickFormatter={formatCurrencyCompact}
                        tick={{ fill: tickColor, fontSize: 11 }}
                        tickLine={false}
                        axisLine={false}
                        width={50}
                      />
                      <Tooltip
                        content={({ active, payload, label }) => (
                          <ChartTooltipCard
                            active={active}
                            label={label}
                            payload={payload}
                            isCurrency
                            playerMap={{
                              cash: { nickname: t.cashLabel, color: '#10B981' },
                              propertyValue: { nickname: t.propertyValLabel, color: '#06B6D4' },
                              buildingValue: { nickname: t.buildingValLabel, color: '#7C3AED' },
                            }}
                          />
                        )}
                      />
                      <Bar
                        dataKey="cash"
                        name={t.cashLabel}
                        stackId="wealth"
                        fill="#10B981"
                        radius={[0, 0, 0, 0]}
                        isAnimationActive={!reducedMotion}
                      />
                      <Bar
                        dataKey="propertyValue"
                        name={t.propertyValLabel}
                        stackId="wealth"
                        fill="#06B6D4"
                        radius={[0, 0, 0, 0]}
                        isAnimationActive={!reducedMotion}
                      />
                      <Bar
                        dataKey="buildingValue"
                        name={t.buildingValLabel}
                        stackId="wealth"
                        fill="#7C3AED"
                        radius={[4, 4, 0, 0]}
                        isAnimationActive={!reducedMotion}
                      />
                    </BarChart>
                  ) : (
                    <LineChart
                      data={propertyMode === 'owned' ? ownedSeries : acquiredSeries}
                      margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                      <XAxis
                        dataKey="label"
                        tick={{ fill: tickColor, fontSize: 11 }}
                        tickLine={false}
                        axisLine={{ stroke: gridStroke }}
                        padding={{ left: 8, right: 8 }}
                        interval="preserveStartEnd"
                        minTickGap={14}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fill: tickColor, fontSize: 11 }}
                        tickLine={false}
                        axisLine={false}
                        width={32}
                      />
                      <Tooltip
                        content={({ active, payload, label }) => (
                          <ChartTooltipCard
                            active={active}
                            label={label}
                            payload={payload}
                            playerMap={playerMap}
                          />
                        )}
                      />
                      {visiblePlayers.map((p) => (
                        <Line
                          key={p.id}
                          type="stepAfter"
                          dataKey={p.id}
                          name={p.nickname}
                          stroke={p.color}
                          strokeWidth={p.isWinner ? 2.8 : 2}
                          dot={ownedSeries.length <= 16 ? { r: 2.5, fill: p.color } : false}
                          activeDot={{ r: 4.5, strokeWidth: 0, fill: p.color }}
                          isAnimationActive={!reducedMotion}
                        />
                      ))}
                    </LineChart>
                  )}
                </ResponsiveContainer>
              </div>
              {propertyMode === 'mix' && (
                <div className="flex flex-wrap items-center justify-end gap-4 text-[11px] text-slate-600 dark:text-slate-300 pt-0.5">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#10B981]" />
                    <span>{t.cashLabel}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#06B6D4]" />
                    <span>{t.propertyValLabel}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#7C3AED]" />
                    <span>{t.buildingValLabel}</span>
                  </span>
                </div>
              )}
            </section>
          </div>

          {/* Detailed Player Comparison Table */}
          <div
            data-testid="stats-player-table"
            className="rounded-2xl border border-slate-200 dark:border-[#243258] overflow-x-auto"
          >
            <table className="w-full text-xs sm:text-sm border-collapse min-w-[600px]">
              <thead>
                <tr className="bg-slate-50/90 dark:bg-[#0A1124]/85 border-b border-slate-200 dark:border-[#243258] text-slate-500 dark:text-[#94A3B8] text-[11px] uppercase tracking-wider">
                  <th className="py-2 px-4 text-start font-semibold">{t.playerColumn}</th>
                  <th className="py-2 px-3 text-end font-semibold">{t.peakColumn}</th>
                  <th className="py-2 px-3 text-end font-semibold">{t.finalColumn}</th>
                  <th className="py-2 px-3 text-end font-semibold">{t.growthColumn}</th>
                  <th className="py-2 px-3 text-end font-semibold">{t.boughtColumn}</th>
                  <th className="py-2 px-3 text-end font-semibold">{t.buildingsLabel}</th>
                  <th className="py-2 px-3 text-end font-semibold">{t.rentEarnedColumn}</th>
                  <th className="py-2 px-4 text-end font-semibold">{t.rentPaidColumn}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-[#243258]">
                {summary.players.map((p) => {
                  const deltaPrefix = p.netWorthDelta > 0 ? '+' : '';
                  const deltaClass =
                    p.netWorthDelta > 0
                      ? 'text-[#10B981]'
                      : p.netWorthDelta < 0
                      ? 'text-rose-500'
                      : 'text-slate-500 dark:text-slate-400';
                  return (
                    <tr
                      key={p.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-[#162347]/50 transition-colors"
                    >
                      <td className="py-2 px-4">
                        <div className="flex items-center gap-2.5">
                          <AvatarBadge
                            avatarId={p.avatarId}
                            color={p.color}
                            nickname={p.nickname}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="font-semibold flex items-center gap-1.5">
                              <span className="truncate">{p.nickname}</span>
                              {p.isWinner && (
                                <Crown className="w-3.5 h-3.5 text-[#F5C451] shrink-0" />
                              )}
                            </div>
                            {p.bankrupt && (
                              <span className="text-[11px] text-rose-500 font-medium">
                                {t.bankruptTag}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-2 px-3 text-end font-mono tabular-nums">
                        ${p.peakNetWorth.toLocaleString()}
                      </td>
                      <td className="py-2 px-3 text-end font-mono font-bold tabular-nums">
                        ${p.finalNetWorth.toLocaleString()}
                      </td>
                      <td className={`py-2 px-3 text-end font-mono font-semibold tabular-nums ${deltaClass}`}>
                        {deltaPrefix}
                        {p.growthPct}%
                      </td>
                      <td className="py-2 px-3 text-end font-mono tabular-nums">
                        {p.propertiesBought}
                      </td>
                      <td className="py-2 px-3 text-end font-mono tabular-nums">
                        {p.housesBuilt}
                      </td>
                      <td className="py-2 px-3 text-end font-mono tabular-nums text-[#10B981]">
                        ${p.rentCollected.toLocaleString()}
                      </td>
                      <td className="py-2 px-4 text-end font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        ${p.rentPaid.toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
