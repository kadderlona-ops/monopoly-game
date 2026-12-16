import { BoardThemeId, DiceSkinId, QualityLevel } from './types';

export const PALETTE = {
  midnightNavy: '#10172A',
  deepNavy: '#0B1120',
  slateNavy: '#18223D',
  borderNavy: '#27355A',
  royalPurple: '#6941C6',
  electricBlue: '#3987FF',
  turquoise: '#24D6C5',
  emerald: '#17B890',
  warmGold: '#F4C76B',
  coral: '#FF786F',
  ivory: '#FFF8EA',
  lightBg: '#F3F6FB',
  lightBorder: '#DCE3F0',
} as const;

export interface DiceSkinConfig {
  id: DiceSkinId;
  bodyHex: string;
  pipHex: string;
  onePipHex: string;
  borderHex: string;
  metalness: number;
  roughness: number;
  unlockRequirement?: string;
}

export const DICE_SKINS: Record<DiceSkinId, DiceSkinConfig> = {
  ivory_classic: {
    id: 'ivory_classic',
    bodyHex: '#FFF8EA',
    pipHex: '#10172A',
    onePipHex: '#FF786F',
    borderHex: '#F4C76B',
    metalness: 0.08,
    roughness: 0.28,
  },
  royal_amethyst: {
    id: 'royal_amethyst',
    bodyHex: '#6941C6',
    pipHex: '#FFF8EA',
    onePipHex: '#F4C76B',
    borderHex: '#F4C76B',
    metalness: 0.24,
    roughness: 0.22,
    unlockRequirement: 'first_property',
  },
  emerald_jade: {
    id: 'emerald_jade',
    bodyHex: '#17B890',
    pipHex: '#FFF8EA',
    onePipHex: '#F4C76B',
    borderHex: '#24D6C5',
    metalness: 0.18,
    roughness: 0.2,
    unlockRequirement: 'lucky_roller',
  },
  obsidian_gold: {
    id: 'obsidian_gold',
    bodyHex: '#10172A',
    pipHex: '#F4C76B',
    onePipHex: '#24D6C5',
    borderHex: '#F4C76B',
    metalness: 0.48,
    roughness: 0.18,
    unlockRequirement: 'first_victory',
  },
};

export interface BoardThemeConfig {
  id: BoardThemeId;
  frameHex: string;
  surfaceHex: string;
  centerHex: string;
  accentHex: string;
  tileDarkHex: string;
  tileLightHex: string;
  unlockRequirement?: string;
}

export const BOARD_THEMES: Record<BoardThemeId, BoardThemeConfig> = {
  royal_navy: {
    id: 'royal_navy',
    frameHex: '#10172A',
    surfaceHex: '#15203B',
    centerHex: '#10172A',
    accentHex: '#F4C76B',
    tileDarkHex: '#1A2747',
    tileLightHex: '#FFF8EA',
  },
  emerald_club: {
    id: 'emerald_club',
    frameHex: '#0D2420',
    surfaceHex: '#12332D',
    centerHex: '#0F2A25',
    accentHex: '#24D6C5',
    tileDarkHex: '#153C35',
    tileLightHex: '#FFF8EA',
    unlockRequirement: 'property_king',
  },
  ivory_marble: {
    id: 'ivory_marble',
    frameHex: '#2A2338',
    surfaceHex: '#EFE6D5',
    centerHex: '#FFF8EA',
    accentHex: '#6941C6',
    tileDarkHex: '#1E2946',
    tileLightHex: '#FFF8EA',
    unlockRequirement: 'millionaire',
  },
};

export const QUALITY_PRESETS: QualityLevel[] = ['low', 'medium', 'high'];
