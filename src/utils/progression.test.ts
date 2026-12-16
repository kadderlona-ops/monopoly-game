import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyEventProgression,
  createDefaultProgression,
  isBoardThemeUnlocked,
  isDiceSkinUnlocked,
  isTitleUnlocked,
  recordMatchProgression,
} from './progression';

test('default progression starts locked for premium skins and unlocks on events', () => {
  const p0 = createDefaultProgression();
  assert.equal(isDiceSkinUnlocked(p0, 'ivory_classic'), true);
  assert.equal(isDiceSkinUnlocked(p0, 'royal_amethyst'), false);
  assert.equal(isBoardThemeUnlocked(p0, 'royal_navy'), true);
  assert.equal(isBoardThemeUnlocked(p0, 'emerald_club'), false);
  assert.equal(isTitleUnlocked(p0, 'rookie_mogul'), true);

  const step1 = applyEventProgression(p0, { boughtProperty: true, netWorth: 1500 });
  assert.ok(step1.newlyUnlocked.includes('first_property'));
  assert.equal(isDiceSkinUnlocked(step1.next, 'royal_amethyst'), true);

  // 3 doubles unlocks lucky_roller -> emerald_jade skin
  let cur = step1.next;
  for (let i = 0; i < 3; i++) {
    cur = applyEventProgression(cur, { doubles: true }).next;
  }
  assert.ok(cur.unlockedAchievements.includes('lucky_roller'));
  assert.equal(isDiceSkinUnlocked(cur, 'emerald_jade'), true);
});

test('match completion unlocks victory, property king, millionaire, and comeback achievements', () => {
  const p0 = createDefaultProgression();
  const res = recordMatchProgression(p0, {
    won: true,
    turnsPlayed: 28,
    finalNetWorth: 4200,
    minNetWorthSeen: 450,
    propertiesOwnedPeak: 9,
    totalBoughtInMatch: 8,
    cashEarned: 1850,
  });

  assert.equal(res.next.gamesPlayed, 1);
  assert.equal(res.next.gamesWon, 1);
  assert.equal(res.next.fastestWinTurns, 28);
  assert.equal(res.next.bestNetWorth, 4200);
  assert.ok(res.newlyUnlocked.includes('first_victory'));
  assert.ok(res.newlyUnlocked.includes('property_king'));
  assert.ok(res.newlyUnlocked.includes('millionaire'));
  assert.ok(res.newlyUnlocked.includes('comeback_master'));
  assert.equal(isBoardThemeUnlocked(res.next, 'emerald_club'), true);
  assert.equal(isBoardThemeUnlocked(res.next, 'ivory_marble'), true);
  assert.equal(isDiceSkinUnlocked(res.next, 'obsidian_gold'), true);
  assert.equal(isTitleUnlocked(res.next, 'grand_champion'), true);
});
