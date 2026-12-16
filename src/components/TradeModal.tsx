import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  Coins,
  KeyRound,
  Lock,
  Minus,
  Plus,
  Sparkles,
  X,
} from 'lucide-react';
import { TranslationBundle } from '../i18n/translations';
import { BOARD_SPACES, COLOR_GROUP_HEX } from '../shared/boardData';
import { computeTradeValuation, groupHasBuildings } from '../shared/gameEngine';
import { GameState, Language, TradeOffer } from '../shared/types';
import { AvatarBadge } from './AvatarBadge';

interface TradeModalProps {
  state: GameState;
  myPlayerId: string;
  language: Language;
  t: TranslationBundle['game'];
  closeLabel: string;
  initialPartnerId?: string;
  counteringTrade?: TradeOffer | null;
  onPropose: (payload: {
    toPlayerId: string;
    offerCash: number;
    requestCash: number;
    offerProperties: number[];
    requestProperties: number[];
    offerJailCards: number;
    requestJailCards: number;
    counterTradeId?: string;
  }) => void;
  onClose: () => void;
}

export const TradeModal: React.FC<TradeModalProps> = ({
  state,
  myPlayerId,
  language,
  t,
  closeLabel,
  initialPartnerId,
  counteringTrade = null,
  onPropose,
  onClose,
}) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const me = state.players.find((p) => p.id === myPlayerId);
  const partners = state.players.filter((p) => !p.bankrupt && p.id !== myPlayerId);

  const defaultPartnerId = counteringTrade
    ? counteringTrade.fromPlayerId
    : initialPartnerId && partners.some((p) => p.id === initialPartnerId)
    ? initialPartnerId
    : partners[0]?.id ?? '';

  const [partnerId, setPartnerId] = useState(defaultPartnerId);
  const [offerCash, setOfferCash] = useState(counteringTrade ? counteringTrade.requestCash : 0);
  const [requestCash, setRequestCash] = useState(counteringTrade ? counteringTrade.offerCash : 0);
  const [offerProps, setOfferProps] = useState<number[]>(
    counteringTrade
      ? counteringTrade.requestProperties.filter((idx) => state.properties[idx]?.ownerId === myPlayerId)
      : []
  );
  const [requestProps, setRequestProps] = useState<number[]>(
    counteringTrade
      ? counteringTrade.offerProperties.filter(
          (idx) => state.properties[idx]?.ownerId === counteringTrade.fromPlayerId
        )
      : []
  );
  const [offerJailCards, setOfferJailCards] = useState(
    counteringTrade ? Math.min(me?.jailFreeCards ?? 0, counteringTrade.requestJailCards) : 0
  );
  const [requestJailCards, setRequestJailCards] = useState(
    counteringTrade ? counteringTrade.offerJailCards : 0
  );

  const partner = partners.find((p) => p.id === partnerId);
  const maxOfferCash = Math.max(0, me?.cash ?? 0);
  const maxRequestCash = Math.max(0, partner?.cash ?? 0);

  const myOwnedIndices = useMemo(
    () =>
      Object.entries(state.properties)
        .filter(([, prop]) => prop.ownerId === myPlayerId)
        .map(([idx]) => Number(idx)),
    [state.properties, myPlayerId]
  );

  const partnerOwnedIndices = useMemo(
    () =>
      Object.entries(state.properties)
        .filter(([, prop]) => prop.ownerId === partnerId)
        .map(([idx]) => Number(idx)),
    [state.properties, partnerId]
  );

  const toggleProp = (
    list: number[],
    setList: React.Dispatch<React.SetStateAction<number[]>>,
    idx: number
  ) => {
    setList(list.includes(idx) ? list.filter((i) => i !== idx) : [...list, idx]);
  };

  const clampCash = (val: number, max: number) =>
    Math.max(0, Math.min(max, Math.floor(Number.isFinite(val) ? val : 0)));

  const valuation = useMemo(
    () =>
      computeTradeValuation(state, {
        proposerId: myPlayerId,
        partnerId,
        offerCash: clampCash(offerCash, maxOfferCash),
        requestCash: clampCash(requestCash, maxRequestCash),
        offerProperties: offerProps,
        requestProperties: requestProps,
        offerJailCards,
        requestJailCards,
      }),
    [
      state,
      myPlayerId,
      partnerId,
      offerCash,
      maxOfferCash,
      requestCash,
      maxRequestCash,
      offerProps,
      requestProps,
      offerJailCards,
      requestJailCards,
    ]
  );

  const hasAnyItem =
    clampCash(offerCash, maxOfferCash) > 0 ||
    clampCash(requestCash, maxRequestCash) > 0 ||
    offerProps.length > 0 ||
    requestProps.length > 0 ||
    offerJailCards > 0 ||
    requestJailCards > 0;

  const isPhaseLocked = state.phase === 'auction' || state.phase === 'debt_resolution';

  const totalCombined = Math.max(1, valuation.offerValue + valuation.requestValue);
  const offerSharePct = Math.round((valuation.offerValue / totalCombined) * 100);

  const fairnessLabel =
    valuation.fairness === 'favorable'
      ? t.fairnessFavorable
      : valuation.fairness === 'generous'
      ? t.fairnessGenerous
      : t.fairnessBalanced;

  const fairnessColor =
    valuation.fairness === 'favorable'
      ? 'text-[#10B981] bg-[#10B981]/15 border-[#10B981]/40'
      : valuation.fairness === 'generous'
      ? 'text-[#F5C451] bg-[#F5C451]/15 border-[#F5C451]/40'
      : 'text-[#06B6D4] bg-[#06B6D4]/15 border-[#06B6D4]/40';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!partnerId || !hasAnyItem || isPhaseLocked) return;
    onPropose({
      toPlayerId: partnerId,
      offerCash: clampCash(offerCash, maxOfferCash),
      requestCash: clampCash(requestCash, maxRequestCash),
      offerProperties: offerProps,
      requestProperties: requestProps,
      offerJailCards: Math.max(0, Math.min(me?.jailFreeCards ?? 0, offerJailCards)),
      requestJailCards: Math.max(0, Math.min(partner?.jailFreeCards ?? 0, requestJailCards)),
      ...(counteringTrade ? { counterTradeId: counteringTrade.id } : {}),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-[#060B18]/80 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={counteringTrade ? t.counterOfferTitle : t.tradeTitle}
      data-testid="trade-negotiation-panel"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-3xl rounded-2xl bg-[#FFFDF9] dark:bg-[#101B36] border border-slate-200 dark:border-[#243258] shadow-2xl p-4 sm:p-6 space-y-4 max-h-[92vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#06B6D4] flex items-center justify-center text-white shrink-0 shadow-md">
              <ArrowLeftRight className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-bold font-display truncate">
                {counteringTrade ? t.counterOfferTitle : t.tradeTitle}
              </h3>
              {counteringTrade && partner && (
                <p className="text-[11px] font-semibold text-[#F5C451] truncate">
                  {t.tradePartner}: {partner.nickname}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-[#192852] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Partner Selector Cards */}
        <div className="space-y-1.5">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-300 block">
            {t.tradePartner}
          </span>
          <div className="flex flex-wrap gap-2">
            {partners.map((p) => {
              const selected = partnerId === p.id;
              const ownedCount = Object.values(state.properties).filter(
                (pr) => pr.ownerId === p.id
              ).length;
              const lockedByCounter = Boolean(counteringTrade && counteringTrade.fromPlayerId !== p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={lockedByCounter}
                  aria-pressed={selected}
                  onClick={() => {
                    setPartnerId(p.id);
                    setRequestProps([]);
                    setRequestJailCards(0);
                    setRequestCash((prev) => Math.min(prev, p.cash));
                  }}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-start transition-all cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                    selected
                      ? 'border-[#06B6D4] bg-[#06B6D4]/12 ring-2 ring-[#06B6D4]/30'
                      : 'border-slate-200 dark:border-[#243258] bg-slate-50/70 dark:bg-[#0A1124]/70 hover:border-slate-400'
                  }`}
                >
                  <AvatarBadge avatarId={p.avatarId} color={p.color} nickname={p.nickname} size="xs" />
                  <div className="leading-tight">
                    <div className="text-xs font-bold">{p.nickname}</div>
                    <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      ${p.cash} · {ownedCount} {t.properties}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {isPhaseLocked && (
          <div
            role="alert"
            className="rounded-xl px-3.5 py-2.5 bg-[#F5C451]/15 border border-[#F5C451]/45 text-xs font-semibold text-amber-700 dark:text-[#F5C451]"
          >
            {t.tradeLockedPhase}
          </div>
        )}

        {/* Live Exchange Preview & Deal Balance Gauge */}
        <div
          data-testid="trade-valuation-bar"
          className="rounded-xl border border-slate-200 dark:border-[#243258] bg-slate-50/80 dark:bg-[#0A1124]/80 p-3.5 space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#F5C451]" />
              {t.exchangeSummary}
            </span>
            <span className={`px-2.5 py-0.5 rounded-md border text-[11px] font-bold ${fairnessColor}`}>
              {fairnessLabel}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {t.offerValueLabel} ({me?.nickname})
              </div>
              <div className="font-mono font-bold text-sm text-[#06B6D4] tabular-nums">
                ${valuation.offerValue}
              </div>
              {offerProps.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-1">
                  {offerProps.map((idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white dark:bg-[#101B36] border border-slate-200 dark:border-[#243258] text-[10px] font-semibold"
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{
                          backgroundColor: BOARD_SPACES[idx]?.colorGroup
                            ? COLOR_GROUP_HEX[BOARD_SPACES[idx].colorGroup!]
                            : '#64748B',
                        }}
                      />
                      {BOARD_SPACES[idx]?.names[language]}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="text-end">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {t.requestValueLabel} ({partner?.nickname ?? ''})
              </div>
              <div className="font-mono font-bold text-sm text-[#10B981] tabular-nums">
                ${valuation.requestValue}
              </div>
              {requestProps.length > 0 && (
                <div className="flex flex-wrap justify-end gap-1 mt-1">
                  {requestProps.map((idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white dark:bg-[#101B36] border border-slate-200 dark:border-[#243258] text-[10px] font-semibold"
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{
                          backgroundColor: BOARD_SPACES[idx]?.colorGroup
                            ? COLOR_GROUP_HEX[BOARD_SPACES[idx].colorGroup!]
                            : '#64748B',
                        }}
                      />
                      {BOARD_SPACES[idx]?.names[language]}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div
            className="h-2 w-full rounded-full bg-[#10B981]/30 overflow-hidden flex"
            aria-hidden="true"
          >
            <div
              className="h-full bg-gradient-to-r from-[#7C3AED] to-[#06B6D4] transition-all duration-200"
              style={{ width: `${valuation.offerValue === 0 && valuation.requestValue === 0 ? 50 : offerSharePct}%` }}
            />
          </div>
        </div>

        {/* Two-Column Negotiation Board */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Offer Column */}
          <div className="rounded-xl border border-[#06B6D4]/35 bg-white/70 dark:bg-[#0A1124]/60 p-3.5 sm:p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-[#06B6D4]">{t.youOffer}</h4>
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                max ${maxOfferCash}
              </span>
            </div>

            {/* Cash Slider + Input + Quick Chips */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Coins className="w-4 h-4 text-[#F5C451] shrink-0" />
                <input
                  type="range"
                  aria-label={`${t.youOffer} ${t.cash} slider`}
                  min={0}
                  max={maxOfferCash}
                  step={10}
                  value={clampCash(offerCash, maxOfferCash)}
                  onChange={(e) => setOfferCash(Number(e.target.value))}
                  className="flex-1 accent-[#06B6D4] cursor-pointer"
                />
                <input
                  type="number"
                  aria-label={`${t.youOffer} ${t.cash}`}
                  min={0}
                  max={maxOfferCash}
                  value={offerCash}
                  onChange={(e) => setOfferCash(clampCash(Number(e.target.value), maxOfferCash))}
                  className="w-20 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-[#243258] bg-slate-50 dark:bg-[#101B36] text-xs font-mono font-bold tabular-nums text-end"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[25, 100, 250].map((inc) => (
                  <button
                    key={inc}
                    type="button"
                    disabled={maxOfferCash === 0}
                    onClick={() => setOfferCash((c) => clampCash(c + inc, maxOfferCash))}
                    className="px-2 py-1 rounded-md border border-slate-200 dark:border-[#243258] hover:border-[#06B6D4] text-[10px] font-mono font-bold cursor-pointer disabled:opacity-40"
                  >
                    +${inc}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setOfferCash(0)}
                  className="px-2 py-1 rounded-md border border-slate-200 dark:border-[#243258] hover:border-[#FB7185] text-[10px] font-semibold text-slate-500 dark:text-slate-300 cursor-pointer"
                >
                  {t.quickClear}
                </button>
              </div>
            </div>

            {/* Pardon Cards Stepper */}
            {(me?.jailFreeCards ?? 0) > 0 && (
              <div className="flex items-center justify-between text-xs py-1.5 px-2.5 rounded-lg bg-slate-100/80 dark:bg-[#101B36] border border-slate-200 dark:border-[#243258]">
                <span className="flex items-center gap-1.5 font-medium">
                  <KeyRound className="w-3.5 h-3.5 text-[#F5C451]" />
                  {t.pardonCards} ({me?.jailFreeCards})
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Decrease offered pardon cards"
                    onClick={() => setOfferJailCards((v) => Math.max(0, v - 1))}
                    className="p-1 rounded bg-white dark:bg-[#0A1124] border border-slate-300 dark:border-[#243258] cursor-pointer"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="w-5 text-center font-mono font-bold tabular-nums">
                    {offerJailCards}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase offered pardon cards"
                    onClick={() =>
                      setOfferJailCards((v) => Math.min(me?.jailFreeCards ?? 0, v + 1))
                    }
                    className="p-1 rounded bg-white dark:bg-[#0A1124] border border-slate-300 dark:border-[#243258] cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>
            )}

            {/* Offered Property Deeds */}
            <div className="space-y-1.5 max-h-44 overflow-y-auto pe-0.5">
              {myOwnedIndices.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-3 text-center border border-dashed border-slate-200 dark:border-[#243258] rounded-lg">
                  {t.noTradableProps}
                </p>
              ) : (
                myOwnedIndices.map((idx) => {
                  const sp = BOARD_SPACES[idx];
                  const prop = state.properties[idx];
                  const locked = groupHasBuildings(state, idx);
                  const checked = offerProps.includes(idx);
                  const completesForPartner = valuation.completesSetForPartner.includes(idx);

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={locked}
                      aria-pressed={checked}
                      onClick={() => toggleProp(offerProps, setOfferProps, idx)}
                      className={`w-full text-start px-2.5 py-2 rounded-lg border text-xs font-medium flex items-center gap-2 transition-colors ${
                        locked
                          ? 'opacity-45 border-slate-200 dark:border-[#243258] cursor-not-allowed'
                          : checked
                          ? 'border-[#06B6D4] bg-[#06B6D4]/12 cursor-pointer'
                          : 'border-slate-200 dark:border-[#243258] hover:border-slate-400 cursor-pointer'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-sm shrink-0"
                        style={{
                          backgroundColor: sp.colorGroup
                            ? COLOR_GROUP_HEX[sp.colorGroup]
                            : '#64748B',
                        }}
                      />
                      <span className="truncate flex-1">{sp.names[language]}</span>
                      {locked ? (
                        <span className="inline-flex items-center gap-0.5 text-[10px] text-[#FB7185] font-semibold shrink-0">
                          <Lock className="w-3 h-3" />
                          {t.lockedBuildingsTag}
                        </span>
                      ) : (
                        <>
                          {completesForPartner && (
                            <span className="text-[10px] text-[#F5C451] font-bold shrink-0">
                              ★
                            </span>
                          )}
                          {prop?.mortgaged && (
                            <span className="text-[10px] text-amber-500 font-semibold shrink-0">
                              {t.mortgagedTag}
                            </span>
                          )}
                          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                            ${sp.price ?? 0}
                          </span>
                          {checked && <Check className="w-3.5 h-3.5 text-[#06B6D4] shrink-0" />}
                        </>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Request Column */}
          <div className="rounded-xl border border-[#10B981]/35 bg-white/70 dark:bg-[#0A1124]/60 p-3.5 sm:p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-[#10B981]">{t.youRequest}</h4>
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                max ${maxRequestCash}
              </span>
            </div>

            {/* Cash Slider + Input + Quick Chips */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Coins className="w-4 h-4 text-[#10B981] shrink-0" />
                <input
                  type="range"
                  aria-label={`${t.youRequest} ${t.cash} slider`}
                  min={0}
                  max={maxRequestCash}
                  step={10}
                  value={clampCash(requestCash, maxRequestCash)}
                  onChange={(e) => setRequestCash(Number(e.target.value))}
                  className="flex-1 accent-[#10B981] cursor-pointer"
                />
                <input
                  type="number"
                  aria-label={`${t.youRequest} ${t.cash}`}
                  min={0}
                  max={maxRequestCash}
                  value={requestCash}
                  onChange={(e) => setRequestCash(clampCash(Number(e.target.value), maxRequestCash))}
                  className="w-20 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-[#243258] bg-slate-50 dark:bg-[#101B36] text-xs font-mono font-bold tabular-nums text-end"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[25, 100, 250].map((inc) => (
                  <button
                    key={inc}
                    type="button"
                    disabled={maxRequestCash === 0}
                    onClick={() => setRequestCash((c) => clampCash(c + inc, maxRequestCash))}
                    className="px-2 py-1 rounded-md border border-slate-200 dark:border-[#243258] hover:border-[#10B981] text-[10px] font-mono font-bold cursor-pointer disabled:opacity-40"
                  >
                    +${inc}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setRequestCash(0)}
                  className="px-2 py-1 rounded-md border border-slate-200 dark:border-[#243258] hover:border-[#FB7185] text-[10px] font-semibold text-slate-500 dark:text-slate-300 cursor-pointer"
                >
                  {t.quickClear}
                </button>
              </div>
            </div>

            {/* Pardon Cards Stepper */}
            {(partner?.jailFreeCards ?? 0) > 0 && (
              <div className="flex items-center justify-between text-xs py-1.5 px-2.5 rounded-lg bg-slate-100/80 dark:bg-[#101B36] border border-slate-200 dark:border-[#243258]">
                <span className="flex items-center gap-1.5 font-medium">
                  <KeyRound className="w-3.5 h-3.5 text-[#F5C451]" />
                  {t.pardonCards} ({partner?.jailFreeCards})
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Decrease requested pardon cards"
                    onClick={() => setRequestJailCards((v) => Math.max(0, v - 1))}
                    className="p-1 rounded bg-white dark:bg-[#0A1124] border border-slate-300 dark:border-[#243258] cursor-pointer"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="w-5 text-center font-mono font-bold tabular-nums">
                    {requestJailCards}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase requested pardon cards"
                    onClick={() =>
                      setRequestJailCards((v) => Math.min(partner?.jailFreeCards ?? 0, v + 1))
                    }
                    className="p-1 rounded bg-white dark:bg-[#0A1124] border border-slate-300 dark:border-[#243258] cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>
            )}

            {/* Requested Property Deeds */}
            <div className="space-y-1.5 max-h-44 overflow-y-auto pe-0.5">
              {partnerOwnedIndices.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-3 text-center border border-dashed border-slate-200 dark:border-[#243258] rounded-lg">
                  {t.noTradableProps}
                </p>
              ) : (
                partnerOwnedIndices.map((idx) => {
                  const sp = BOARD_SPACES[idx];
                  const prop = state.properties[idx];
                  const locked = groupHasBuildings(state, idx);
                  const checked = requestProps.includes(idx);
                  const completesForMe = valuation.completesSetForProposer.includes(idx);

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={locked}
                      aria-pressed={checked}
                      onClick={() => toggleProp(requestProps, setRequestProps, idx)}
                      className={`w-full text-start px-2.5 py-2 rounded-lg border text-xs font-medium flex items-center gap-2 transition-colors ${
                        locked
                          ? 'opacity-45 border-slate-200 dark:border-[#243258] cursor-not-allowed'
                          : checked
                          ? 'border-[#10B981] bg-[#10B981]/12 cursor-pointer'
                          : 'border-slate-200 dark:border-[#243258] hover:border-slate-400 cursor-pointer'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-sm shrink-0"
                        style={{
                          backgroundColor: sp.colorGroup
                            ? COLOR_GROUP_HEX[sp.colorGroup]
                            : '#64748B',
                        }}
                      />
                      <span className="truncate flex-1">{sp.names[language]}</span>
                      {locked ? (
                        <span className="inline-flex items-center gap-0.5 text-[10px] text-[#FB7185] font-semibold shrink-0">
                          <Lock className="w-3 h-3" />
                          {t.lockedBuildingsTag}
                        </span>
                      ) : (
                        <>
                          {completesForMe && (
                            <span className="px-1.5 py-0.5 rounded bg-[#F5C451]/15 text-[#D97706] dark:text-[#F5C451] text-[10px] font-bold shrink-0">
                              {t.completesSetBadge}
                            </span>
                          )}
                          {prop?.mortgaged && (
                            <span className="text-[10px] text-amber-500 font-semibold shrink-0">
                              {t.mortgagedTag}
                            </span>
                          )}
                          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                            ${sp.price ?? 0}
                          </span>
                          {checked && <Check className="w-3.5 h-3.5 text-[#10B981] shrink-0" />}
                        </>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Footer & Validation Hint */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-[#243258]">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {!hasAnyItem ? t.tradeEmptyHint : ''}
          </p>
          <div className="flex justify-end gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-[#243258] text-xs font-semibold cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={!partnerId || !hasAnyItem || isPhaseLocked}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#06B6D4] hover:brightness-110 disabled:opacity-40 text-white text-xs font-bold cursor-pointer shadow-md"
            >
              {counteringTrade ? t.sendCounterBtn : t.sendTrade}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
