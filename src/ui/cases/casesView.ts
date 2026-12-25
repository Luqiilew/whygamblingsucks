import {
  calculateCaseExpectedValue,
  calculateCaseRtp,
  CASE_DEFINITIONS,
  CASE_TIERS,
  openCase,
  type CaseDefinition,
  type CaseItemTier,
} from '../../core/cases/engine.ts';
import { formatAmount, type GameHost, type GameView } from '../gameView.ts';

function renderCaseCard(tier: CaseItemTier, casePrice: number): string {
  const value = formatAmount(casePrice * tier.payoutMultiplier);
  return `
    <div class="case-reel-item" style="--tier-color: ${tier.color}">
      <span class="case-item-tier">${tier.label}</span>
      <span class="case-item-name">${tier.itemName}</span>
      <span class="case-item-val tabular-nums">${value}</span>
    </div>`;
}

export function createCasesView(host: GameHost): GameView {
  let mounted = false;
  let selectedCase: CaseDefinition = CASE_DEFINITIONS[0];
  let isOpening = false;

  let statusBarEl!: HTMLElement;
  let statusTextEl!: HTMLElement;
  let reelTrackEl!: HTMLElement;
  let reelViewportEl!: HTMLElement;
  let ratesBodyEl!: HTMLElement;
  let evSummaryEl!: HTMLElement;
  let caseBtns: HTMLButtonElement[] = [];
  let openBtn!: HTMLButtonElement;
  let hintEl!: HTMLElement;

  const isBusy = () => isOpening;

  const setStatus = (msg: string, tone: 'neutral' | 'win' | 'loss' = 'neutral') => {
    if (!mounted) return;
    statusTextEl.textContent = msg;
    statusBarEl.classList.remove('status-win', 'status-loss');
    if (tone === 'win') statusBarEl.classList.add('status-win');
    if (tone === 'loss') statusBarEl.classList.add('status-loss');
  };

  const renderIdleReel = () => {
    if (!reelTrackEl) return;
    reelTrackEl.style.transition = 'none';
    reelTrackEl.style.transform = 'translate3d(0, 0, 0)';
    const preview: CaseItemTier[] = [
      CASE_TIERS[0],
      CASE_TIERS[1],
      CASE_TIERS[2],
      CASE_TIERS[4],
      CASE_TIERS[0],
      CASE_TIERS[3],
      CASE_TIERS[1],
    ];
    reelTrackEl.innerHTML = preview.map((t) => renderCaseCard(t, selectedCase.price)).join('');
  };

  const renderDropRates = () => {
    if (!ratesBodyEl) return;
    const ev = calculateCaseExpectedValue(selectedCase.price);
    const rtpPct = (calculateCaseRtp() * 100).toFixed(2);
    evSummaryEl.textContent = `Case Price: ${formatAmount(selectedCase.price)} · Expected Value (EV): ${formatAmount(ev)} (${rtpPct}% RTP)`;

    ratesBodyEl.innerHTML = CASE_TIERS.map((t) => {
      const val = formatAmount(selectedCase.price * t.payoutMultiplier);
      const net = t.payoutMultiplier >= 1 ? 'rate-profit' : 'rate-loss';
      return `
        <tr>
          <td><span class="tier-dot" style="background:${t.color}"></span>${t.label} — ${t.itemName}</td>
          <td class="tabular-nums">${(t.probability * 100).toFixed(1)}%</td>
          <td class="tabular-nums ${net}">${val} (${t.payoutMultiplier}×)</td>
        </tr>`;
    }).join('');
  };

  const render = () => {
    if (!mounted) return;
    const sufficient = host.getBalance() >= selectedCase.price;
    for (const btn of caseBtns) {
      btn.classList.toggle('is-selected', btn.dataset.caseId === selectedCase.id);
      btn.disabled = isOpening;
    }
    openBtn.disabled = isOpening || !sufficient;
    openBtn.textContent = `OPEN CASE (${formatAmount(selectedCase.price)})`;
    hintEl.hidden = isOpening || sufficient;
    renderDropRates();
  };

  const triggerOpen = () => {
    if (isOpening) return;
    if (!host.placeWager(selectedCase.price)) {
      render();
      return;
    }

    isOpening = true;
    host.setRoundActive(true);
    setStatus('Outcome already locked in — spinning case reel…', 'neutral');
    render();

    const result = openCase(selectedCase);
    reelTrackEl.style.transition = 'none';
    reelTrackEl.style.transform = 'translate3d(0, 0, 0)';
    reelTrackEl.innerHTML = result.reelStrip
      .map((t) => renderCaseCard(t, selectedCase.price))
      .join('');

    void reelTrackEl.offsetWidth;

    const itemWidth = 128; // matches CSS width + gap (120 + 8)
    const viewportWidth = reelViewportEl.clientWidth || 520;
    // Center winningIndex item under the center pointer with slight natural jitter inside the card
    const jitter = (Math.random() - 0.5) * 44;
    const targetX = -(result.winningIndex * itemWidth + 60 - viewportWidth / 2 + jitter);

    const durationMs = 3400;
    reelTrackEl.style.transition = `transform ${durationMs}ms cubic-bezier(0.12, 0.85, 0.18, 1)`;
    reelTrackEl.style.transform = `translate3d(${targetX}px, 0, 0)`;

    // Procedural ticks slowing down over the spin
    const tickTimes = [120, 240, 380, 540, 720, 920, 1160, 1450, 1800, 2200, 2680, 3150];
    for (const delay of tickTimes) {
      window.setTimeout(() => {
        if (mounted && isOpening) host.sound.playCaseTick();
      }, delay);
    }

    window.setTimeout(() => {
      if (!mounted) return;
      isOpening = false;
      host.setRoundActive(false);

      if (result.payout > 0) {
        host.creditPayout(result.payout);
      }

      const isProfit = result.payout >= selectedCase.price;
      host.sound.playCaseReveal(isProfit);
      setStatus(
        isProfit
          ? `${result.tier.label.toUpperCase()}: ${result.tier.itemName} — RETURNED ${formatAmount(result.payout)}`
          : `${result.tier.label.toUpperCase()}: ${result.tier.itemName} — RETURNED ${formatAmount(result.payout)} (LOSS OF ${formatAmount(selectedCase.price - result.payout)})`,
        isProfit ? 'win' : 'loss',
      );
      render();
    }, durationMs + 80);
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (!mounted) return;
    if (e.code !== 'Space' && e.key !== ' ') return;
    e.preventDefault();
    if (e.repeat) return;
    if (!isOpening && host.getBalance() >= selectedCase.price) {
      triggerOpen();
    }
  };

  return {
    id: 'cases',
    mount(container: HTMLElement) {
      mounted = true;
      const caseButtonsHtml = CASE_DEFINITIONS.map(
        (c) =>
          `<button type="button" class="seg-btn ${c.id === selectedCase.id ? 'is-selected' : ''}" data-case-id="${c.id}" data-testid="cases-tier-${c.id}">${c.name} (${c.price})</button>`,
      ).join('');

      container.innerHTML = `
        <div class="machine-cabinet game-cabinet-cases" data-testid="cases-cabinet">
          <div class="machine-status-bar" data-cs-status-bar data-testid="cases-status-bar">
            <span class="status-message" data-cs-status data-testid="cases-status">Select a virtual case and click Open</span>
          </div>

          <div class="game-rule-bar">
            <div class="segmented-toggle" role="group" aria-label="Select case tier">
              ${caseButtonsHtml}
            </div>
          </div>

          <div class="case-reel-viewport" data-cs-viewport data-testid="cases-reel-viewport">
            <div class="case-pointer" aria-hidden="true"></div>
            <div class="case-reel-track" data-cs-track data-testid="cases-reel-track"></div>
          </div>

          <div class="insufficient-hint" data-cs-hint data-testid="cases-hint" hidden>
            Not enough virtual funds — pick a cheaper case or deposit more.
          </div>

          <div class="control-bar case-control-bar">
            <button type="button" class="btn btn-spin" data-cs-open data-testid="cases-open-btn">OPEN CASE (10.00)</button>
          </div>

          <section class="case-rates-box" data-testid="cases-rates-box" aria-label="Real Drop Rates">
            <div class="case-rates-head">
              <h3>Real Drop Rates</h3>
              <span class="case-ev-summary tabular-nums" data-cs-ev data-testid="cases-ev-summary"></span>
            </div>
            <table class="case-rates-table">
              <thead>
                <tr>
                  <th>Tier / Item</th>
                  <th>Exact Chance</th>
                  <th>Return</th>
                </tr>
              </thead>
              <tbody data-cs-rates-body data-testid="cases-rates-body"></tbody>
            </table>
          </section>
        </div>
      `;

      statusBarEl = container.querySelector('[data-cs-status-bar]') as HTMLElement;
      statusTextEl = container.querySelector('[data-cs-status]') as HTMLElement;
      reelTrackEl = container.querySelector('[data-cs-track]') as HTMLElement;
      reelViewportEl = container.querySelector('[data-cs-viewport]') as HTMLElement;
      ratesBodyEl = container.querySelector('[data-cs-rates-body]') as HTMLElement;
      evSummaryEl = container.querySelector('[data-cs-ev]') as HTMLElement;
      caseBtns = Array.from(container.querySelectorAll('[data-case-id]'));
      openBtn = container.querySelector('[data-cs-open]') as HTMLButtonElement;
      hintEl = container.querySelector('[data-cs-hint]') as HTMLElement;

      for (const btn of caseBtns) {
        btn.addEventListener('click', () => {
          if (isOpening) return;
          const found = CASE_DEFINITIONS.find((c) => c.id === btn.dataset.caseId);
          if (found) {
            selectedCase = found;
            renderIdleReel();
            render();
          }
        });
      }

      openBtn.addEventListener('click', triggerOpen);
      window.addEventListener('keydown', handleKeyDown);

      renderIdleReel();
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
