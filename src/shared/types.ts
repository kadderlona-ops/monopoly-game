export type Language = 'en' | 'fr' | 'ar';
export type ThemeMode = 'dark' | 'light';

export type TokenType = 'car' | 'tophat' | 'ship' | 'dog' | 'rocket' | 'crown';
export type DiceSkinId = 'ivory_classic' | 'royal_amethyst' | 'emerald_jade' | 'obsidian_gold';
export type BoardThemeId = 'royal_navy' | 'emerald_club' | 'ivory_marble';
export type QualityLevel = 'low' | 'medium' | 'high';

export type ColorGroup =
  | 'brown'
  | 'lightblue'
  | 'pink'
  | 'orange'
  | 'red'
  | 'yellow'
  | 'green'
  | 'darkblue'
  | 'railroad'
  | 'utility';

export type SpaceType =
  | 'go'
  | 'property'
  | 'railroad'
  | 'utility'
  | 'tax'
  | 'chance'
  | 'community'
  | 'jail'
  | 'freeparking'
  | 'gotojail';

export interface BoardSpace {
  index: number;
  type: SpaceType;
  names: Record<Language, string>;
  colorGroup?: ColorGroup;
  price?: number;
  houseCost?: number;
  rent?: number[]; // [base, 1H, 2H, 3H, 4H, Hotel]
  taxAmount?: number;
}

export interface PropertyState {
  ownerId: string | null;
  houses: number; // 0-4 houses, 5 = hotel
  mortgaged: boolean;
}

export type TurnPhase =
  | 'rolling'
  | 'awaiting_card'
  | 'awaiting_buy'
  | 'auction'
  | 'debt_resolution'
  | 'action'
  | 'finished';

export interface PlayerState {
  id: string;
  nickname: string;
  avatarId: string;
  tokenId?: TokenType;
  color: string;
  isBot: boolean;
  isHost: boolean;
  isReady: boolean;
  connected: boolean;
  cash: number;
  position: number;
  inJail: boolean;
  jailTurns: number;
  jailFreeCards: number;
  bankrupt: boolean;
  doublesCount: number;
  stats: {
    turnsTaken: number;
    propertiesBought: number;
    rentPaid: number;
    rentCollected: number;
    housesBuilt: number;
    tradesCompleted: number;
  };
}

export interface AuctionState {
  spaceIndex: number;
  highestBid: number;
  highestBidderId: string | null;
  activeBidderIds: string[];
  passedPlayerIds: string[];
  startedAt: number;
}

export interface TradeOffer {
  id: string;
  fromPlayerId: string;
  toPlayerId: string;
  offerCash: number;
  requestCash: number;
  offerProperties: number[];
  requestProperties: number[];
  offerJailCards: number;
  requestJailCards: number;
  counterToTradeId?: string;
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled';
  createdAt: number;
}

export type CardIconType =
  | 'go'
  | 'property'
  | 'rail'
  | 'utility'
  | 'cash_in'
  | 'cash_out'
  | 'repairs'
  | 'jail'
  | 'jail_free'
  | 'back'
  | 'gift'
  | 'gala';

export interface CardEffectData {
  id: string;
  deck: 'chance' | 'community';
  icon: CardIconType;
  titles: Record<Language, string>;
  descriptions: Record<Language, string>;
  effectSummary: Record<Language, string>;
  action:
    | { type: 'move'; spaceIndex: number; collectGo: boolean }
    | { type: 'move_nearest'; target: 'railroad' | 'utility' }
    | { type: 'move_back'; spaces: number }
    | { type: 'cash'; amount: number }
    | { type: 'jail' }
    | { type: 'jail_free' }
    | { type: 'repairs'; perHouse: number; perHotel: number }
    | { type: 'each_player'; amount: number }; // positive = collect from each, negative = pay each
}

export interface PendingCardReveal {
  deck: 'chance' | 'community';
  cardId: string;
  icon: CardIconType;
  titles: Record<Language, string>;
  descriptions: Record<Language, string>;
  effectSummary: Record<Language, string>;
  drawnBy: string;
  rolledDoubles: boolean;
  diceSum: number;
}

export interface GameEvent {
  id: string;
  timestamp: number;
  type:
    | 'system'
    | 'roll'
    | 'buy'
    | 'rent'
    | 'tax'
    | 'card'
    | 'build'
    | 'mortgage'
    | 'auction'
    | 'trade'
    | 'jail'
    | 'bankrupt'
    | 'win';
  message: Record<Language, string>;
  playerId?: string;
}

export interface PendingDebt {
  amount: number;
  creditorId: string | null; // null = bank unless eachPlayerAmount is set
  eachPlayerAmount?: number; // per active opponent when paying all players
  pendingMoveSpaces?: number; // used when forced 3rd-turn jail bail requires debt settlement before moving
  reason: Record<Language, string>;
}

export interface PlayerTurnSnapshot {
  netWorth: number;
  cash: number;
  propertiesOwned: number;
  propertiesAcquiredTotal: number;
  housesTotal: number;
}

export interface TurnStatSnapshot {
  turn: number;
  timestamp: number;
  players: Record<string, PlayerTurnSnapshot>;
}

export interface GameState {
  roomId: string;
  status: 'waiting' | 'playing' | 'finished';
  players: PlayerState[];
  currentTurnIndex: number;
  turnNumber: number;
  phase: TurnPhase;
  lastDice: [number, number] | null;
  canRollAgain?: boolean;
  pendingCard: PendingCardReveal | null;
  lastCard: {
    deck: 'chance' | 'community';
    cardId: string;
    icon?: CardIconType;
    titles: Record<Language, string>;
    descriptions: Record<Language, string>;
    drawnBy: string;
  } | null;
  properties: Record<number, PropertyState>;
  auction: AuctionState | null;
  trades: TradeOffer[];
  pendingDebt: PendingDebt | null;
  chanceDeck: string[];
  communityDeck: string[];
  events: GameEvent[];
  winnerId: string | null;
  startedAt: number | null;
  finishedAt: number | null;
  processedActionIds: string[];
  statsHistory?: TurnStatSnapshot[];
}

export interface RoomSummary {
  id: string;
  code: string;
  name: string;
  isPublic: boolean;
  status: 'waiting' | 'playing' | 'finished';
  playerCount: number;
  maxPlayers: number;
  hostName: string;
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
  }>;
  createdAt: number;
}

export interface ChatMessage {
  id: string;
  roomId: string;
  playerId: string;
  nickname: string;
  avatarId: string;
  color: string;
  text: string;
  emoji?: string;
  createdAt: number;
}

export interface GuestProfile {
  guestId: string;
  token: string;
  nickname: string;
  avatarId: string;
  tokenId?: TokenType;
  color: string;
}

export type GameAction =
  | { type: 'ROLL_DICE'; actionId: string }
  | { type: 'CONFIRM_CARD'; actionId: string }
  | { type: 'BUY_PROPERTY'; actionId: string }
  | { type: 'DECLINE_PROPERTY'; actionId: string }
  | { type: 'PLACE_BID'; actionId: string; amount: number }
  | { type: 'PASS_AUCTION'; actionId: string }
  | { type: 'BUILD_HOUSE'; actionId: string; spaceIndex: number }
  | { type: 'SELL_HOUSE'; actionId: string; spaceIndex: number }
  | { type: 'MORTGAGE_PROPERTY'; actionId: string; spaceIndex: number }
  | { type: 'UNMORTGAGE_PROPERTY'; actionId: string; spaceIndex: number }
  | { type: 'PAY_JAIL_FINE'; actionId: string }
  | { type: 'USE_JAIL_CARD'; actionId: string }
  | {
      type: 'PROPOSE_TRADE';
      actionId: string;
      toPlayerId: string;
      offerCash: number;
      requestCash: number;
      offerProperties: number[];
      requestProperties: number[];
      offerJailCards: number;
      requestJailCards: number;
      counterTradeId?: string;
    }
  | { type: 'RESPOND_TRADE'; actionId: string; tradeId: string; accept: boolean }
  | { type: 'CANCEL_TRADE'; actionId: string; tradeId: string }
  | { type: 'SETTLE_DEBT'; actionId: string }
  | { type: 'DECLARE_BANKRUPTCY'; actionId: string }
  | { type: 'END_TURN'; actionId: string };
