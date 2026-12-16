import crypto from 'node:crypto';
import { BOARD_SPACES, getGroupSpaceIndices } from '../shared/boardData';
import {
  canBuildOnSpace,
  canSellHouseOnSpace,
  getMortgageValue,
  ownsFullGroup,
} from '../shared/gameEngine';
import { GameAction, GameState, TradeOffer } from '../shared/types';

function nextActionId(prefix: string): string {
  return `bot_${prefix}_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`;
}

export function decideNextBotAction(state: GameState): {
  playerId: string;
  action: GameAction;
} | null {
  if (state.status !== 'playing') return null;

  // 1. Check pending trades directed at bots
  const pendingBotTrade = state.trades.find((t) => {
    if (t.status !== 'pending') return false;
    const recipient = state.players.find((p) => p.id === t.toPlayerId);
    return recipient && recipient.isBot && !recipient.bankrupt;
  });
  if (pendingBotTrade) {
    const accept = evaluateTradeForBot(state, pendingBotTrade);
    return {
      playerId: pendingBotTrade.toPlayerId,
      action: {
        type: 'RESPOND_TRADE',
        actionId: nextActionId('tr'),
        tradeId: pendingBotTrade.id,
        accept,
      },
    };
  }

  // 2. Auction phase: any active bot bidder acts
  if (state.phase === 'auction' && state.auction) {
    const auction = state.auction;
    const botBidders = auction.activeBidderIds
      .map((id) => state.players.find((p) => p.id === id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p && p.isBot && !p.bankrupt));

    // Wait until a bot isn't already the highest bidder, or is the last bidder
    const botToAct = botBidders.find((b) => b.id !== auction.highestBidderId);
    if (botToAct) {
      const space = BOARD_SPACES[auction.spaceIndex];
      const maxWilling = Math.min(
        Math.floor((space?.price ?? 100) * 1.05),
        Math.max(0, botToAct.cash - 100)
      );
      const nextBid = auction.highestBid === 0 ? 20 : auction.highestBid + 15;
      if (nextBid <= maxWilling && nextBid <= botToAct.cash) {
        return {
          playerId: botToAct.id,
          action: {
            type: 'PLACE_BID',
            actionId: nextActionId('bid'),
            amount: nextBid,
          },
        };
      }
      return {
        playerId: botToAct.id,
        action: {
          type: 'PASS_AUCTION',
          actionId: nextActionId('pass'),
        },
      };
    }
    return null;
  }

  // 3. Current turn player if bot
  const current = state.players[state.currentTurnIndex];
  if (!current || !current.isBot || current.bankrupt) return null;

  if (state.phase === 'rolling') {
    if (current.inJail) {
      if (current.jailFreeCards > 0) {
        return {
          playerId: current.id,
          action: { type: 'USE_JAIL_CARD', actionId: nextActionId('jcard') },
        };
      }
      if (current.cash > 450) {
        return {
          playerId: current.id,
          action: { type: 'PAY_JAIL_FINE', actionId: nextActionId('jfine') },
        };
      }
    }
    return {
      playerId: current.id,
      action: { type: 'ROLL_DICE', actionId: nextActionId('roll') },
    };
  }

  if (state.phase === 'awaiting_card' && state.pendingCard) {
    return {
      playerId: current.id,
      action: { type: 'CONFIRM_CARD', actionId: nextActionId('card') },
    };
  }

  if (state.phase === 'awaiting_buy') {
    const space = BOARD_SPACES[current.position];
    const price = space?.price ?? 0;
    const completesGroup =
      space?.colorGroup &&
      getGroupSpaceIndices(space.colorGroup).filter(
        (idx) => idx !== space.index && state.properties[idx]?.ownerId === current.id
      ).length ===
        getGroupSpaceIndices(space.colorGroup).length - 1;

    const reserve = completesGroup ? 0 : 120;
    if (price > 0 && current.cash >= price + reserve) {
      return {
        playerId: current.id,
        action: { type: 'BUY_PROPERTY', actionId: nextActionId('buy') },
      };
    }
    return {
      playerId: current.id,
      action: { type: 'DECLINE_PROPERTY', actionId: nextActionId('dec') },
    };
  }

  if (state.phase === 'debt_resolution' && state.pendingDebt) {
    if (current.cash >= state.pendingDebt.amount) {
      return {
        playerId: current.id,
        action: { type: 'SETTLE_DEBT', actionId: nextActionId('settle') },
      };
    }
    // Try selling a house first
    for (const idxStr of Object.keys(state.properties)) {
      const idx = Number(idxStr);
      if (canSellHouseOnSpace(state, current.id, idx).allowed) {
        return {
          playerId: current.id,
          action: { type: 'SELL_HOUSE', actionId: nextActionId('sellh'), spaceIndex: idx },
        };
      }
    }
    // Try mortgaging a property
    for (const [idxStr, prop] of Object.entries(state.properties)) {
      const idx = Number(idxStr);
      const space = BOARD_SPACES[idx];
      if (prop.ownerId === current.id && !prop.mortgaged && getMortgageValue(space) > 0) {
        const groupHasHouses =
          space.colorGroup &&
          getGroupSpaceIndices(space.colorGroup).some(
            (gIdx) => (state.properties[gIdx]?.houses ?? 0) > 0
          );
        if (!groupHasHouses) {
          return {
            playerId: current.id,
            action: { type: 'MORTGAGE_PROPERTY', actionId: nextActionId('mort'), spaceIndex: idx },
          };
        }
      }
    }
    return {
      playerId: current.id,
      action: { type: 'DECLARE_BANKRUPTCY', actionId: nextActionId('bank') },
    };
  }

  if (state.phase === 'action') {
    // Try building a house if bot has plenty of cash reserve
    for (const idxStr of Object.keys(state.properties)) {
      const idx = Number(idxStr);
      const space = BOARD_SPACES[idx];
      if (
        space?.houseCost &&
        current.cash - space.houseCost >= 250 &&
        canBuildOnSpace(state, current.id, idx).allowed
      ) {
        return {
          playerId: current.id,
          action: { type: 'BUILD_HOUSE', actionId: nextActionId('build'), spaceIndex: idx },
        };
      }
    }
    return {
      playerId: current.id,
      action: { type: 'END_TURN', actionId: nextActionId('end') },
    };
  }

  return null;
}

function evaluateTradeForBot(state: GameState, trade: TradeOffer): boolean {
  let receivedValue = trade.offerCash + trade.offerJailCards * 50;
  let givenValue = trade.requestCash + trade.requestJailCards * 50;

  for (const idx of trade.offerProperties) {
    const space = BOARD_SPACES[idx];
    receivedValue += space?.price ?? 100;
    if (space?.colorGroup) {
      const othersOwned = getGroupSpaceIndices(space.colorGroup).filter(
        (gIdx) => gIdx !== idx && state.properties[gIdx]?.ownerId === trade.toPlayerId
      ).length;
      if (othersOwned === getGroupSpaceIndices(space.colorGroup).length - 1) {
        receivedValue += 140; // completes monopoly
      }
    }
  }

  for (const idx of trade.requestProperties) {
    const space = BOARD_SPACES[idx];
    givenValue += (space?.price ?? 100) * 1.15;
    if (space?.colorGroup && ownsFullGroup(state, trade.toPlayerId, space.colorGroup)) {
      givenValue += 400; // reluctant to break a monopoly
    }
  }

  return receivedValue >= givenValue;
}
