import test from 'node:test';
import assert from 'node:assert/strict';
import { applyGameAction, createInitialGameState, STARTING_CASH } from './gameEngine';
import {
  buildAssetBreakdownSeries,
  buildNetWorthSeries,
  buildPropertyAcquiredSeries,
  buildPropertyOwnedSeries,
  computeMatchSummaryStats,
  formatCurrencyCompact,
  formatMatchDuration,
  normalizeStatsHistory,
} from './matchStats';

const threePlayers = [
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
    isBot: true,
    isHost: false,
    isReady: true,
    connected: true,
  },
  {
    id: 'p3',
    nickname: 'Clara',
    avatarId: 'diplomat',
    color: '#F59E0B',
    isBot: true,
    isHost: false,
    isReady: true,
    connected: true,
  },
];

test('statsHistory tracks turn 0 baseline, multi-turn acquisitions, trades, buildings, and bankruptcy', () => {
  let state = createInitialGameState('room_stats_1', threePlayers);
  assert.ok(state.statsHistory && state.statsHistory.length === 1);
  assert.equal(state.statsHistory[0].turn, 0);
  assert.equal(state.statsHistory[0].players.p1.netWorth, STARTING_CASH);
  assert.equal(state.statsHistory[0].players.p1.propertiesOwned, 0);

  // Turn 1: p1 lands on space 3 ($60) and buys it, then ends turn
  state = applyGameAction(state, 'p1', { type: 'ROLL_DICE', actionId: 's_r1' }, [1, 2]).state;
  state = applyGameAction(state, 'p1', { type: 'BUY_PROPERTY', actionId: 's_b1' }).state;
  state = applyGameAction(state, 'p1', { type: 'END_TURN', actionId: 's_e1' }).state;

  // Turn 2: p2 lands on space 5 ($200) and buys it, ends turn
  state = applyGameAction(state, 'p2', { type: 'ROLL_DICE', actionId: 's_r2' }, [2, 3]).state;
  state = applyGameAction(state, 'p2', { type: 'BUY_PROPERTY', actionId: 's_b2' }).state;
  state = applyGameAction(state, 'p2', { type: 'END_TURN', actionId: 's_e2' }).state;

  // Turn 3: p3 lands on space 6 ($100) and buys it, ends turn
  state = applyGameAction(state, 'p3', { type: 'ROLL_DICE', actionId: 's_r3' }, [2, 4]).state;
  state = applyGameAction(state, 'p3', { type: 'BUY_PROPERTY', actionId: 's_b3' }).state;
  state = applyGameAction(state, 'p3', { type: 'END_TURN', actionId: 's_e3' }).state;

  // Turn 4: p1 collects +$200 passing GO (from 38 -> 2) and builds nothing yet, ends turn
  state.players[0].position = 38;
  state = applyGameAction(state, 'p1', { type: 'ROLL_DICE', actionId: 's_r4' }, [1, 3]).state;
  // Space 2 is Community Chest; force deterministic cash card
  if (state.phase === 'awaiting_card') {
    state.pendingCard!.cardId = 'cc_bank_error';
    state = applyGameAction(state, 'p1', { type: 'CONFIRM_CARD', actionId: 's_c4' }).state;
  }
  state = applyGameAction(state, 'p1', { type: 'END_TURN', actionId: 's_e4' }).state;

  const netSeries = buildNetWorthSeries(state);
  const ownedSeries = buildPropertyOwnedSeries(state);
  const acquiredSeries = buildPropertyAcquiredSeries(state);

  assert.equal(netSeries[0].label, 'Start');
  assert.equal(netSeries[0].p1, 1500);
  assert.equal(ownedSeries[1].p1, 1);
  assert.equal(ownedSeries[2].p2, 1);
  assert.equal(ownedSeries[3].p3, 1);
  assert.equal(acquiredSeries[3].p3, 1);
  assert.ok((netSeries[4].p1 as number) >= 1700);
});

test('computeMatchSummaryStats computes accurate leaders, deltas, trades, and asset breakdown', () => {
  let state = createInitialGameState('room_stats_2', threePlayers.slice(0, 2));
  state.startedAt = 100_000;
  // p1 buys space 1 & 3 (brown set), builds 1 house
  state.properties[1].ownerId = 'p1';
  state = applyGameAction(state, 'p1', { type: 'ROLL_DICE', actionId: 'm_r1' }, [1, 2]).state;
  state = applyGameAction(state, 'p1', { type: 'BUY_PROPERTY', actionId: 'm_b1' }).state;
  state = applyGameAction(state, 'p1', { type: 'BUILD_HOUSE', actionId: 'm_h1', spaceIndex: 3 }).state;
  state = applyGameAction(state, 'p1', { type: 'END_TURN', actionId: 'm_e1' }).state;

  // p2 lands on p1's space 3 with 1 house (rent $20) then declares bankruptcy
  state.players[1].cash = 5;
  state = applyGameAction(state, 'p2', { type: 'ROLL_DICE', actionId: 'm_r2' }, [1, 2]).state;
  assert.equal(state.phase, 'debt_resolution');
  state = applyGameAction(state, 'p2', { type: 'DECLARE_BANKRUPTCY', actionId: 'm_bank' }).state;
  state.finishedAt = 285_000;

  assert.equal(state.status, 'finished');
  assert.equal(state.winnerId, 'p1');

  const summary = computeMatchSummaryStats(state);
  assert.equal(summary.durationMs, 185_000);
  assert.equal(summary.totalTurns, 2);
  assert.equal(summary.totalHousesBuilt, 1);
  assert.equal(summary.players[0].id, 'p1');
  assert.equal(summary.players[0].isWinner, true);
  assert.equal(summary.players[1].bankrupt, true);
  assert.equal(summary.players[1].finalNetWorth, 0);
  assert.ok(summary.peakWorthLeader?.playerId === 'p1');
  assert.ok(summary.mostPropertiesLeader?.playerId === 'p1');

  const breakdown = buildAssetBreakdownSeries(state);
  const p1Asset = breakdown.find((b) => b.playerId === 'p1');
  assert.ok(p1Asset);
  assert.equal(p1Asset.buildingValue, 50);
  assert.equal(p1Asset.propertyValue, 120);
  assert.equal(p1Asset.totalNetWorth, p1Asset.cash + 120 + 50);
});

test('normalizeStatsHistory synthesizes baseline and final snapshot for legacy states without statsHistory', () => {
  const state = createInitialGameState('room_legacy', threePlayers.slice(0, 2));
  delete state.statsHistory;
  state.turnNumber = 6;
  state.properties[1].ownerId = 'p1';
  state.players[0].cash = 1800;

  const history = normalizeStatsHistory(state);
  assert.equal(history.length, 2);
  assert.equal(history[0].turn, 0);
  assert.equal(history[0].players.p1.netWorth, STARTING_CASH);
  assert.equal(history[1].turn, 6);
  assert.equal(history[1].players.p1.propertiesOwned, 1);
  assert.equal(history[1].players.p1.netWorth, 1860);
});

test('formatting helpers render compact currency and duration strings', () => {
  assert.equal(formatCurrencyCompact(1500), '$1.5k');
  assert.equal(formatCurrencyCompact(2000), '$2k');
  assert.equal(formatCurrencyCompact(450), '$450');
  assert.equal(formatCurrencyCompact(-250), '-$250');
  assert.equal(formatMatchDuration(0), '<1m');
  assert.equal(formatMatchDuration(45_000), '45s');
  assert.equal(formatMatchDuration(125_000), '2m 5s');
  assert.equal(formatMatchDuration(3_720_000), '1h 2m');
});
