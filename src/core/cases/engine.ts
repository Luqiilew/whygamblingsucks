import { roundCurrency } from '../engine.ts';

export type CaseTierId = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export interface CaseItemTier {
  id: CaseTierId;
  label: string;
  itemName: string;
  color: string;
  /** Exact probability (all tiers sum to 1.0) */
  probability: number;
  /** Multiplier of the case price */
  payoutMultiplier: number;
}

export interface CaseDefinition {
  id: string;
  name: string;
  price: number;
}

export const CASE_DEFINITIONS: readonly CaseDefinition[] = [
  { id: 'starter', name: 'Bronze Vault', price: 10 },
  { id: 'mid', name: 'Crimson Crate', price: 50 },
  { id: 'high', name: 'Gilded Chest', price: 100 },
];

/**
 * Exact drop table calibrated to 91.35% RTP (8.65% house edge).
 * 83% of opens (Common + Uncommon) pay back LESS than the case price.
 */
export const CASE_TIERS: readonly CaseItemTier[] = [
  {
    id: 'common',
    label: 'Common',
    itemName: 'Rusted Token',
    color: '#94a3b8',
    probability: 0.56,
    payoutMultiplier: 0.35,
  },
  {
    id: 'uncommon',
    label: 'Uncommon',
    itemName: 'Copper Chip',
    color: '#38bdf8',
    probability: 0.27,
    payoutMultiplier: 0.75,
  },
  {
    id: 'rare',
    label: 'Rare',
    itemName: 'Ruby Gem',
    color: '#c084fc',
    probability: 0.12,
    payoutMultiplier: 1.6,
  },
  {
    id: 'epic',
    label: 'Epic',
    itemName: 'Flame Crown',
    color: '#f97316',
    probability: 0.04,
    payoutMultiplier: 4.2,
  },
  {
    id: 'legendary',
    label: 'Legendary',
    itemName: 'Golden Relic',
    color: '#facc15',
    probability: 0.01,
    payoutMultiplier: 15.5,
  },
];

export interface CaseOpenResult {
  caseDef: CaseDefinition;
  tier: CaseItemTier;
  payout: number;
  /** Pre-generated horizontal reel strip of tiers; index `winningIndex` is the true result */
  reelStrip: CaseItemTier[];
  winningIndex: number;
}

export function calculateCaseRtp(): number {
  return CASE_TIERS.reduce((sum, t) => sum + t.probability * t.payoutMultiplier, 0);
}

export function calculateCaseExpectedValue(casePrice: number): number {
  return roundCurrency(casePrice * calculateCaseRtp());
}

/**
 * Roll the pre-determined drop tier strictly from CASE_TIERS probabilities.
 */
export function rollCaseTier(rng: () => number = Math.random): CaseItemTier {
  const r = rng();
  let cumulative = 0;
  for (const tier of CASE_TIERS) {
    cumulative += tier.probability;
    if (r < cumulative) {
      return tier;
    }
  }
  return CASE_TIERS[CASE_TIERS.length - 1];
}

/**
 * Pre-determine the case outcome and construct a 45-slot horizontal reel strip
 * using the exact drop table probabilities for all surrounding filler slots.
 */
export function openCase(
  caseDef: CaseDefinition,
  rng: () => number = Math.random,
): CaseOpenResult {
  const winningTier = rollCaseTier(rng);
  const stripLength = 45;
  const winningIndex = 36;

  const reelStrip: CaseItemTier[] = [];
  for (let i = 0; i < stripLength; i++) {
    if (i === winningIndex) {
      reelStrip.push(winningTier);
    } else {
      reelStrip.push(rollCaseTier(rng));
    }
  }

  return {
    caseDef,
    tier: winningTier,
    payout: roundCurrency(caseDef.price * winningTier.payoutMultiplier),
    reelStrip,
    winningIndex,
  };
}
