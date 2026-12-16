import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyGameAction,
  canBuildOnSpace,
  canSellHouseOnSpace,
  computeRent,
  computeTradeValuation,
  createInitialGameState,
  getRemainingBuildingSupply,
  GO_SALARY,
  JAIL_FINE,
  MAX_BANK_HOTELS,
  MAX_BANK_HOUSES,
  STARTING_CASH,
} from './gameEngine';

const samplePlayers = [
  {
    id: 'p1',
    nickname: 'Alice',
    avatarId: 'tycoon',
    color: '#3B82F6',
    isBot: false,
    isHost: true,
    isReady: true,
    connected: true,
  },
  {
    id: 'p2',
    nickname: 'Bob',
    avatarId: 'captain',
    color: '#10B981',
    isBot: false,
    isHost: false,
    isReady: true,
    connected: true,
  },
];

test('initializes players with $1,500 at GO', () => {
  const state = createInitialGameState('room_1', samplePlayers);
  assert.equal(state.players.length, 2);
  assert.equal(state.players[0].cash, STARTING_CASH);
  assert.equal(state.players[1].cash, STARTING_CASH);
  assert.equal(state.players[0].position, 0);
  assert.equal(state.phase, 'rolling');
  assert.equal(state.pendingCard, null);
});

test('prevents rolling outside turn and duplicate action IDs', () => {
  const s0 = createInitialGameState('room_1', samplePlayers);
  const wrongTurn = applyGameAction(s0, 'p2', { type: 'ROLL_DICE', actionId: 'a1' }, [3, 4]);
  assert.equal(wrongTurn.ok, false);

  const valid = applyGameAction(s0, 'p1', { type: 'ROLL_DICE', actionId: 'a2' }, [1, 2]);
  assert.equal(valid.ok, true);
  assert.equal(valid.state.players[0].position, 3);
  assert.equal(valid.state.phase, 'awaiting_buy');

  // Duplicate actionId is idempotent
  const dup = applyGameAction(valid.state, 'p1', { type: 'ROLL_DICE', actionId: 'a2' }, [5, 5]);
  assert.equal(dup.ok, true);
  assert.equal(dup.state.players[0].position, 3);
});

test('passing GO awards $200 salary', () => {
  const s0 = createInitialGameState('room_1', samplePlayers);
  s0.players[0].position = 36;
  const res = applyGameAction(s0, 'p1', { type: 'ROLL_DICE', actionId: 'go_1' }, [2, 3]);
  assert.equal(res.ok, true);
  assert.equal(res.state.players[0].position, 1);
  assert.equal(res.state.players[0].cash, STARTING_CASH + GO_SALARY);
});

test('buying properties, monopoly double rent, even building/selling, and mortgaging', () => {
  let state = createInitialGameState('room_1', samplePlayers);
  state = applyGameAction(state, 'p1', { type: 'ROLL_DICE', actionId: 'r1' }, [1, 2]).state;
  state = applyGameAction(state, 'p1', { type: 'BUY_PROPERTY', actionId: 'b1' }).state;
  assert.equal(state.properties[3].ownerId, 'p1');
  assert.equal(state.players[0].cash, STARTING_CASH - 60);

  // Give p1 space 1 as well to form brown monopoly
  state.properties[1].ownerId = 'p1';
  // Base rent for space 3 is 4; with full brown group it doubles to 8
  assert.equal(computeRent(state, 3, 5), 8);

  // Building evenly
  assert.equal(canBuildOnSpace(state, 'p1', 3).allowed, true);
  state = applyGameAction(state, 'p1', { type: 'BUILD_HOUSE', actionId: 'h1', spaceIndex: 3 }).state;
  assert.equal(state.properties[3].houses, 1);
  assert.equal(canBuildOnSpace(state, 'p1', 3).allowed, false);
  assert.equal(canBuildOnSpace(state, 'p1', 1).allowed, true);

  // Cannot mortgage while group has houses
  const mortFail = applyGameAction(state, 'p1', { type: 'MORTGAGE_PROPERTY', actionId: 'm_fail', spaceIndex: 1 });
  assert.equal(mortFail.ok, false);

  // Even selling
  assert.equal(canSellHouseOnSpace(state, 'p1', 3).allowed, true);
  state = applyGameAction(state, 'p1', { type: 'SELL_HOUSE', actionId: 'sh1', spaceIndex: 3 }).state;
  assert.equal(state.properties[3].houses, 0);

  // Mortgage and unmortgage
  state = applyGameAction(state, 'p1', { type: 'MORTGAGE_PROPERTY', actionId: 'm1', spaceIndex: 3 }).state;
  assert.equal(state.properties[3].mortgaged, true);
  assert.equal(computeRent(state, 3, 5), 0);
  state = applyGameAction(state, 'p1', { type: 'UNMORTGAGE_PROPERTY', actionId: 'um1', spaceIndex: 3 }).state;
  assert.equal(state.properties[3].mortgaged, false);
});

test('three consecutive doubles sends player to Detention', () => {
  let state = createInitialGameState('room_1', samplePlayers);
  state = applyGameAction(state, 'p1', { type: 'ROLL_DICE', actionId: 'd1' }, [2, 2]).state;
  state = applyGameAction(state, 'p1', { type: 'ROLL_DICE', actionId: 'd2' }, [3, 3]).state;
  assert.equal(state.phase, 'rolling'); // landed on 10 (Just Visiting) after doubles
  let s2 = createInitialGameState('room_1', samplePlayers);
  s2.players[0].doublesCount = 2;
  s2 = applyGameAction(s2, 'p1', { type: 'ROLL_DICE', actionId: 'd3' }, [4, 4]).state;
  assert.equal(s2.players[0].inJail, true);
  assert.equal(s2.players[0].position, 10);
  assert.equal(s2.phase, 'action');
});

test('Chance and Community Chest cards pause in awaiting_card, apply once on CONFIRM_CARD, and cannot double-trigger', () => {
  let state = createInitialGameState('room_1', samplePlayers);
  state.chanceDeck = ['ch_dividend', 'ch_repairs', 'ch_go'];
  state = applyGameAction(state, 'p1', { type: 'ROLL_DICE', actionId: 'r_ch' }, [3, 4]).state; // space 7 = Chance
  assert.equal(state.phase, 'awaiting_card');
  assert.ok(state.pendingCard);
  assert.equal(state.pendingCard?.cardId, 'ch_dividend');
  // Cash must NOT change before CONFIRM_CARD
  assert.equal(state.players[0].cash, STARTING_CASH);

  // Another player cannot confirm the card
  const wrongConfirm = applyGameAction(state, 'p2', { type: 'CONFIRM_CARD', actionId: 'cc_wrong' });
  assert.equal(wrongConfirm.ok, false);

  // Confirming applies +$50 and clears pendingCard
  state = applyGameAction(state, 'p1', { type: 'CONFIRM_CARD', actionId: 'cc_ok' }).state;
  assert.equal(state.pendingCard, null);
  assert.equal(state.phase, 'action');
  assert.equal(state.players[0].cash, STARTING_CASH + 50);

  // Re-confirming with new actionId fails (cannot trigger twice)
  const twice = applyGameAction(state, 'p1', { type: 'CONFIRM_CARD', actionId: 'cc_twice' });
  assert.equal(twice.ok, false);
});

test('Chance repair, each_player debt settlement, and move_nearest utility 10x rent work properly', () => {
  // 1. Repairs card
  let s1 = createInitialGameState('room_1', samplePlayers);
  s1.properties[1].ownerId = 'p1';
  s1.properties[1].houses = 2; // 2 * 25 = 50
  s1.properties[3].ownerId = 'p1';
  s1.properties[3].houses = 5; // 1 hotel = 100
  s1.chanceDeck = ['ch_repairs'];
  s1 = applyGameAction(s1, 'p1', { type: 'ROLL_DICE', actionId: 'r_rep' }, [3, 4]).state;
  s1 = applyGameAction(s1, 'p1', { type: 'CONFIRM_CARD', actionId: 'c_rep' }).state;
  assert.equal(s1.players[0].cash, STARTING_CASH - 150);

  // 2. each_player negative debt settles directly to opponents
  let s2 = createInitialGameState('room_1', samplePlayers);
  s2.players[0].cash = 20;
  s2.properties[1].ownerId = 'p1'; // mortgageable for $30
  s2.chanceDeck = ['ch_chairman']; // pay $50 to each player
  s2 = applyGameAction(s2, 'p1', { type: 'ROLL_DICE', actionId: 'r_chm' }, [3, 4]).state;
  s2 = applyGameAction(s2, 'p1', { type: 'CONFIRM_CARD', actionId: 'c_chm' }).state;
  assert.equal(s2.phase, 'debt_resolution');
  s2 = applyGameAction(s2, 'p1', { type: 'MORTGAGE_PROPERTY', actionId: 'm_chm', spaceIndex: 1 }).state;
  assert.equal(s2.players[0].cash, 50);
  s2 = applyGameAction(s2, 'p1', { type: 'SETTLE_DEBT', actionId: 's_chm' }).state;
  assert.equal(s2.players[0].cash, 0);
  assert.equal(s2.players[1].cash, STARTING_CASH + 50);
  assert.equal(s2.phase, 'action');

  // 3. move_nearest utility charges 10x dice sum when owned
  let s3 = createInitialGameState('room_1', samplePlayers);
  s3.properties[12].ownerId = 'p2';
  s3.chanceDeck = ['ch_util'];
  s3 = applyGameAction(s3, 'p1', { type: 'ROLL_DICE', actionId: 'r_ut' }, [3, 4]).state; // diceSum = 7
  s3 = applyGameAction(s3, 'p1', { type: 'CONFIRM_CARD', actionId: 'c_ut' }).state;
  assert.equal(s3.players[0].position, 12);
  assert.equal(s3.players[0].cash, STARTING_CASH - 70);
  assert.equal(s3.players[1].cash, STARTING_CASH + 70);
});

test('owner in Detention still collects rent and forced 3rd-turn bail debt advances token after settling', () => {
  // Owner in Detention collects rent
  let s1 = createInitialGameState('room_1', samplePlayers);
  s1.players[1].inJail = true;
  s1.players[1].position = 10;
  s1.properties[3].ownerId = 'p2';
  s1 = applyGameAction(s1, 'p1', { type: 'ROLL_DICE', actionId: 'r_jrent' }, [1, 2]).state;
  assert.equal(s1.players[0].cash, STARTING_CASH - 4);
  assert.equal(s1.players[1].cash, STARTING_CASH + 4);

  // Forced 3rd-turn jail bail debt moves player once settled
  let s2 = createInitialGameState('room_1', samplePlayers);
  s2.players[0].inJail = true;
  s2.players[0].jailTurns = 2;
  s2.players[0].position = 10;
  s2.players[0].cash = 25;
  s2.properties[1].ownerId = 'p1'; // mortgageable for $30
  s2 = applyGameAction(s2, 'p1', { type: 'ROLL_DICE', actionId: 'r_j3' }, [1, 3]).state;
  assert.equal(s2.phase, 'debt_resolution');
  s2 = applyGameAction(s2, 'p1', { type: 'MORTGAGE_PROPERTY', actionId: 'mj', spaceIndex: 1 }).state;
  s2 = applyGameAction(s2, 'p1', { type: 'SETTLE_DEBT', actionId: 'sj' }).state;
  assert.equal(s2.players[0].inJail, false);
  assert.equal(s2.players[0].position, 14); // 10 + 4 = 14
  assert.equal(s2.phase, 'awaiting_buy');

  // Escaping Detention on doubles does NOT grant an extra roll after buying
  let s3 = createInitialGameState('room_1', samplePlayers);
  s3.players[0].inJail = true;
  s3.players[0].position = 10;
  s3 = applyGameAction(s3, 'p1', { type: 'ROLL_DICE', actionId: 'r_jesc' }, [2, 2]).state;
  assert.equal(s3.players[0].inJail, false);
  assert.equal(s3.players[0].position, 14);
  assert.equal(s3.phase, 'awaiting_buy');
  s3 = applyGameAction(s3, 'p1', { type: 'BUY_PROPERTY', actionId: 'b_jesc' }).state;
  assert.equal(s3.phase, 'action');
});

test('auctions allow bidding and award property to highest bidder', () => {
  let state = createInitialGameState('room_1', samplePlayers);
  state = applyGameAction(state, 'p1', { type: 'ROLL_DICE', actionId: 'r1' }, [1, 2]).state;
  state = applyGameAction(state, 'p1', { type: 'DECLINE_PROPERTY', actionId: 'dec1' }).state;
  assert.equal(state.phase, 'auction');
  state = applyGameAction(state, 'p2', { type: 'PLACE_BID', actionId: 'bid1', amount: 45 }).state;
  state = applyGameAction(state, 'p1', { type: 'PASS_AUCTION', actionId: 'pass1' }).state;
  assert.equal(state.properties[3].ownerId, 'p2');
  assert.equal(state.players[1].cash, STARTING_CASH - 45);
  assert.equal(state.phase, 'action');
});

test('trading transfers cash, properties, and jail-free cards atomically', () => {
  let state = createInitialGameState('room_1', samplePlayers);
  state.properties[1].ownerId = 'p1';
  state.properties[6].ownerId = 'p2';
  state.players[0].jailFreeCards = 1;
  state.phase = 'action';
  state = applyGameAction(state, 'p1', {
    type: 'PROPOSE_TRADE',
    actionId: 'tr1',
    toPlayerId: 'p2',
    offerCash: 100,
    requestCash: 0,
    offerProperties: [1],
    requestProperties: [6],
    offerJailCards: 1,
    requestJailCards: 0,
  }).state;
  const tradeId = state.trades[0].id;
  state = applyGameAction(state, 'p2', {
    type: 'RESPOND_TRADE',
    actionId: 'tr_resp',
    tradeId,
    accept: true,
  }).state;
  assert.equal(state.properties[1].ownerId, 'p2');
  assert.equal(state.properties[6].ownerId, 'p1');
  assert.equal(state.players[0].cash, STARTING_CASH - 100);
  assert.equal(state.players[1].cash, STARTING_CASH + 100);
  assert.equal(state.players[0].jailFreeCards, 0);
  assert.equal(state.players[1].jailFreeCards, 1);
});

test('trade negotiation rejects empty proposals, supports atomic counter-offers, and computes valuation', () => {
  let state = createInitialGameState('room_1', samplePlayers);
  state.properties[1].ownerId = 'p1'; // Old Town Prague ($60)
  state.properties[3].ownerId = 'p2'; // Alfama Quarter ($60) -> completes brown set for p1!
  state.phase = 'action';

  // Empty trade rejected
  const emptyRes = applyGameAction(state, 'p1', {
    type: 'PROPOSE_TRADE',
    actionId: 'tr_empty',
    toPlayerId: 'p2',
    offerCash: 0,
    requestCash: 0,
    offerProperties: [],
    requestProperties: [],
    offerJailCards: 0,
    requestJailCards: 0,
  });
  assert.equal(emptyRes.ok, false);

  // Valuation helper detects monopoly completion and values accurately
  const val = computeTradeValuation(state, {
    proposerId: 'p1',
    partnerId: 'p2',
    offerCash: 60,
    requestCash: 0,
    offerProperties: [],
    requestProperties: [3],
    offerJailCards: 0,
    requestJailCards: 0,
  });
  assert.equal(val.offerValue, 60);
  assert.equal(val.requestValue, 60);
  assert.equal(val.fairness, 'balanced');
  assert.deepEqual(val.completesSetForProposer, [3]);

  // Initial offer from p1 -> p2
  state = applyGameAction(state, 'p1', {
    type: 'PROPOSE_TRADE',
    actionId: 'tr_init',
    toPlayerId: 'p2',
    offerCash: 80,
    requestCash: 0,
    offerProperties: [],
    requestProperties: [3],
    offerJailCards: 0,
    requestJailCards: 0,
  }).state;
  const origTradeId = state.trades[0].id;
  assert.equal(state.trades[0].status, 'pending');

  // Counter-offer from p2 -> p1 atomically cancels original and creates counter
  state = applyGameAction(state, 'p2', {
    type: 'PROPOSE_TRADE',
    actionId: 'tr_counter',
    toPlayerId: 'p1',
    offerCash: 0,
    requestCash: 120,
    offerProperties: [3],
    requestProperties: [],
    offerJailCards: 0,
    requestJailCards: 0,
    counterTradeId: origTradeId,
  }).state;

  const origAfter = state.trades.find((t) => t.id === origTradeId);
  const counterOffer = state.trades[0];
  assert.equal(origAfter?.status, 'cancelled');
  assert.equal(counterOffer.status, 'pending');
  assert.equal(counterOffer.counterToTradeId, origTradeId);
  assert.equal(counterOffer.requestCash, 120);

  // p1 accepts counter-offer
  state = applyGameAction(state, 'p1', {
    type: 'RESPOND_TRADE',
    actionId: 'tr_accept_counter',
    tradeId: counterOffer.id,
    accept: true,
  }).state;
  assert.equal(state.properties[3].ownerId, 'p1');
  assert.equal(state.players[0].cash, STARTING_CASH - 120);
  assert.equal(state.players[1].cash, STARTING_CASH + 120);
});

test('bankruptcy eliminates debtor and awards winner', () => {
  let state = createInitialGameState('room_1', samplePlayers);
  state.players[0].cash = 10;
  state.properties[39].ownerId = 'p2';
  state.properties[39].houses = 3; // high rent ($1400)
  state.players[0].position = 35;
  state = applyGameAction(state, 'p1', { type: 'ROLL_DICE', actionId: 'r_bank' }, [1, 3]).state;
  assert.equal(state.phase, 'debt_resolution');
  assert.ok(state.pendingDebt);
  state = applyGameAction(state, 'p1', { type: 'DECLARE_BANKRUPTCY', actionId: 'bank_1' }).state;
  assert.equal(state.status, 'finished');
  assert.equal(state.winnerId, 'p2');
  assert.equal(state.players[1].cash, STARTING_CASH + 10);
});

test('bankruptcy liquidates buildings at 50% and distributes eachPlayerAmount debts to opponents', () => {
  // 1. Creditor bankruptcy liquidates debtor buildings before transfer
  let s1 = createInitialGameState('room_1', samplePlayers);
  s1.players[0].cash = 5;
  s1.properties[1].ownerId = 'p1';
  s1.properties[3].ownerId = 'p1';
  s1.properties[1].houses = 2; // houseCost 50 => refund 25 * 2 = $50
  s1.properties[3].houses = 2; // houseCost 50 => refund 25 * 2 = $50
  s1.properties[39].ownerId = 'p2';
  s1.properties[39].houses = 3;
  s1.players[0].position = 35;
  s1 = applyGameAction(s1, 'p1', { type: 'ROLL_DICE', actionId: 'r_liq' }, [1, 3]).state;
  assert.equal(s1.phase, 'debt_resolution');
  s1 = applyGameAction(s1, 'p1', { type: 'DECLARE_BANKRUPTCY', actionId: 'b_liq' }).state;
  assert.equal(s1.properties[1].ownerId, 'p2');
  assert.equal(s1.properties[3].ownerId, 'p2');
  assert.equal(s1.properties[1].houses, 0);
  assert.equal(s1.properties[3].houses, 0);
  assert.equal(s1.players[1].cash, STARTING_CASH + 5 + 100);

  // 2. eachPlayerAmount debt bankruptcy splits remaining cash among active opponents
  const threePlayers = [
    ...samplePlayers,
    {
      id: 'p3',
      nickname: 'Cara',
      avatarId: 'architect',
      color: '#F4C76B',
      isBot: false,
      isHost: false,
      isReady: true,
      connected: true,
    },
  ];
  let s2 = createInitialGameState('room_2', threePlayers);
  s2.players[0].cash = 20;
  s2.chanceDeck = ['ch_chairman']; // pay $50 to each player ($100 total)
  s2 = applyGameAction(s2, 'p1', { type: 'ROLL_DICE', actionId: 'r_ch2' }, [3, 4]).state;
  s2 = applyGameAction(s2, 'p1', { type: 'CONFIRM_CARD', actionId: 'c_ch2' }).state;
  assert.equal(s2.phase, 'debt_resolution');
  s2 = applyGameAction(s2, 'p1', { type: 'DECLARE_BANKRUPTCY', actionId: 'b_ch2' }).state;
  assert.equal(s2.players[0].bankrupt, true);
  assert.equal(s2.players[1].cash, STARTING_CASH + 10);
  assert.equal(s2.players[2].cash, STARTING_CASH + 10);
});

test('enforces bank 32-house and 12-hotel supply limits and rejects trades after buildings are added', () => {
  let state = createInitialGameState('room_1', samplePlayers);
  state.players[0].cash = 20000;
  state.properties[1].ownerId = 'p1';
  state.properties[3].ownerId = 'p1';

  // Simulate 32 houses already on other properties
  const houseSlots = [6, 8, 9, 11, 13, 14, 16, 18]; // 8 spaces * 4 houses = 32
  for (const idx of houseSlots) {
    state.properties[idx].ownerId = 'p2';
    state.properties[idx].houses = 4;
  }
  assert.deepEqual(getRemainingBuildingSupply(state), { houses: 0, hotels: MAX_BANK_HOTELS });
  assert.equal(MAX_BANK_HOUSES, 32);
  const blockedHouse = canBuildOnSpace(state, 'p1', 1);
  assert.equal(blockedHouse.allowed, false);
  assert.match(blockedHouse.reason ?? '', /No houses/i);

  // Free 4 houses by simulating 12 hotels elsewhere -> block hotel build too
  state.properties[6].houses = 0;
  state.properties[1].houses = 4;
  state.properties[3].houses = 4;
  const hotelSlots = [8, 9, 11, 13, 14, 16, 18, 19, 21, 23, 24, 26]; // 12 hotels
  for (const idx of hotelSlots) {
    state.properties[idx].ownerId = 'p2';
    state.properties[idx].houses = 5;
  }
  assert.equal(getRemainingBuildingSupply(state).hotels, 0);
  const blockedHotel = canBuildOnSpace(state, 'p1', 1);
  assert.equal(blockedHotel.allowed, false);
  assert.match(blockedHotel.reason ?? '', /No hotels/i);

  // Trade acceptance must fail if buildings were built in color group after offer creation
  let tradeState = createInitialGameState('room_3', samplePlayers);
  tradeState.properties[1].ownerId = 'p1';
  tradeState.properties[3].ownerId = 'p1';
  tradeState.properties[6].ownerId = 'p2';
  tradeState.phase = 'action';
  tradeState = applyGameAction(tradeState, 'p1', {
    type: 'PROPOSE_TRADE',
    actionId: 'tr_pre_build',
    toPlayerId: 'p2',
    offerCash: 0,
    requestCash: 0,
    offerProperties: [1],
    requestProperties: [6],
    offerJailCards: 0,
    requestJailCards: 0,
  }).state;
  const tid = tradeState.trades[0].id;
  // Build on 3 after proposing trade
  tradeState = applyGameAction(tradeState, 'p1', {
    type: 'BUILD_HOUSE',
    actionId: 'bld_after_prop',
    spaceIndex: 3,
  }).state;
  const acceptBlocked = applyGameAction(tradeState, 'p2', {
    type: 'RESPOND_TRADE',
    actionId: 'resp_blocked',
    tradeId: tid,
    accept: true,
  });
  assert.equal(acceptBlocked.ok, false);
});

test('railroad/utility rent scaling, jail bail/pardon card, and auction doubles restoration', () => {
  let state = createInitialGameState('room_1', samplePlayers);
  state.properties[5].ownerId = 'p2';
  state.properties[15].ownerId = 'p2';
  state.properties[25].ownerId = 'p2';
  assert.equal(computeRent(state, 5, 7), 100); // 3 railroads = $100
  state.properties[35].ownerId = 'p2';
  assert.equal(computeRent(state, 5, 7), 200); // 4 railroads = $200

  state.properties[12].ownerId = 'p2';
  assert.equal(computeRent(state, 12, 8), 32); // 1 utility = 4x
  state.properties[28].ownerId = 'p2';
  assert.equal(computeRent(state, 12, 8), 80); // 2 utilities = 10x

  // Pay jail fine and roll immediately
  state.players[0].inJail = true;
  state.players[0].position = 10;
  state = applyGameAction(state, 'p1', { type: 'PAY_JAIL_FINE', actionId: 'bail_1' }).state;
  assert.equal(state.players[0].inJail, false);
  assert.equal(state.players[0].cash, STARTING_CASH - JAIL_FINE);
  assert.equal(state.phase, 'rolling');

  // Use pardon card
  state.players[0].inJail = true;
  state.players[0].jailFreeCards = 1;
  state = applyGameAction(state, 'p1', { type: 'USE_JAIL_CARD', actionId: 'pardon_1' }).state;
  assert.equal(state.players[0].inJail, false);
  assert.equal(state.players[0].jailFreeCards, 0);

  // Doubles -> decline property -> complete auction -> phase returns to 'rolling'
  state.players[0].position = 0;
  state = applyGameAction(state, 'p1', { type: 'ROLL_DICE', actionId: 'dbl_roll' }, [3, 3]).state;
  assert.equal(state.phase, 'awaiting_buy');
  state = applyGameAction(state, 'p1', { type: 'DECLINE_PROPERTY', actionId: 'dbl_dec' }).state;
  assert.equal(state.phase, 'auction');
  state = applyGameAction(state, 'p2', { type: 'PASS_AUCTION', actionId: 'dbl_p2' }).state;
  state = applyGameAction(state, 'p1', { type: 'PASS_AUCTION', actionId: 'dbl_p1' }).state;
  assert.equal(state.phase, 'rolling');
});
