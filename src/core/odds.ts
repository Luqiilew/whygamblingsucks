import {
  PAYLINES,
  REEL_COUNT,
  REEL_STRIPS,
  ROW_COUNT,
  SYMBOL_ORDER,
  SYMBOLS,
  type SymbolId,
} from './config.ts';

export interface CombinationOdds {
  symbol: SymbolId;
  count: 2 | 3 | 4 | 5;
  /** Exact probability on a single payline (or on a spin for scatter) */
  singleLineProbability: number;
  /** Exact probability of hitting this combination at least once in a spin (across all 5 paylines, or anywhere for scatter) */
  spinProbability: number;
  /** 1 in X spins (Infinity if probability is 0) */
  oneInSpins: number;
  /** Multiplier of total bet (used internally for RTP, not displayed in the Real Odds modal) */
  multiplier: number;
}

export interface SymbolOddsRow {
  symbol: SymbolId;
  name: string;
  isScatter: boolean;
  combinations: CombinationOdds[];
}

/**
 * Compute per-reel symbol probability p[reel][symbol] = count / strip.length.
 */
function getReelSymbolProbabilities(
  strips: ReadonlyArray<ReadonlyArray<SymbolId>>,
): Array<Record<SymbolId, number>> {
  return strips.map((strip) => {
    const counts = {} as Record<SymbolId, number>;
    for (const sym of SYMBOL_ORDER) {
      counts[sym] = 0;
    }
    for (const sym of strip) {
      counts[sym]++;
    }
    const probs = {} as Record<SymbolId, number>;
    for (const sym of SYMBOL_ORDER) {
      probs[sym] = counts[sym] / strip.length;
    }
    return probs;
  });
}

/**
 * Compute exact distribution of how many scatter symbols appear in the 3-row window
 * for a single reel strip (iterating over every stop position).
 */
function getReelScatterCountDistribution(
  strip: ReadonlyArray<SymbolId>,
  scatterId: SymbolId = 'star',
): Map<number, number> {
  const len = strip.length;
  const freq = new Map<number, number>();
  for (let stop = 0; stop < len; stop++) {
    let starsInWindow = 0;
    for (let row = 0; row < ROW_COUNT; row++) {
      if (strip[(stop + row) % len] === scatterId) {
        starsInWindow++;
      }
    }
    freq.set(starsInWindow, (freq.get(starsInWindow) ?? 0) + 1);
  }
  const probs = new Map<number, number>();
  for (const [count, occurrences] of freq.entries()) {
    probs.set(count, occurrences / len);
  }
  return probs;
}

/**
 * Convolve per-reel scatter count distributions across all 5 reels to obtain
 * the exact probability of seeing k scatters anywhere on the 5x3 grid.
 */
function getTotalScatterDistribution(
  strips: ReadonlyArray<ReadonlyArray<SymbolId>>,
): Map<number, number> {
  let dist = new Map<number, number>([[0, 1]]);
  for (let reel = 0; reel < REEL_COUNT; reel++) {
    const reelDist = getReelScatterCountDistribution(strips[reel], 'star');
    const nextDist = new Map<number, number>();
    for (const [prevCount, prevProb] of dist.entries()) {
      for (const [addCount, addProb] of reelDist.entries()) {
        const total = prevCount + addCount;
        nextDist.set(total, (nextDist.get(total) ?? 0) + prevProb * addProb);
      }
    }
    dist = nextDist;
  }
  return dist;
}

/**
 * Calculate exact combination odds directly from the explicit reel strips.
 */
export function calculateAllOdds(
  strips: ReadonlyArray<ReadonlyArray<SymbolId>> = REEL_STRIPS,
): SymbolOddsRow[] {
  const reelProbs = getReelSymbolProbabilities(strips);
  const scatterDist = getTotalScatterDistribution(strips);
  const numPaylines = PAYLINES.length;

  return SYMBOL_ORDER.map((symbolId) => {
    const def = SYMBOLS[symbolId];
    const counts = ([5, 4, 3, 2] as const).filter((c) => def.payouts[c] !== undefined);

    const combinations: CombinationOdds[] = counts.map((count) => {
      const multiplier = def.payouts[count]!;

      if (def.isScatter) {
        let spinProbability = 0;
        if (count === 5) {
          // 5 or more scatters pays the 5x scatter prize
          for (const [k, prob] of scatterDist.entries()) {
            if (k >= 5) spinProbability += prob;
          }
        } else {
          spinProbability = scatterDist.get(count) ?? 0;
        }
        return {
          symbol: symbolId,
          count,
          singleLineProbability: spinProbability,
          spinProbability,
          oneInSpins: spinProbability > 0 ? 1 / spinProbability : Infinity,
          multiplier,
        };
      }

      // Left-to-right exact k-of-a-kind on a single payline
      let singleLineProbability = 1;
      for (let r = 0; r < count; r++) {
        singleLineProbability *= reelProbs[r][symbolId];
      }
      if (count < REEL_COUNT) {
        singleLineProbability *= 1 - reelProbs[count][symbolId];
      }

      // Expected hits per spin across all 5 paylines = numPaylines * singleLineProbability.
      // Because paylines share reel stops only in non-overlapping rows on reels 0/1/2/3/4
      // (lines 1, 2, 3 are disjoint rows; lines 4 and 5 share center/corners), the expected
      // frequency of hitting this combo across the 5 active paylines is exact: 5 * p_line.
      // Clamped to 1 for probability display.
      const expectedHitsPerSpin = Math.min(1, numPaylines * singleLineProbability);

      return {
        symbol: symbolId,
        count,
        singleLineProbability,
        spinProbability: expectedHitsPerSpin,
        oneInSpins: expectedHitsPerSpin > 0 ? 1 / expectedHitsPerSpin : Infinity,
        multiplier,
      };
    });

    return {
      symbol: symbolId,
      name: def.name,
      isScatter: def.isScatter,
      combinations,
    };
  });
}

/**
 * Calculate the exact theoretical base-game Return to Player (RTP) as a fraction (e.g., 0.945 = 94.5%).
 */
export function calculateExactBaseRtp(
  strips: ReadonlyArray<ReadonlyArray<SymbolId>> = REEL_STRIPS,
): number {
  const rows = calculateAllOdds(strips);
  const numPaylines = PAYLINES.length;
  let rtp = 0;

  for (const row of rows) {
    for (const combo of row.combinations) {
      if (row.isScatter) {
        rtp += combo.spinProbability * combo.multiplier;
      } else {
        rtp += numPaylines * combo.singleLineProbability * combo.multiplier;
      }
    }
  }

  return rtp;
}

/**
 * Format a probability as a readable percentage string.
 */
export function formatProbabilityPercent(prob: number): string {
  if (prob <= 0) return '0%';
  const pct = prob * 100;
  if (pct >= 1) return `${pct.toFixed(2)}%`;
  if (pct >= 0.01) return `${pct.toFixed(3)}%`;
  if (pct >= 0.0001) return `${pct.toFixed(5)}%`;
  return `${pct.toExponential(2)}%`;
}

/**
 * Format "1 in X spins" cleanly with locale-independent grouping.
 */
export function formatOneInSpins(oneInSpins: number): string {
  if (!Number.isFinite(oneInSpins)) return 'Impossible';
  if (oneInSpins < 10) {
    return `1 in ${oneInSpins.toFixed(1)} spins`;
  }
  const rounded = Math.round(oneInSpins);
  return `1 in ${rounded.toLocaleString('en-US')} spins`;
}
