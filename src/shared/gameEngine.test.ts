import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyGameAction,
  canBuildOnSpace,
  canSellHouseOnSpace,
  computeRent,
  computeTradeValuation,
  createInitialGameState,
  GO_SALARY,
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
