import {
  JACKPOT_CONFIGS,
  JACKPOT_TIERS,
  type JackpotTier,
} from './config.ts';
import { roundCurrency } from './engine.ts';

export interface JackpotPools {
  mini: number;
  medium: number;
  grand: number;
}

export interface JackpotHit {
  tier: JackpotTier;
  label: string;
  amount: number;
}

export function createInitialJackpots(): JackpotPools {
  return {
    mini: JACKPOT_CONFIGS.mini.baseAmount,
    medium: JACKPOT_CONFIGS.medium.baseAmount,
    grand: JACKPOT_CONFIGS.grand.baseAmount,
  };
}

/**
 * Increment each progressive pool by a small fraction of the spin bet.
 */
export function incrementJackpots(pools: JackpotPools, bet: number): JackpotPools {
  return {
    mini: roundCurrency(pools.mini + bet * JACKPOT_CONFIGS.mini.contributionRate),
    medium: roundCurrency(pools.medium + bet * JACKPOT_CONFIGS.medium.contributionRate),
    grand: roundCurrency(pools.grand + bet * JACKPOT_CONFIGS.grand.contributionRate),
  };
}

/**
 * Effective trigger probability for a given tier and bet size.
 * Scales linearly with bet so expected return from jackpot seed stays constant across all bet sizes.
 */
export function getEffectiveJackpotHitProbability(tier: JackpotTier, bet: number): number {
  if (bet <= 0) return 0;
  return Math.min(1, JACKPOT_CONFIGS[tier].hitProbability * bet);
}

/**
 * Roll for a progressive jackpot hit. Checked from rarest (Grand) to Mini so at most one triggers per spin.
 * Hit probability scales linearly with bet size so players cannot gain positive EV on low bets.
 */
export function rollJackpotHit(
  pools: JackpotPools,
  bet = 1,
  rng: () => number = Math.random,
): JackpotHit | null {
  for (const tier of JACKPOT_TIERS) {
    const cfg = JACKPOT_CONFIGS[tier];
    const effectiveProb = getEffectiveJackpotHitProbability(tier, bet);
    if (rng() < effectiveProb) {
      return {
        tier,
        label: cfg.label,
        amount: roundCurrency(pools[tier]),
      };
    }
  }
  return null;
}

/**
 * Reset a triggered jackpot pool back to its base starting amount.
 */
export function resetJackpotPool(pools: JackpotPools, tier: JackpotTier): JackpotPools {
  return {
    ...pools,
    [tier]: JACKPOT_CONFIGS[tier].baseAmount,
  };
}

/**
 * Total progressive jackpot contribution rate (fraction of each bet added to pools).
 */
export function getTotalJackpotContributionRate(): number {
  return JACKPOT_TIERS.reduce((sum, tier) => sum + JACKPOT_CONFIGS[tier].contributionRate, 0);
}

/**
 * Exact theoretical steady-state RTP contributed by all progressive jackpots (contributions + base seed)
 * for a given bet size.
 */
export function calculateTotalJackpotRtp(bet: number): number {
  if (bet <= 0) return 0;
  let survival = 1;
  let seedEvPerSpin = 0;

  for (const tier of JACKPOT_TIERS) {
    const p = getEffectiveJackpotHitProbability(tier, bet);
    const actualHitProb = survival * p;
    seedEvPerSpin += actualHitProb * JACKPOT_CONFIGS[tier].baseAmount;
    survival *= 1 - p;
  }

  return getTotalJackpotContributionRate() + seedEvPerSpin / bet;
}
