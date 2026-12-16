import { BOARD_SPACES } from './boardData';
import { buildTurnSnapshot, calculatePlayerNetWorth, STARTING_CASH } from './gameEngine';
import { GameState, TurnStatSnapshot } from './types';

export interface ChartSeriesPoint {
  turn: number;
  label: string;
  [playerId: string]: number | string;
}

export interface AssetBreakdownPoint {
  playerId: string;
  nickname: string;
  color: string;
  cash: number;
  propertyValue: number;
  buildingValue: number;
  totalNetWorth: number;
}

export interface PlayerMatchSummary {
  id: string;
  nickname: string;
  color: string;
  avatarId: string;
  isBot: boolean;
  isWinner: boolean;
  bankrupt: boolean;
  startingNetWorth: number;
  finalNetWorth: number;
  netWorthDelta: number;
  growthPct: number;
  peakNetWorth: number;
  finalCash: number;
  propertiesOwned: number;
  propertiesBought: number;
  peakPropertiesOwned: number;
  housesBuilt: number;
  currentBuildings: number;
  rentCollected: number;
  rentPaid: number;
  tradesCompleted: number;
  turnsTaken: number;
}

export interface LeaderHighlight {
  playerId: string;
  nickname: string;
  color: string;
  value: number;
}

export interface MatchSummaryStats {
  durationMs: number;
  totalTurns: number;
  totalTrades: number;
  totalHousesBuilt: number;
  totalPropertiesBought: number;
  peakWorthLeader: LeaderHighlight | null;
  mostPropertiesLeader: LeaderHighlight | null;
  topLandlord: LeaderHighlight | null;
  players: PlayerMatchSummary[];
}

export function normalizeStatsHistory(state: GameState): TurnStatSnapshot[] {
  const raw = Array.isArray(state.statsHistory) ? [...state.statsHistory] : [];
  raw.sort((a, b) => a.turn - b.turn);

  const byTurn = new Map<number, TurnStatSnapshot>();
  for (const snap of raw) {
    byTurn.set(snap.turn, snap);
  }

  if (!byTurn.has(0)) {
    const startPlayers: TurnStatSnapshot['players'] = {};
    for (const p of state.players) {
      startPlayers[p.id] = {
        netWorth: STARTING_CASH,
        cash: STARTING_CASH,
        propertiesOwned: 0,
        propertiesAcquiredTotal: 0,
        housesTotal: 0,
      };
    }
    byTurn.set(0, {
      turn: 0,
      timestamp: state.startedAt ?? Date.now(),
      players: startPlayers,
    });
  }

  const finalTurn = Math.max(1, state.turnNumber);
  const currentSnap = buildTurnSnapshot(state, finalTurn);
  const existingFinal = byTurn.get(finalTurn);
  if (!existingFinal) {
    byTurn.set(finalTurn, currentSnap);
  } else {
    // Ensure final turn reflects true end state
    byTurn.set(finalTurn, currentSnap);
  }

  return Array.from(byTurn.values()).sort((a, b) => a.turn - b.turn);
}

export function buildNetWorthSeries(state: GameState, startLabel = 'Start'): ChartSeriesPoint[] {
  const history = normalizeStatsHistory(state);
  return history.map((snap) => {
    const point: ChartSeriesPoint = {
      turn: snap.turn,
      label: snap.turn === 0 ? startLabel : `T${snap.turn}`,
    };
    for (const p of state.players) {
      point[p.id] = snap.players[p.id]?.netWorth ?? (snap.turn === 0 ? STARTING_CASH : 0);
    }
    return point;
  });
}

export function buildPropertyOwnedSeries(state: GameState, startLabel = 'Start'): ChartSeriesPoint[] {
  const history = normalizeStatsHistory(state);
  return history.map((snap) => {
    const point: ChartSeriesPoint = {
      turn: snap.turn,
      label: snap.turn === 0 ? startLabel : `T${snap.turn}`,
    };
    for (const p of state.players) {
      point[p.id] = snap.players[p.id]?.propertiesOwned ?? 0;
    }
    return point;
  });
}

export function buildPropertyAcquiredSeries(state: GameState, startLabel = 'Start'): ChartSeriesPoint[] {
  const history = normalizeStatsHistory(state);
  return history.map((snap) => {
    const point: ChartSeriesPoint = {
      turn: snap.turn,
      label: snap.turn === 0 ? startLabel : `T${snap.turn}`,
    };
    for (const p of state.players) {
      point[p.id] = snap.players[p.id]?.propertiesAcquiredTotal ?? 0;
    }
    return point;
  });
}

export function buildAssetBreakdownSeries(state: GameState): AssetBreakdownPoint[] {
  return state.players.map((p) => {
    let propertyValue = 0;
    let buildingValue = 0;
    if (!p.bankrupt) {
      for (const [idxStr, prop] of Object.entries(state.properties)) {
        if (prop.ownerId === p.id) {
          const space = BOARD_SPACES[Number(idxStr)];
          if (!space) continue;
          propertyValue += prop.mortgaged
            ? Math.floor((space.price ?? 0) / 2)
            : (space.price ?? 0);
          if (prop.houses > 0 && space.houseCost) {
            buildingValue += prop.houses * space.houseCost;
          }
        }
      }
    }
    const cash = p.bankrupt ? 0 : p.cash;
    return {
      playerId: p.id,
      nickname: p.nickname,
      color: p.color,
      cash,
      propertyValue,
      buildingValue,
      totalNetWorth: cash + propertyValue + buildingValue,
    };
  });
}

export function computeMatchSummaryStats(state: GameState): MatchSummaryStats {
  const history = normalizeStatsHistory(state);

  const ownedByPlayer: Record<string, number> = {};
  const buildingsByPlayer: Record<string, number> = {};
  for (const prop of Object.values(state.properties)) {
    if (prop.ownerId) {
      ownedByPlayer[prop.ownerId] = (ownedByPlayer[prop.ownerId] ?? 0) + 1;
      buildingsByPlayer[prop.ownerId] = (buildingsByPlayer[prop.ownerId] ?? 0) + (prop.houses ?? 0);
    }
  }

  const summaries: PlayerMatchSummary[] = state.players.map((p) => {
    const finalNetWorth = p.bankrupt ? 0 : calculatePlayerNetWorth(state, p.id);
    const netWorthDelta = finalNetWorth - STARTING_CASH;
    const growthPct = Math.round((netWorthDelta / STARTING_CASH) * 100);

    let peakNetWorth = Math.max(STARTING_CASH, finalNetWorth);
    let peakPropertiesOwned = ownedByPlayer[p.id] ?? 0;
    for (const snap of history) {
      const ps = snap.players[p.id];
      if (ps) {
        if (ps.netWorth > peakNetWorth) peakNetWorth = ps.netWorth;
        if (ps.propertiesOwned > peakPropertiesOwned) peakPropertiesOwned = ps.propertiesOwned;
      }
    }

    return {
      id: p.id,
      nickname: p.nickname,
      color: p.color,
      avatarId: p.avatarId,
      isBot: p.isBot,
      isWinner: p.id === state.winnerId,
      bankrupt: p.bankrupt,
      startingNetWorth: STARTING_CASH,
      finalNetWorth,
      netWorthDelta,
      growthPct,
      peakNetWorth,
      finalCash: p.cash,
      propertiesOwned: ownedByPlayer[p.id] ?? 0,
      propertiesBought: p.stats.propertiesBought,
      peakPropertiesOwned,
      housesBuilt: p.stats.housesBuilt,
      currentBuildings: buildingsByPlayer[p.id] ?? 0,
      rentCollected: p.stats.rentCollected,
      rentPaid: p.stats.rentPaid,
      tradesCompleted: p.stats.tradesCompleted,
      turnsTaken: p.stats.turnsTaken,
    };
  });

  summaries.sort((a, b) => {
    if (a.isWinner !== b.isWinner) return a.isWinner ? -1 : 1;
    if (a.bankrupt !== b.bankrupt) return a.bankrupt ? 1 : -1;
    return b.finalNetWorth - a.finalNetWorth;
  });

  const pickLeader = (
    selector: (p: PlayerMatchSummary) => number
  ): LeaderHighlight | null => {
    if (summaries.length === 0) return null;
    let best = summaries[0];
    let bestVal = selector(best);
    for (let i = 1; i < summaries.length; i++) {
      const val = selector(summaries[i]);
      if (val > bestVal) {
        best = summaries[i];
        bestVal = val;
      }
    }
    return {
      playerId: best.id,
      nickname: best.nickname,
      color: best.color,
      value: bestVal,
    };
  };

  const durationMs =
    state.startedAt && state.finishedAt
      ? Math.max(0, state.finishedAt - state.startedAt)
      : 0;

  return {
    durationMs,
    totalTurns: state.turnNumber,
    totalTrades: Math.floor(
      summaries.reduce((acc, p) => acc + p.tradesCompleted, 0) / 2
    ),
    totalHousesBuilt: summaries.reduce((acc, p) => acc + p.housesBuilt, 0),
    totalPropertiesBought: summaries.reduce((acc, p) => acc + p.propertiesBought, 0),
    peakWorthLeader: pickLeader((p) => p.peakNetWorth),
    mostPropertiesLeader: pickLeader((p) => Math.max(p.peakPropertiesOwned, p.propertiesBought)),
    topLandlord: pickLeader((p) => p.rentCollected),
    players: summaries,
  };
}

export function formatCurrencyCompact(value: number): string {
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);
  if (abs >= 1000) {
    const k = abs / 1000;
    return `${sign}$${Number.isInteger(k) ? k : k.toFixed(1)}k`;
  }
  return `${sign}$${Math.round(abs)}`;
}

export function formatMatchDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '<1m';
  const totalSec = Math.round(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins === 0) return `${secs}s`;
  if (mins < 60) return `${mins}m ${secs}s`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ${mins % 60}m`;
}
