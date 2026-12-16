import { BOARD_THEMES, DICE_SKINS } from '../shared/theme';
import { BoardThemeId, DiceSkinId } from '../shared/types';

export type AchievementId =
  | 'first_property'
  | 'first_victory'
  | 'property_king'
  | 'lucky_roller'
  | 'millionaire'
  | 'comeback_master';

export type PlayerTitleId =
  | 'rookie_mogul'
  | 'district_baron'
  | 'rail_tycoon'
  | 'imperial_magnate'
  | 'grand_champion';

export interface ProgressionProfile {
  gamesPlayed: number;
  gamesWon: number;
  totalMoneyEarned: number;
  bestNetWorth: number;
  propertiesBoughtTotal: number;
  fastestWinTurns: number | null;
  doublesRolledTotal: number;
  unlockedAchievements: AchievementId[];
  selectedDiceSkin: DiceSkinId;
  selectedBoardTheme: BoardThemeId;
  selectedTitle: PlayerTitleId;
}

export const ACHIEVEMENT_LIST: Array<{
  id: AchievementId;
  rewardKey?: string;
}> = [
  { id: 'first_property', rewardKey: 'royal_amethyst' },
  { id: 'lucky_roller', rewardKey: 'emerald_jade' },
  { id: 'first_victory', rewardKey: 'obsidian_gold' },
  { id: 'property_king', rewardKey: 'emerald_club' },
  { id: 'millionaire', rewardKey: 'ivory_marble' },
  { id: 'comeback_master', rewardKey: 'grand_champion' },
];

export const PLAYER_TITLES: Array<{
  id: PlayerTitleId;
  unlockRequirement?: AchievementId;
}> = [
  { id: 'rookie_mogul' },
  { id: 'district_baron', unlockRequirement: 'first_property' },
  { id: 'rail_tycoon', unlockRequirement: 'lucky_roller' },
  { id: 'imperial_magnate', unlockRequirement: 'millionaire' },
  { id: 'grand_champion', unlockRequirement: 'first_victory' },
];

export function createDefaultProgression(): ProgressionProfile {
  return {
    gamesPlayed: 0,
    gamesWon: 0,
    totalMoneyEarned: 0,
    bestNetWorth: 1500,
    propertiesBoughtTotal: 0,
    fastestWinTurns: null,
    doublesRolledTotal: 0,
    unlockedAchievements: [],
    selectedDiceSkin: 'ivory_classic',
    selectedBoardTheme: 'royal_navy',
    selectedTitle: 'rookie_mogul',
  };
}

export function isDiceSkinUnlocked(profile: ProgressionProfile, skinId: DiceSkinId): boolean {
  const cfg = DICE_SKINS[skinId];
  if (!cfg?.unlockRequirement) return true;
  return profile.unlockedAchievements.includes(cfg.unlockRequirement as AchievementId);
}

export function isBoardThemeUnlocked(profile: ProgressionProfile, themeId: BoardThemeId): boolean {
  const cfg = BOARD_THEMES[themeId];
  if (!cfg?.unlockRequirement) return true;
  return profile.unlockedAchievements.includes(cfg.unlockRequirement as AchievementId);
}

export function isTitleUnlocked(profile: ProgressionProfile, titleId: PlayerTitleId): boolean {
  const found = PLAYER_TITLES.find((t) => t.id === titleId);
  if (!found?.unlockRequirement) return true;
  return profile.unlockedAchievements.includes(found.unlockRequirement);
}

export function applyEventProgression(
  profile: ProgressionProfile,
  evt: {
    boughtProperty?: boolean;
    doubles?: boolean;
    netWorth?: number;
    propertiesOwnedNow?: number;
  }
): { next: ProgressionProfile; newlyUnlocked: AchievementId[] } {
  const unlocked = new Set<AchievementId>(profile.unlockedAchievements);
  const newlyUnlocked: AchievementId[] = [];
  const unlock = (id: AchievementId) => {
    if (!unlocked.has(id)) {
      unlocked.add(id);
      newlyUnlocked.push(id);
    }
  };

  let propertiesBoughtTotal = profile.propertiesBoughtTotal;
  if (evt.boughtProperty) {
    propertiesBoughtTotal += 1;
    unlock('first_property');
  }

  let doublesRolledTotal = profile.doublesRolledTotal;
  if (evt.doubles) {
    doublesRolledTotal += 1;
    if (doublesRolledTotal >= 3) {
      unlock('lucky_roller');
    }
  }

  const bestNetWorth = Math.max(profile.bestNetWorth, evt.netWorth ?? 0);
  if ((evt.netWorth ?? 0) >= 3500) {
    unlock('millionaire');
  }
  if ((evt.propertiesOwnedNow ?? 0) >= 8) {
    unlock('property_king');
  }

  return {
    next: {
      ...profile,
      propertiesBoughtTotal,
      doublesRolledTotal,
      bestNetWorth,
      unlockedAchievements: Array.from(unlocked),
    },
    newlyUnlocked,
  };
}

export interface MatchOutcomeInput {
  won: boolean;
  turnsPlayed: number;
  finalNetWorth: number;
  minNetWorthSeen: number;
  propertiesOwnedPeak: number;
  totalBoughtInMatch: number;
  cashEarned: number;
}

export function recordMatchProgression(
  profile: ProgressionProfile,
  input: MatchOutcomeInput
): { next: ProgressionProfile; newlyUnlocked: AchievementId[] } {
  const unlocked = new Set<AchievementId>(profile.unlockedAchievements);
  const newlyUnlocked: AchievementId[] = [];
  const unlock = (id: AchievementId) => {
    if (!unlocked.has(id)) {
      unlocked.add(id);
      newlyUnlocked.push(id);
    }
  };

  if (input.totalBoughtInMatch > 0 || input.propertiesOwnedPeak > 0) {
    unlock('first_property');
  }
  if (input.propertiesOwnedPeak >= 8) {
    unlock('property_king');
  }
  if (input.finalNetWorth >= 3500) {
    unlock('millionaire');
  }
  if (input.won) {
    unlock('first_victory');
    if (input.minNetWorthSeen <= 600) {
      unlock('comeback_master');
    }
  }

  const fastestWinTurns =
    input.won && input.turnsPlayed > 0
      ? profile.fastestWinTurns === null
        ? input.turnsPlayed
        : Math.min(profile.fastestWinTurns, input.turnsPlayed)
      : profile.fastestWinTurns;

  return {
    next: {
      ...profile,
      gamesPlayed: profile.gamesPlayed + 1,
      gamesWon: profile.gamesWon + (input.won ? 1 : 0),
      totalMoneyEarned: profile.totalMoneyEarned + Math.max(0, input.cashEarned),
      bestNetWorth: Math.max(profile.bestNetWorth, input.finalNetWorth),
      fastestWinTurns,
      unlockedAchievements: Array.from(unlocked),
    },
    newlyUnlocked,
  };
}

function getStorageKey(guestId?: string | null): string {
  return guestId ? `monopoly_online_prog_${guestId}` : 'monopoly_online_prog_default';
}

export function loadProgression(guestId?: string | null): ProgressionProfile {
  try {
    const raw = localStorage.getItem(getStorageKey(guestId));
    if (!raw) return createDefaultProgression();
    const parsed = JSON.parse(raw) as Partial<ProgressionProfile>;
    const defaults = createDefaultProgression();
    return {
      ...defaults,
      ...parsed,
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements)
        ? parsed.unlockedAchievements
        : defaults.unlockedAchievements,
    };
  } catch {
    return createDefaultProgression();
  }
}

export function saveProgression(profile: ProgressionProfile, guestId?: string | null): void {
  try {
    localStorage.setItem(getStorageKey(guestId), JSON.stringify(profile));
  } catch {
    // ignore storage quota errors
  }
}
