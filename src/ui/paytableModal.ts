import {
  calculateAllOdds,
  calculateExactBaseRtp,
  formatOneInSpins,
  formatProbabilityPercent,
} from '../core/odds.ts';
import { JACKPOT_CONFIGS, JACKPOT_TIERS } from '../core/config.ts';
import { calculateTotalJackpotRtp } from '../core/jackpots.ts';
import { renderSymbolSvg } from './symbols.ts';

export interface PaytableModalController {
  open: () => void;
  close: () => void;
  isOpen: () => boolean;
}

export interface GenericOddsCombo {
  label: string;
  oneInSpins: number;
  probability: number;
}

export interface GenericOddsCard {
  name: string;
  badge: string;
  iconSvg: string;
  combos: GenericOddsCombo[];
}

export interface GenericExtraOddsItem {
  label: string;
  oneInSpins: number;
  probability: number;
}

export interface GenericPaytableConfig {
  title: string;
  subtitleHtml: string;
  cards: GenericOddsCard[];
  extraSectionTitle?: string;
  extraItems?: GenericExtraOddsItem[];
}

export function createGenericPaytableModal(
  container: HTMLElement,
  config: GenericPaytableConfig,
): PaytableModalController {
  const overlay = document.createElement('div');
  overlay.className = 'modal-backdrop';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('data-testid', 'paytable-modal');
  overlay.hidden = true;

  const cardsHtml = config.cards
    .map((card) => {
      const combosHtml = card.combos
        .map(
          (combo) => `
          <div class="odds-line">
            <span class="odds-count">${combo.label}</span>
            <span class="odds-ratio">${formatOneInSpins(combo.oneInSpins)}</span>
            <span class="odds-pct">${formatProbabilityPercent(combo.probability)}</span>
          </div>`,
        )
        .join('');

      return `
        <article class="odds-card">
          <div class="odds-card-head">
            <div class="odds-icon">${card.iconSvg}</div>
            <div class="odds-title-wrap">
              <h3>${card.name}</h3>
              <span class="symbol-badge">${card.badge}</span>
            </div>
          </div>
          <div class="odds-list">
            ${combosHtml}
          </div>
        </article>`;
    })
    .join('');

  const extraHtml =
    config.extraSectionTitle && config.extraItems && config.extraItems.length > 0
      ? `
        <section class="jackpot-odds-section" data-testid="paytable-jackpot-odds">
          <h3>${config.extraSectionTitle}</h3>
          <div class="jackpot-odds-grid">
            ${config.extraItems
              .map(
                (item) => `
              <div class="jackpot-odds-item">
                <span class="jackpot-odds-label">${item.label}</span>
                <span class="jackpot-odds-val">${formatOneInSpins(item.oneInSpins)}</span>
                <span class="jackpot-odds-pct">${formatProbabilityPercent(item.probability)}</span>
              </div>`,
              )
              .join('')}
          </div>
        </section>`
      : '';

  overlay.innerHTML = `
    <div class="modal-dialog" data-testid="paytable-dialog">
      <div class="modal-header">
        <div>
          <h2 data-testid="paytable-title">${config.title}</h2>
          <p class="modal-subtitle" data-testid="paytable-subtitle">${config.subtitleHtml}</p>
        </div>
        <button type="button" class="modal-close" data-testid="paytable-close-btn" aria-label="Close Real Odds modal">&times;</button>
      </div>
      <div class="modal-body">
        <div class="odds-grid" data-testid="paytable-odds-grid">
          ${cardsHtml}
        </div>
        ${extraHtml}
      </div>
    </div>
  `;

  container.appendChild(overlay);

  const closeBtn = overlay.querySelector('.modal-close') as HTMLButtonElement;
  let openState = false;

  const open = () => {
    openState = true;
    overlay.hidden = false;
    document.body.classList.add('modal-open');
    closeBtn.focus();
  };

  const close = () => {
    if (!openState) return;
    openState = false;
    overlay.hidden = true;
    document.body.classList.remove('modal-open');
  };

  closeBtn.addEventListener('click', close);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) {
      close();
    }
  });

  window.addEventListener('keydown', (e) => {
    if (openState && e.key === 'Escape') {
      e.preventDefault();
      close();
    }
  });

  return {
    open,
    close,
    isOpen: () => openState,
  };
}

export function createPaytableModal(container: HTMLElement): PaytableModalController {
  const oddsRows = calculateAllOdds();
  const baseRtp = calculateExactBaseRtp();
  const totalRtp = baseRtp + calculateTotalJackpotRtp(1);

  return createGenericPaytableModal(container, {
    title: 'Real Odds Paytable — Slots Fruits',
    subtitleHtml: `Instead of flashy prize numbers, here are the exact mathematical probabilities calculated directly from this machine's 5 reel strips. Theoretical RTP: <strong>${(totalRtp * 100).toFixed(2)}%</strong> (House Edge: <strong>${((1 - totalRtp) * 100).toFixed(2)}%</strong>).`,
    cards: oddsRows.map((row) => ({
      name: row.name,
      badge: row.isScatter ? 'Pays anywhere' : '5 paylines',
      iconSvg: renderSymbolSvg(row.symbol),
      combos: row.combinations.map((c) => ({
        label: `${c.count}×`,
        oneInSpins: c.oneInSpins,
        probability: c.spinProbability,
      })),
    })),
    extraSectionTitle: 'Progressive Jackpot Hit Odds (Per 1.00 Bet — Scales Linearly With Bet)',
    extraItems: JACKPOT_TIERS.map((tier) => {
      const cfg = JACKPOT_CONFIGS[tier];
      return {
        label: cfg.label,
        oneInSpins: 1 / cfg.hitProbability,
        probability: cfg.hitProbability,
      };
    }),
  });
}
