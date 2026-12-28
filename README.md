# Why Gambling Sucks?

**Live App:** [https://luqiilew.github.io/whygamblingsucks/](https://luqiilew.github.io/whygamblingsucks/)

An educational, open-source anti-gambling math simulator designed to run as a static site on GitHub Pages. It demonstrates real casino mathematics, exact probabilities, house edges, and the psychological traps used across **9 classic gambling games**—using **100% virtual money**, **zero tracking**, and **no backend**.

> **Important Notice**
>
> **Educational math demo — NOT a therapy tool.** If you are struggling with or recovering from gambling addiction, simulated games can trigger urges. Please close this page and seek free support via your local helpline or [findahelpline.com](https://findahelpline.com).

---

## What This Project Does

Gambling platforms hide unfavorable math behind flashy animations, celebratory sounds, near-misses, and confusing payout tables. **Whygamblingsucks** strips away the illusion by pairing authentic casino-style game math with transparent real-time odds, explicit house-edge callouts, and a persistent loss tracker.

### Core Shared Features

* **Shared Virtual Bankroll & Wallet:** All 9 games share a single virtual **Balance** with quick virtual **Deposit** (`+100`, `+500`, `+1,000`) and **Cash Out Balance** controls. No real money is ever deposited, wagered, or withdrawn.
* **Shared Progressive Jackpots (All 3 Slots):** `GRAND`, `MEDIUM`, and `MINI` pools are shared across **Slots Fruits**, **Slots Books**, and **Slots Jewels** with bet-scaled hit probabilities (adding a constant `0.50%` RTP across all bet sizes) and a 20-second celebratory fanfare lockout.
* **Lifetime Reality Check (Persistent Loss Counter):** Tracks **Total Deposited**, **Total Cashed Out**, **Total Wagered**, and **Money Lost** (`Total Deposited - Total Cashed Out`, with an interactive `?` tooltip explaining how in-play balance counts until cashed out) in your browser's `localStorage` with no reset button.
* **Live "The Math Trap" & Real Odds Paytables:** Every game displays a dedicated **The Math Trap** panel explaining its house edge and psychological mechanism, and all 3 slot machines include a **Paytable / Real Odds** modal showing exact mathematical hit frequencies (`1 in X spins` and `%`) instead of flashy prize charts.
* **Master Audio Controls:** Global mute toggle and volume slider powering a 100% procedural Web Audio API sound synthesizer (zero external audio files).
* **100% Static & Self-Contained:** Pure HTML, CSS, and TypeScript compiled by Vite—zero runtime npm dependencies, zero external images, zero external fonts, and zero backend servers.

---

## The 9 Educational Simulators

| # | Game | House Edge / RTP | Key Mechanics & Psychological Trap Demonstrated |
| :-: | :--- | :--- | :--- |
| 1 | **Cases / Loot Boxes** | **8.65% Edge** (91.35% RTP) | Fixed-price virtual cases (`10`, `50`, `100`) with an always-visible **Real Drop Rates & EV** table and a horizontal scrolling reel built strictly from the true drop probabilities. *Trap: the outcome is decided the instant you click Open, and 83% of cases return less than their price.* |
| 2 | **Slots Fruits** (`5×3 · 5 Lines`) | **4.14% Edge** (~95.86% RTP) | Explicit 32-stop reel strips, an always-visible house-edge callout, a **Paytable / Real Odds** modal (`5× Lucky 7` is `1 in 209,715 spins`), autoplay, and shared bet-scaled progressive jackpots. *Trap: frequent small wins and loud audio-visual lockouts mask a steady mathematical drain.* |
| 3 | **Slots Books** (`5×3 · 9 Lines`) | **~7.0% Edge** (~93.0% RTP incl. jackpots) | Fixed 9-payline high-volatility slot where the **Golden Book** acts as both Wild and Scatter, triggering **10 retriggerable Free Spins** with an interactive book-flip symbol draw, reel-by-reel expanding symbol animation across all 9 lines, a **Paytable / Real Odds** modal, autoplay, and shared progressive jackpots. *Trap: long dry spells (~1 in 229 spins per bonus) drain your bankroll while chasing rare bonuses.* |
| 4 | **Slots Jewels** (`5×3 · 9 Lines`) | **~5.0% Edge** (~95.0% RTP incl. jackpots) | Fixed 9-payline jewel slot with **stacked symbols** (enabling full 15-symbol screens), **adjacent pays from any reel** (left-to-right, middle-3, or right-to-left), a single **Expanding Euro Star Wild** that can land anywhere and expand over all adjacent cells (`2×2` in corners, `2×3`/`3×2` on edges, `3×3` in center), a **Paytable / Real Odds** modal, autoplay, and shared progressive jackpots. *Trap: frequent small adjacent gem hits and flying € near-misses keep you chasing one big screen.* |
| 5 | **Crash** (`Live Curve`) | **3.50% Edge** (96.50% RTP) | Real-time exponential multiplier curve with instant **`1.00×` crashes** before anyone can react, plus post-cashout continuation showing how high the curve climbed after you exited. *Trap: FOMO and the illusion of control.* |
| 6 | **Mines** (`5×5 Grid`) | **4.00% Edge** (96.00% RTP) | Configurable `1–24` hidden mines with live **Next Tile Survival Chance** and exact combinatorial multipliers discounted to 96% RTP. *Trap: compounding risk and "just one more click" greed where a single mine wipes out the entire streak.* |
| 7 | **Plinko** (`12-Row Pyramid`) | **~4.15% Edge** (~95.85% RTP) | Exact 50/50 binomial bounces at every peg across Low, Medium, and High risk profiles with rapid multi-ball drops. *Trap: the Gaussian bell curve funnels 61.2% of drops into the losing center slots while edge jackpots sit at `1 in 2,048`.* |
| 8 | **Blackjack** (`3:2 vs 6:5`) | **3:2** (~0.5% standard / ~1.0% no-split) vs **6:5** (~2.0%+ Edge) | 6-deck shoe (reshuffled at 75% penetration) with Hit, Stand, Double Down, full soft-Ace handling, and a live rule toggle between **3:2** and **6:5** natural Blackjack payouts. *Trap: casinos quietly multiply the house edge by downgrading 3:2 tables to 6:5.* |
| 9 | **Roulette** (`EU vs US`) | **2.70% Edge** (EU `0`) · **5.26% Edge** (US `0`/`00`) | Animated wheel with a live European vs. American toggle, a **full interactive clickable betting table** (`0`, `00`, `1–36`, dozens, and all outside bets), configurable chip value, multi-bet chip placement (left-click to place up to **10 chips per field**, right-click to remove), **2× Chips (Martingale)** button, and a **Last 20 Spins** strip. *Trap: the Gambler's Fallacy (the wheel has no memory) and Martingale doubling leading to exponential ruin.* |

---

## Privacy, Zero Tracking & The Helpline Footer

Whygamblingsucks is built with **strict privacy by default**:

* **No backend, no database, no accounts.**
* **No analytics scripts, no cookies, no telemetry, and no third-party network requests.**
* **Nobody—not even the site host or authors—knows who visits the site, how long they stay, or what they click.**
* **Local storage only:** Your virtual balance, lifetime stats, progressive jackpot pools, and audio settings are saved exclusively in your browser's `localStorage`.

### Localized Support Helpline Footer (The Only Country-Aware Feature)

The **support helpline bar in the footer** is the **only feature in the entire application that determines the user's country**. It exists solely to display the right free, confidential gambling addiction helpline for your region—and it works **100% locally inside your browser**:

1. It reads your browser's local IANA time zone (`Intl.DateTimeFormat().resolvedOptions().timeZone`).
2. If the time zone isn't mapped, it checks your browser's language/region preferences (`navigator.languages`).
3. If neither matches a supported country, it falls back to [findahelpline.com](https://findahelpline.com).

**No IP address lookup, no geolocation API, and zero network requests are ever made.** Currently supported countries (21): `US`, `GB`, `CA`, `AU`, `NZ`, `IE`, `PL`, `DE`, `FR`, `ES`, `NL`, `SE`, `NO`, `DK`, `FI`, `IT`, `AT`, `CH`, `BE`, `PT`, `CZ` (plus an *"Other countries"* link to `findahelpline.com`).

---

## Authorship & AI Disclosure

The concept, product design, requirements, game rules/scope, quality verification, and overall direction of this project are my own work. The source code, inline SVG graphics, and procedural Web Audio sound effects were generated with AI assistance.

## Open-Source & Non-Commercial Ethos

This project is released under the **MIT License** so anyone can inspect the math, verify the probabilities, fork the repository, modify it, and self-host it freely.

If you fork or host this project, please keep it **strictly non-commercial**:
* **No ads**
* **No paywalls or donation gates**
* **No casino affiliate links or gambling promotions**
* **No monetization of any kind**

---

## Running Locally

Requires **Node.js** (v18+ recommended).

```bash
# Install dev dependencies (TypeScript, Vite, Vitest)
npm install

# Start local development server
npm run dev

# Run the full unit test suite (math, odds, jackpots, helplines, state)
npm test

# Type-check and build static production bundle into dist/
npm run build

# Install Playwright browsers once, then run E2E tests (Desktop, iPhone 17 Pro Max, Galaxy S24 Ultra)
npx playwright install chromium webkit
npm run test:e2e

# Preview the production build locally
npm run preview
```

## License

[MIT](./LICENSE) — Copyright (c) 2026 Whygamblingsucks Contributors.
