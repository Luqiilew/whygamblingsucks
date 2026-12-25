import { roundCurrency } from '../../core/engine.ts';
import {
  getPocketInfo,
  getRouletteHouseEdgePercent,
  getWheelOrder,
  MAX_CHIPS_PER_SPOT,
  ROULETTE_NUMBER_ROWS,
  spinRouletteMulti,
  type RouletteBet,
  type RouletteBetType,
  type RoulettePocket,
  type RouletteVariant,
} from '../../core/roulette/engine.ts';
import { formatAmount, type GameHost, type GameView } from '../gameView.ts';

const ROULETTE_CHIP_STEPS = [1, 5, 10, 25, 50, 100, 250, 500];

interface ChipSpot {
  key: string;
  type: RouletteBetType;
  number?: string;
  chips: number;
}

function makeSpotKey(type: RouletteBetType, number?: string): string {
  return type === 'straight' ? `straight:${number ?? '0'}` : type;
}

export function createRouletteView(host: GameHost): GameView {
  let mounted = false;
  let variant: RouletteVariant = 'european';
  let chipValue = 10;
  let isSpinning = false;
  let wheelAngle = 0;
  const history: RoulettePocket[] = [];
  const placedSpots = new Map<string, ChipSpot>();

  let canvas!: HTMLCanvasElement;
  let statusBarEl!: HTMLElement;
  let statusTextEl!: HTMLElement;
  let historyEl!: HTMLElement;
  let tableEl!: HTMLElement;
  let chipValueEl!: HTMLElement;
  let totalBetEl!: HTMLElement;
  let euBtn!: HTMLButtonElement;
  let usBtn!: HTMLButtonElement;
  let spinBtn!: HTMLButtonElement;
  let clearBtn!: HTMLButtonElement;
  let martingaleBtn!: HTMLButtonElement;
  let chipDownBtn!: HTMLButtonElement;
  let chipUpBtn!: HTMLButtonElement;
  let hintEl!: HTMLElement;

  const isBusy = () => isSpinning;

  const getTotalChips = (): number => {
    let total = 0;
    for (const spot of placedSpots.values()) total += spot.chips;
    return total;
  };

  const getTotalWager = (): number => roundCurrency(getTotalChips() * chipValue);

  const buildBetsArray = (): RouletteBet[] => {
    const bets: RouletteBet[] = [];
    for (const spot of placedSpots.values()) {
      if (spot.chips > 0) {
        bets.push({
          type: spot.type,
          number: spot.number,
          amount: roundCurrency(spot.chips * chipValue),
        });
      }
    }
    return bets;
  };

  const setStatus = (msg: string, tone: 'neutral' | 'win' | 'loss' = 'neutral') => {
    if (!mounted) return;
    statusTextEl.textContent = msg;
    statusBarEl.classList.remove('status-win', 'status-loss');
    if (tone === 'win') statusBarEl.classList.add('status-win');
    if (tone === 'loss') statusBarEl.classList.add('status-loss');
  };

  const drawWheel = (angleRad: number) => {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = canvas.width;
    const cx = size / 2;
    const cy = size / 2;
    const outerR = size * 0.46;
    const innerR = size * 0.25;
    const order = getWheelOrder(variant);
    const slice = (Math.PI * 2) / order.length;

    ctx.clearRect(0, 0, size, size);

    ctx.beginPath();
    ctx.arc(cx, cy, outerR + 10, 0, Math.PI * 2);
    ctx.fillStyle = '#3b0a13';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#fbbf24';
    ctx.stroke();

    for (let i = 0; i < order.length; i++) {
      const start = angleRad + i * slice - Math.PI / 2 - slice / 2;
      const end = start + slice;
      const pocket = getPocketInfo(order[i]);

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, outerR, start, end);
      ctx.closePath();

      ctx.fillStyle =
        pocket.color === 'green' ? '#15803d' : pocket.color === 'red' ? '#dc2626' : '#111827';
      ctx.fill();
      ctx.strokeStyle = 'rgba(252, 211, 77, 0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(start + slice / 2);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 10px system-ui, sans-serif';
      ctx.fillText(pocket.label, outerR - 6, 0);
      ctx.restore();
    }

    ctx.beginPath();
    ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
    ctx.fillStyle = '#1f070c';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fbbf24';
    ctx.stroke();

    ctx.fillStyle = '#fcd34d';
    ctx.font = '800 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(variant === 'european' ? 'EU 0' : 'US 0/00', cx, cy - 7);
    ctx.fillStyle = '#fca5a5';
    ctx.font = '700 10px system-ui, sans-serif';
    ctx.fillText(`${getRouletteHouseEdgePercent(variant).toFixed(2)}% Edge`, cx, cy + 9);

    ctx.beginPath();
    ctx.moveTo(cx, cy - outerR - 12);
    ctx.lineTo(cx - 8, cy - outerR + 4);
    ctx.lineTo(cx + 8, cy - outerR + 4);
    ctx.closePath();
    ctx.fillStyle = '#fef08a';
    ctx.fill();
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  };

  const renderHistory = () => {
    if (!historyEl) return;
    if (history.length === 0) {
      historyEl.innerHTML = '<span class="history-empty">No spins yet — past spins never affect future odds.</span>';
      return;
    }
    historyEl.innerHTML = history
      .map((p) => `<span class="roulette-chip chip-${p.color}">${p.label}</span>`)
      .join('');
  };

  const renderChipBadge = (key: string): string => {
    const spot = placedSpots.get(key);
    if (!spot || spot.chips <= 0) return '';
    return `<span class="table-chip-badge tabular-nums" title="${spot.chips} chip${spot.chips > 1 ? 's' : ''} (${formatAmount(spot.chips * chipValue)})">${spot.chips}</span>`;
  };

  const renderTable = () => {
    if (!tableEl) return;
    const zerosHtml =
      variant === 'american'
        ? `
          <button type="button" class="rt-cell rt-green rt-zero-half ${placedSpots.has('straight:0') ? 'has-chips' : ''}" data-spot-type="straight" data-spot-num="0" data-testid="roulette-spot-straight-0" ${isSpinning ? 'disabled' : ''}>
            <span>0</span>${renderChipBadge('straight:0')}
          </button>
          <button type="button" class="rt-cell rt-green rt-zero-half ${placedSpots.has('straight:00') ? 'has-chips' : ''}" data-spot-type="straight" data-spot-num="00" data-testid="roulette-spot-straight-00" ${isSpinning ? 'disabled' : ''}>
            <span>00</span>${renderChipBadge('straight:00')}
          </button>
        `
        : `
          <button type="button" class="rt-cell rt-green rt-zero-full ${placedSpots.has('straight:0') ? 'has-chips' : ''}" data-spot-type="straight" data-spot-num="0" data-testid="roulette-spot-straight-0" ${isSpinning ? 'disabled' : ''}>
            <span>0</span>${renderChipBadge('straight:0')}
          </button>
        `;

    const numbersHtml = ROULETTE_NUMBER_ROWS.map((row) =>
      row
        .map((num) => {
          const pocket = getPocketInfo(num);
          const key = makeSpotKey('straight', num);
          const colorCls = pocket.color === 'red' ? 'rt-red' : 'rt-black';
          const chipCls = placedSpots.has(key) ? 'has-chips' : '';
          return `
            <button type="button" class="rt-cell ${colorCls} ${chipCls}" data-spot-type="straight" data-spot-num="${num}" data-testid="roulette-spot-straight-${num}" ${isSpinning ? 'disabled' : ''}>
              <span>${num}</span>${renderChipBadge(key)}
            </button>`;
        })
        .join(''),
    ).join('');

    const outsideRowsHtml = `
      <div class="rt-dozens-row">
        <button type="button" class="rt-cell rt-outside ${placedSpots.has('dozen1') ? 'has-chips' : ''}" data-spot-type="dozen1" data-testid="roulette-spot-dozen1" ${isSpinning ? 'disabled' : ''}>
          <span>1st 12 (2:1)</span>${renderChipBadge('dozen1')}
        </button>
        <button type="button" class="rt-cell rt-outside ${placedSpots.has('dozen2') ? 'has-chips' : ''}" data-spot-type="dozen2" data-testid="roulette-spot-dozen2" ${isSpinning ? 'disabled' : ''}>
          <span>2nd 12 (2:1)</span>${renderChipBadge('dozen2')}
        </button>
        <button type="button" class="rt-cell rt-outside ${placedSpots.has('dozen3') ? 'has-chips' : ''}" data-spot-type="dozen3" data-testid="roulette-spot-dozen3" ${isSpinning ? 'disabled' : ''}>
          <span>3rd 12 (2:1)</span>${renderChipBadge('dozen3')}
        </button>
      </div>
      <div class="rt-even-row">
        <button type="button" class="rt-cell rt-outside ${placedSpots.has('low') ? 'has-chips' : ''}" data-spot-type="low" data-testid="roulette-spot-low" ${isSpinning ? 'disabled' : ''}>
          <span>1–18</span>${renderChipBadge('low')}
        </button>
        <button type="button" class="rt-cell rt-outside ${placedSpots.has('even') ? 'has-chips' : ''}" data-spot-type="even" data-testid="roulette-spot-even" ${isSpinning ? 'disabled' : ''}>
          <span>Even</span>${renderChipBadge('even')}
        </button>
        <button type="button" class="rt-cell rt-outside rt-red ${placedSpots.has('red') ? 'has-chips' : ''}" data-spot-type="red" data-testid="roulette-spot-red" ${isSpinning ? 'disabled' : ''}>
          <span>Red</span>${renderChipBadge('red')}
        </button>
        <button type="button" class="rt-cell rt-outside rt-black ${placedSpots.has('black') ? 'has-chips' : ''}" data-spot-type="black" data-testid="roulette-spot-black" ${isSpinning ? 'disabled' : ''}>
          <span>Black</span>${renderChipBadge('black')}
        </button>
        <button type="button" class="rt-cell rt-outside ${placedSpots.has('odd') ? 'has-chips' : ''}" data-spot-type="odd" data-testid="roulette-spot-odd" ${isSpinning ? 'disabled' : ''}>
          <span>Odd</span>${renderChipBadge('odd')}
        </button>
        <button type="button" class="rt-cell rt-outside ${placedSpots.has('high') ? 'has-chips' : ''}" data-spot-type="high" data-testid="roulette-spot-high" ${isSpinning ? 'disabled' : ''}>
          <span>19–36</span>${renderChipBadge('high')}
        </button>
      </div>
    `;

    tableEl.innerHTML = `
      <div class="rt-top-grid">
        <div class="rt-zeros-col">${zerosHtml}</div>
        <div class="rt-numbers-grid">${numbersHtml}</div>
      </div>
      ${outsideRowsHtml}
      <div class="rt-table-hint">Click any field to place 1 chip (max ${MAX_CHIPS_PER_SPOT} per field) · Right-click to remove 1 chip</div>
    `;

    tableEl.querySelectorAll<HTMLButtonElement>('[data-spot-type]').forEach((btn) => {
      const type = btn.dataset.spotType as RouletteBetType;
      const num = btn.dataset.spotNum;

      btn.addEventListener('click', () => {
        if (isSpinning) return;
        const key = makeSpotKey(type, num);
        const existing = placedSpots.get(key);
        const currentChips = existing?.chips ?? 0;
        if (currentChips >= MAX_CHIPS_PER_SPOT) {
          setStatus(`Max ${MAX_CHIPS_PER_SPOT} chips per field reached.`, 'neutral');
          return;
        }
        placedSpots.set(key, {
          key,
          type,
          number: num,
          chips: currentChips + 1,
        });
        render();
      });

      btn.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        if (isSpinning) return;
        const key = makeSpotKey(type, num);
        const existing = placedSpots.get(key);
        if (!existing) return;
        if (existing.chips <= 1) {
          placedSpots.delete(key);
        } else {
          existing.chips -= 1;
        }
        render();
      });
    });
  };

  const render = () => {
    if (!mounted) return;
    const balance = host.getBalance();
    const totalWager = getTotalWager();
    const hasBets = totalWager > 0;
    const sufficient = hasBets && balance >= totalWager;

    chipValueEl.textContent = formatAmount(chipValue);
    totalBetEl.textContent = formatAmount(totalWager);

    euBtn.classList.toggle('is-selected', variant === 'european');
    usBtn.classList.toggle('is-selected', variant === 'american');
    euBtn.disabled = isSpinning;
    usBtn.disabled = isSpinning;
    chipDownBtn.disabled = isSpinning || chipValue <= ROULETTE_CHIP_STEPS[0];
    chipUpBtn.disabled = isSpinning || chipValue >= ROULETTE_CHIP_STEPS[ROULETTE_CHIP_STEPS.length - 1];
    clearBtn.disabled = isSpinning || !hasBets;
    martingaleBtn.disabled = isSpinning || (!hasBets && balance <= 0);
    spinBtn.disabled = isSpinning || !sufficient;

    if (hasBets && !sufficient && !isSpinning) {
      hintEl.textContent = `Total table bet (${formatAmount(totalWager)}) exceeds your virtual balance — clear some chips or deposit more.`;
      hintEl.hidden = false;
    } else if (!hasBets && balance < chipValue && !isSpinning) {
      hintEl.textContent = 'Not enough virtual funds — lower your chip value or deposit more.';
      hintEl.hidden = false;
    } else {
      hintEl.hidden = true;
    }

    renderTable();
    renderHistory();
    drawWheel(wheelAngle);
  };

  const triggerSpin = () => {
    if (isSpinning) return;
    const bets = buildBetsArray();
    const totalWager = getTotalWager();
    if (bets.length === 0 || totalWager <= 0) {
      setStatus('Place at least one chip on the roulette table before spinning.', 'neutral');
      render();
      return;
    }

    if (!host.placeWager(totalWager)) {
      render();
      return;
    }

    isSpinning = true;
    host.setRoundActive(true);
    setStatus(`Wheel spinning… (Total Bet: ${formatAmount(totalWager)})`, 'neutral');
    render();

    const result = spinRouletteMulti(variant, bets);
    const order = getWheelOrder(variant);
    const slice = (Math.PI * 2) / order.length;
    const targetMod = (Math.PI * 2 - result.wheelIndex * slice) % (Math.PI * 2);
    const startAngle = wheelAngle;
    const currentMod = ((startAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    let delta = targetMod - currentMod;
    if (delta < 0) delta += Math.PI * 2;
    const totalRotation = Math.PI * 2 * 4 + delta;

    const durationMs = 2200;
    const startTime = performance.now();
    let lastTickStep = 0;

    const frame = (now: number) => {
      if (!mounted) return;
      const t = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3.2);
      wheelAngle = startAngle + totalRotation * eased;
      drawWheel(wheelAngle);

      const step = Math.floor((wheelAngle - startAngle) / slice);
      if (step > lastTickStep) {
        lastTickStep = step;
        if (step % 2 === 0) host.sound.playWheelTick();
      }

      if (t < 1) {
        requestAnimationFrame(frame);
      } else {
        wheelAngle = startAngle + totalRotation;
        isSpinning = false;
        host.setRoundActive(false);

        history.unshift(result.pocket);
        if (history.length > 20) history.pop();

        if (result.totalPayout > 0) {
          host.creditPayout(result.totalPayout);
          host.sound.playSmallWin();
          setStatus(
            `LANDED ${result.pocket.label} (${result.pocket.color.toUpperCase()}) — RETURNED ${formatAmount(result.totalPayout)} (Bet ${formatAmount(result.totalWager)})`,
            result.netProfit >= 0 ? 'win' : 'loss',
          );
        } else {
          host.sound.playLose();
          setStatus(
            `LANDED ${result.pocket.label} (${result.pocket.color.toUpperCase()}) — LOST ${formatAmount(result.totalWager)}`,
            'loss',
          );
        }

        render();
      }
    };

    requestAnimationFrame(frame);
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (!mounted) return;
    if (e.code !== 'Space' && e.key !== ' ') return;
    e.preventDefault();
    if (e.repeat) return;
    const totalWager = getTotalWager();
    if (!isSpinning && totalWager > 0 && host.getBalance() >= totalWager) {
      triggerSpin();
    }
  };

  return {
    id: 'roulette',
    mount(container: HTMLElement) {
      mounted = true;

      container.innerHTML = `
        <div class="machine-cabinet game-cabinet-roulette" data-testid="roulette-cabinet">
          <div class="machine-status-bar" data-rl-status-bar data-testid="roulette-status-bar">
            <span class="status-message" data-rl-status data-testid="roulette-status">Choose chip value, click numbers or outside bets on the table, and Spin</span>
          </div>

          <div class="game-rule-bar">
            <div class="segmented-toggle" role="group" aria-label="Roulette wheel variant">
              <button type="button" class="seg-btn is-selected" data-rl-var="european" data-testid="roulette-variant-european">European (0 · 2.70% Edge)</button>
              <button type="button" class="seg-btn" data-rl-var="american" data-testid="roulette-variant-american">American (0 &amp; 00 · 5.26% Edge)</button>
            </div>
            <div class="roulette-total-bet-pill">
              <span class="readout-label">Table Bet</span>
              <strong class="tabular-nums" data-rl-total-bet data-testid="roulette-total-bet">0.00</strong>
            </div>
          </div>

          <div class="roulette-body roulette-body-full">
            <div class="roulette-wheel-wrap">
              <canvas width="230" height="230" class="roulette-canvas" data-rl-canvas data-testid="roulette-canvas" aria-label="Roulette wheel"></canvas>
            </div>

            <div class="roulette-table-wrap" data-rl-table data-testid="roulette-table" aria-label="Interactive roulette betting table"></div>
          </div>

          <div class="history-strip-wrap">
            <span class="history-label">Last 20 Spins:</span>
            <div class="history-strip" data-rl-history data-testid="roulette-history"></div>
          </div>

          <div class="insufficient-hint" data-rl-hint data-testid="roulette-hint" hidden>
            Not enough virtual funds — lower your bet or deposit more.
          </div>

          <div class="control-bar">
            <div class="control-group">
              <div class="bet-control">
                <span class="readout-label">Chip Value</span>
                <div class="bet-stepper">
                  <button type="button" class="btn btn-step" data-rl-chip-down data-testid="roulette-chip-down-btn" aria-label="Decrease chip value">−</button>
                  <span class="bet-value tabular-nums" data-rl-chip-value data-testid="roulette-chip-value">10.00</span>
                  <button type="button" class="btn btn-step" data-rl-chip-up data-testid="roulette-chip-up-btn" aria-label="Increase chip value">+</button>
                </div>
              </div>
              <button type="button" class="btn btn-secondary" data-rl-clear data-testid="roulette-clear-btn">Clear</button>
              <button type="button" class="btn btn-outline" data-rl-martingale data-testid="roulette-martingale-btn">2× Chips</button>
            </div>

            <div class="control-group">
              <button type="button" class="btn btn-spin" data-rl-spin data-testid="roulette-spin-btn">SPIN WHEEL</button>
            </div>
          </div>
        </div>
      `;

      canvas = container.querySelector('[data-rl-canvas]') as HTMLCanvasElement;
      statusBarEl = container.querySelector('[data-rl-status-bar]') as HTMLElement;
      statusTextEl = container.querySelector('[data-rl-status]') as HTMLElement;
      historyEl = container.querySelector('[data-rl-history]') as HTMLElement;
      tableEl = container.querySelector('[data-rl-table]') as HTMLElement;
      chipValueEl = container.querySelector('[data-rl-chip-value]') as HTMLElement;
      totalBetEl = container.querySelector('[data-rl-total-bet]') as HTMLElement;
      euBtn = container.querySelector('[data-rl-var="european"]') as HTMLButtonElement;
      usBtn = container.querySelector('[data-rl-var="american"]') as HTMLButtonElement;
      spinBtn = container.querySelector('[data-rl-spin]') as HTMLButtonElement;
      clearBtn = container.querySelector('[data-rl-clear]') as HTMLButtonElement;
      martingaleBtn = container.querySelector('[data-rl-martingale]') as HTMLButtonElement;
      chipDownBtn = container.querySelector('[data-rl-chip-down]') as HTMLButtonElement;
      chipUpBtn = container.querySelector('[data-rl-chip-up]') as HTMLButtonElement;
      hintEl = container.querySelector('[data-rl-hint]') as HTMLElement;

      euBtn.addEventListener('click', () => {
        if (isSpinning) return;
        variant = 'european';
        placedSpots.delete('straight:00');
        render();
      });

      usBtn.addEventListener('click', () => {
        if (isSpinning) return;
        variant = 'american';
        render();
      });

      chipDownBtn.addEventListener('click', () => {
        if (isSpinning) return;
        const idx = ROULETTE_CHIP_STEPS.indexOf(chipValue);
        chipValue = ROULETTE_CHIP_STEPS[Math.max(0, (idx === -1 ? 0 : idx) - 1)];
        render();
      });

      chipUpBtn.addEventListener('click', () => {
        if (isSpinning) return;
        const idx = ROULETTE_CHIP_STEPS.indexOf(chipValue);
        chipValue = ROULETTE_CHIP_STEPS[Math.min(ROULETTE_CHIP_STEPS.length - 1, (idx === -1 ? 0 : idx) + 1)];
        render();
      });

      clearBtn.addEventListener('click', () => {
        if (isSpinning) return;
        placedSpots.clear();
        render();
      });

      martingaleBtn.addEventListener('click', () => {
        if (isSpinning) return;
        if (placedSpots.size === 0) {
          // If no chips placed yet, default to 1 chip on Red
          placedSpots.set('red', { key: 'red', type: 'red', chips: 1 });
        } else {
          for (const spot of placedSpots.values()) {
            spot.chips = Math.min(MAX_CHIPS_PER_SPOT, spot.chips * 2);
          }
        }
        render();
      });

      spinBtn.addEventListener('click', triggerSpin);
      window.addEventListener('keydown', handleKeyDown);

      render();
    },

    onDeactivate() {
      mounted = false;
      window.removeEventListener('keydown', handleKeyDown);
    },

    onStateChange() {
      render();
    },

    isBusy,
  };
}
