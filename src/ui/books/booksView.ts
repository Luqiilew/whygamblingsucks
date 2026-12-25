import {
  BOOKS_BET_STEPS,
  BOOKS_DEFAULT_BET,
  BOOKS_FREE_SPINS_AWARD,
  BOOKS_PAYLINES,
  BOOKS_REEL_STRIPS,
  BOOKS_REGULAR_SYMBOLS,
  BOOKS_SYMBOLS,
  buildBooksGrid,
  pickExpandingSymbol,
  spinBooks,
  type BooksGrid,
  type BooksRegularSymbolId,
  type BooksSpinResult,
  type BooksSymbolId,
} from '../../core/books/engine.ts';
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
  '#f59e0b', '#38bdf8', '#a78bfa', '#34d399', '#fb7185',
  '#facc15', '#2dd4bf', '#fb923c', '#e879f9',
];

const BOOKS_SVGS: Record<BooksSymbolId, string> = {
  book: `<svg viewBox="0 0 100 100" class="symbol-svg" aria-hidden="true">
    <defs>
      <linearGradient id="bkGold" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#fef08a"/>
        <stop offset="55%" stop-color="#eab308"/>
        <stop offset="100%" stop-color="#a16207"/>
      </linearGradient>
    </defs>
    <rect x="16" y="14" width="68" height="72" rx="7" fill="url(#bkGold)" stroke="#713f12" stroke-width="4"/>
    <rect x="24" y="21" width="52" height="58" rx="3" fill="#7c2d12" stroke="#fde047" stroke-width="2.5"/>
    <circle cx="50" cy="46" r="13" fill="none" stroke="#fef08a" stroke-width="3.5"/>
    <circle cx="50" cy="46" r="5" fill="#fef08a"/>
    <text x="50" y="73" font-size="12" font-weight="900" text-anchor="middle" fill="#fef08a" font-family="system-ui, sans-serif">BOOK</text>
  </svg>`,

  explorer: `<svg viewBox="0 0 100 100" class="symbol-svg" aria-hidden="true">
    <ellipse cx="50" cy="34" rx="36" ry="8" fill="#78350f" stroke="#451a03" stroke-width="2.5"/>
    <path d="M28 32 Q32 12 50 12 Q68 12 72 32 Z" fill="#92400e" stroke="#451a03" stroke-width="2.5"/>
    <rect x="29" y="27" width="42" height="5" fill="#fbbf24"/>
    <circle cx="50" cy="54" r="19" fill="#fed7aa" stroke="#9a3412" stroke-width="2.5"/>
    <circle cx="43" cy="51" r="2.5" fill="#1e293b"/>
    <circle cx="57" cy="51" r="2.5" fill="#1e293b"/>
    <path d="M43 62 Q50 67 57 62" stroke="#7c2d12" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <path d="M24 88 Q28 72 50 72 Q72 72 76 88 Z" fill="#b45309" stroke="#451a03" stroke-width="2.5"/>
  </svg>`,

  pharaoh: `<svg viewBox="0 0 100 100" class="symbol-svg" aria-hidden="true">
    <path d="M22 86 L16 44 Q18 14 50 14 Q82 14 84 44 L78 86 Z" fill="#eab308" stroke="#713f12" stroke-width="3"/>
    <path d="M20 38 H80 M18 52 H82 M20 66 H80" stroke="#1d4ed8" stroke-width="5"/>
    <ellipse cx="50" cy="52" rx="18" ry="22" fill="#facc15" stroke="#854d0e" stroke-width="2.5"/>
    <ellipse cx="43" cy="48" rx="3.5" ry="2" fill="#1e293b"/>
    <ellipse cx="57" cy="48" rx="3.5" ry="2" fill="#1e293b"/>
    <rect x="46" y="70" width="8" height="16" rx="2" fill="#1d4ed8" stroke="#fef08a" stroke-width="2"/>
  </svg>`,

  statue: `<svg viewBox="0 0 100 100" class="symbol-svg" aria-hidden="true">
    <path d="M12 46 Q30 30 50 48 Q70 30 88 46 Q74 62 50 58 Q26 62 12 46 Z" fill="#f59e0b" stroke="#78350f" stroke-width="2.5"/>
    <circle cx="50" cy="28" r="10" fill="#fde047" stroke="#92400e" stroke-width="2.5"/>
    <path d="M40 42 H60 L56 84 H44 Z" fill="#0ea5e9" stroke="#fde047" stroke-width="2.5"/>
    <circle cx="50" cy="14" r="5" fill="#ef4444" stroke="#fef08a" stroke-width="2"/>
  </svg>`,

  scarab: `<svg viewBox="0 0 100 100" class="symbol-svg" aria-hidden="true">
    <ellipse cx="50" cy="56" rx="22" ry="27" fill="#0284c7" stroke="#fef08a" stroke-width="3.5"/>
    <line x1="50" y1="36" x2="50" y2="82" stroke="#fef08a" stroke-width="2.5"/>
    <circle cx="50" cy="27" r="11" fill="#eab308" stroke="#713f12" stroke-width="2.5"/>
    <path d="M28 45 L14 36 M28 58 L12 58 M28 70 L16 80 M72 45 L86 36 M72 58 L88 58 M72 70 L84 80" stroke="#fde047" stroke-width="3.5" stroke-linecap="round"/>
  </svg>`,

  ace: `<svg viewBox="0 0 100 100" class="symbol-svg" aria-hidden="true">
    <text x="50" y="74" font-size="72" font-weight="900" text-anchor="middle" fill="#ef4444" stroke="#fde047" stroke-width="3" font-family="system-ui, sans-serif">A</text>
  </svg>`,

  king: `<svg viewBox="0 0 100 100" class="symbol-svg" aria-hidden="true">
    <text x="50" y="74" font-size="72" font-weight="900" text-anchor="middle" fill="#38bdf8" stroke="#fde047" stroke-width="3" font-family="system-ui, sans-serif">K</text>
  </svg>`,

  queen: `<svg viewBox="0 0 100 100" class="symbol-svg" aria-hidden="true">
    <text x="50" y="72" font-size="68" font-weight="900" text-anchor="middle" fill="#c084fc" stroke="#fde047" stroke-width="3" font-family="system-ui, sans-serif">Q</text>
  </svg>`,

  jack: `<svg viewBox="0 0 100 100" class="symbol-svg" aria-hidden="true">
    <text x="50" y="74" font-size="72" font-weight="900" text-anchor="middle" fill="#4ade80" stroke="#fde047" stroke-width="3" font-family="system-ui, sans-serif">J</text>
  </svg>`,

  ten: `<svg viewBox="0 0 100 100" class="symbol-svg" aria-hidden="true">
    <text x="50" y="72" font-size="58" font-weight="900" text-anchor="middle" fill="#fbbf24" stroke="#78350f" stroke-width="3" font-family="system-ui, sans-serif">10</text>
  </svg>`,
};

function buildBooksOddsModal(modalRoot: HTMLElement): PaytableModalController {
  const numLines = BOOKS_PAYLINES.length;
  const pBookPerReel = 3 / BOOKS_REEL_STRIPS[0].length;
  const qBook = 1 - pBookPerReel;
  const p3Books = 10 * pBookPerReel ** 3 * qBook ** 2;
  const p4Books = 5 * pBookPerReel ** 4 * qBook;
  const p5Books = pBookPerReel ** 5;
  const pBonusTrigger = p3Books + p4Books + p5Books;

  const cards: GenericOddsCard[] = BOOKS_REGULAR_SYMBOLS.map((symId) => {
    const def = BOOKS_SYMBOLS[symId];
    const counts = ([5, 4, 3, 2] as const).filter((c) => def.payouts[c] !== undefined);
    // Per-reel probability of matching symbol or Book Wild
    const matchProbs = BOOKS_REEL_STRIPS.map(
      (strip) => strip.filter((s) => s === symId || s === 'book').length / strip.length,
    );

    return {
      name: def.name,
      badge: '9 paylines',
      iconSvg: BOOKS_SVGS[symId],
      combos: counts.map((count) => {
        let pLine = 1;
        for (let r = 0; r < count; r++) pLine *= matchProbs[r];
        if (count < 5) pLine *= 1 - matchProbs[count];
        const pSpin = Math.min(1, numLines * pLine);
        return {
          label: `${count}×`,
          oneInSpins: pSpin > 0 ? 1 / pSpin : Infinity,
          probability: pSpin,
        };
      }),
    };
  });

  cards.push({
    name: BOOKS_SYMBOLS.book.name,
    badge: 'Pays anywhere + 10 Free Spins',
    iconSvg: BOOKS_SVGS.book,
    combos: [
      { label: '5×', oneInSpins: 1 / p5Books, probability: p5Books },
      { label: '4×', oneInSpins: 1 / p4Books, probability: p4Books },
      { label: '3×', oneInSpins: 1 / p3Books, probability: p3Books },
    ],
  });

  return createGenericPaytableModal(modalRoot, {
    title: 'Real Odds Paytable — Slots Books',
    subtitleHtml:
      'Exact mathematical probabilities calculated from this machine’s 5 reel strips (9 fixed paylines, high volatility). Overall RTP including 10 retriggerable Free Spins: <strong>~92.5%</strong> (House Edge: <strong>~7.5%</strong>).',
    cards,
    extraSectionTitle: 'Free Spins Bonus Trigger Odds (Per Spin)',
    extraItems: [
      { label: '3+ BOOKS (10 FREE SPINS)', oneInSpins: 1 / pBonusTrigger, probability: pBonusTrigger },
      { label: '4 BOOKS SCATTER', oneInSpins: 1 / p4Books, probability: p4Books },
      { label: '5 BOOKS SCATTER', oneInSpins: 1 / p5Books, probability: p5Books },
    ],
  });
}

export function createBooksView(host: GameHost, modalRoot: HTMLElement): GameView {
  let mounted = false;
  const modal = buildBooksOddsModal(modalRoot);
  let bet = BOOKS_DEFAULT_BET;
  let currentGrid: BooksGrid = buildBooksGrid([0, 6, 12, 18, 24], BOOKS_REEL_STRIPS);
  let isSpinning = false;
  let isJackpotLocked = false;
  let autoplayActive = false;
  let autoplayTimer: number | null = null;
  let jackpotCountdownInterval: number | null = null;

  // Free Spins state
  let freeSpinsRemaining = 0;
  let freeSpinsBet = BOOKS_DEFAULT_BET;
  let expandingSymbol: BooksRegularSymbolId | null = null;
  let freeSpinsTotalWon = 0;
  let pendingBonusConfirm = false;
  let isDrawingSymbol = false;
  let isExpandingAnim = false;

  let reelColumns: HTMLElement[] = [];
  let cells: HTMLElement[][] = [];
  let paylineSvg!: SVGSVGElement;
  let statusBarEl!: HTMLElement;
  let statusTextEl!: HTMLElement;
  let lastWinEl!: HTMLElement;
  let fsBannerEl!: HTMLElement;
  let bonusOverlayEl!: HTMLElement;
  let bonusKickerEl!: HTMLElement;
  let bonusTitleEl!: HTMLElement;
  let bonusSymbolPreviewEl!: HTMLElement;
  let bonusSymbolNameEl!: HTMLElement;
  let bonusStartBtn!: HTMLButtonElement;
  let jackpotBanner!: HTMLElement;
  let jackpotBannerTitle!: HTMLElement;
  let jackpotBannerAmount!: HTMLElement;
  let jackpotBannerTimer!: HTMLElement;
  let balanceValueEl!: HTMLElement;
  let betValueEl!: HTMLElement;
  let spinBtn!: HTMLButtonElement;
  let autoplayBtn!: HTMLButtonElement;
  let betDownBtn!: HTMLButtonElement;
  let betUpBtn!: HTMLButtonElement;
  let maxBetBtn!: HTMLButtonElement;
  let hintEl!: HTMLElement;

  const isInFreeSpins = () => freeSpinsRemaining > 0;
  const isBusy = () =>
    isSpinning || isInFreeSpins() || pendingBonusConfirm || isDrawingSymbol || isExpandingAnim || isJackpotLocked;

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

  const renderReelSettled = (reel: number, syms: BooksSymbolId[]) => {
    const col = reelColumns[reel];
    if (!col) return;
    col.innerHTML = '';
    const track = document.createElement('div');
    track.className = 'reel-track';
    const colCells: HTMLElement[] = [];
    for (let row = 0; row < 3; row++) {
      const cell = document.createElement('div');
      cell.className = 'reel-cell';
      cell.innerHTML = BOOKS_SVGS[syms[row]];
      track.appendChild(cell);
      colCells.push(cell);
    }
    col.appendChild(track);
    cells[reel] = colCells;
  };

  const renderGrid = (grid: BooksGrid) => {
    for (let r = 0; r < 5; r++) renderReelSettled(r, grid[r]);
  };

  const clearHighlights = () => {
    if (!mounted) return;
    paylineSvg.innerHTML = '';
    for (let r = 0; r < 5; r++) {
      for (let row = 0; row < 3; row++) {
        cells[r]?.[row]?.classList.remove(
          'cell-win',
          'cell-win-scatter',
          'cell-wild-expanded',
          'cell-book-expanding',
        );
      }
    }
  };

  const renderBaseHighlights = (result: BooksSpinResult) => {
    clearHighlights();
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

    if (result.bookCount >= 3) {
      for (const [r, row] of result.bookPositions) {
        cells[r][row].classList.add('cell-win-scatter');
      }
    }

    paylineSvg.innerHTML = svgParts.join('');
  };

  const animateExpandingReels = (
    expandWin: NonNullable<BooksSpinResult['expandWin']>,
    onComplete: () => void,
  ) => {
    isExpandingAnim = true;
    host.setRoundActive(true);
    updateUi();

    paylineSvg.innerHTML = '';
    const reelsToExpand = expandWin.expandedReels;

    reelsToExpand.forEach((reelIdx, orderIdx) => {
      window.setTimeout(() => {
        if (!mounted) return;
        host.sound.playBooksReelExpand(orderIdx);
        for (let row = 0; row < 3; row++) {
          const cell = cells[reelIdx]?.[row];
          if (!cell) continue;
          cell.innerHTML = BOOKS_SVGS[expandWin.symbol];
          cell.classList.remove('cell-win');
          cell.classList.add('cell-wild-expanded', 'cell-book-expanding');
        }
      }, orderIdx * 340);
    });

    const totalMs = reelsToExpand.length * 340 + 180;
    window.setTimeout(() => {
      if (mounted) {
        // Light up all 9 paylines once the expanding reels have finished stretching!
        paylineSvg.innerHTML = BOOKS_PAYLINES.map((lineRows, idx) => {
          const color = PAYLINE_COLORS[idx % PAYLINE_COLORS.length];
          const points = lineRows
            .map((row, reel) => `${reel * 100 + 50},${row * 100 + 50}`)
            .join(' ');
          return `<polyline points="${points}" fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" class="payline-path" />`;
        }).join('');
      }
    }, totalMs);

    window.setTimeout(() => {
      isExpandingAnim = false;
      onComplete();
    }, totalMs + 520);
  };

  const runSymbolDrawAnimation = (chosen: BooksRegularSymbolId, onDone: () => void) => {
    isDrawingSymbol = true;
    pendingBonusConfirm = false;
    bonusOverlayEl.hidden = false;
    bonusStartBtn.hidden = true;
    bonusKickerEl.textContent = 'THE GOLDEN BOOK IS CHOOSING…';
    bonusTitleEl.textContent = 'DRAWING EXPANDING SYMBOL';
    bonusSymbolPreviewEl.classList.add('is-flipping');
    updateUi();

    const flipDelays = [
      75, 75, 80, 85, 90, 95, 105, 115, 130, 145, 165, 190, 220, 260, 310, 370,
    ];
    let elapsed = 0;
    const chosenIdx = BOOKS_REGULAR_SYMBOLS.indexOf(chosen);

    flipDelays.forEach((delay, step) => {
      elapsed += delay;
      window.setTimeout(() => {
        if (!mounted) return;
        const sym =
          step === flipDelays.length - 1
            ? chosen
            : BOOKS_REGULAR_SYMBOLS[(chosenIdx + step + 1) % BOOKS_REGULAR_SYMBOLS.length];
        bonusSymbolPreviewEl.innerHTML = BOOKS_SVGS[sym];
        bonusSymbolNameEl.textContent = BOOKS_SYMBOLS[sym].name;
        host.sound.playBookPageFlip(step);
      }, elapsed);
    });

    window.setTimeout(() => {
      if (!mounted) return;
      bonusSymbolPreviewEl.classList.remove('is-flipping');
      bonusSymbolPreviewEl.classList.add('is-locked');
      bonusSymbolPreviewEl.innerHTML = BOOKS_SVGS[chosen];
      bonusSymbolNameEl.textContent = BOOKS_SYMBOLS[chosen].name;
      bonusKickerEl.textContent = 'SPECIAL EXPANDING SYMBOL SELECTED!';
      bonusTitleEl.textContent = BOOKS_SYMBOLS[chosen].name.toUpperCase();
      host.sound.playBookSymbolLocked();
    }, elapsed + 140);

    window.setTimeout(() => {
      isDrawingSymbol = false;
      bonusSymbolPreviewEl.classList.remove('is-locked');
      if (mounted) {
        bonusOverlayEl.hidden = true;
      }
      onDone();
    }, elapsed + 1450);
  };

  const updateUi = () => {
    if (!mounted) return;
    const balance = host.getBalance();
    const sufficient = isInFreeSpins() || balance >= bet;

    balanceValueEl.textContent = formatAmount(balance);
    betValueEl.textContent = formatAmount(isInFreeSpins() ? freeSpinsBet : bet);

    spinBtn.disabled = isSpinning || pendingBonusConfirm || isDrawingSymbol || isExpandingAnim || isJackpotLocked || !sufficient;
    spinBtn.textContent = isInFreeSpins() ? `FREE (${freeSpinsRemaining})` : 'SPIN';
    betDownBtn.disabled = isBusy() || bet <= BOOKS_BET_STEPS[0];
    betUpBtn.disabled = isBusy() || bet >= BOOKS_BET_STEPS[BOOKS_BET_STEPS.length - 1];
    maxBetBtn.disabled = isBusy() || bet >= BOOKS_BET_STEPS[BOOKS_BET_STEPS.length - 1];

    autoplayBtn.disabled = isJackpotLocked || pendingBonusConfirm || isDrawingSymbol || (!autoplayActive && !sufficient);
    autoplayBtn.classList.toggle('is-active', autoplayActive);
    autoplayBtn.setAttribute('aria-pressed', String(autoplayActive));
    autoplayBtn.textContent = autoplayActive ? 'Stop Auto' : 'Autoplay';

    hintEl.hidden = sufficient || isSpinning || isDrawingSymbol || isExpandingAnim;

    if (isInFreeSpins() && expandingSymbol && !pendingBonusConfirm && !isDrawingSymbol) {
      fsBannerEl.hidden = false;
      fsBannerEl.innerHTML = `<span class="fs-sym-mini">${BOOKS_SVGS[expandingSymbol]}</span><span><strong>FREE SPINS:</strong> ${freeSpinsRemaining} left · Expanding: <strong>${BOOKS_SYMBOLS[expandingSymbol].name}</strong> · Bonus Won: <strong class="tabular-nums">${formatAmount(freeSpinsTotalWon)}</strong></span>`;
    } else {
      fsBannerEl.hidden = true;
    }
    if (pendingBonusConfirm) {
      bonusKickerEl.textContent = '3+ GOLDEN BOOKS TRIGGERED';
      bonusTitleEl.textContent = '10 FREE SPINS WON!';
      bonusSymbolPreviewEl.innerHTML = BOOKS_SVGS.book;
      bonusSymbolNameEl.textContent = 'Click below to open the Book & draw your Expanding Symbol';
      bonusStartBtn.hidden = false;
      bonusOverlayEl.hidden = false;
    } else if (!isDrawingSymbol) {
      bonusOverlayEl.hidden = true;
    }
  };

  const scheduleNextSpin = (delayMs = 520) => {
    if (!mounted || isSpinning || pendingBonusConfirm || isDrawingSymbol || isExpandingAnim || isJackpotLocked) return;
    const shouldContinue = isInFreeSpins() || autoplayActive;
    if (!shouldContinue) return;
    if (!isInFreeSpins() && host.getBalance() < bet) {
      stopAutoplay();
      updateUi();
      return;
    }

    if (autoplayTimer !== null) window.clearTimeout(autoplayTimer);
    autoplayTimer = window.setTimeout(() => {
      autoplayTimer = null;
      if (mounted && !isSpinning && (isInFreeSpins() || (autoplayActive && host.getBalance() >= bet))) {
        triggerSpin();
      }
    }, delayMs);
  };

  const animateReelsTo = (targetGrid: BooksGrid, onComplete: () => void) => {
    let completed = 0;
    for (let reel = 0; reel < 5; reel++) {
      const col = reelColumns[reel];
      const strip = BOOKS_REEL_STRIPS[reel];
      const prev = currentGrid[reel];
      const target = targetGrid[reel];
      const fillerCount = 9 + reel * 3;
      const startOff = Math.floor(Math.random() * strip.length);
      const filler: BooksSymbolId[] = [];
      for (let i = 0; i < fillerCount; i++) filler.push(strip[(startOff + i) % strip.length]);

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
        cell.innerHTML = BOOKS_SVGS[sym];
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

  const handleJackpotHit = (hit: JackpotHit, afterJackpot?: () => void) => {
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
      host.setRoundActive(isBusy());
      setStatus(`${hit.label} JACKPOT CREDITED: +${formatAmount(hit.amount)}`, 'win');
      updateUi();
      afterJackpot?.();
    }, durationMs);
  };

  const triggerSpin = () => {
    if (isSpinning || isJackpotLocked) return;
    if (autoplayTimer !== null) {
      window.clearTimeout(autoplayTimer);
      autoplayTimer = null;
    }

    const usingFreeSpin = isInFreeSpins();
    const spinBet = usingFreeSpin ? freeSpinsBet : bet;

    if (!usingFreeSpin) {
      if (!host.placeWager(spinBet)) {
        stopAutoplay();
        updateUi();
        return;
      }
      host.setJackpots(incrementJackpots(host.getState().jackpots, spinBet));
    } else {
      freeSpinsRemaining--;
    }

    isSpinning = true;
    host.setRoundActive(true);
    clearHighlights();
    lastWinEl.textContent = '';
    host.sound.playSpinStart();
    setStatus(usingFreeSpin ? `Free Spin… (${freeSpinsRemaining} left)` : 'Spinning 9 paylines…', 'neutral');
    updateUi();

    const activeExpanding = usingFreeSpin ? expandingSymbol : null;
    const result = spinBooks(spinBet, activeExpanding);
    const jackpotHit = usingFreeSpin ? null : rollJackpotHit(host.getState().jackpots, spinBet);

    animateReelsTo(result.grid, () => {
      isSpinning = false;
      currentGrid = result.grid;

      const baseWin = result.totalPayout - (result.expandWin?.payout ?? 0);
      if (baseWin > 0) {
        host.creditPayout(baseWin);
        if (usingFreeSpin) freeSpinsTotalWon += baseWin;
        renderBaseHighlights(result);
        lastWinEl.textContent = `WIN ${formatAmount(baseWin)}`;
      } else if (result.triggeredFreeSpins) {
        renderBaseHighlights(result);
      }

      const finishAfterSpins = () => {
        if (usingFreeSpin && freeSpinsRemaining === 0) {
          setStatus(
            `FREE SPINS COMPLETE — Total Bonus Won: ${formatAmount(freeSpinsTotalWon)}`,
            freeSpinsTotalWon > 0 ? 'win' : 'neutral',
          );
          expandingSymbol = null;
        }
        host.setRoundActive(isBusy());
        updateUi();
        scheduleNextSpin(result.totalPayout > 0 || result.triggeredFreeSpins ? 950 : 450);
      };

      const continueOutcome = () => {
        // 1. Trigger 10 Free Spins -> ALWAYS stop Autoplay and require click to open the Book & draw symbol!
        if (result.triggeredFreeSpins && !usingFreeSpin && freeSpinsRemaining === 0) {
          stopAutoplay();
          host.sound.playBooksBonusMelody();
          freeSpinsBet = spinBet;
          freeSpinsRemaining = BOOKS_FREE_SPINS_AWARD;
          expandingSymbol = pickExpandingSymbol();
          freeSpinsTotalWon = result.totalPayout;
          pendingBonusConfirm = true;
          setStatus('3+ GOLDEN BOOKS! Click "OPEN BOOK & START BONUS" to draw your Expanding Symbol!', 'win');
          host.setRoundActive(true);
          updateUi();
          return;
        }

        // Retrigger during Free Spins
        if (result.triggeredFreeSpins && usingFreeSpin) {
          const melodyMs = host.sound.playBooksBonusMelody();
          freeSpinsRemaining += BOOKS_FREE_SPINS_AWARD;
          setStatus(`RETRIGGER! +10 EXTRA FREE SPINS (${freeSpinsRemaining} left)!`, 'win');
          if (!result.expandWin) {
            host.setRoundActive(true);
            updateUi();
            scheduleNextSpin(melodyMs);
            return;
          }
        }

        // 2. Special Expanding Symbol animation during Free Spins!
        if (result.expandWin) {
          const expWin = result.expandWin;
          const startExpandDelay = baseWin > 0 ? 550 : 180;
          setStatus(
            `EXPANDING ${BOOKS_SYMBOLS[expWin.symbol].name.toUpperCase()} ON ${expWin.expandedReels.length} REELS…`,
            'win',
          );
          window.setTimeout(() => {
            if (!mounted) return;
            animateExpandingReels(expWin, () => {
              host.creditPayout(expWin.payout);
              if (usingFreeSpin) freeSpinsTotalWon += expWin.payout;
              if (mounted) {
                lastWinEl.textContent = `EXPAND ${formatAmount(result.totalPayout)}`;
              }
              setStatus(
                `EXPANDED ${BOOKS_SYMBOLS[expWin.symbol].name.toUpperCase()} (${expWin.expandedReels.length} REELS · ALL 9 LINES)! +${formatAmount(expWin.payout)}`,
                'win',
              );
              finishAfterSpins();
            });
          }, startExpandDelay);
          return;
        }

        // 3. Regular spin outcome
        if (result.totalPayout > 0) {
          host.sound.playSmallWin();
          setStatus(`WON +${formatAmount(result.totalPayout)}`, 'win');
        } else {
          setStatus(usingFreeSpin ? `Free Spin — No win (${freeSpinsRemaining} left)` : 'NO WIN — HIGH VOLATILITY AT WORK', 'loss');
        }

        finishAfterSpins();
      };

      if (jackpotHit) {
        handleJackpotHit(jackpotHit, continueOutcome);
        return;
      }

      continueOutcome();
    });
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (!mounted) return;
    if (e.code !== 'Space' && e.key !== ' ') return;
    e.preventDefault();
    if (e.repeat) return;
    if (!isSpinning && (isInFreeSpins() || host.getBalance() >= bet)) {
      triggerSpin();
    }
  };

  return {
    id: 'books',
    mount(container: HTMLElement) {
      mounted = true;
      const markersHtml = (side: 'left' | 'right') =>
        BOOKS_PAYLINES.map(
          (_, i) => `<div class="payline-marker payline-marker-sm" data-marker-side="${side}">${i + 1}</div>`,
        ).join('');

      container.innerHTML = `
        <div class="machine-cabinet game-cabinet-books" data-testid="books-cabinet">
          <div class="machine-status-bar" data-bk-status-bar data-testid="books-status-bar">
            <span class="status-message" data-bk-status data-testid="books-status">9 fixed paylines · Land 3+ Golden Books for 10 Free Spins with Expanding Symbol</span>
            <span class="last-win tabular-nums" data-bk-last-win data-testid="books-last-win"></span>
          </div>

          <div class="books-fs-banner" data-bk-fs-banner data-testid="books-fs-banner" hidden></div>

          <div class="reel-stage">
            <div class="payline-markers payline-markers-left payline-markers-9" aria-hidden="true">${markersHtml('left')}</div>
            <div class="reel-viewport">
              <div class="reel-grid" data-bk-grid data-testid="books-reel-grid" role="grid" aria-label="5 by 3 Books slot reels"></div>
              <svg class="payline-overlay" viewBox="0 0 500 300" preserveAspectRatio="none" aria-hidden="true" data-bk-svg></svg>
              <div class="books-bonus-overlay" data-bk-bonus-overlay data-testid="books-bonus-overlay" hidden>
                <div class="books-bonus-card">
                  <span class="books-bonus-kicker" data-bk-bonus-kicker>3+ GOLDEN BOOKS TRIGGERED</span>
                  <h3 class="books-bonus-title" data-bk-bonus-title>10 FREE SPINS WON!</h3>
                  <div class="books-bonus-sym-wrap" data-bk-bonus-sym></div>
                  <p class="books-bonus-desc"><strong data-bk-bonus-name></strong></p>
                  <button type="button" class="btn btn-spin" data-bk-bonus-start data-testid="books-bonus-start-btn">OPEN BOOK &amp; START BONUS</button>
                </div>
              </div>
              <div class="jackpot-banner" data-bk-jp-banner data-testid="books-jackpot-banner" hidden>
                <div class="jackpot-banner-inner">
                  <span class="jackpot-banner-kicker">SHARED PROGRESSIVE JACKPOT HIT</span>
                  <h3 class="jackpot-banner-title" data-bk-jp-title>MINI JACKPOT</h3>
                  <div class="jackpot-banner-amount tabular-nums" data-bk-jp-amount>100.00</div>
                  <p class="jackpot-banner-timer tabular-nums" data-bk-jp-timer>Crediting in 20s…</p>
                </div>
              </div>
            </div>
            <div class="payline-markers payline-markers-right payline-markers-9" aria-hidden="true">${markersHtml('right')}</div>
          </div>

          <div class="insufficient-hint" data-bk-hint data-testid="books-hint" hidden>
            Not enough virtual funds — lower your bet or deposit more.
          </div>

          <div class="control-bar slots-control-bar">
            <div class="control-group control-left">
              <button type="button" class="btn btn-secondary" data-bk-paytable-btn data-testid="books-paytable-btn">
                Paytable / Real Odds
              </button>
            </div>

            <div class="control-group control-center">
              <div class="readout-box readout-balance">
                <span class="readout-label">Balance</span>
                <span class="readout-value readout-balance-value tabular-nums" data-bk-balance data-testid="books-balance">0.00</span>
              </div>
              <div class="bet-control">
                <span class="readout-label">9-Line Bet</span>
                <div class="bet-stepper">
                  <button type="button" class="btn btn-step" data-bk-bet-down data-testid="books-bet-down-btn" aria-label="Decrease bet">−</button>
                  <span class="bet-value tabular-nums" data-bk-bet-val data-testid="books-bet-value">1.80</span>
                  <button type="button" class="btn btn-step" data-bk-bet-up data-testid="books-bet-up-btn" aria-label="Increase bet">+</button>
                </div>
              </div>
              <button type="button" class="btn btn-outline" data-bk-max data-testid="books-max-bet-btn">Max Bet</button>
            </div>
            <div class="control-group control-right">
              <button type="button" class="btn btn-autoplay" data-bk-auto data-testid="books-autoplay-btn" aria-pressed="false">Autoplay</button>
              <button type="button" class="btn btn-spin" data-bk-spin data-testid="books-spin-btn">SPIN</button>
            </div>
          </div>

          <div class="slots-odds-callout" data-testid="books-odds-callout" role="note">
            <span class="slots-odds-arrow" aria-hidden="true">↑</span>
            <div class="slots-odds-callout-body">
              <strong>~7.5% House Edge (~92.5% RTP · High Volatility)</strong> — Fixed 9 paylines.
              <button type="button" class="slots-odds-inline-link" data-bk-paytable-inline-btn data-testid="books-paytable-inline-btn">
                Check Paytable / Real Odds
              </button>
              to see exact probabilities (3+ Books Free Spins is ~1 in 230 spins).
            </div>
          </div>
        </div>
      `;

      const gridContainer = container.querySelector('[data-bk-grid]') as HTMLElement;
      reelColumns = [];
      cells = [];
      for (let r = 0; r < 5; r++) {
        const col = document.createElement('div');
        col.className = 'reel-column';
        gridContainer.appendChild(col);
        reelColumns.push(col);
        cells.push([]);
      }

      paylineSvg = container.querySelector('[data-bk-svg]') as SVGSVGElement;
      statusBarEl = container.querySelector('[data-bk-status-bar]') as HTMLElement;
      statusTextEl = container.querySelector('[data-bk-status]') as HTMLElement;
      lastWinEl = container.querySelector('[data-bk-last-win]') as HTMLElement;
      fsBannerEl = container.querySelector('[data-bk-fs-banner]') as HTMLElement;
      bonusOverlayEl = container.querySelector('[data-bk-bonus-overlay]') as HTMLElement;
      bonusKickerEl = container.querySelector('[data-bk-bonus-kicker]') as HTMLElement;
      bonusTitleEl = container.querySelector('[data-bk-bonus-title]') as HTMLElement;
      bonusSymbolPreviewEl = container.querySelector('[data-bk-bonus-sym]') as HTMLElement;
      bonusSymbolNameEl = container.querySelector('[data-bk-bonus-name]') as HTMLElement;
      bonusStartBtn = container.querySelector('[data-bk-bonus-start]') as HTMLButtonElement;
      jackpotBanner = container.querySelector('[data-bk-jp-banner]') as HTMLElement;
      jackpotBannerTitle = container.querySelector('[data-bk-jp-title]') as HTMLElement;
      jackpotBannerAmount = container.querySelector('[data-bk-jp-amount]') as HTMLElement;
      jackpotBannerTimer = container.querySelector('[data-bk-jp-timer]') as HTMLElement;
      balanceValueEl = container.querySelector('[data-bk-balance]') as HTMLElement;
      betValueEl = container.querySelector('[data-bk-bet-val]') as HTMLElement;
      spinBtn = container.querySelector('[data-bk-spin]') as HTMLButtonElement;
      autoplayBtn = container.querySelector('[data-bk-auto]') as HTMLButtonElement;
      betDownBtn = container.querySelector('[data-bk-bet-down]') as HTMLButtonElement;
      betUpBtn = container.querySelector('[data-bk-bet-up]') as HTMLButtonElement;
      maxBetBtn = container.querySelector('[data-bk-max]') as HTMLButtonElement;
      hintEl = container.querySelector('[data-bk-hint]') as HTMLElement;

      const paytableBtn = container.querySelector('[data-bk-paytable-btn]') as HTMLButtonElement;
      const paytableInlineBtn = container.querySelector('[data-bk-paytable-inline-btn]') as HTMLButtonElement | null;
      paytableBtn.addEventListener('click', () => modal.open());
      paytableInlineBtn?.addEventListener('click', () => modal.open());

      betDownBtn.addEventListener('click', () => {
        if (isBusy()) return;
        const idx = BOOKS_BET_STEPS.indexOf(bet);
        bet = BOOKS_BET_STEPS[Math.max(0, (idx === -1 ? 0 : idx) - 1)];
        updateUi();
      });
      betUpBtn.addEventListener('click', () => {
        if (isBusy()) return;
        const idx = BOOKS_BET_STEPS.indexOf(bet);
        bet = BOOKS_BET_STEPS[Math.min(BOOKS_BET_STEPS.length - 1, (idx === -1 ? 0 : idx) + 1)];
        updateUi();
      });
      maxBetBtn.addEventListener('click', () => {
        if (isBusy()) return;
        bet = BOOKS_BET_STEPS[BOOKS_BET_STEPS.length - 1];
        updateUi();
      });
      autoplayBtn.addEventListener('click', () => {
        if (autoplayActive) {
          stopAutoplay();
          updateUi();
          return;
        }
        if (!isInFreeSpins() && host.getBalance() < bet) return;
        autoplayActive = true;
        updateUi();
        if (!isSpinning) triggerSpin();
      });
      bonusStartBtn.addEventListener('click', () => {
        if (!pendingBonusConfirm || !expandingSymbol) return;
        const chosen = expandingSymbol;
        runSymbolDrawAnimation(chosen, () => {
          if (!mounted) return;
          updateUi();
          triggerSpin();
        });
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
