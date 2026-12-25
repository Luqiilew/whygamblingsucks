import {
  BET_STEPS,
  PAYLINES,
  REEL_COUNT,
  REEL_STRIPS,
  ROW_COUNT,
  type SymbolId,
} from '../../core/config.ts';
import { buildGridFromStops, spinReels, type ReelGrid, type SpinResult } from '../../core/engine.ts';
import {
  incrementJackpots,
  resetJackpotPool,
  rollJackpotHit,
  type JackpotHit,
} from '../../core/jackpots.ts';
import { renderSymbolSvg } from '../symbols.ts';
import { createPaytableModal, type PaytableModalController } from '../paytableModal.ts';
import { formatAmount, type GameHost, type GameView } from '../gameView.ts';

const PAYLINE_COLORS = ['#f59e0b', '#38bdf8', '#a78bfa', '#34d399', '#fb7185'];
const FIVE_OF_A_KIND_RED = '#ff1e2d';

export function createSlotsView(host: GameHost, modalRoot: HTMLElement): GameView {
  let mounted = false;
  let currentGrid: ReelGrid = buildGridFromStops([0, 4, 8, 12, 16], REEL_STRIPS);
  let isSpinning = false;
  let isMelodyLocked = false;
  let isJackpotLocked = false;
  let autoplayActive = false;
  let autoplayTimer: number | null = null;
  let jackpotCountdownInterval: number | null = null;

  const modal: PaytableModalController = createPaytableModal(modalRoot);

  // DOM refs (rebound on mount)
  let containerEl: HTMLElement | null = null;
  let reelColumns: HTMLElement[] = [];
  let cells: HTMLElement[][] = [];
  let paylineSvg!: SVGSVGElement;
  let statusBarEl!: HTMLElement;
  let statusBanner!: HTMLElement;
  let lastWinEl!: HTMLElement;
  let balanceValueEl!: HTMLElement;
  let betValueEl!: HTMLElement;
  let spinBtn!: HTMLButtonElement;
  let autoplayBtn!: HTMLButtonElement;
  let betDownBtn!: HTMLButtonElement;
  let betUpBtn!: HTMLButtonElement;
  let maxBetBtn!: HTMLButtonElement;
  let hintEl!: HTMLElement;
  let jackpotBanner!: HTMLElement;
  let jackpotBannerTitle!: HTMLElement;
  let jackpotBannerAmount!: HTMLElement;
  let jackpotBannerTimer!: HTMLElement;
  let leftMarkers: HTMLElement[] = [];
  let rightMarkers: HTMLElement[] = [];

  const isBusy = () => isSpinning || isMelodyLocked || isJackpotLocked;

  const syncBusy = () => {
    host.setRoundActive(isBusy());
  };

  const hasSufficientBalance = () => {
    const st = host.getState();
    return st.balance >= st.selectedBet;
  };

  const canSpin = () => mounted && !isBusy() && !modal.isOpen() && hasSufficientBalance();

  const stopAutoplay = () => {
    autoplayActive = false;
    if (autoplayTimer !== null) {
      window.clearTimeout(autoplayTimer);
      autoplayTimer = null;
    }
  };

  const setStatus = (message: string, tone: 'neutral' | 'win' | 'loss' = 'neutral') => {
    if (!mounted) return;
    statusBanner.textContent = message;
    statusBarEl.classList.remove('status-win', 'status-loss');
    if (tone === 'win') statusBarEl.classList.add('status-win');
    if (tone === 'loss') statusBarEl.classList.add('status-loss');
  };

  const renderReelSettled = (reel: number, columnSymbols: SymbolId[]) => {
    const col = reelColumns[reel];
    if (!col) return;
    col.innerHTML = '';
    const track = document.createElement('div');
    track.className = 'reel-track';
    const colCells: HTMLElement[] = [];

    for (let row = 0; row < ROW_COUNT; row++) {
      const cell = document.createElement('div');
      cell.className = 'reel-cell';
      cell.setAttribute('role', 'gridcell');
      cell.innerHTML = renderSymbolSvg(columnSymbols[row]);
      track.appendChild(cell);
      colCells.push(cell);
    }

    col.appendChild(track);
    cells[reel] = colCells;
  };

  const renderGrid = (grid: ReelGrid) => {
    for (let reel = 0; reel < REEL_COUNT; reel++) {
      renderReelSettled(reel, grid[reel]);
    }
  };

  const clearHighlights = () => {
    if (!mounted) return;
    paylineSvg.innerHTML = '';
    for (let reel = 0; reel < REEL_COUNT; reel++) {
      for (let row = 0; row < ROW_COUNT; row++) {
        cells[reel]?.[row]?.classList.remove('cell-win', 'cell-win-five', 'cell-win-scatter');
      }
    }
    leftMarkers.forEach((m) => m.classList.remove('active', 'active-red'));
    rightMarkers.forEach((m) => m.classList.remove('active', 'active-red'));
  };

  const renderWinHighlights = (result: SpinResult) => {
    clearHighlights();
    const svgParts: string[] = [];

    for (const win of result.lineWins) {
      const strokeColor = win.isFiveOfAKind
        ? FIVE_OF_A_KIND_RED
        : PAYLINE_COLORS[win.paylineIndex % PAYLINE_COLORS.length];

      const points = win.positions
        .map(([reel, row]) => `${reel * 100 + 50},${row * 100 + 50}`)
        .join(' ');

      const lineClass = win.isFiveOfAKind ? 'payline-path payline-five' : 'payline-path';
      svgParts.push(
        `<polyline points="${points}" fill="none" stroke="${strokeColor}" stroke-width="${win.isFiveOfAKind ? 10 : 6}" stroke-linecap="round" stroke-linejoin="round" class="${lineClass}" />`,
      );

      for (const [reel, row] of win.positions) {
        cells[reel][row].classList.add(win.isFiveOfAKind ? 'cell-win-five' : 'cell-win');
      }

      const markerClass = win.isFiveOfAKind ? 'active-red' : 'active';
      leftMarkers[win.paylineIndex]?.classList.add(markerClass);
      rightMarkers[win.paylineIndex]?.classList.add(markerClass);
    }

    if (result.scatterWin) {
      for (const [reel, row] of result.scatterWin.positions) {
        cells[reel][row].classList.add('cell-win-scatter');
      }
    }

    paylineSvg.innerHTML = svgParts.join('');
  };

  const updateUi = () => {
    if (!mounted) return;
    const st = host.getState();
    const busy = isBusy();
    const sufficient = hasSufficientBalance();

    balanceValueEl.textContent = formatAmount(st.balance);
    betValueEl.textContent = formatAmount(st.selectedBet);

    spinBtn.disabled = busy || !sufficient;
    betDownBtn.disabled = busy || st.selectedBet <= BET_STEPS[0];
    betUpBtn.disabled = busy || st.selectedBet >= BET_STEPS[BET_STEPS.length - 1];
    maxBetBtn.disabled = busy || st.selectedBet >= BET_STEPS[BET_STEPS.length - 1];

    autoplayBtn.disabled = isJackpotLocked || (!autoplayActive && !sufficient);
    autoplayBtn.setAttribute('aria-pressed', String(autoplayActive));
    autoplayBtn.classList.toggle('is-active', autoplayActive);
    autoplayBtn.textContent = autoplayActive
      ? isMelodyLocked
        ? 'Autoplay (Paused)'
        : 'Stop Auto'
      : 'Autoplay';

    hintEl.hidden = sufficient || busy;
  };

  const scheduleNextAutoplaySpin = (delayMs = 450) => {
    if (!autoplayActive || !mounted || isBusy()) return;
    if (!hasSufficientBalance()) {
      stopAutoplay();
      updateUi();
      return;
    }

    if (autoplayTimer !== null) {
      window.clearTimeout(autoplayTimer);
    }

    autoplayTimer = window.setTimeout(() => {
      autoplayTimer = null;
      if (autoplayActive && canSpin()) {
        triggerSpin();
      } else if (autoplayActive && !hasSufficientBalance()) {
        stopAutoplay();
        updateUi();
      }
    }, delayMs);
  };

  const handleJackpotHit = (hit: JackpotHit) => {
    stopAutoplay();
    isJackpotLocked = true;
    syncBusy();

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
      }
      isJackpotLocked = false;
      syncBusy();
      setStatus(`${hit.label} JACKPOT CREDITED: +${formatAmount(hit.amount)}`, 'win');
      if (mounted) {
        lastWinEl.textContent = `JACKPOT ${formatAmount(hit.amount)}`;
      }
      updateUi();
    }, durationMs);
  };

  const resolveSpinOutcome = (result: SpinResult, jackpotHit: JackpotHit | null) => {
    if (result.totalPayout > 0) {
      host.creditPayout(result.totalPayout);
      renderWinHighlights(result);
      lastWinEl.textContent = `WIN ${formatAmount(result.totalPayout)}`;
    } else {
      lastWinEl.textContent = '';
    }

    if (jackpotHit) {
      handleJackpotHit(jackpotHit);
      return;
    }

    if (result.triggersBigWinMelody) {
      isMelodyLocked = true;
      syncBusy();
      const reason = result.hasFiveOfAKind ? '5-OF-A-KIND WIN!' : 'BIG FRUIT WIN!';
      setStatus(`${reason} +${formatAmount(result.totalPayout)} (${result.totalMultiplier}× bet)`, 'win');
      const durationMs = host.sound.playBigWinMelody();
      updateUi();

      window.setTimeout(() => {
        isMelodyLocked = false;
        syncBusy();
        if (!hasSufficientBalance()) {
          stopAutoplay();
        }
        updateUi();
        scheduleNextAutoplaySpin(550);
      }, durationMs);
      return;
    }

    if (result.totalPayout > 0) {
      host.sound.playSmallWin();
      setStatus(`WON +${formatAmount(result.totalPayout)} (${result.totalMultiplier}× bet)`, 'win');
    } else {
      setStatus('NO WIN — HOUSE EDGE AT WORK', 'loss');
    }

    if (!hasSufficientBalance()) {
      stopAutoplay();
    }

    syncBusy();
    updateUi();
    scheduleNextAutoplaySpin(result.totalPayout > 0 ? 700 : 380);
  };

  const animateReelsTo = (targetGrid: ReelGrid, onComplete: () => void) => {
    let completedReels = 0;

    for (let reel = 0; reel < REEL_COUNT; reel++) {
      const col = reelColumns[reel];
      const strip = REEL_STRIPS[reel];
      const prevSymbols = currentGrid[reel];
      const targetSymbols = targetGrid[reel];

      const fillerCount = 10 + reel * 3;
      const startOffset = Math.floor(Math.random() * strip.length);
      const fillerSymbols: SymbolId[] = [];
      for (let i = 0; i < fillerCount; i++) {
        fillerSymbols.push(strip[(startOffset + i) % strip.length]);
      }

      const sequence: SymbolId[] = [...targetSymbols, ...fillerSymbols, ...prevSymbols];
      const totalCells = sequence.length;
      const travelCells = totalCells - ROW_COUNT;

      col.innerHTML = '';
      col.classList.add('spinning');

      const track = document.createElement('div');
      track.className = 'reel-track reel-track-animating';

      const cellHeightPx = col.clientHeight / ROW_COUNT || 96;
      track.style.height = `${totalCells * cellHeightPx}px`;

      for (const sym of sequence) {
        const cell = document.createElement('div');
        cell.className = 'reel-cell';
        cell.style.height = `${cellHeightPx}px`;
        cell.innerHTML = renderSymbolSvg(sym);
        track.appendChild(cell);
      }

      const startY = -(travelCells * cellHeightPx);
      track.style.transform = `translate3d(0, ${startY}px, 0)`;
      col.appendChild(track);

      void track.offsetHeight;

      const durationMs = 560 + reel * 155;
      track.style.transition = `transform ${durationMs}ms cubic-bezier(0.16, 0.88, 0.28, 1.035)`;
      track.style.transform = 'translate3d(0, 0, 0)';

      let settled = false;
      const finishReel = () => {
        if (settled) return;
        settled = true;
        col.classList.remove('spinning');
        renderReelSettled(reel, targetSymbols);
        host.sound.playReelStop(reel);

        completedReels++;
        if (completedReels === REEL_COUNT) {
          onComplete();
        }
      };

      track.addEventListener('transitionend', finishReel, { once: true });
      window.setTimeout(finishReel, durationMs + 120);
    }
  };

  const triggerSpin = () => {
    if (!canSpin()) {
      if (!hasSufficientBalance()) {
        stopAutoplay();
        updateUi();
      }
      return;
    }

    if (autoplayTimer !== null) {
      window.clearTimeout(autoplayTimer);
      autoplayTimer = null;
    }

    const bet = host.getState().selectedBet;
    if (!host.placeWager(bet)) {
      stopAutoplay();
      updateUi();
      return;
    }

    isSpinning = true;
    syncBusy();
    clearHighlights();
    lastWinEl.textContent = '';

    host.setJackpots(incrementJackpots(host.getState().jackpots, bet));
    host.sound.playSpinStart();
    setStatus('Spinning…', 'neutral');
    updateUi();

    const result = spinReels(bet);
    const jackpotHit = rollJackpotHit(host.getState().jackpots, bet);

    animateReelsTo(result.grid, () => {
      isSpinning = false;
      currentGrid = result.grid;
      resolveSpinOutcome(result, jackpotHit);
    });
  };

  const stepBet = (direction: -1 | 1) => {
    if (isBusy()) return;
    const current = host.getState().selectedBet;
    const idx = BET_STEPS.indexOf(current);
    const curIdx = idx === -1 ? 0 : idx;
    const nextIdx = Math.max(0, Math.min(BET_STEPS.length - 1, curIdx + direction));
    host.setSelectedBet(BET_STEPS[nextIdx]);
    updateUi();
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (!mounted) return;
    if (e.code !== 'Space' && e.key !== ' ') return;
    if (modal.isOpen()) return;
    e.preventDefault();
    if (e.repeat) return;
    if (canSpin()) {
      triggerSpin();
    }
  };

  return {
    id: 'slots',
    mount(container: HTMLElement) {
      containerEl = container;
      mounted = true;

      const markersHtml = (side: 'left' | 'right') =>
        PAYLINES.map(
          (_, i) =>
            `<div class="payline-marker payline-marker-${i + 1}" data-marker-side="${side}" data-line="${i + 1}">${i + 1}</div>`,
        ).join('');

      container.innerHTML = `
        <div class="machine-cabinet" data-testid="slots-cabinet">
          <div class="machine-status-bar" data-status-bar data-testid="slots-status-bar">
            <span class="status-message" data-status data-testid="slots-status">Deposit virtual funds and press Spin or Spacebar</span>
            <span class="last-win tabular-nums" data-last-win data-testid="slots-last-win"></span>
          </div>

          <div class="reel-stage">
            <div class="payline-markers payline-markers-left" aria-hidden="true">
              ${markersHtml('left')}
            </div>

            <div class="reel-viewport">
              <div class="reel-grid" data-reel-grid data-testid="slots-reel-grid" role="grid" aria-label="5 by 3 slot reels"></div>
              <svg class="payline-overlay" viewBox="0 0 500 300" preserveAspectRatio="none" aria-hidden="true" data-payline-svg></svg>

              <div class="jackpot-banner" data-jackpot-banner data-testid="slots-jackpot-banner" hidden>
                <div class="jackpot-banner-inner">
                  <span class="jackpot-banner-kicker">PROGRESSIVE JACKPOT HIT</span>
                  <h3 class="jackpot-banner-title" data-jackpot-banner-title>MINI JACKPOT</h3>
                  <div class="jackpot-banner-amount tabular-nums" data-jackpot-banner-amount>100.00</div>
                  <p class="jackpot-banner-timer tabular-nums" data-jackpot-banner-timer>Crediting in 20s…</p>
                </div>
              </div>
            </div>

            <div class="payline-markers payline-markers-right" aria-hidden="true">
              ${markersHtml('right')}
            </div>
          </div>

          <div class="insufficient-hint" data-hint data-testid="slots-hint" hidden role="status" aria-live="polite">
            Not enough virtual funds — lower your bet or deposit more.
          </div>

          <div class="control-bar slots-control-bar">
            <div class="control-group control-left">
              <button type="button" class="btn btn-secondary" data-paytable-btn data-testid="slots-paytable-btn">
                Paytable / Real Odds
              </button>
            </div>

            <div class="control-group control-center">
              <div class="readout-box readout-balance">
                <span class="readout-label">Balance</span>
                <span class="readout-value readout-balance-value tabular-nums" data-balance data-testid="slots-balance">0.00</span>
              </div>

              <div class="bet-control">
                <span class="readout-label">Total Bet</span>
                <div class="bet-stepper">
                  <button type="button" class="btn btn-step" data-bet-down data-testid="slots-bet-down-btn" aria-label="Decrease bet">−</button>
                  <span class="bet-value tabular-nums" data-bet-value data-testid="slots-bet-value">1.00</span>
                  <button type="button" class="btn btn-step" data-bet-up data-testid="slots-bet-up-btn" aria-label="Increase bet">+</button>
                </div>
              </div>

              <button type="button" class="btn btn-outline" data-max-bet data-testid="slots-max-bet-btn">Max Bet</button>
            </div>

            <div class="control-group control-right">
              <button type="button" class="btn btn-autoplay" data-autoplay-btn data-testid="slots-autoplay-btn" aria-pressed="false">
                Autoplay
              </button>
              <button type="button" class="btn btn-spin" data-spin-btn data-testid="slots-spin-btn">
                SPIN
              </button>
            </div>
          </div>

          <div class="slots-odds-callout" data-testid="slots-odds-callout" role="note">
            <span class="slots-odds-arrow" aria-hidden="true">↑</span>
            <div class="slots-odds-callout-body">
              <strong>4.14% House Edge (~95.86% RTP)</strong> — Every spin loses money on average.
              <button type="button" class="slots-odds-inline-link" data-paytable-inline-btn data-testid="slots-paytable-inline-btn">
                Check Paytable / Real Odds
              </button>
              to see the exact probabilities (e.g. 5× Lucky 7 is 1 in 209,715 spins).
            </div>
          </div>
        </div>
      `;

      const gridContainer = container.querySelector('[data-reel-grid]') as HTMLElement;
      reelColumns = [];
      cells = [];
      for (let reel = 0; reel < REEL_COUNT; reel++) {
        const col = document.createElement('div');
        col.className = 'reel-column';
        col.dataset.reel = String(reel);
        gridContainer.appendChild(col);
        reelColumns.push(col);
        cells.push([]);
      }

      paylineSvg = container.querySelector('[data-payline-svg]') as SVGSVGElement;
      statusBarEl = container.querySelector('[data-status-bar]') as HTMLElement;
      statusBanner = container.querySelector('[data-status]') as HTMLElement;
      lastWinEl = container.querySelector('[data-last-win]') as HTMLElement;
      balanceValueEl = container.querySelector('[data-balance]') as HTMLElement;
      betValueEl = container.querySelector('[data-bet-value]') as HTMLElement;
      spinBtn = container.querySelector('[data-spin-btn]') as HTMLButtonElement;
      autoplayBtn = container.querySelector('[data-autoplay-btn]') as HTMLButtonElement;
      betDownBtn = container.querySelector('[data-bet-down]') as HTMLButtonElement;
      betUpBtn = container.querySelector('[data-bet-up]') as HTMLButtonElement;
      maxBetBtn = container.querySelector('[data-max-bet]') as HTMLButtonElement;
      hintEl = container.querySelector('[data-hint]') as HTMLElement;
      jackpotBanner = container.querySelector('[data-jackpot-banner]') as HTMLElement;
      jackpotBannerTitle = container.querySelector('[data-jackpot-banner-title]') as HTMLElement;
      jackpotBannerAmount = container.querySelector('[data-jackpot-banner-amount]') as HTMLElement;
      jackpotBannerTimer = container.querySelector('[data-jackpot-banner-timer]') as HTMLElement;
      leftMarkers = Array.from(container.querySelectorAll('[data-marker-side="left"]'));
      rightMarkers = Array.from(container.querySelectorAll('[data-marker-side="right"]'));

      const paytableBtn = container.querySelector('[data-paytable-btn]') as HTMLButtonElement;
      const paytableInlineBtn = container.querySelector('[data-paytable-inline-btn]') as HTMLButtonElement | null;
      paytableBtn.addEventListener('click', () => modal.open());
      paytableInlineBtn?.addEventListener('click', () => modal.open());
      spinBtn.addEventListener('click', triggerSpin);
      betDownBtn.addEventListener('click', () => stepBet(-1));
      betUpBtn.addEventListener('click', () => stepBet(1));
      maxBetBtn.addEventListener('click', () => {
        if (isBusy()) return;
        host.setSelectedBet(BET_STEPS[BET_STEPS.length - 1]);
        updateUi();
      });
      autoplayBtn.addEventListener('click', () => {
        if (isJackpotLocked) return;
        if (autoplayActive) {
          stopAutoplay();
          updateUi();
          return;
        }
        if (!hasSufficientBalance()) {
          updateUi();
          return;
        }
        autoplayActive = true;
        updateUi();
        if (!isBusy()) triggerSpin();
      });

      window.addEventListener('keydown', handleKeyDown);
      renderGrid(currentGrid);
      updateUi();
    },

    onDeactivate() {
      stopAutoplay();
      modal.close();
      mounted = false;
      window.removeEventListener('keydown', handleKeyDown);
      if (containerEl) {
        containerEl.innerHTML = '';
        containerEl = null;
      }
    },

    onStateChange() {
      updateUi();
    },

    isBusy,
  };
}
