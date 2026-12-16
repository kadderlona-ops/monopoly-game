import React from 'react';
import {
  Anchor,
  ArrowUpLeft,
  BadgeDollarSign,
  Briefcase,
  Gavel,
  Lock,
  Sparkles,
  TrainFront,
  Zap,
} from 'lucide-react';
import { TranslationBundle } from '../i18n/translations';
import { BOARD_SPACES, COLOR_GROUP_HEX } from '../shared/boardData';
import { BoardSpace, GameState, Language, PlayerState } from '../shared/types';
import { Dice3D } from './Dice3D';

interface GameBoardProps {
  state: GameState;
  displayPositions: Record<string, number>;
  myPlayerId: string;
  language: Language;
  t: TranslationBundle['game'];
  rollingAnim: boolean;
  reducedMotion?: boolean;
  justPurchasedSpace?: number | null;
  hoppingPlayerIds?: Record<string, boolean>;
  canSwitchTo3D?: boolean;
  onToggle3DMode?: () => void;
  onSelectSpace: (space: BoardSpace) => void;
  onRollDice: () => void;
  onBuyProperty: () => void;
  onDeclineProperty: () => void;
  onPlaceBid: (amount: number) => void;
  onPassAuction: () => void;
  onEndTurn: () => void;
  onPayBail: () => void;
  onUsePardon: () => void;
  onInspectLastCard?: () => void;
}

function getGridPlacement(index: number): {
  gridColumn: number;
  gridRow: number;
  side: 'bottom' | 'left' | 'top' | 'right' | 'corner';
} {
  if (index === 0) return { gridColumn: 11, gridRow: 11, side: 'corner' };
  if (index > 0 && index < 10) return { gridColumn: 11 - index, gridRow: 11, side: 'bottom' };
  if (index === 10) return { gridColumn: 1, gridRow: 11, side: 'corner' };
  if (index > 10 && index < 20) return { gridColumn: 1, gridRow: 11 - (index - 10), side: 'left' };
  if (index === 20) return { gridColumn: 1, gridRow: 1, side: 'corner' };
  if (index > 20 && index < 30) return { gridColumn: 1 + (index - 20), gridRow: 1, side: 'top' };
  if (index === 30) return { gridColumn: 11, gridRow: 1, side: 'corner' };
  return { gridColumn: 11, gridRow: 1 + (index - 30), side: 'right' };
}

export const GameBoard: React.FC<GameBoardProps> = ({
  state,
  displayPositions,
  myPlayerId,
  language,
  t,
  rollingAnim,
  reducedMotion = false,
  justPurchasedSpace = null,
  hoppingPlayerIds = {},
  canSwitchTo3D = false,
  onToggle3DMode,
  onSelectSpace,
  onRollDice,
  onBuyProperty,
  onDeclineProperty,
  onPlaceBid,
  onPassAuction,
  onEndTurn,
  onPayBail,
  onUsePardon,
  onInspectLastCard,
}) => {
  const currentPlayer = state.players[state.currentTurnIndex];
  const me = state.players.find((p) => p.id === myPlayerId);
  const isMyTurn = currentPlayer?.id === myPlayerId;
  const landedSpace = currentPlayer ? BOARD_SPACES[currentPlayer.position] : null;
  const canAffordLanded =
    Boolean(landedSpace?.price) && (currentPlayer?.cash ?? 0) >= (landedSpace?.price ?? 0);

  const auctionSpace = state.auction ? BOARD_SPACES[state.auction.spaceIndex] : null;
  const isAuctionBidder = Boolean(
    state.auction && state.auction.activeBidderIds.includes(myPlayerId)
  );
  const minBid10 = state.auction ? state.auction.highestBid + 10 : 10;
  const minBid50 = state.auction ? state.auction.highestBid + 50 : 50;

  const playersAtSpace = (spaceIndex: number): PlayerState[] =>
    state.players.filter(
      (p) => !p.bankrupt && (displayPositions[p.id] ?? p.position) === spaceIndex
    );

  const getContextHint = (): string => {
    if (state.phase === 'auction') return t.guideAuction;
    if (state.phase === 'awaiting_card') {
      return isMyTurn ? t.guideCard : `${state.pendingCard?.drawnBy ? currentPlayer?.nickname : ''} ${t.guideWaiting}`;
    }
    if (!isMyTurn) return `${currentPlayer?.nickname ?? ''} ${t.guideWaiting}`;
    if (state.phase === 'rolling') {
      if (currentPlayer?.inJail) return t.guideInJail;
      if (state.canRollAgain) return t.guideRollAgain;
      return t.guideRoll;
    }
    if (state.phase === 'awaiting_buy') return t.guideBuy;
    if (state.phase === 'debt_resolution') return t.guideDebt;
    return t.guideEndTurn;
  };

  const renderSpaceIcon = (space: BoardSpace) => {
    const cls = 'w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0';
    switch (space.type) {
      case 'go':
        return <ArrowUpLeft className={`${cls} text-[#17B890]`} />;
      case 'railroad':
        return <TrainFront className={`${cls} text-slate-500 dark:text-slate-300`} />;
      case 'utility':
        return <Zap className={`${cls} text-[#6941C6]`} />;
      case 'chance':
        return <Sparkles className={`${cls} text-[#F4C76B]`} />;
      case 'community':
        return <Briefcase className={`${cls} text-[#24D6C5]`} />;
      case 'tax':
        return <BadgeDollarSign className={`${cls} text-[#FF786F]`} />;
      case 'jail':
        return <Lock className={`${cls} text-[#F4C76B]`} />;
      case 'freeparking':
        return <Anchor className={`${cls} text-[#17B890]`} />;
      case 'gotojail':
        return <Lock className={`${cls} text-[#FF786F]`} />;
      default:
        return null;
    }
  };

  return (
    <div className="w-full space-y-2">
      {canSwitchTo3D && onToggle3DMode && (
        <div className="flex justify-end">
          <button
            type="button"
            data-testid="toggle-2d-3d-btn"
            onClick={onToggle3DMode}
            className="px-3 py-1.5 rounded-xl bg-[#FFF8EA] dark:bg-[#18223D] border border-[#DCE3F0] dark:border-[#27355A] hover:border-[#24D6C5] text-xs font-bold cursor-pointer"
          >
            {t.view3D}
          </button>
        </div>
      )}
      <div
        dir="ltr"
        data-testid="monopoly-board"
        className="w-full max-w-[710px] aspect-square mx-auto rounded-2xl border-2 border-[#DCE3F0] dark:border-[#27355A] bg-gradient-to-br from-[#F3F6FB] to-[#DCE3F0] dark:from-[#0B1120] dark:to-[#18223D] p-1 sm:p-1.5 shadow-[0_20px_50px_rgba(11,17,32,0.45)] grid gap-[2px] select-none"
        style={{
          gridTemplateColumns: '1.42fr repeat(9, minmax(0, 1fr)) 1.42fr',
          gridTemplateRows: '1.42fr repeat(9, minmax(0, 1fr)) 1.42fr',
        }}
      >
      {BOARD_SPACES.map((space) => {
        const placement = getGridPlacement(space.index);
        const prop = state.properties[space.index];
        const owner = prop?.ownerId ? state.players.find((p) => p.id === prop.ownerId) : null;
        const tokensHere = playersAtSpace(space.index);
        const groupHex = space.colorGroup ? COLOR_GROUP_HEX[space.colorGroup] : null;
        const isCurrentSpot = currentPlayer?.position === space.index;
        const isJustBought = justPurchasedSpace === space.index;

        const barPositionCls =
          placement.side === 'bottom'
            ? 'top-0 inset-x-0 h-2 sm:h-2.5'
            : placement.side === 'top'
            ? 'bottom-0 inset-x-0 h-2 sm:h-2.5'
            : placement.side === 'left'
            ? 'right-0 inset-y-0 w-2 sm:w-2.5'
            : placement.side === 'right'
            ? 'left-0 inset-y-0 w-2 sm:w-2.5'
            : '';

        const edgePaddingCls =
          placement.side === 'bottom' && space.type === 'property'
            ? 'pt-2 sm:pt-2.5'
            : placement.side === 'top' && space.type === 'property'
            ? 'pb-2 sm:pb-2.5'
            : placement.side === 'left' && space.type === 'property'
            ? 'pr-2 sm:pr-2.5'
            : placement.side === 'right' && space.type === 'property'
            ? 'pl-2 sm:pl-2.5'
            : '';

        const specialTileBg =
          space.type === 'chance'
            ? 'bg-gradient-to-br from-[#F5F3FF] to-[#EDE9FE] dark:from-[#1D153B] dark:to-[#131938]'
            : space.type === 'community'
            ? 'bg-gradient-to-br from-[#ECFEFF] to-[#E6FFFA] dark:from-[#0C293B] dark:to-[#101B36]'
            : space.type === 'go'
            ? 'bg-gradient-to-br from-[#FFFBEB] to-[#ECFDF5] dark:from-[#1A2238] dark:to-[#0E292A]'
            : 'bg-[#FFFDF9] dark:bg-[#101B36]';

        return (
          <button
            key={space.index}
            type="button"
            onClick={() => onSelectSpace(space)}
            aria-label={`${space.names[language]}${space.price ? ` $${space.price}` : ''}`}
            style={{
              gridColumn: placement.gridColumn,
              gridRow: placement.gridRow,
            }}
            className={`relative rounded-[5px] border transition-all flex flex-col items-center justify-between p-0.5 sm:p-1 ${edgePaddingCls} ${specialTileBg} text-center overflow-hidden cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] ${
              isCurrentSpot
                ? 'border-[#F5C451] ring-2 ring-[#F5C451]/70 z-10'
                : 'border-slate-300/80 dark:border-[#243258] hover:border-[#06B6D4]'
            } ${prop?.mortgaged ? 'opacity-55' : ''}`}
          >
            {/* Animated Purchase Ring Burst */}
            {isJustBought && (
              <span
                className="absolute inset-1 rounded-md border-2 border-[#10B981] animate-purchase-pulse pointer-events-none z-20"
                aria-hidden="true"
              />
            )}

            {/* Color Group Header Strip */}
            {groupHex && space.type === 'property' && (
              <div
                className={`absolute ${barPositionCls} shadow-inner`}
                style={{ backgroundColor: groupHex }}
                aria-hidden="true"
              />
            )}

            {/* 3D-Styled Houses / Hotel Models */}
            {prop && prop.houses > 0 && (
              <div className="z-10 flex items-center justify-center gap-0.5 pt-0.5">
                {prop.houses === 5 ? (
                  <span
                    title={t.hotelBuilt}
                    className="px-1 py-0.5 rounded-[3px] bg-gradient-to-b from-[#F5C451] to-[#D97706] border-b-2 border-[#92400E] text-[#0B1426] text-[7px] sm:text-[8px] font-extrabold leading-none shadow-sm"
                  >
                    H
                  </span>
                ) : (
                  Array.from({ length: prop.houses }, (_, i) => (
                    <span
                      key={i}
                      className="w-1.5 h-2 sm:w-2 sm:h-2 rounded-t-[2px] bg-gradient-to-b from-emerald-400 to-emerald-600 border-b-2 border-emerald-800 shadow-xs"
                      aria-hidden="true"
                    />
                  ))
                )}
              </div>
            )}

            {/* Space Name & Icon */}
            <div className="flex-1 w-full flex flex-col items-center justify-center gap-0.5 px-0.5 min-h-0">
              {renderSpaceIcon(space)}
              <span
                className={`${
                  placement.side === 'corner' ? 'block' : 'hidden sm:block'
                } text-[6.5px] sm:text-[8.5px] font-semibold leading-[1.08] text-slate-800 dark:text-slate-100 line-clamp-2 w-full`}
              >
                {space.names[language]}
              </span>
            </div>

            {/* Price or Tax + Owner Dot */}
            <div className="w-full flex items-center justify-center gap-0.5 leading-none">
              {(space.price || space.taxAmount) && (
                <span className="text-[7px] sm:text-[8px] font-mono font-semibold text-slate-500 dark:text-slate-300 tabular-nums">
                  ${space.price ?? space.taxAmount}
                </span>
              )}
              {owner && (
                <span
                  className="w-2 h-2 rounded-full border border-white dark:border-[#101B36] shrink-0 shadow-xs"
                  style={{ backgroundColor: owner.color }}
                  title={owner.nickname}
                />
              )}
            </div>

            {/* 3D Player Tokens */}
            {tokensHere.length > 0 && (
              <div className="absolute inset-x-0 bottom-0.5 flex flex-wrap items-end justify-center gap-0.5 pointer-events-none px-0.5 z-20">
                {tokensHere.map((pl) => (
                  <span
                    key={pl.id}
                    className={`token-3d w-3.5 h-3.5 sm:w-[18px] sm:h-[18px] rounded-full border-2 border-white flex items-center justify-center text-[7px] sm:text-[8.5px] font-extrabold text-white ${
                      hoppingPlayerIds[pl.id] ? 'token-hop' : ''
                    }`}
                    style={{
                      background: `radial-gradient(circle at 30% 30%, rgba(255,255,255,0.45), transparent 55%), ${pl.color}`,
                    }}
                    title={pl.nickname}
                  >
                    {pl.nickname.slice(0, 1).toUpperCase()}
                  </span>
                ))}
              </div>
            )}
          </button>
        );
      })}

      {/* Center 9x9 Arena */}
      <div
        dir={language === 'ar' ? 'rtl' : 'ltr'}
        style={{ gridColumn: '2 / 11', gridRow: '2 / 11' }}
        className="rounded-xl bg-gradient-to-br from-[#F6F8FC] via-[#EDF2FA] to-[#E6ECF8] dark:from-[#0E1833] dark:via-[#0B1426] dark:to-[#131C3A] border border-slate-300/80 dark:border-[#243258] p-1.5 sm:p-4 flex flex-col items-center justify-between text-center relative overflow-hidden shadow-inner"
      >
        {/* Top Turn Banner + Contextual Hint */}
        <div className="w-full flex flex-col items-center gap-0.5 sm:gap-1 z-10">
          <div className="flex items-center gap-1.5 sm:gap-2 text-[9px] sm:text-xs font-semibold text-slate-500 dark:text-slate-300">
            <span>
              {t.turnLabel} #{state.turnNumber}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-display font-bold tracking-wider text-[#7C3AED] dark:text-[#F5C451]">
              MONOPOLY ONLINE
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 mt-0.5">
            <span
              className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full ring-2 ring-white/40"
              style={{ backgroundColor: currentPlayer?.color }}
            />
            <span className="text-xs sm:text-base font-bold text-slate-900 dark:text-white">
              {isMyTurn ? t.yourTurn : currentPlayer?.nickname}
            </span>
          </div>

          <p className="text-[10px] sm:text-xs text-slate-600 dark:text-slate-300 max-w-[230px] sm:max-w-[300px] leading-tight sm:leading-snug line-clamp-2">
            {getContextHint()}
          </p>
        </div>

        {/* Center 3D Dice, Decorative Deck Stacks, or Live Auction Controls */}
        <div className="flex flex-col items-center gap-1.5 sm:gap-2.5 my-auto z-10 w-full">
          {state.phase === 'auction' && state.auction && auctionSpace ? (
            <div className="w-full max-w-[290px] rounded-2xl bg-white/95 dark:bg-[#101B36]/95 border border-[#F5C451]/70 p-3.5 shadow-xl space-y-2.5">
              <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-[#D97706] dark:text-[#F5C451]">
                <Gavel className="w-3.5 h-3.5" />
                <span>{t.auctionTitle}</span>
              </div>
              <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                {auctionSpace.names[language]}
              </div>
              <div className="text-xs font-mono font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                {state.auction.highestBidderId
                  ? `$${state.auction.highestBid} · ${
                      state.players.find((p) => p.id === state.auction?.highestBidderId)?.nickname
                    }`
                  : t.noBidsYet}
              </div>
              {isAuctionBidder && me && (
                <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                  <button
                    type="button"
                    disabled={me.cash < minBid10}
                    onClick={() => onPlaceBid(minBid10)}
                    className="px-3 py-1.5 rounded-lg bg-[#10B981] hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
                  >
                    +${10} (${minBid10})
                  </button>
                  <button
                    type="button"
                    disabled={me.cash < minBid50}
                    onClick={() => onPlaceBid(minBid50)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#06B6D4] hover:bg-cyan-500 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
                  >
                    +${50}
                  </button>
                  <button
                    type="button"
                    onClick={onPassAuction}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 text-xs font-bold cursor-pointer"
                  >
                    {t.passBid}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="w-full flex items-center justify-center gap-4 sm:gap-7">
                {/* Chance Mini Stack (hidden on xs) */}
                <div className="hidden sm:flex flex-col items-center gap-1 opacity-80">
                  <div className="w-12 h-16 rounded-lg bg-gradient-to-br from-[#7C3AED] to-[#D97706] border border-[#F5C451]/70 shadow-md -rotate-6 flex items-center justify-center">
                    <Sparkles className="w-5 h-5 text-[#F5C451]" />
                  </div>
                  <span className="text-[9px] font-bold text-[#7C3AED] dark:text-[#C4B5FD]">
                    {state.chanceDeck.length}
                  </span>
                </div>

                <Dice3D
                  values={state.lastDice}
                  rolling={rollingAnim}
                  reducedMotion={reducedMotion}
                />

                {/* Treasury Mini Stack (hidden on xs) */}
                <div className="hidden sm:flex flex-col items-center gap-1 opacity-80">
                  <div className="w-12 h-16 rounded-lg bg-gradient-to-br from-[#06B6D4] to-[#10B981] border border-cyan-200/60 shadow-md rotate-6 flex items-center justify-center">
                    <Briefcase className="w-5 h-5 text-white" />
                  </div>
                  <span className="text-[9px] font-bold text-[#0891B2] dark:text-[#67E8F9]">
                    {state.communityDeck.length}
                  </span>
                </div>
              </div>

              {state.lastCard && !state.pendingCard && (
                <button
                  type="button"
                  onClick={() => onInspectLastCard?.()}
                  aria-label={`${t.viewLastCard}: ${state.lastCard.titles[language]}`}
                  className="max-w-[195px] sm:max-w-[260px] rounded-xl px-2 sm:px-3 py-1 sm:py-1.5 bg-white/90 dark:bg-[#101B36]/90 border border-slate-200 dark:border-[#243258] hover:border-[#06B6D4] text-[10px] sm:text-xs shadow-sm text-start transition-colors cursor-pointer"
                >
                  <div className="font-bold text-[#7C3AED] dark:text-[#F5C451] truncate">
                    {state.lastCard.titles[language]}
                  </div>
                  <div className="text-slate-600 dark:text-slate-300 text-[9px] sm:text-[10px] leading-snug line-clamp-1 sm:line-clamp-2 mt-0.5">
                    {state.lastCard.descriptions[language]}
                  </div>
                </button>
              )}
            </>
          )}
        </div>

        {/* Center Primary Turn Controls */}
        <div className="w-full flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 z-10">
          {isMyTurn && state.phase === 'rolling' && (
            <>
              <button
                type="button"
                disabled={rollingAnim}
                onClick={onRollDice}
                className="px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#06B6D4] hover:brightness-110 disabled:opacity-60 text-white text-xs sm:text-sm font-bold shadow-lg cursor-pointer"
              >
                {rollingAnim ? t.rolling : t.rollDice}
              </button>
              {currentPlayer?.inJail && (
                <>
                  <button
                    type="button"
                    disabled={currentPlayer.cash < 50}
                    onClick={onPayBail}
                    className="px-3.5 py-2.5 rounded-xl border border-[#F5C451]/60 bg-[#F5C451]/10 text-amber-700 dark:text-[#F5C451] text-xs font-bold disabled:opacity-40 cursor-pointer"
                  >
                    {t.payBail}
                  </button>
                  {currentPlayer.jailFreeCards > 0 && (
                    <button
                      type="button"
                      onClick={onUsePardon}
                      className="px-3.5 py-2.5 rounded-xl bg-[#10B981] hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                    >
                      {t.usePardon}
                    </button>
                  )}
                </>
              )}
            </>
          )}

          {isMyTurn && state.phase === 'awaiting_buy' && landedSpace && (
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                disabled={!canAffordLanded}
                onClick={onBuyProperty}
                title={!canAffordLanded ? `${t.buyFor} $${landedSpace.price}` : undefined}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#10B981] to-[#06B6D4] hover:brightness-110 disabled:opacity-40 text-white text-xs sm:text-sm font-bold shadow-md cursor-pointer"
              >
                {t.buyFor} ${landedSpace.price}
              </button>
              <button
                type="button"
                onClick={onDeclineProperty}
                className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white/80 dark:bg-[#101B36] hover:border-[#F5C451] text-xs sm:text-sm font-bold cursor-pointer"
              >
                {t.auctionBtn}
              </button>
            </div>
          )}

          {isMyTurn && state.phase === 'action' && (
            <button
              type="button"
              onClick={onEndTurn}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#F4C76B] to-[#F59E0B] hover:brightness-105 text-[#10172A] text-xs sm:text-sm font-extrabold shadow-md cursor-pointer"
            >
              {t.endTurn}
            </button>
          )}
        </div>
      </div>
    </div>
    </div>
  );
};
