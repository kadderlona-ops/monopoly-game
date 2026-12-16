import { BOARD_SPACES, getGroupSpaceIndices } from './boardData';
import { ALL_CARDS_BY_ID, CHANCE_CARDS, COMMUNITY_CARDS } from './cards';
import {
  BoardSpace,
  ColorGroup,
  GameAction,
  GameEvent,
  GameState,
  Language,
  PlayerState,
  PlayerTurnSnapshot,
  PropertyState,
  TokenType,
  TradeOffer,
  TurnStatSnapshot,
} from './types';

export const STARTING_CASH = 1500;
export const GO_SALARY = 200;
export const JAIL_SPACE_INDEX = 10;
export const JAIL_FINE = 50;
export const MAX_BANK_HOUSES = 32;
export const MAX_BANK_HOTELS = 12;

export interface ActionResult {
  ok: boolean;
  error?: string;
  state: GameState;
}

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function shuffleArray<T>(items: T[], rng: () => number = Math.random): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function createInitialGameState(
  roomId: string,
  players: Array<{
    id: string;
    nickname: string;
    avatarId: string;
    tokenId?: TokenType;
    color: string;
    isBot: boolean;
    isHost: boolean;
    isReady: boolean;
    connected: boolean;
  }>,
  rng: () => number = Math.random
): GameState {
  const properties: Record<number, PropertyState> = {};
  for (const space of BOARD_SPACES) {
    if (space.type === 'property' || space.type === 'railroad' || space.type === 'utility') {
      properties[space.index] = {
        ownerId: null,
        houses: 0,
        mortgaged: false,
      };
    }
  }

  const playerStates: PlayerState[] = players.map((p) => ({
    ...p,
    cash: STARTING_CASH,
    position: 0,
    inJail: false,
    jailTurns: 0,
    jailFreeCards: 0,
    bankrupt: false,
    doublesCount: 0,
    stats: {
      turnsTaken: 0,
      propertiesBought: 0,
      rentPaid: 0,
      rentCollected: 0,
      housesBuilt: 0,
      tradesCompleted: 0,
    },
  }));

  const initialState: GameState = {
    roomId,
    status: 'playing',
    players: playerStates,
    currentTurnIndex: 0,
    turnNumber: 1,
    phase: 'rolling',
    lastDice: null,
    canRollAgain: false,
    pendingCard: null,
    lastCard: null,
    properties,
    auction: null,
    trades: [],
    pendingDebt: null,
    chanceDeck: shuffleArray(
      CHANCE_CARDS.map((c) => c.id),
      rng
    ),
    communityDeck: shuffleArray(
      COMMUNITY_CARDS.map((c) => c.id),
      rng
    ),
    events: [
      {
        id: makeId('ev'),
        timestamp: Date.now(),
        type: 'system',
        message: {
          en: 'Match started! Every tycoon begins with $1,500.',
          fr: 'La partie commence ! Chaque joueur débute avec $1,500.',
          ar: 'بدأت المباراة! يبدأ كل لاعب بمبلغ $1,500.',
        },
      },
    ],
    winnerId: null,
    startedAt: Date.now(),
    finishedAt: null,
    processedActionIds: [],
    statsHistory: [],
  };

  upsertTurnSnapshot(initialState, 0);
  return initialState;
}

function cloneState(state: GameState): GameState {
  return JSON.parse(JSON.stringify(state)) as GameState;
}

function addEvent(
  state: GameState,
  type: GameEvent['type'],
  message: Record<Language, string>,
  playerId?: string
): void {
  state.events.unshift({
    id: makeId('ev'),
    timestamp: Date.now(),
    type,
    message,
    playerId,
  });
  if (state.events.length > 60) {
    state.events = state.events.slice(0, 60);
  }
}

export function ownsFullGroup(state: GameState, playerId: string, group: ColorGroup): boolean {
  const indices = getGroupSpaceIndices(group);
  return indices.every((idx) => state.properties[idx]?.ownerId === playerId);
}

export function countOwnedInGroup(state: GameState, playerId: string, group: ColorGroup): number {
  const indices = getGroupSpaceIndices(group);
  return indices.filter((idx) => state.properties[idx]?.ownerId === playerId).length;
}

export function computeRent(
  state: GameState,
  spaceIndex: number,
  diceSum: number,
  multiplier = 1
): number {
  const space = BOARD_SPACES[spaceIndex];
  const prop = state.properties[spaceIndex];
  if (!space || !prop || !prop.ownerId || prop.mortgaged) return 0;

  if (space.type === 'railroad') {
    const ownedCount = countOwnedInGroup(state, prop.ownerId, 'railroad');
    const rentIdx = Math.max(0, Math.min(3, ownedCount - 1));
    const base = space.rent?.[rentIdx] ?? 25;
    return base * multiplier;
  }

  if (space.type === 'utility') {
    const ownedCount = countOwnedInGroup(state, prop.ownerId, 'utility');
    const factor = ownedCount >= 2 || multiplier > 1 ? 10 : 4;
    return Math.max(1, diceSum) * factor;
  }

  if (space.type === 'property' && space.rent && space.colorGroup) {
    if (prop.houses > 0) {
      return space.rent[Math.min(5, prop.houses)] ?? space.rent[0];
    }
    const base = space.rent[0];
    if (ownsFullGroup(state, prop.ownerId, space.colorGroup)) {
      return base * 2;
    }
    return base;
  }

  return 0;
}

export function calculatePlayerNetWorth(state: GameState, playerId: string): number {
  const player = state.players.find((p) => p.id === playerId);
  if (!player) return 0;
  let total = player.cash;
  for (const [idxStr, prop] of Object.entries(state.properties)) {
    if (prop.ownerId === playerId) {
      const idx = Number(idxStr);
      const space = BOARD_SPACES[idx];
      if (!space) continue;
      if (prop.mortgaged) {
        total += Math.floor((space.price ?? 0) / 2);
      } else {
        total += space.price ?? 0;
      }
      if (prop.houses > 0 && space.houseCost) {
        total += prop.houses * space.houseCost;
      }
    }
  }
  return total;
}

export function buildTurnSnapshot(state: GameState, turn: number): TurnStatSnapshot {
  const players: Record<string, PlayerTurnSnapshot> = {};
  const ownedCounts: Record<string, number> = {};
  const houseCounts: Record<string, number> = {};

  for (const prop of Object.values(state.properties)) {
    if (prop.ownerId) {
      ownedCounts[prop.ownerId] = (ownedCounts[prop.ownerId] ?? 0) + 1;
      houseCounts[prop.ownerId] = (houseCounts[prop.ownerId] ?? 0) + (prop.houses ?? 0);
    }
  }

  for (const player of state.players) {
    players[player.id] = {
      netWorth: player.bankrupt ? 0 : calculatePlayerNetWorth(state, player.id),
      cash: player.cash,
      propertiesOwned: ownedCounts[player.id] ?? 0,
      propertiesAcquiredTotal: player.stats.propertiesBought,
      housesTotal: houseCounts[player.id] ?? 0,
    };
  }

  return {
    turn,
    timestamp: Date.now(),
    players,
  };
}

function upsertTurnSnapshot(state: GameState, turn: number): void {
  if (!state.statsHistory) {
    state.statsHistory = [];
  }
  const snapshot = buildTurnSnapshot(state, turn);
  const existingIdx = state.statsHistory.findIndex((entry) => entry.turn === turn);
  if (existingIdx >= 0) {
    state.statsHistory[existingIdx] = snapshot;
  } else {
    state.statsHistory.push(snapshot);
  }
  if (state.statsHistory.length > 240) {
    const first = state.statsHistory[0];
    const recent = state.statsHistory.slice(-160);
    const middle = state.statsHistory.slice(1, -160).filter((_, idx) => idx % 2 === 0);
    state.statsHistory = [first, ...middle, ...recent];
  }
}

export function getMortgageValue(space: BoardSpace): number {
  return Math.floor((space.price ?? 0) / 2);
}

export function getUnmortgageCost(space: BoardSpace): number {
  return Math.ceil((space.price ?? 0) * 0.55);
}

export function getRemainingBuildingSupply(state: GameState): { houses: number; hotels: number } {
  let usedHouses = 0;
  let usedHotels = 0;
  for (const prop of Object.values(state.properties)) {
    if (prop.houses === 5) {
      usedHotels += 1;
    } else if (prop.houses > 0) {
      usedHouses += prop.houses;
    }
  }
  return {
    houses: Math.max(0, MAX_BANK_HOUSES - usedHouses),
    hotels: Math.max(0, MAX_BANK_HOTELS - usedHotels),
  };
}

export function canBuildOnSpace(
  state: GameState,
  playerId: string,
  spaceIndex: number
): { allowed: boolean; reason?: string } {
  const space = BOARD_SPACES[spaceIndex];
  const prop = state.properties[spaceIndex];
  const player = state.players.find((p) => p.id === playerId);
  if (!space || !prop || !player) return { allowed: false, reason: 'Invalid property' };
  if (space.type !== 'property' || !space.colorGroup || !space.houseCost) {
    return { allowed: false, reason: 'Cannot build on this space' };
  }
  if (prop.ownerId !== playerId) return { allowed: false, reason: 'Not property owner' };
  if (prop.mortgaged) return { allowed: false, reason: 'Property is mortgaged' };
  if (prop.houses >= 5) return { allowed: false, reason: 'Hotel already built' };
  if (player.cash < space.houseCost) return { allowed: false, reason: 'Insufficient funds' };

  const supply = getRemainingBuildingSupply(state);
  if (prop.houses === 4 && supply.hotels <= 0) {
    return { allowed: false, reason: 'No hotels left in bank' };
  }
  if (prop.houses < 4 && supply.houses <= 0) {
    return { allowed: false, reason: 'No houses left in bank' };
  }

  const groupIndices = getGroupSpaceIndices(space.colorGroup);
  if (!groupIndices.every((idx) => state.properties[idx]?.ownerId === playerId)) {
    return { allowed: false, reason: 'Must own entire color set' };
  }
  if (groupIndices.some((idx) => state.properties[idx]?.mortgaged)) {
    return { allowed: false, reason: 'Group has mortgaged property' };
  }
  const minHouses = Math.min(...groupIndices.map((idx) => state.properties[idx]?.houses ?? 0));
  if (prop.houses > minHouses) {
    return { allowed: false, reason: 'Must build evenly across color group' };
  }
  return { allowed: true };
}

export function canSellHouseOnSpace(
  state: GameState,
  playerId: string,
  spaceIndex: number
): { allowed: boolean; reason?: string } {
  const space = BOARD_SPACES[spaceIndex];
  const prop = state.properties[spaceIndex];
  if (!space || !prop || space.type !== 'property' || !space.colorGroup) {
    return { allowed: false, reason: 'Invalid property' };
  }
  if (prop.ownerId !== playerId) return { allowed: false, reason: 'Not property owner' };
  if (prop.houses <= 0) return { allowed: false, reason: 'No buildings to sell' };
  const groupIndices = getGroupSpaceIndices(space.colorGroup);
  const maxHouses = Math.max(...groupIndices.map((idx) => state.properties[idx]?.houses ?? 0));
  if (prop.houses < maxHouses) {
    return { allowed: false, reason: 'Must sell evenly across color group' };
  }
  return { allowed: true };
}

function advanceTurn(state: GameState): void {
  upsertTurnSnapshot(state, state.turnNumber);
  const activeCount = state.players.filter((p) => !p.bankrupt).length;
  if (activeCount <= 1) {
    const winner = state.players.find((p) => !p.bankrupt) ?? state.players[0];
    state.status = 'finished';
    state.phase = 'finished';
    state.winnerId = winner.id;
    state.finishedAt = Date.now();
    addEvent(
      state,
      'win',
      {
        en: `${winner.nickname} wins the game!`,
        fr: `${winner.nickname} remporte la partie !`,
        ar: `فاز ${winner.nickname} باللعبة!`,
      },
      winner.id
    );
    return;
  }

  let nextIdx = state.currentTurnIndex;
  for (let i = 0; i < state.players.length; i++) {
    nextIdx = (nextIdx + 1) % state.players.length;
    if (!state.players[nextIdx].bankrupt) {
      break;
    }
  }
  const current = state.players[state.currentTurnIndex];
  if (current) {
    current.doublesCount = 0;
  }
  state.currentTurnIndex = nextIdx;
  state.turnNumber += 1;
  state.canRollAgain = false;
  state.phase = 'rolling';
}

function sendToJail(state: GameState, player: PlayerState): void {
  player.position = JAIL_SPACE_INDEX;
  player.inJail = true;
  player.jailTurns = 0;
  player.doublesCount = 0;
  state.canRollAgain = false;
  state.phase = 'action';
  addEvent(
    state,
    'jail',
    {
      en: `${player.nickname} was sent to Detention.`,
      fr: `${player.nickname} est envoyé en Détention.`,
      ar: `تم إرسال ${player.nickname} إلى السجن.`,
    },
    player.id
  );
}

function chargePlayer(
  state: GameState,
  player: PlayerState,
  amount: number,
  creditorId: string | null,
  reason: Record<Language, string>,
  extra?: { eachPlayerAmount?: number; pendingMoveSpaces?: number }
): boolean {
  if (amount <= 0) return true;
  if (player.cash >= amount) {
    player.cash -= amount;
    if (extra?.eachPlayerAmount) {
      const others = state.players.filter((p) => !p.bankrupt && p.id !== player.id);
      for (const other of others) {
        other.cash += extra.eachPlayerAmount;
      }
    } else if (creditorId) {
      const creditor = state.players.find((p) => p.id === creditorId);
      if (creditor && !creditor.bankrupt) {
        creditor.cash += amount;
        player.stats.rentPaid += amount;
        creditor.stats.rentCollected += amount;
      }
    }
    return true;
  }
  state.pendingDebt = {
    amount,
    creditorId,
    eachPlayerAmount: extra?.eachPlayerAmount,
    pendingMoveSpaces: extra?.pendingMoveSpaces,
    reason,
  };
  state.phase = 'debt_resolution';
  return false;
}

function resolveLanding(
  state: GameState,
  player: PlayerState,
  diceSum: number,
  rolledDoubles: boolean,
  rentMultiplier = 1
): void {
  const space = BOARD_SPACES[player.position];
  if (!space) {
    state.phase = rolledDoubles && !player.inJail ? 'rolling' : 'action';
    return;
  }

  if (space.type === 'go' || space.type === 'jail' || space.type === 'freeparking') {
    state.phase = rolledDoubles && !player.inJail ? 'rolling' : 'action';
    return;
  }

  if (space.type === 'gotojail') {
    sendToJail(state, player);
    return;
  }

  if (space.type === 'tax') {
    const amount = space.taxAmount ?? 100;
    addEvent(
      state,
      'tax',
      {
        en: `${player.nickname} owes $${amount} for ${space.names.en}.`,
        fr: `${player.nickname} doit $${amount} (${space.names.fr}).`,
        ar: `يدفع ${player.nickname} مبلغ $${amount} (${space.names.ar}).`,
      },
      player.id
    );
    const paid = chargePlayer(state, player, amount, null, space.names);
    if (paid) {
      state.phase = rolledDoubles && !player.inJail ? 'rolling' : 'action';
    }
    return;
  }

  if (space.type === 'chance' || space.type === 'community') {
    const deckKey = space.type === 'chance' ? 'chanceDeck' : 'communityDeck';
    if (state[deckKey].length === 0) {
      state[deckKey] = (space.type === 'chance' ? CHANCE_CARDS : COMMUNITY_CARDS).map((c) => c.id);
    }
    const cardId = state[deckKey].shift()!;
    state[deckKey].push(cardId);
    const card = ALL_CARDS_BY_ID[cardId];
    if (!card) {
      state.phase = rolledDoubles && !player.inJail ? 'rolling' : 'action';
      return;
    }
    state.pendingCard = {
      deck: card.deck,
      cardId: card.id,
      icon: card.icon,
      titles: card.titles,
      descriptions: card.descriptions,
      effectSummary: card.effectSummary,
      drawnBy: player.id,
      rolledDoubles,
      diceSum,
    };
    state.lastCard = {
      deck: card.deck,
      cardId: card.id,
      icon: card.icon,
      titles: card.titles,
      descriptions: card.descriptions,
      drawnBy: player.id,
    };
    addEvent(
      state,
      'card',
      {
        en: `${player.nickname} drew "${card.titles.en}": ${card.descriptions.en}`,
        fr: `${player.nickname} tire « ${card.titles.fr} » : ${card.descriptions.fr}`,
        ar: `سحب ${player.nickname} "${card.titles.ar}": ${card.descriptions.ar}`,
      },
      player.id
    );
    state.phase = 'awaiting_card';
    return;
  }

  // Purchasable space: property, railroad, utility
  const prop = state.properties[player.position];
  if (!prop) {
    state.phase = rolledDoubles && !player.inJail ? 'rolling' : 'action';
    return;
  }

  if (prop.ownerId === null) {
    state.phase = 'awaiting_buy';
    return;
  }

  if (prop.ownerId === player.id || prop.mortgaged) {
    state.phase = rolledDoubles && !player.inJail ? 'rolling' : 'action';
    return;
  }

  const owner = state.players.find((p) => p.id === prop.ownerId);
  if (!owner || owner.bankrupt) {
    state.phase = rolledDoubles && !player.inJail ? 'rolling' : 'action';
    return;
  }

  const rent = computeRent(state, player.position, diceSum, rentMultiplier);
  addEvent(
    state,
    'rent',
    {
      en: `${player.nickname} owes $${rent} rent to ${owner.nickname} for ${space.names.en}.`,
      fr: `${player.nickname} doit $${rent} de loyer à ${owner.nickname} (${space.names.fr}).`,
      ar: `يدفع ${player.nickname} إيجاراً قدره $${rent} إلى ${owner.nickname} (${space.names.ar}).`,
    },
    player.id
  );
  const paid = chargePlayer(state, player, rent, owner.id, {
    en: `Rent to ${owner.nickname}`,
    fr: `Loyer à ${owner.nickname}`,
    ar: `إيجار إلى ${owner.nickname}`,
  });
  if (paid) {
    state.phase = rolledDoubles && !player.inJail ? 'rolling' : 'action';
  }
}

function finalizeAuction(state: GameState): void {
  const auction = state.auction;
  if (!auction) return;
  const space = BOARD_SPACES[auction.spaceIndex];
  const prop = state.properties[auction.spaceIndex];

  if (auction.highestBidderId && auction.highestBid > 0 && prop) {
    const winner = state.players.find((p) => p.id === auction.highestBidderId);
    if (winner && winner.cash >= auction.highestBid) {
      winner.cash -= auction.highestBid;
      winner.stats.propertiesBought += 1;
      prop.ownerId = winner.id;
      addEvent(
        state,
        'auction',
        {
          en: `${winner.nickname} won ${space.names.en} at auction for $${auction.highestBid}!`,
          fr: `${winner.nickname} remporte ${space.names.fr} aux enchères pour $${auction.highestBid} !`,
          ar: `فاز ${winner.nickname} بمزاد ${space.names.ar} مقابل $${auction.highestBid}!`,
        },
        winner.id
      );
    }
  } else {
    addEvent(state, 'auction', {
      en: `No bids placed for ${space.names.en}. Returned to bank.`,
      fr: `Aucune enchère pour ${space.names.fr}. Retour à la banque.`,
      ar: `لم يتم تقديم عروض لـ ${space.names.ar}.`,
    });
  }

  const currentPlayer = state.players[state.currentTurnIndex];
  const wasDoubles = Boolean(state.canRollAgain) && !currentPlayer.inJail;
  state.auction = null;
  state.phase = wasDoubles ? 'rolling' : 'action';
}

export function applyGameAction(
  inputState: GameState,
  playerId: string,
  action: GameAction,
  diceOverride?: [number, number]
): ActionResult {
  if (inputState.status !== 'playing') {
    return { ok: false, error: 'Game is not active', state: inputState };
  }
  if (inputState.processedActionIds.includes(action.actionId)) {
    return { ok: true, state: inputState };
  }

  const state = cloneState(inputState);
  const currentPlayer = state.players[state.currentTurnIndex];
  const actor = state.players.find((p) => p.id === playerId);
  if (!actor || actor.bankrupt) {
    return { ok: false, error: 'Invalid or eliminated player', state: inputState };
  }

  const recordActionId = () => {
    state.processedActionIds.push(action.actionId);
    if (state.processedActionIds.length > 100) {
      state.processedActionIds = state.processedActionIds.slice(-100);
    }
    if (state.status === 'playing') {
      upsertTurnSnapshot(state, state.turnNumber);
    }
  };

  // Actions allowed outside your turn: PLACE_BID / PASS_AUCTION during auction, RESPOND_TRADE, CANCEL_TRADE
  if (action.type === 'PLACE_BID') {
    if (state.phase !== 'auction' || !state.auction) {
      return { ok: false, error: 'No active auction', state: inputState };
    }
    if (!state.auction.activeBidderIds.includes(playerId)) {
      return { ok: false, error: 'You already passed this auction', state: inputState };
    }
    const amt = Math.floor(action.amount);
    if (!Number.isFinite(amt) || amt <= state.auction.highestBid || amt > actor.cash) {
      return { ok: false, error: 'Bid must exceed highest bid and not exceed your cash', state: inputState };
    }
    state.auction.highestBid = amt;
    state.auction.highestBidderId = playerId;
    addEvent(
      state,
      'auction',
      {
        en: `${actor.nickname} bid $${amt}.`,
        fr: `${actor.nickname} enchérit à $${amt}.`,
        ar: `زايد ${actor.nickname} بمبلغ $${amt}.`,
      },
      playerId
    );
    // If only 1 active bidder left and they just bid, they win immediately
    if (state.auction.activeBidderIds.length === 1) {
      finalizeAuction(state);
    }
    recordActionId();
    return { ok: true, state };
  }

  if (action.type === 'PASS_AUCTION') {
    if (state.phase !== 'auction' || !state.auction) {
      return { ok: false, error: 'No active auction', state: inputState };
    }
    state.auction.activeBidderIds = state.auction.activeBidderIds.filter((id) => id !== playerId);
    if (!state.auction.passedPlayerIds.includes(playerId)) {
      state.auction.passedPlayerIds.push(playerId);
    }
    if (
      state.auction.activeBidderIds.length === 0 ||
      (state.auction.activeBidderIds.length === 1 &&
        state.auction.highestBidderId === state.auction.activeBidderIds[0])
    ) {
      finalizeAuction(state);
    }
    recordActionId();
    return { ok: true, state };
  }

  if (action.type === 'PROPOSE_TRADE') {
    if (state.phase === 'auction' || state.phase === 'debt_resolution') {
      return { ok: false, error: 'Cannot trade during auction or debt resolution', state: inputState };
    }
    const target = state.players.find((p) => p.id === action.toPlayerId && !p.bankrupt);
    if (!target || target.id === actor.id) {
      return { ok: false, error: 'Invalid trade partner', state: inputState };
    }
    const offerCash = Math.max(0, Math.floor(action.offerCash));
    const requestCash = Math.max(0, Math.floor(action.requestCash));
    const offerJail = Math.max(0, Math.floor(action.offerJailCards));
    const requestJail = Math.max(0, Math.floor(action.requestJailCards));
    const uniqueOfferProps = [...new Set(action.offerProperties)];
    const uniqueRequestProps = [...new Set(action.requestProperties)];

    if (
      offerCash === 0 &&
      requestCash === 0 &&
      offerJail === 0 &&
      requestJail === 0 &&
      uniqueOfferProps.length === 0 &&
      uniqueRequestProps.length === 0
    ) {
      return { ok: false, error: 'Include at least one property, card, or cash amount', state: inputState };
    }
    if (offerCash > actor.cash || requestCash > target.cash) {
      return { ok: false, error: 'Insufficient cash for trade', state: inputState };
    }
    if (offerJail > actor.jailFreeCards || requestJail > target.jailFreeCards) {
      return { ok: false, error: 'Insufficient jail-free cards', state: inputState };
    }
    for (const idx of uniqueOfferProps) {
      if (state.properties[idx]?.ownerId !== actor.id || groupHasBuildings(state, idx)) {
        return { ok: false, error: 'Invalid offered property or group has buildings', state: inputState };
      }
    }
    for (const idx of uniqueRequestProps) {
      if (state.properties[idx]?.ownerId !== target.id || groupHasBuildings(state, idx)) {
        return { ok: false, error: 'Invalid requested property or group has buildings', state: inputState };
      }
    }

    let counterToTradeId: string | undefined;
    if (action.counterTradeId) {
      const prevTrade = state.trades.find(
        (t) =>
          t.id === action.counterTradeId &&
          t.status === 'pending' &&
          t.toPlayerId === actor.id &&
          t.fromPlayerId === target.id
      );
      if (!prevTrade) {
        return { ok: false, error: 'Original trade offer is no longer active', state: inputState };
      }
      prevTrade.status = 'cancelled';
      counterToTradeId = prevTrade.id;
    }

    const trade: TradeOffer = {
      id: makeId('tr'),
      fromPlayerId: actor.id,
      toPlayerId: target.id,
      offerCash,
      requestCash,
      offerProperties: uniqueOfferProps,
      requestProperties: uniqueRequestProps,
      offerJailCards: offerJail,
      requestJailCards: requestJail,
      ...(counterToTradeId ? { counterToTradeId } : {}),
      status: 'pending',
      createdAt: Date.now(),
    };
    state.trades.unshift(trade);
    addEvent(
      state,
      'trade',
      counterToTradeId
        ? {
            en: `${actor.nickname} sent a counter-offer to ${target.nickname}.`,
            fr: `${actor.nickname} a envoyé une contre-offre à ${target.nickname}.`,
            ar: `أرسل ${actor.nickname} عرضاً مضاداً إلى ${target.nickname}.`,
          }
        : {
            en: `${actor.nickname} proposed a trade to ${target.nickname}.`,
            fr: `${actor.nickname} propose un échange à ${target.nickname}.`,
            ar: `اقترح ${actor.nickname} صفقة تبادل على ${target.nickname}.`,
          },
      actor.id
    );
    recordActionId();
    return { ok: true, state };
  }

  if (action.type === 'RESPOND_TRADE') {
    const trade = state.trades.find((t) => t.id === action.tradeId && t.status === 'pending');
    if (!trade || trade.toPlayerId !== actor.id) {
      return { ok: false, error: 'Trade not found or unauthorized', state: inputState };
    }
    const sender = state.players.find((p) => p.id === trade.fromPlayerId && !p.bankrupt);
    if (!action.accept || !sender) {
      trade.status = 'rejected';
      addEvent(
        state,
        'trade',
        {
          en: `${actor.nickname} declined the trade offer.`,
          fr: `${actor.nickname} a refusé l’offre d’échange.`,
          ar: `رفض ${actor.nickname} عرض التبادل.`,
        },
        actor.id
      );
      recordActionId();
      return { ok: true, state };
    }

    // Re-validate assets and building lock at acceptance time
    const assetsValid =
      sender.cash >= trade.offerCash &&
      actor.cash >= trade.requestCash &&
      sender.jailFreeCards >= trade.offerJailCards &&
      actor.jailFreeCards >= trade.requestJailCards &&
      trade.offerProperties.every(
        (idx) => state.properties[idx]?.ownerId === sender.id && !groupHasBuildings(state, idx)
      ) &&
      trade.requestProperties.every(
        (idx) => state.properties[idx]?.ownerId === actor.id && !groupHasBuildings(state, idx)
      );

    if (!assetsValid) {
      trade.status = 'cancelled';
      return { ok: false, error: 'Trade assets are no longer valid', state: inputState };
    }

    sender.cash = sender.cash - trade.offerCash + trade.requestCash;
    actor.cash = actor.cash - trade.requestCash + trade.offerCash;
    sender.jailFreeCards = sender.jailFreeCards - trade.offerJailCards + trade.requestJailCards;
    actor.jailFreeCards = actor.jailFreeCards - trade.requestJailCards + trade.offerJailCards;
    for (const idx of trade.offerProperties) {
      state.properties[idx].ownerId = actor.id;
    }
    for (const idx of trade.requestProperties) {
      state.properties[idx].ownerId = sender.id;
    }
    trade.status = 'accepted';
    sender.stats.tradesCompleted += 1;
    actor.stats.tradesCompleted += 1;

    addEvent(
      state,
      'trade',
      {
        en: `${actor.nickname} and ${sender.nickname} completed a trade!`,
        fr: `${actor.nickname} et ${sender.nickname} ont conclu un échange !`,
        ar: `أتمّ ${actor.nickname} و ${sender.nickname} صفقة تبادل!`,
      },
      actor.id
    );
    recordActionId();
    return { ok: true, state };
  }

  if (action.type === 'CANCEL_TRADE') {
    const trade = state.trades.find((t) => t.id === action.tradeId && t.status === 'pending');
    if (!trade || trade.fromPlayerId !== actor.id) {
      return { ok: false, error: 'Cannot cancel trade', state: inputState };
    }
    trade.status = 'cancelled';
    recordActionId();
    return { ok: true, state };
  }

  // All remaining actions require it to be the player's turn
  if (currentPlayer.id !== playerId) {
    return { ok: false, error: 'Not your turn', state: inputState };
  }

  if (action.type === 'ROLL_DICE') {
    if (state.phase !== 'rolling') {
      return { ok: false, error: 'Cannot roll dice right now', state: inputState };
    }
    const d1 = diceOverride ? diceOverride[0] : Math.floor(Math.random() * 6) + 1;
    const d2 = diceOverride ? diceOverride[1] : Math.floor(Math.random() * 6) + 1;
    const sum = d1 + d2;
    const isDoubles = d1 === d2;
    state.lastDice = [d1, d2];
    currentPlayer.stats.turnsTaken += 1;

    addEvent(
      state,
      'roll',
      {
        en: `${currentPlayer.nickname} rolled ${d1} + ${d2} = ${sum}${isDoubles ? ' (Doubles!)' : ''}.`,
        fr: `${currentPlayer.nickname} lance ${d1} + ${d2} = ${sum}${isDoubles ? ' (Double !)' : ''}.`,
        ar: `رمى ${currentPlayer.nickname} النرد: ${d1} + ${d2} = ${sum}${isDoubles ? ' (مزدوج!)' : ''}.`,
      },
      currentPlayer.id
    );

    if (currentPlayer.inJail) {
      state.canRollAgain = false;
      if (isDoubles) {
        currentPlayer.inJail = false;
        currentPlayer.jailTurns = 0;
        currentPlayer.doublesCount = 0;
        addEvent(
          state,
          'jail',
          {
            en: `${currentPlayer.nickname} rolled doubles and escaped Detention!`,
            fr: `${currentPlayer.nickname} fait un double et sort de Détention !`,
            ar: `حصل ${currentPlayer.nickname} على مزدوج وخرج من السجن!`,
          },
          currentPlayer.id
        );
        currentPlayer.position = (currentPlayer.position + sum) % BOARD_SPACES.length;
        resolveLanding(state, currentPlayer, sum, false);
      } else {
        currentPlayer.jailTurns += 1;
        if (currentPlayer.jailTurns >= 3) {
          addEvent(
            state,
            'jail',
            {
              en: `${currentPlayer.nickname} served 3 turns and must pay $${JAIL_FINE} bail.`,
              fr: `${currentPlayer.nickname} a passé 3 tours et doit payer $${JAIL_FINE}.`,
              ar: `أتمّ ${currentPlayer.nickname} 3 أدوار ويجب عليه دفع كفالة $${JAIL_FINE}.`,
            },
            currentPlayer.id
          );
          currentPlayer.inJail = false;
          currentPlayer.jailTurns = 0;
          const paid = chargePlayer(
            state,
            currentPlayer,
            JAIL_FINE,
            null,
            {
              en: 'Detention Bail',
              fr: 'Caution de Détention',
              ar: 'كفالة السجن',
            },
            { pendingMoveSpaces: sum }
          );
          if (paid) {
            currentPlayer.position = (currentPlayer.position + sum) % BOARD_SPACES.length;
            resolveLanding(state, currentPlayer, sum, false);
          }
        } else {
          state.phase = 'action';
        }
      }
      recordActionId();
      return { ok: true, state };
    }

    if (isDoubles) {
      currentPlayer.doublesCount += 1;
      if (currentPlayer.doublesCount >= 3) {
        addEvent(
          state,
          'jail',
          {
            en: `${currentPlayer.nickname} rolled 3 consecutive doubles and was sent to Detention!`,
            fr: `${currentPlayer.nickname} a fait 3 doubles consécutifs : direction Détention !`,
            ar: `رمى ${currentPlayer.nickname} 3 مزدوجات متتالية وذهب إلى السجن!`,
          },
          currentPlayer.id
        );
        sendToJail(state, currentPlayer);
        recordActionId();
        return { ok: true, state };
      }
      state.canRollAgain = true;
    } else {
      currentPlayer.doublesCount = 0;
      state.canRollAgain = false;
    }

    const oldPos = currentPlayer.position;
    const newPos = (oldPos + sum) % BOARD_SPACES.length;
    if (newPos < oldPos) {
      currentPlayer.cash += GO_SALARY;
      addEvent(
        state,
        'system',
        {
          en: `${currentPlayer.nickname} passed GO and collected $${GO_SALARY}!`,
          fr: `${currentPlayer.nickname} passe par DÉPART et reçoit $${GO_SALARY} !`,
          ar: `مرّ ${currentPlayer.nickname} بخانة الانطلاق وحصل على $${GO_SALARY}!`,
        },
        currentPlayer.id
      );
    }
    currentPlayer.position = newPos;
    resolveLanding(state, currentPlayer, sum, isDoubles);
    recordActionId();
    return { ok: true, state };
  }

  if (action.type === 'CONFIRM_CARD') {
    if (state.phase !== 'awaiting_card' || !state.pendingCard) {
      return { ok: false, error: 'No pending card to confirm', state: inputState };
    }
    const pending = state.pendingCard;
    const card = ALL_CARDS_BY_ID[pending.cardId];
    // Clear pendingCard immediately to prevent duplicate triggering
    state.pendingCard = null;
    if (!card) {
      state.phase = pending.rolledDoubles && !currentPlayer.inJail ? 'rolling' : 'action';
      recordActionId();
      return { ok: true, state };
    }

    const act = card.action;
    if (act.type === 'cash') {
      if (act.amount >= 0) {
        currentPlayer.cash += act.amount;
        state.phase = pending.rolledDoubles && !currentPlayer.inJail ? 'rolling' : 'action';
      } else {
        const paid = chargePlayer(state, currentPlayer, Math.abs(act.amount), null, card.titles);
        if (paid) state.phase = pending.rolledDoubles && !currentPlayer.inJail ? 'rolling' : 'action';
      }
      recordActionId();
      return { ok: true, state };
    }

    if (act.type === 'jail') {
      sendToJail(state, currentPlayer);
      recordActionId();
      return { ok: true, state };
    }

    if (act.type === 'jail_free') {
      currentPlayer.jailFreeCards += 1;
      state.phase = pending.rolledDoubles && !currentPlayer.inJail ? 'rolling' : 'action';
      recordActionId();
      return { ok: true, state };
    }

    if (act.type === 'move') {
      if (act.collectGo && (act.spaceIndex < currentPlayer.position || act.spaceIndex === 0)) {
        currentPlayer.cash += GO_SALARY;
        addEvent(
          state,
          'system',
          {
            en: `${currentPlayer.nickname} passed GO and collected $${GO_SALARY}.`,
            fr: `${currentPlayer.nickname} passe par DÉPART et reçoit $${GO_SALARY}.`,
            ar: `مرّ ${currentPlayer.nickname} بالانطلاق وحصل على $${GO_SALARY}.`,
          },
          currentPlayer.id
        );
      }
      currentPlayer.position = act.spaceIndex;
      resolveLanding(state, currentPlayer, pending.diceSum, pending.rolledDoubles);
      recordActionId();
      return { ok: true, state };
    }

    if (act.type === 'move_back') {
      currentPlayer.position =
        (currentPlayer.position - act.spaces + BOARD_SPACES.length) % BOARD_SPACES.length;
      resolveLanding(state, currentPlayer, pending.diceSum, pending.rolledDoubles);
      recordActionId();
      return { ok: true, state };
    }

    if (act.type === 'move_nearest') {
      const targets = BOARD_SPACES.filter((s) => s.type === act.target).map((s) => s.index);
      let nextTarget = targets.find((idx) => idx > currentPlayer.position);
      if (nextTarget === undefined) {
        nextTarget = targets[0];
        currentPlayer.cash += GO_SALARY;
        addEvent(
          state,
          'system',
          {
            en: `${currentPlayer.nickname} passed GO and collected $${GO_SALARY}.`,
            fr: `${currentPlayer.nickname} passe par DÉPART et reçoit $${GO_SALARY}.`,
            ar: `مرّ ${currentPlayer.nickname} بالانطلاق وحصل على $${GO_SALARY}.`,
          },
          currentPlayer.id
        );
      }
      currentPlayer.position = nextTarget;
      resolveLanding(state, currentPlayer, pending.diceSum, pending.rolledDoubles, 2);
      recordActionId();
      return { ok: true, state };
    }

    if (act.type === 'repairs') {
      let cost = 0;
      for (const prop of Object.values(state.properties)) {
        if (prop.ownerId === currentPlayer.id) {
          if (prop.houses === 5) cost += act.perHotel;
          else cost += prop.houses * act.perHouse;
        }
      }
      const paid = chargePlayer(state, currentPlayer, cost, null, card.titles);
      if (paid) state.phase = pending.rolledDoubles && !currentPlayer.inJail ? 'rolling' : 'action';
      recordActionId();
      return { ok: true, state };
    }

    if (act.type === 'each_player') {
      const others = state.players.filter((p) => !p.bankrupt && p.id !== currentPlayer.id);
      if (act.amount > 0) {
        for (const other of others) {
          const transfer = Math.min(other.cash, act.amount);
          other.cash -= transfer;
          currentPlayer.cash += transfer;
        }
        state.phase = pending.rolledDoubles && !currentPlayer.inJail ? 'rolling' : 'action';
      } else {
        const perPlayer = Math.abs(act.amount);
        const totalPay = perPlayer * others.length;
        const paid = chargePlayer(state, currentPlayer, totalPay, null, card.titles, {
          eachPlayerAmount: perPlayer,
        });
        if (paid) state.phase = pending.rolledDoubles && !currentPlayer.inJail ? 'rolling' : 'action';
      }
      recordActionId();
      return { ok: true, state };
    }

    recordActionId();
    return { ok: true, state };
  }

  if (action.type === 'PAY_JAIL_FINE') {
    if (state.phase !== 'rolling' || !currentPlayer.inJail) {
      return { ok: false, error: 'Cannot pay bail now', state: inputState };
    }
    if (currentPlayer.cash < JAIL_FINE) {
      return { ok: false, error: 'Insufficient funds for bail', state: inputState };
    }
    currentPlayer.cash -= JAIL_FINE;
    currentPlayer.inJail = false;
    currentPlayer.jailTurns = 0;
    addEvent(
      state,
      'jail',
      {
        en: `${currentPlayer.nickname} paid $${JAIL_FINE} bail and left Detention.`,
        fr: `${currentPlayer.nickname} paie $${JAIL_FINE} et quitte la Détention.`,
        ar: `دفع ${currentPlayer.nickname} كفالة $${JAIL_FINE} وغادر السجن.`,
      },
      currentPlayer.id
    );
    recordActionId();
    return { ok: true, state };
  }

  if (action.type === 'USE_JAIL_CARD') {
    if (state.phase !== 'rolling' || !currentPlayer.inJail || currentPlayer.jailFreeCards <= 0) {
      return { ok: false, error: 'Cannot use pardon card now', state: inputState };
    }
    currentPlayer.jailFreeCards -= 1;
    currentPlayer.inJail = false;
    currentPlayer.jailTurns = 0;
    addEvent(
      state,
      'jail',
      {
        en: `${currentPlayer.nickname} used a Pardon Card to leave Detention.`,
        fr: `${currentPlayer.nickname} utilise une carte Grâce pour sortir.`,
        ar: `استخدم ${currentPlayer.nickname} بطاقة العفو للخروج من السجن.`,
      },
      currentPlayer.id
    );
    recordActionId();
    return { ok: true, state };
  }

  if (action.type === 'BUY_PROPERTY') {
    if (state.phase !== 'awaiting_buy') {
      return { ok: false, error: 'Not awaiting property purchase', state: inputState };
    }
    const space = BOARD_SPACES[currentPlayer.position];
    const prop = state.properties[currentPlayer.position];
    const price = space?.price ?? 0;
    if (!space || !prop || prop.ownerId !== null || price <= 0) {
      return { ok: false, error: 'Property unavailable', state: inputState };
    }
    if (currentPlayer.cash < price) {
      return { ok: false, error: 'Insufficient cash to buy property', state: inputState };
    }
    currentPlayer.cash -= price;
    currentPlayer.stats.propertiesBought += 1;
    prop.ownerId = currentPlayer.id;
    addEvent(
      state,
      'buy',
      {
        en: `${currentPlayer.nickname} acquired ${space.names.en} for $${price}.`,
        fr: `${currentPlayer.nickname} achète ${space.names.fr} pour $${price}.`,
        ar: `اشترى ${currentPlayer.nickname} ${space.names.ar} بمبلغ $${price}.`,
      },
      currentPlayer.id
    );
    const wasDoubles = Boolean(state.canRollAgain) && !currentPlayer.inJail;
    state.phase = wasDoubles ? 'rolling' : 'action';
    recordActionId();
    return { ok: true, state };
  }

  if (action.type === 'DECLINE_PROPERTY') {
    if (state.phase !== 'awaiting_buy') {
      return { ok: false, error: 'Not awaiting property decision', state: inputState };
    }
    const activeBidders = state.players.filter((p) => !p.bankrupt && p.cash > 0).map((p) => p.id);
    if (activeBidders.length === 0) {
      const wasDoubles = Boolean(state.canRollAgain) && !currentPlayer.inJail;
      state.phase = wasDoubles ? 'rolling' : 'action';
      recordActionId();
      return { ok: true, state };
    }
    const space = BOARD_SPACES[currentPlayer.position];
    state.auction = {
      spaceIndex: currentPlayer.position,
      highestBid: 0,
      highestBidderId: null,
      activeBidderIds: activeBidders,
      passedPlayerIds: [],
      startedAt: Date.now(),
    };
    state.phase = 'auction';
    addEvent(
      state,
      'auction',
      {
        en: `Auction started for ${space.names.en}!`,
        fr: `Enchères lancées pour ${space.names.fr} !`,
        ar: `بدأ المزاد على ${space.names.ar}!`,
      },
      currentPlayer.id
    );
    recordActionId();
    return { ok: true, state };
  }

  if (action.type === 'BUILD_HOUSE') {
    if (state.phase !== 'action' && state.phase !== 'rolling') {
      return { ok: false, error: 'Cannot build during this phase', state: inputState };
    }
    const check = canBuildOnSpace(state, currentPlayer.id, action.spaceIndex);
    if (!check.allowed) {
      return { ok: false, error: check.reason, state: inputState };
    }
    const space = BOARD_SPACES[action.spaceIndex];
    const prop = state.properties[action.spaceIndex];
    currentPlayer.cash -= space.houseCost!;
    prop.houses += 1;
    currentPlayer.stats.housesBuilt += 1;
    addEvent(
      state,
      'build',
      {
        en: `${currentPlayer.nickname} built a ${prop.houses === 5 ? 'Hotel' : 'House'} on ${space.names.en}.`,
        fr: `${currentPlayer.nickname} construit ${prop.houses === 5 ? 'un Hôtel' : 'une Maison'} sur ${space.names.fr}.`,
        ar: `بنى ${currentPlayer.nickname} ${prop.houses === 5 ? 'فندقاً' : 'منزلاً'} في ${space.names.ar}.`,
      },
      currentPlayer.id
    );
    recordActionId();
    return { ok: true, state };
  }

  if (action.type === 'SELL_HOUSE') {
    if (state.phase !== 'action' && state.phase !== 'rolling' && state.phase !== 'debt_resolution') {
      return { ok: false, error: 'Cannot sell buildings right now', state: inputState };
    }
    const check = canSellHouseOnSpace(state, currentPlayer.id, action.spaceIndex);
    if (!check.allowed) {
      return { ok: false, error: check.reason, state: inputState };
    }
    const space = BOARD_SPACES[action.spaceIndex];
    const prop = state.properties[action.spaceIndex];
    const refund = Math.floor((space.houseCost ?? 0) / 2);
    prop.houses -= 1;
    currentPlayer.cash += refund;
    addEvent(
      state,
      'build',
      {
        en: `${currentPlayer.nickname} sold a building on ${space.names.en} for $${refund}.`,
        fr: `${currentPlayer.nickname} vend un bâtiment sur ${space.names.fr} (+$${refund}).`,
        ar: `باع ${currentPlayer.nickname} مبنى في ${space.names.ar} مقابل $${refund}.`,
      },
      currentPlayer.id
    );
    recordActionId();
    return { ok: true, state };
  }

  if (action.type === 'MORTGAGE_PROPERTY') {
    if (state.phase !== 'action' && state.phase !== 'rolling' && state.phase !== 'debt_resolution') {
      return { ok: false, error: 'Cannot mortgage right now', state: inputState };
    }
    const space = BOARD_SPACES[action.spaceIndex];
    const prop = state.properties[action.spaceIndex];
    if (!space || !prop || prop.ownerId !== currentPlayer.id || prop.mortgaged) {
      return { ok: false, error: 'Cannot mortgage this property', state: inputState };
    }
    if (space.colorGroup) {
      const hasBuildings = getGroupSpaceIndices(space.colorGroup).some(
        (idx) => (state.properties[idx]?.houses ?? 0) > 0
      );
      if (hasBuildings) {
        return { ok: false, error: 'Sell all buildings in this group before mortgaging', state: inputState };
      }
    }
    prop.mortgaged = true;
    const val = getMortgageValue(space);
    currentPlayer.cash += val;
    addEvent(
      state,
      'mortgage',
      {
        en: `${currentPlayer.nickname} mortgaged ${space.names.en} for $${val}.`,
        fr: `${currentPlayer.nickname} hypothèque ${space.names.fr} pour $${val}.`,
        ar: `رهن ${currentPlayer.nickname} ${space.names.ar} مقابل $${val}.`,
      },
      currentPlayer.id
    );
    recordActionId();
    return { ok: true, state };
  }

  if (action.type === 'UNMORTGAGE_PROPERTY') {
    if (state.phase !== 'action' && state.phase !== 'rolling') {
      return { ok: false, error: 'Cannot unmortgage right now', state: inputState };
    }
    const space = BOARD_SPACES[action.spaceIndex];
    const prop = state.properties[action.spaceIndex];
    if (!space || !prop || prop.ownerId !== currentPlayer.id || !prop.mortgaged) {
      return { ok: false, error: 'Property is not mortgaged', state: inputState };
    }
    const cost = getUnmortgageCost(space);
    if (currentPlayer.cash < cost) {
      return { ok: false, error: 'Insufficient cash to unmortgage', state: inputState };
    }
    currentPlayer.cash -= cost;
    prop.mortgaged = false;
    addEvent(
      state,
      'mortgage',
      {
        en: `${currentPlayer.nickname} unmortgaged ${space.names.en} for $${cost}.`,
        fr: `${currentPlayer.nickname} lève l’hypothèque sur ${space.names.fr} ($${cost}).`,
        ar: `فكّ ${currentPlayer.nickname} رهن ${space.names.ar} مقابل $${cost}.`,
      },
      currentPlayer.id
    );
    recordActionId();
    return { ok: true, state };
  }

  if (action.type === 'SETTLE_DEBT') {
    if (state.phase !== 'debt_resolution' || !state.pendingDebt) {
      return { ok: false, error: 'No pending debt', state: inputState };
    }
    const debt = state.pendingDebt;
    if (currentPlayer.cash < debt.amount) {
      return { ok: false, error: 'Not enough cash to settle debt yet', state: inputState };
    }
    currentPlayer.cash -= debt.amount;
    if (debt.eachPlayerAmount) {
      const others = state.players.filter((p) => !p.bankrupt && p.id !== currentPlayer.id);
      for (const other of others) {
        other.cash += debt.eachPlayerAmount;
      }
    } else if (debt.creditorId) {
      const creditor = state.players.find((p) => p.id === debt.creditorId);
      if (creditor && !creditor.bankrupt) {
        creditor.cash += debt.amount;
        currentPlayer.stats.rentPaid += debt.amount;
        creditor.stats.rentCollected += debt.amount;
      }
    }
    state.pendingDebt = null;
    if (debt.pendingMoveSpaces && debt.pendingMoveSpaces > 0) {
      currentPlayer.position =
        (currentPlayer.position + debt.pendingMoveSpaces) % BOARD_SPACES.length;
      resolveLanding(state, currentPlayer, debt.pendingMoveSpaces, false);
    } else {
      const wasDoubles = Boolean(state.canRollAgain) && !currentPlayer.inJail;
      state.phase = wasDoubles ? 'rolling' : 'action';
    }
    recordActionId();
    return { ok: true, state };
  }

  if (action.type === 'DECLARE_BANKRUPTCY') {
    if (state.phase !== 'debt_resolution' && state.phase !== 'action') {
      return { ok: false, error: 'Cannot declare bankruptcy right now', state: inputState };
    }
    const pendingDebt = state.pendingDebt;
    const creditorId = pendingDebt?.creditorId ?? null;
    const creditor = creditorId ? state.players.find((p) => p.id === creditorId && !p.bankrupt) : null;

    // Liquidate all existing buildings on debtor's properties at 50% houseCost before transferring/resetting
    for (const [idxStr, prop] of Object.entries(state.properties)) {
      if (prop.ownerId === currentPlayer.id && prop.houses > 0) {
        const space = BOARD_SPACES[Number(idxStr)];
        const refundPerBuilding = Math.floor((space?.houseCost ?? 0) / 2);
        currentPlayer.cash += prop.houses * refundPerBuilding;
        prop.houses = 0;
      }
    }

    if (creditor) {
      creditor.cash += Math.max(0, currentPlayer.cash);
      creditor.jailFreeCards += currentPlayer.jailFreeCards;
    } else if (pendingDebt?.eachPlayerAmount && currentPlayer.cash > 0) {
      const others = state.players.filter((p) => !p.bankrupt && p.id !== currentPlayer.id);
      if (others.length > 0) {
        const perOpponent = Math.floor(currentPlayer.cash / others.length);
        const remainder = currentPlayer.cash % others.length;
        others.forEach((other, idx) => {
          other.cash += perOpponent + (idx < remainder ? 1 : 0);
        });
      }
    }

    for (const prop of Object.values(state.properties)) {
      if (prop.ownerId === currentPlayer.id) {
        if (creditor) {
          prop.ownerId = creditor.id;
        } else {
          prop.ownerId = null;
          prop.houses = 0;
          prop.mortgaged = false;
        }
      }
    }

    currentPlayer.cash = 0;
    currentPlayer.jailFreeCards = 0;
    currentPlayer.bankrupt = true;
    state.pendingDebt = null;
    addEvent(
      state,
      'bankrupt',
      {
        en: `${currentPlayer.nickname} declared bankruptcy and is eliminated!`,
        fr: `${currentPlayer.nickname} fait faillite et est éliminé !`,
        ar: `أعلن ${currentPlayer.nickname} إفلاسه وخرج من اللعبة!`,
      },
      currentPlayer.id
    );
    advanceTurn(state);
    recordActionId();
    return { ok: true, state };
  }

  if (action.type === 'END_TURN') {
    if (state.phase !== 'action') {
      return { ok: false, error: 'Complete current action before ending turn', state: inputState };
    }
    advanceTurn(state);
    recordActionId();
    return { ok: true, state };
  }

  return { ok: false, error: 'Unknown action', state: inputState };
}

export function groupHasBuildings(state: GameState, spaceIndex: number): boolean {
  const space = BOARD_SPACES[spaceIndex];
  if (!space?.colorGroup) return false;
  return getGroupSpaceIndices(space.colorGroup).some(
    (gIdx) => (state.properties[gIdx]?.houses ?? 0) > 0
  );
}

export interface TradeValuationResult {
  offerValue: number;
  requestValue: number;
  netGainForProposer: number;
  fairness: 'favorable' | 'balanced' | 'generous';
  completesSetForProposer: number[];
  completesSetForPartner: number[];
}

export function computeTradeValuation(
  state: GameState,
  payload: {
    proposerId: string;
    partnerId: string;
    offerCash: number;
    requestCash: number;
    offerProperties: number[];
    requestProperties: number[];
    offerJailCards: number;
    requestJailCards: number;
  }
): TradeValuationResult {
  const propTradeValue = (idx: number): number => {
    const sp = BOARD_SPACES[idx];
    const base = sp?.price ?? 0;
    const isMortgaged = Boolean(state.properties[idx]?.mortgaged);
    return isMortgaged ? Math.floor(base * 0.5) : base;
  };

  let offerValue = Math.max(0, payload.offerCash) + Math.max(0, payload.offerJailCards) * 50;
  for (const idx of payload.offerProperties) {
    offerValue += propTradeValue(idx);
  }

  let requestValue = Math.max(0, payload.requestCash) + Math.max(0, payload.requestJailCards) * 50;
  for (const idx of payload.requestProperties) {
    requestValue += propTradeValue(idx);
  }

  // Detect color groups completed by each side after this exchange
  const completesSetForProposer: number[] = [];
  const completesSetForPartner: number[] = [];

  for (const idx of payload.requestProperties) {
    const sp = BOARD_SPACES[idx];
    if (!sp?.colorGroup) continue;
    const groupIndices = getGroupSpaceIndices(sp.colorGroup);
    const proposerWillOwnAll = groupIndices.every(
      (gIdx) =>
        (state.properties[gIdx]?.ownerId === payload.proposerId &&
          !payload.offerProperties.includes(gIdx)) ||
        payload.requestProperties.includes(gIdx)
    );
    if (proposerWillOwnAll) completesSetForProposer.push(idx);
  }

  for (const idx of payload.offerProperties) {
    const sp = BOARD_SPACES[idx];
    if (!sp?.colorGroup) continue;
    const groupIndices = getGroupSpaceIndices(sp.colorGroup);
    const partnerWillOwnAll = groupIndices.every(
      (gIdx) =>
        (state.properties[gIdx]?.ownerId === payload.partnerId &&
          !payload.requestProperties.includes(gIdx)) ||
        payload.offerProperties.includes(gIdx)
    );
    if (partnerWillOwnAll) completesSetForPartner.push(idx);
  }

  const netGainForProposer = requestValue - offerValue;
  const maxSide = Math.max(1, offerValue, requestValue);
  const diffRatio = (requestValue - offerValue) / maxSide;
  const fairness: TradeValuationResult['fairness'] =
    diffRatio > 0.18 ? 'favorable' : diffRatio < -0.18 ? 'generous' : 'balanced';

  return {
    offerValue,
    requestValue,
    netGainForProposer,
    fairness,
    completesSetForProposer,
    completesSetForPartner,
  };
}
