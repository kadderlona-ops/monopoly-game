import React, { useEffect } from 'react';
import { Building2, Home, Info, X } from 'lucide-react';
import { TranslationBundle } from '../i18n/translations';
import { COLOR_GROUP_HEX } from '../shared/boardData';
import {
  canBuildOnSpace,
  canSellHouseOnSpace,
  getMortgageValue,
  getUnmortgageCost,
  ownsFullGroup,
} from '../shared/gameEngine';
import { BoardSpace, GameState, Language } from '../shared/types';

interface PropertyModalProps {
  space: BoardSpace;
  state: GameState;
  myPlayerId: string;
  language: Language;
  t: TranslationBundle['game'];
  closeLabel: string;
  onAction: (action: {
    type: 'BUILD_HOUSE' | 'SELL_HOUSE' | 'MORTGAGE_PROPERTY' | 'UNMORTGAGE_PROPERTY';
    spaceIndex: number;
  }) => void;
  onClose: () => void;
}

export const PropertyModal: React.FC<PropertyModalProps> = ({
  space,
  state,
  myPlayerId,
  language,
  t,
  closeLabel,
  onAction,
  onClose,
}) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const prop = state.properties[space.index];
  const owner = prop?.ownerId ? state.players.find((p) => p.id === prop.ownerId) : null;
  const isMyTurn = state.players[state.currentTurnIndex]?.id === myPlayerId;
  const isMine = prop?.ownerId === myPlayerId;
  const hasMonopoly = Boolean(
    owner && space.colorGroup && ownsFullGroup(state, owner.id, space.colorGroup)
  );

  const buildCheck = canBuildOnSpace(state, myPlayerId, space.index);
  const sellCheck = canSellHouseOnSpace(state, myPlayerId, space.index);
  const canBuild = isMyTurn && isMine && buildCheck.allowed;
  const canSell = isMyTurn && isMine && sellCheck.allowed;
  const canMortgage = isMyTurn && isMine && prop && !prop.mortgaged && prop.houses === 0;
  const canUnmortgage =
    isMyTurn &&
    isMine &&
    prop &&
    prop.mortgaged &&
    (state.players.find((p) => p.id === myPlayerId)?.cash ?? 0) >= getUnmortgageCost(space);

  const headerBg = space.colorGroup ? COLOR_GROUP_HEX[space.colorGroup] : '#1E293B';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1120]/84"
      role="dialog"
      aria-modal="true"
      aria-label={space.names[language]}
    >
      <div className="w-full max-w-sm rounded-2xl overflow-hidden bg-[#FFF8EA] dark:bg-[#10172A] border border-[#DCE3F0] dark:border-[#27355A] shadow-2xl">
        <div
          className="px-5 py-4 text-white flex items-center justify-between"
          style={{ backgroundColor: headerBg }}
        >
          <div>
            <div className="text-[11px] font-semibold opacity-90">{t.propertyInspector}</div>
            <h3 className="text-lg font-bold leading-tight">{space.names[language]}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="p-1.5 rounded-lg bg-black/25 hover:bg-black/40 text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-sm text-[#10172A] dark:text-[#FFF8EA]">
          <div className="flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-300">{t.owner}</span>
            <span className="font-bold flex items-center gap-2">
              {owner ? (
                <>
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: owner.color }}
                  />
                  <span>{owner.nickname}</span>
                </>
              ) : (
                <span className="text-[#17B890]">{t.unowned}</span>
              )}
            </span>
          </div>

          {prop && prop.houses > 0 && (
            <div className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-[#17B890]/12 border border-[#17B890]/35 text-[#17B890] font-semibold">
              <span>{prop.houses === 5 ? t.hotelBuilt : t.buildingsCount}</span>
              <span className="font-mono font-bold">
                {prop.houses === 5 ? '1 Hotel' : `${prop.houses}/4`}
              </span>
            </div>
          )}

          {prop?.mortgaged && (
            <div className="px-3 py-1.5 rounded-lg bg-[#F4C76B]/15 border border-[#F4C76B]/35 text-amber-700 dark:text-[#F4C76B] text-xs font-bold text-center">
              {t.mortgagedTag}
            </div>
          )}

          {space.price && (
            <div className="space-y-2 border-t border-[#DCE3F0] dark:border-[#27355A] pt-3">
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-300">{t.price}</span>
                <span className="font-mono font-bold tabular-nums">${space.price}</span>
              </div>

              {space.type === 'property' && space.rent && (
                <>
                  <div className="space-y-1 text-xs pt-1">
                    {['Base', '1 House', '2 Houses', '3 Houses', '4 Houses', 'Hotel'].map(
                      (label, idx) => {
                        const rentAmt =
                          idx === 0 && hasMonopoly ? space.rent![0] * 2 : space.rent![idx];
                        return (
                          <div
                            key={label}
                            className={`flex justify-between py-0.5 ${
                              prop && prop.houses === idx && prop.ownerId
                                ? 'font-bold text-[#6941C6] dark:text-[#F4C76B]'
                                : 'text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            <span>
                              {label}
                              {idx === 0 && hasMonopoly ? ' (2× Set)' : ''}
                            </span>
                            <span className="font-mono tabular-nums">${rentAmt}</span>
                          </div>
                        );
                      }
                    )}
                  </div>
                  <div className="flex items-start gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                    <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#24D6C5]" />
                    <span>{t.monopolyRentNote}</span>
                  </div>
                </>
              )}

              {space.type === 'railroad' && space.rent && (
                <div className="space-y-1 text-xs pt-1 text-slate-600 dark:text-slate-300">
                  {[1, 2, 3, 4].map((cnt, idx) => (
                    <div key={cnt} className="flex justify-between">
                      <span>{cnt} Rail</span>
                      <span className="font-mono tabular-nums">${space.rent![idx]}</span>
                    </div>
                  ))}
                </div>
              )}

              {space.type === 'utility' && (
                <div className="text-xs text-slate-600 dark:text-slate-300 pt-1">
                  1 Utility = 4× Dice · 2 Utilities = 10× Dice
                </div>
              )}

              {space.houseCost && (
                <div className="flex justify-between text-xs pt-2 border-t border-[#DCE3F0] dark:border-[#27355A]">
                  <span className="text-slate-500 dark:text-slate-300">{t.houseCost}</span>
                  <span className="font-mono font-semibold tabular-nums">${space.houseCost}</span>
                </div>
              )}

              <div className="flex justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-300">{t.mortgageVal}</span>
                <span className="font-mono font-semibold tabular-nums">${getMortgageValue(space)}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-300">{t.unmortgageCost}</span>
                <span className="font-mono font-semibold tabular-nums">${getUnmortgageCost(space)}</span>
              </div>
            </div>
          )}

          {isMine && prop && (
            <div className="space-y-2 pt-2 border-t border-[#DCE3F0] dark:border-[#27355A]">
              {!canBuild && space.type === 'property' && buildCheck.reason && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {buildCheck.reason}
                </p>
              )}
              <div className="grid grid-cols-2 gap-2">
                {space.type === 'property' && (
                  <>
                    <button
                      type="button"
                      disabled={!canBuild}
                      title={!canBuild ? buildCheck.reason : undefined}
                      onClick={() => onAction({ type: 'BUILD_HOUSE', spaceIndex: space.index })}
                      className="py-2 px-3 rounded-xl bg-[#17B890] hover:brightness-110 disabled:opacity-35 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {prop.houses === 4 ? <Building2 className="w-3.5 h-3.5" /> : <Home className="w-3.5 h-3.5" />}
                      <span>{t.build}</span>
                    </button>
                    <button
                      type="button"
                      disabled={!canSell}
                      title={!canSell ? sellCheck.reason : undefined}
                      onClick={() => onAction({ type: 'SELL_HOUSE', spaceIndex: space.index })}
                      className="py-2 px-3 rounded-xl border border-[#DCE3F0] dark:border-[#27355A] disabled:opacity-35 text-xs font-bold cursor-pointer"
                    >
                      {t.sellHouse}
                    </button>
                  </>
                )}
                {!prop.mortgaged ? (
                  <button
                    type="button"
                    disabled={!canMortgage}
                    onClick={() => onAction({ type: 'MORTGAGE_PROPERTY', spaceIndex: space.index })}
                    className="col-span-2 py-2 px-3 rounded-xl border border-[#F4C76B]/45 text-amber-700 dark:text-[#F4C76B] disabled:opacity-35 text-xs font-bold cursor-pointer"
                  >
                    {t.mortgage} (+${getMortgageValue(space)})
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!canUnmortgage}
                    onClick={() => onAction({ type: 'UNMORTGAGE_PROPERTY', spaceIndex: space.index })}
                    className="col-span-2 py-2 px-3 rounded-xl bg-[#3987FF] hover:brightness-110 disabled:opacity-35 text-white text-xs font-bold cursor-pointer"
                  >
                    {t.unmortgage} (-${getUnmortgageCost(space)})
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
