import {
  buildJewelsGrid,
  JEWELS_BET_STEPS,
  JEWELS_DEFAULT_BET,
  JEWELS_EURO_TRIGGER_PROBABILITY,
  JEWELS_PAYLINES,
  JEWELS_REEL_STRIPS,
  JEWELS_REGULAR_SYMBOLS,
  JEWELS_SYMBOLS,
  spinJewels,
  type JewelsGrid,
  type JewelsSpinResult,
  type JewelsSymbolId,
} from '../../core/jewels/engine.ts';
import {
  incrementJackpots,
  resetJackpotPool,
  rollJackpotHit,
  type JackpotHit,
} from '../../core/jackpots.ts';
import {
  createGenericPaytableModal,
  type GenericOddsCard,
  type PaytableModalController,
} from '../paytableModal.ts';
import { formatAmount, type GameHost, type GameView } from '../gameView.ts';

const PAYLINE_COLORS = [
  '#facc15', '#38bdf8', '#c084fc', '#4ade80', '#fb7185',
  '#fde047', '#2dd4bf', '#fb923c', '#f472b6',
];

const JEWELS_SVGS: Record<JewelsSymbolId, string> = {
  euro: `<svg viewBox="0 0 100 100" class="symbol-svg" aria-hidden="true">
    <defs>
      <linearGradient id="jwStarBg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#38bdf8"/>
        <stop offset="50%" stop-color="#6366f1"/>
        <stop offset="100%" stop-color="#d946ef"/>
      </linearGradient>
      <linearGradient id="jwSilver" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ffffff"/>
        <stop offset="45%" stop-color="#bae6fd"/>
        <stop offset="100%" stop-color="#60a5fa"/>
      </linearGradient>
    </defs>
    <rect x="6" y="6" width="88" height="88" rx="12" fill="url(#jwStarBg)" stroke="#e0f2fe" stroke-width="3"/>
    <polygon points="50,8 59,34 86,20 71,44 94,56 68,63 78,90 50,74 22,90 32,63 6,56 29,44 14,20 41,34" fill="url(#jwSilver)" stroke="#1e3a8a" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="50" cy="52" r="20" fill="#1e3a8a" stroke="#e0f2fe" stroke-width="2.5"/>
    <text x="50" y="63" font-size="33" font-weight="900" text-anchor="middle" fill="#ffffff" font-family="system-ui, sans-serif">€</text>
  </svg>`,

  crown: `<svg viewBox="0 0 100 100" class="symbol-svg" aria-hidden="true">
    <path d="M12 72 L20 28 L38 48 L50 18 L62 48 L80 28 L88 72 Z" fill="#facc15" stroke="#854d0e" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M26 68 Q50 38 74 68 Z" fill="#dc2626" opacity="0.85"/>
    <rect x="14" y="70" width="72" height="15" rx="4" fill="#eab308" stroke="#713f12" stroke-width="3"/>
    <circle cx="50" cy="18" r="5" fill="#fef08a" stroke="#854d0e" stroke-width="2"/>
    <circle cx="50" cy="77" r="4.5" fill="#dc2626" stroke="#fef08a" stroke-width="1.5"/>
    <circle cx="30" cy="77" r="4" fill="#2563eb" stroke="#fef08a" stroke-width="1.5"/>
    <circle cx="70" cy="77" r="4" fill="#16a34a" stroke="#fef08a" stroke-width="1.5"/>
  </svg>`,

  gold: `<svg viewBox="0 0 100 100" class="symbol-svg" aria-hidden="true">
    <polygon points="12,78 24,54 56,54 66,78" fill="#eab308" stroke="#713f12" stroke-width="3"/>
    <polygon points="34,78 46,54 78,54 88,78" fill="#facc15" stroke="#713f12" stroke-width="3"/>
    <polygon points="24,54 36,30 68,30 78,54" fill="#fde047" stroke="#854d0e" stroke-width="3"/>
    <line x1="37" y1="37" x2="65" y2="37" stroke="#ffffff" stroke-width="3.5" opacity="0.7" stroke-linecap="round"/>
  </svg>`,

  cash: `<svg viewBox="0 0 100 100" class="symbol-svg" aria-hidden="true">
    <rect x="10" y="38" width="76" height="42" rx="6" fill="#15803d" stroke="#14532d" stroke-width="3"/>
    <rect x="15" y="28" width="70" height="42" rx="6" fill="#22c55e" stroke="#14532d" stroke-width="3"/>
    <rect x="42" y="28" width="16" height="42" fill="#facc15" stroke="#854d0e" stroke-width="2"/>
    <text x="50" y="56" font-size="22" font-weight="900" text-anchor="middle" fill="#14532d" font-family="system-ui, sans-serif">$</text>
  </svg>`,

  ruby: `<svg viewBox="0 0 100 100" class="symbol-svg" aria-hidden="true">
    <path d="M50 86 C24 68 14 48 16 32 C18 18 32 14 43 22 L50 30 L57 22 C68 14 82 18 84 32 C86 48 76 68 50 86 Z" fill="#dc2626" stroke="#7f1d1d" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M32 32 C35 24 44 26 48 34 C40 42 32 42 32 32 Z" fill="#fca5a5" opacity="0.65"/>
  </svg>`,

  sapphire: `<svg viewBox="0 0 100 100" class="symbol-svg" aria-hidden="true">
    <path d="M50 10 C68 32 82 52 78 68 C74 82 62 90 50 90 C38 90 26 82 22 68 C18 52 32 32 50 10 Z" fill="#2563eb" stroke="#1e3a8a" stroke-width="3.5" stroke-linejoin="round"/>
    <ellipse cx="42" cy="56" rx="10" ry="18" fill="#93c5fd" opacity="0.55" transform="rotate(-14 42 56)"/>
  </svg>`,

  amethyst: `<svg viewBox="0 0 100 100" class="symbol-svg" aria-hidden="true">
    <rect x="18" y="18" width="64" height="64" rx="8" fill="#a855f7" stroke="#581c87" stroke-width="3.5"/>
    <rect x="29" y="29" width="42" height="42" rx="4" fill="#d8b4fe" opacity="0.55"/>
    <line x1="18" y1="18" x2="29" y2="29" stroke="#f3e8ff" stroke-width="2.5"/>
    <line x1="82" y1="18" x2="71" y2="29" stroke="#f3e8ff" stroke-width="2.5"/>
  </svg>`,

  emerald: `<svg viewBox="0 0 100 100" class="symbol-svg" aria-hidden="true">
    <circle cx="50" cy="50" r="36" fill="#16a34a" stroke="#14532d" stroke-width="3.5"/>
    <polygon points="50,20 72,36 64,68 36,68 28,36" fill="#4ade80" opacity="0.55"/>
    <circle cx="38" cy="36" r="8" fill="#bbf7d0" opacity="0.6"/>
  </svg>`,
};

function buildJewelsOddsModal(modalRoot: HTMLElement): PaytableModalController {
  const numLines = JEWELS_PAYLINES.length;
  const stripLen = JEWELS_REEL_STRIPS[0].length;

  const cards: GenericOddsCard[] = JEWELS_REGULAR_SYMBOLS.map((symId) => {
    const def = JEWELS_SYMBOLS[symId];
    const p = JEWELS_REEL_STRIPS[0].filter((s) => s === symId).length / stripLen;
    const q = 1 - p;

    const p5Line = p ** 5;
    const p4Line = 2 * p ** 4 * q;
    const p3Line = 2 * p ** 3 * q + p ** 3 * q * q;

    const p5Spin = Math.min(1, numLines * p5Line);
    const p4Spin = Math.min(1, numLines * p4Line);
    const p3Spin = Math.min(1, numLines * p3Line);

    return {
      name: def.name,
      badge: '9 adjacent paylines',
      iconSvg: JEWELS_SVGS[symId],
      combos: [
        { label: '5×', oneInSpins: 1 / p5Spin, probability: p5Spin },
        { label: '4×', oneInSpins: 1 / p4Spin, probability: p4Spin },
        { label: '3×', oneInSpins: 1 / p3Spin, probability: p3Spin },
      ],
    };
  });

  const pEuroAny = JEWELS_EURO_TRIGGER_PROBABILITY;
  const pEuroCenter = pEuroAny * (3 / 15);
  const pEuroEdge = pEuroAny * (8 / 15);
  const pEuroCorner = pEuroAny * (4 / 15);

  cards.push({
    name: JEWELS_SYMBOLS.euro.name,
    badge: 'Any reel & row (max 1/spin)',
    iconSvg: JEWELS_SVGS.euro,
    combos: [
      { label: '3×3 (9 cells)', oneInSpins: 1 / pEuroCenter, probability: pEuroCenter },
      { label: '2×3 (6 cells)', oneInSpins: 1 / pEuroEdge, probability: pEuroEdge },
      { label: '2×2 (4 cells)', oneInSpins: 1 / pEuroCorner, probability: pEuroCorner },
    ],
  });

  return createGenericPaytableModal(modalRoot, {
    title: 'Real Odds Paytable — Slots Jewels',
    subtitleHtml:
      'Exact base adjacent-pay probabilities across 9 fixed paylines (with stacked symbols enabling full 15-symbol screens) plus Expanding € Star Wild odds. Overall RTP: <strong>~95.0%</strong> (House Edge: <strong>~5.0%</strong>).',
    cards,
    extraSectionTitle: 'Expanding € Star Wild Trigger Odds (Per Spin)',
    extraItems: [
      { label: 'ANY € WILD', oneInSpins: 1 / pEuroAny, probability: pEuroAny },
      { label: 'CENTER 3×3 (9 CELLS)', oneInSpins: 1 / pEuroCenter, probability: pEuroCenter },
      { label: 'CORNER 2×2 (4 CELLS)', oneInSpins: 1 / pEuroCorner, probability: pEuroCorner },
    ],
  });
}

export function createJewelsView(host: GameHost, modalRoot: HTMLElement): GameView {
  let mounted = false;
  const modal = buildJewelsOddsModal(modalRoot);
  let bet = JEWELS_DEFAULT_BET;
  let currentGrid: JewelsGrid = buildJewelsGrid([0, 5, 10, 15, 20], JEWELS_REEL_STRIPS);
  let isSpinning = false;
  let isJackpotLocked = false;
  let autoplayActive = false;
  let autoplayTimer: number | null = null;
  let jackpotCountdownInterval: number | null = null;

  let reelColumns: HTMLElement[] = [];
  let cells: HTMLElement[][] = [];
  let paylineSvg!: SVGSVGElement;
  let megaWildEl!: HTMLElement;
  let jackpotBanner!: HTMLElement;
  let jackpotBannerTitle!: HTMLElement;
  let jackpotBannerAmount!: HTMLElement;
  let jackpotBannerTimer!: HTMLElement;
  let statusBarEl!: HTMLElement;
  let statusTextEl!: HTMLElement;
  let lastWinEl!: HTMLElement;
  let balanceValueEl!: HTMLElement;
  let betValueEl!: HTMLElement;
  let spinBtn!: HTMLButtonElement;
  let autoplayBtn!: HTMLButtonElement;
  let betDownBtn!: HTMLButtonElement;
  let betUpBtn!: HTMLButtonElement;
  let maxBetBtn!: HTMLButtonElement;
  let hintEl!: HTMLElement;

  const isBusy = () => isSpinning || isJackpotLocked;

  const stopAutoplay = () => {
    autoplayActive = false;
    if (autoplayTimer !== null) {
      window.clearTimeout(autoplayTimer);
      autoplayTimer = null;
    }
  };

  const setStatus = (msg: string, tone: 'neutral' | 'win' | 'loss' = 'neutral') => {
    if (!mounted) return;
    statusTextEl.textContent = msg;
    statusBarEl.classList.remove('status-win', 'status-loss');
    if (tone === 'win') statusBarEl.classList.add('status-win');
    if (tone === 'loss') statusBarEl.classList.add('status-loss');
  };

  const renderReelSettled = (reel: number, syms: JewelsSymbolId[]) => {
    const col = reelColumns[reel];
    if (!col) return;
    col.innerHTML = '';
    const track = document.createElement('div');
    track.className = 'reel-track';
    const colCells: HTMLElement[] = [];
    for (let row = 0; row < 3; row++) {
      const cell = document.createElement('div');
      cell.className = 'reel-cell';
      cell.innerHTML = JEWELS_SVGS[syms[row]];
      track.appendChild(cell);
      colCells.push(cell);
    }
    col.appendChild(track);
    cells[reel] = colCells;
  };

  const renderGrid = (grid: JewelsGrid) => {
    for (let r = 0; r < 5; r++) renderReelSettled(r, grid[r]);
  };

  const clearHighlights = () => {
    if (!mounted) return;
    paylineSvg.innerHTML = '';
    megaWildEl.hidden = true;
    megaWildEl.classList.remove('is-expanding');
    megaWildEl.innerHTML = '';
    for (let r = 0; r < 5; r++) {
      for (let row = 0; row < 3; row++) {
        cells[r]?.[row]?.classList.remove('cell-win', 'cell-wild-expanded');
      }
    }
  };

  const renderHighlights = (result: JewelsSpinResult) => {
    clearHighlights();

    if (result.expansionBounds) {
      const { minReel, maxReel, minRow, maxRow } = result.expansionBounds;
      const leftPct = (minReel / 5) * 100;
      const widthPct = ((maxReel - minReel + 1) / 5) * 100;
      const topPct = (minRow / 3) * 100;
      const heightPct = ((maxRow - minRow + 1) / 3) * 100;

      megaWildEl.style.left = `${leftPct}%`;
      megaWildEl.style.top = `${topPct}%`;
      megaWildEl.style.width = `${widthPct}%`;
      megaWildEl.style.height = `${heightPct}%`;
      megaWildEl.innerHTML = JEWELS_SVGS.euro;
      megaWildEl.hidden = false;
      void megaWildEl.offsetWidth;
      megaWildEl.classList.add('is-expanding');

      for (const [r, row] of result.expandedWildPositions) {
        cells[r][row].classList.add('cell-wild-expanded');
      }
    }

    const svgParts: string[] = [];
    for (const win of result.lineWins) {
      const color = PAYLINE_COLORS[win.paylineIndex % PAYLINE_COLORS.length];
      const points = win.positions.map(([reel, row]) => `${reel * 100 + 50},${row * 100 + 50}`).join(' ');
      svgParts.push(
        `<polyline points="${points}" fill="none" stroke="${color}" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round" class="payline-path" />`,
      );
      for (const [r, row] of win.positions) {
        cells[r][row].classList.add('cell-win');
      }
    }

    paylineSvg.innerHTML = svgParts.join('');
  };

  const updateUi = () => {
    if (!mounted) return;
    const balance = host.getBalance();
    const sufficient = balance >= bet;

    balanceValueEl.textContent = formatAmount(balance);
    betValueEl.textContent = formatAmount(bet);

    spinBtn.disabled = isBusy() || !sufficient;
    betDownBtn.disabled = isBusy() || bet <= JEWELS_BET_STEPS[0];
    betUpBtn.disabled = isBusy() || bet >= JEWELS_BET_STEPS[JEWELS_BET_STEPS.length - 1];
    maxBetBtn.disabled = isBusy() || bet >= JEWELS_BET_STEPS[JEWELS_BET_STEPS.length - 1];

    autoplayBtn.disabled = isJackpotLocked || (!autoplayActive && !sufficient);
    autoplayBtn.classList.toggle('is-active', autoplayActive);
    autoplayBtn.setAttribute('aria-pressed', String(autoplayActive));
    autoplayBtn.textContent = autoplayActive ? 'Stop Auto' : 'Autoplay';

    hintEl.hidden = sufficient || isSpinning;
  };

  const scheduleNextSpin = (delayMs = 450) => {
    if (!mounted || !autoplayActive || isSpinning) return;
    if (host.getBalance() < bet) {
      stopAutoplay();
      updateUi();
      return;
    }
    if (autoplayTimer !== null) window.clearTimeout(autoplayTimer);
    autoplayTimer = window.setTimeout(() => {
      autoplayTimer = null;
      if (mounted && autoplayActive && !isSpinning && host.getBalance() >= bet) {
        triggerSpin();
      }
    }, delayMs);
  };

  const animateReelsTo = (targetGrid: JewelsGrid, hasEuroLanded: boolean, onComplete: () => void) => {
    let completed = 0;
    // Classic near-miss visual: occasionally flash a flying Euro Star in the filler on 1 random reel when it doesn't land
    const teaseReel = !hasEuroLanded && Math.random() < 0.32 ? Math.floor(Math.random() * 5) : -1;

    for (let reel = 0; reel < 5; reel++) {
      const col = reelColumns[reel];
      const strip = JEWELS_REEL_STRIPS[reel];
      const prev = currentGrid[reel];
      const target = targetGrid[reel];
      const fillerCount = 9 + reel * 3;
      const startOff = Math.floor(Math.random() * strip.length);
      const filler: JewelsSymbolId[] = [];
      for (let i = 0; i < fillerCount; i++) {
        filler.push(strip[(startOff + i) % strip.length]);
      }
      if (reel === teaseReel && filler.length > 4) {
        filler[Math.floor(filler.length / 2)] = 'euro';
      }

      const seq = [...target, ...filler, ...prev];
      const totalCells = seq.length;
      const travelCells = totalCells - 3;

      col.innerHTML = '';
      col.classList.add('spinning');
      const track = document.createElement('div');
      track.className = 'reel-track reel-track-animating';
      const cellH = col.clientHeight / 3 || 96;
      track.style.height = `${totalCells * cellH}px`;

      for (const sym of seq) {
        const cell = document.createElement('div');
        cell.className = 'reel-cell';
        cell.style.height = `${cellH}px`;
        cell.innerHTML = JEWELS_SVGS[sym];
        track.appendChild(cell);
      }

      track.style.transform = `translate3d(0, ${-(travelCells * cellH)}px, 0)`;
      col.appendChild(track);
      void track.offsetHeight;

      const durationMs = 480 + reel * 135;
      track.style.transition = `transform ${durationMs}ms cubic-bezier(0.16, 0.88, 0.28, 1.035)`;
      track.style.transform = 'translate3d(0, 0, 0)';

      let settled = false;
      const finishReel = () => {
        if (settled) return;
        settled = true;
        col.classList.remove('spinning');
        renderReelSettled(reel, target);
        host.sound.playReelStop(reel);
        completed++;
        if (completed === 5) onComplete();
      };

      track.addEventListener('transitionend', finishReel, { once: true });
      window.setTimeout(finishReel, durationMs + 110);
    }
  };

  const handleJackpotHit = (hit: JackpotHit) => {
    stopAutoplay();
    isJackpotLocked = true;
    host.setRoundActive(true);

    const durationMs = host.sound.playJackpotFanfare();
    let remaining = Math.ceil(durationMs / 1000);

    jackpotBannerTitle.textContent = `${hit.label} JACKPOT!`;
    jackpotBannerAmount.textContent = formatAmount(hit.amount);
    jackpotBannerTimer.textContent = `Fanfare playing — crediting in ${remaining}s…`;
    jackpotBanner.hidden = false;
    setStatus(`${hit.label} JACKPOT HIT! +${formatAmount(hit.amount)}`, 'win');
    updateUi();

    if (jackpotCountdownInterval !== null) {
      window.clearInterval(jackpotCountdownInterval);
    }

    jackpotCountdownInterval = window.setInterval(() => {
      remaining = Math.max(0, remaining - 1);
      if (mounted) {
        jackpotBannerTimer.textContent =
          remaining > 0 ? `Fanfare playing — crediting in ${remaining}s…` : 'Crediting jackpot…';
      }
    }, 1000);

    window.setTimeout(() => {
      if (jackpotCountdownInterval !== null) {
        window.clearInterval(jackpotCountdownInterval);
        jackpotCountdownInterval = null;
      }

      host.creditPayout(hit.amount);
      host.setJackpots(resetJackpotPool(host.getState().jackpots, hit.tier));

      if (mounted) {
        jackpotBanner.hidden = true;
        lastWinEl.textContent = `JACKPOT ${formatAmount(hit.amount)}`;
      }
      isJackpotLocked = false;
      host.setRoundActive(false);
      setStatus(`${hit.label} JACKPOT CREDITED: +${formatAmount(hit.amount)}`, 'win');
      updateUi();
    }, durationMs);
  };

  const triggerSpin = () => {
    if (isBusy()) return;
    if (autoplayTimer !== null) {
      window.clearTimeout(autoplayTimer);
      autoplayTimer = null;
    }
    if (!host.placeWager(bet)) {
      stopAutoplay();
      updateUi();
      return;
    }

    isSpinning = true;
    host.setRoundActive(true);
    clearHighlights();
    lastWinEl.textContent = '';
    host.setJackpots(incrementJackpots(host.getState().jackpots, bet));
    host.sound.playSpinStart();
    setStatus('Spinning 9 adjacent paylines…', 'neutral');
    updateUi();

    const result = spinJewels(bet);
    const hasEuro = result.euroOrigins.length > 0;
    const jackpotHit = rollJackpotHit(host.getState().jackpots, bet);

    animateReelsTo(result.grid, hasEuro, () => {
      isSpinning = false;
      currentGrid = result.grid;

      if (result.totalPayout > 0 || hasEuro) {
        if (result.totalPayout > 0) {
          host.creditPayout(result.totalPayout);
          lastWinEl.textContent = `WIN ${formatAmount(result.totalPayout)}`;
        }
        renderHighlights(result);
      }

      if (jackpotHit) {
        handleJackpotHit(jackpotHit);
        return;
      }

      host.setRoundActive(false);

      if (result.totalPayout > 0 || hasEuro) {
        if (hasEuro) {
          const cellsCount = result.expandedWildPositions.length;
          const expandMs = host.sound.playJewelsWildExpand();
          setStatus(
            `EXPANDING € WILD (${cellsCount} CELLS)! +${formatAmount(result.totalPayout)}`,
            'win',
          );
          updateUi();
          scheduleNextSpin(Math.max(1450, expandMs + 250));
          return;
        } else {
          host.sound.playSmallWin();
          setStatus(
            `WON +${formatAmount(result.totalPayout)} (${result.lineWins.length} line${result.lineWins.length > 1 ? 's' : ''})`,
            'win',
          );
        }
      } else {
        setStatus('NO WIN — HOUSE EDGE AT WORK', 'loss');
      }

      updateUi();
      scheduleNextSpin(result.totalPayout > 0 ? 680 : 400);
    });
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (!mounted) return;
    if (e.code !== 'Space' && e.key !== ' ') return;
    e.preventDefault();
    if (e.repeat) return;
    if (!isSpinning && host.getBalance() >= bet) {
      triggerSpin();
    }
  };

  return {
    id: 'jewels',
    mount(container: HTMLElement) {
      mounted = true;
      const markersHtml = (side: 'left' | 'right') =>
        JEWELS_PAYLINES.map(
          (_, i) => `<div class="payline-marker payline-marker-sm" data-marker-side="${side}">${i + 1}</div>`,
        ).join('');

      container.innerHTML = `
        <div class="machine-cabinet game-cabinet-jewels" data-testid="jewels-cabinet">
          <div class="machine-status-bar" data-jw-status-bar data-testid="jewels-status-bar">
            <span class="status-message" data-jw-status data-testid="jewels-status">9 fixed paylines · Adjacent pays from any reel · € Star expands over all adjacent cells (up to 3×3)</span>
            <span class="last-win tabular-nums" data-jw-last-win data-testid="jewels-last-win"></span>
          </div>

          <div class="reel-stage">
            <div class="payline-markers payline-markers-left payline-markers-9" aria-hidden="true">${markersHtml('left')}</div>
            <div class="reel-viewport">
              <div class="reel-grid" data-jw-grid data-testid="jewels-reel-grid" role="grid" aria-label="5 by 3 Slots Jewels reels"></div>
              <div class="jewels-mega-wild-overlay" data-jw-mega-wild hidden aria-hidden="true"></div>
              <svg class="payline-overlay" viewBox="0 0 500 300" preserveAspectRatio="none" aria-hidden="true" data-jw-svg></svg>
              <div class="jackpot-banner" data-jw-jp-banner data-testid="jewels-jackpot-banner" hidden>
                <div class="jackpot-banner-inner">
                  <span class="jackpot-banner-kicker">SHARED PROGRESSIVE JACKPOT HIT</span>
                  <h3 class="jackpot-banner-title" data-jw-jp-title>MINI JACKPOT</h3>
                  <div class="jackpot-banner-amount tabular-nums" data-jw-jp-amount>100.00</div>
                  <p class="jackpot-banner-timer tabular-nums" data-jw-jp-timer>Crediting in 20s…</p>
                </div>
              </div>
            </div>
            <div class="payline-markers payline-markers-right payline-markers-9" aria-hidden="true">${markersHtml('right')}</div>
          </div>

          <div class="insufficient-hint" data-jw-hint data-testid="jewels-hint" hidden>
            Not enough virtual funds — lower your bet or deposit more.
          </div>

          <div class="control-bar slots-control-bar">
            <div class="control-group control-left">
              <button type="button" class="btn btn-secondary" data-jw-paytable-btn data-testid="jewels-paytable-btn">
                Paytable / Real Odds
              </button>
            </div>

            <div class="control-group control-center">
              <div class="readout-box readout-balance">
                <span class="readout-label">Balance</span>
                <span class="readout-value readout-balance-value tabular-nums" data-jw-balance data-testid="jewels-balance">0.00</span>
              </div>
              <div class="bet-control">
                <span class="readout-label">9-Line Bet</span>
                <div class="bet-stepper">
                  <button type="button" class="btn btn-step" data-jw-bet-down data-testid="jewels-bet-down-btn" aria-label="Decrease bet">−</button>
                  <span class="bet-value tabular-nums" data-jw-bet-val data-testid="jewels-bet-value">1.80</span>
                  <button type="button" class="btn btn-step" data-jw-bet-up data-testid="jewels-bet-up-btn" aria-label="Increase bet">+</button>
                </div>
              </div>
              <button type="button" class="btn btn-outline" data-jw-max data-testid="jewels-max-bet-btn">Max Bet</button>
            </div>
            <div class="control-group control-right">
              <button type="button" class="btn btn-autoplay" data-jw-auto data-testid="jewels-autoplay-btn" aria-pressed="false">Autoplay</button>
              <button type="button" class="btn btn-spin" data-jw-spin data-testid="jewels-spin-btn">SPIN</button>
            </div>
          </div>

          <div class="slots-odds-callout" data-testid="jewels-odds-callout" role="note">
            <span class="slots-odds-arrow" aria-hidden="true">↑</span>
            <div class="slots-odds-callout-body">
              <strong>~5.0% House Edge (~95.0% RTP)</strong> — Fixed 9 adjacent paylines with stacked symbols.
              <button type="button" class="slots-odds-inline-link" data-jw-paytable-inline-btn data-testid="jewels-paytable-inline-btn">
                Check Paytable / Real Odds
              </button>
              to see exact probabilities (Expanding € Wild is 1 in 142 spins).
            </div>
          </div>
        </div>
      `;

      const gridContainer = container.querySelector('[data-jw-grid]') as HTMLElement;
      reelColumns = [];
      cells = [];
      for (let r = 0; r < 5; r++) {
        const col = document.createElement('div');
        col.className = 'reel-column';
        gridContainer.appendChild(col);
        reelColumns.push(col);
        cells.push([]);
      }

      paylineSvg = container.querySelector('[data-jw-svg]') as SVGSVGElement;
      megaWildEl = container.querySelector('[data-jw-mega-wild]') as HTMLElement;
      jackpotBanner = container.querySelector('[data-jw-jp-banner]') as HTMLElement;
      jackpotBannerTitle = container.querySelector('[data-jw-jp-title]') as HTMLElement;
      jackpotBannerAmount = container.querySelector('[data-jw-jp-amount]') as HTMLElement;
      jackpotBannerTimer = container.querySelector('[data-jw-jp-timer]') as HTMLElement;
      statusBarEl = container.querySelector('[data-jw-status-bar]') as HTMLElement;
      statusTextEl = container.querySelector('[data-jw-status]') as HTMLElement;
      lastWinEl = container.querySelector('[data-jw-last-win]') as HTMLElement;
      balanceValueEl = container.querySelector('[data-jw-balance]') as HTMLElement;
      betValueEl = container.querySelector('[data-jw-bet-val]') as HTMLElement;
      spinBtn = container.querySelector('[data-jw-spin]') as HTMLButtonElement;
      autoplayBtn = container.querySelector('[data-jw-auto]') as HTMLButtonElement;
      betDownBtn = container.querySelector('[data-jw-bet-down]') as HTMLButtonElement;
      betUpBtn = container.querySelector('[data-jw-bet-up]') as HTMLButtonElement;
      maxBetBtn = container.querySelector('[data-jw-max]') as HTMLButtonElement;
      hintEl = container.querySelector('[data-jw-hint]') as HTMLElement;

      const paytableBtn = container.querySelector('[data-jw-paytable-btn]') as HTMLButtonElement;
      const paytableInlineBtn = container.querySelector('[data-jw-paytable-inline-btn]') as HTMLButtonElement | null;
      paytableBtn.addEventListener('click', () => modal.open());
      paytableInlineBtn?.addEventListener('click', () => modal.open());

      betDownBtn.addEventListener('click', () => {
        if (isBusy()) return;
        const idx = JEWELS_BET_STEPS.indexOf(bet);
        bet = JEWELS_BET_STEPS[Math.max(0, (idx === -1 ? 0 : idx) - 1)];
        updateUi();
      });
      betUpBtn.addEventListener('click', () => {
        if (isBusy()) return;
        const idx = JEWELS_BET_STEPS.indexOf(bet);
        bet = JEWELS_BET_STEPS[Math.min(JEWELS_BET_STEPS.length - 1, (idx === -1 ? 0 : idx) + 1)];
        updateUi();
      });
      maxBetBtn.addEventListener('click', () => {
        if (isBusy()) return;
        bet = JEWELS_BET_STEPS[JEWELS_BET_STEPS.length - 1];
        updateUi();
      });
      autoplayBtn.addEventListener('click', () => {
        if (autoplayActive) {
          stopAutoplay();
          updateUi();
          return;
        }
        if (host.getBalance() < bet) return;
        autoplayActive = true;
        updateUi();
        if (!isSpinning) triggerSpin();
      });
      spinBtn.addEventListener('click', triggerSpin);
      window.addEventListener('keydown', handleKeyDown);

      renderGrid(currentGrid);
      updateUi();
    },

    onDeactivate() {
      stopAutoplay();
      modal.close();
      mounted = false;
      window.removeEventListener('keydown', handleKeyDown);
    },

    onStateChange() {
      updateUi();
    },

    isBusy,
  };
}
