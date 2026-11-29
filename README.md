# NairaRamp demo

nairaramp-demo is a Next.js (App Router) reference application that demonstrates fiat-to-crypto deposit and withdrawal flows on Stellar Testnet using the Freighter browser wallet. It showcases end-to-end integration with the published `@nairaramp/core` and `@nairaramp/react` packages—including testnet anchor/asset selection, live SEP-38 indicative price quotes, SEP-24 deposits, and SEP-24 withdrawals—alongside a 15-minute developer quickstart and a 2-minute live testnet verification script.

**Testnet only**: This demo connects exclusively to Stellar Testnet and rejects all other networks.

---

## Architecture Overview

`nairaramp-demo` is a thin UI and integration layer built strictly on top of published `@nairaramp/core` and `@nairaramp/react` exports. `Home` (`app/page.tsx`) creates a single shared `Ramp` instance per connected `(address, anchorId)` session so SEP-10 JWT tokens are cached and reused across Quote, Deposit, and Withdraw flows.

```mermaid
flowchart LR
  User["Browser + Freighter (Testnet)"]
  Home["app/page.tsx (Shared Ramp)"]
  Horizon["Horizon Testnet API\n(lib/horizon.ts)"]
  Sep38Info["Anchor /sep38/info\n(lib/sep38.ts)"]
  Core["@nairaramp/core\n(SEP-10 / SEP-24 / SEP-38)"]
  React["@nairaramp/react\n(usePayWithNaira / StatusTimeline)"]
  Anchor["Stellar Testnet Anchor\n(testanchor.stellar.org)"]

  User -->|Wallet connect & signing| Home
  Home --> Horizon
  Home --> Sep38Info
  Home --> React
  React --> Core
  Home --> Core
  Core -->|SEP-10 JWT, SEP-38 price,\nSEP-24 deposit/withdraw| Anchor
  Core -->|completeWithdrawal payment| Horizon
```

---

## 2-Minute Live Testnet Verification (No Freighter Required)

Anyone can verify real Stellar Testnet connectivity (Friendbot, Horizon Testnet, SEP-10 auth, SEP-38 indicative quote, and SEP-24 deposit initiation) from the terminal in under 2 minutes without installing a browser wallet:

```bash
git clone https://github.com/redclay-labs/nairaramp-demo.git
cd nairaramp-demo
pnpm install --frozen-lockfile
pnpm verify:testnet
```

The script generates an ephemeral Ed25519 keypair in memory (never written to disk or printed), funds it via Friendbot, and runs the full `@nairaramp/core` flow against `testanchor.stellar.org`.

**Expected output:**

```text
=== NairaRamp Demo: Live Stellar Testnet Verification ===

1. Ephemeral testnet account: G...
2. Friendbot funding: OK
3. Horizon Testnet balance: 10000.0000000 XLM
4. Anchor sdf-testanchor (testanchor.stellar.org) SEP-38 fiat assets: iso4217:USD, iso4217:CAD
5. SEP-10 authentication: OK (JWT issued)
6. SEP-38 quote (iso4217:USD -> SRT): sell 10, buy 62.069, price 0.1449999194, fee 1.00 (iso4217:USD)
7. SEP-24 deposit initiated: id=<uuid>, status=incomplete
   Interactive URL: https://anchor-ref-ui-testanchor.stellar.org/?transaction_id=<uuid>&token=<redacted>

ALL LIVE TESTNET CHECKS PASSED in ~10s.
```

---

## Local Run Steps (Interactive Browser Demo)

### 1. Prerequisites
- **Node.js**: 20+ (`node --version`)
- **pnpm**: 9 (`pnpm --version`)
- **Freighter Extension**: Installed in your browser, network set to **Testnet**, and funded via Friendbot.

### 2. Setup and Execution

1. **Clone the repository**:
   ```bash
   git clone https://github.com/redclay-labs/nairaramp-demo.git
   cd nairaramp-demo
   ```

2. **Install dependencies**:
   ```bash
   pnpm install --frozen-lockfile
   ```

3. **Configure environment variables**:
   ```bash
   cp .env.example .env.local
   ```
   The default configuration targets Stellar Testnet with the SDF test anchor:
   ```env
   NEXT_PUBLIC_STELLAR_NETWORK=testnet
   NEXT_PUBLIC_NAIRARAMP_ANCHOR_ID=sdf-testanchor
   ```

4. **Start the local development server**:
   ```bash
   pnpm dev
   ```

5. **Open in browser**:
   Navigate to [http://localhost:3000](http://localhost:3000). Connect your Freighter wallet on Testnet to run SEP-38 quotes, deposit, and cash-out flows.

### 3. Verification Commands

```bash
pnpm lint            # Run ESLint rules
pnpm typecheck       # Validate TypeScript types without emit
pnpm test            # Run offline Vitest unit, property, and axe-core a11y tests
pnpm test:testnet    # Run opt-in live integration tests against Stellar Testnet
pnpm verify:testnet  # Run standalone 2-minute live testnet verification script
pnpm build           # Run Next.js Turbopack production build
```

---

## Known Limitations

- **Testnet only**: Mainnet and Futurenet are rejected at both environment configuration (`lib/config.ts`) and wallet connection (`lib/wallet.ts`).
- **Testnet anchor fiat currencies**: `@nairaramp/core@0.1.0` currently ships with `sdf-testanchor` (`testanchor.stellar.org`), whose SEP-38 `/info` endpoint advertises `iso4217:USD` and `iso4217:CAD` (not `iso4217:NGN`) and accepts `sep6`/`sep31` quote contexts. The quote calculator dynamically discovers each anchor's supported fiat currencies from `/sep38/info` and automatically prefers `NGN` once Nigerian testnet anchors are registered in `@nairaramp/core`.
- **Browser wallet**: The interactive UI currently supports Freighter only; multi-wallet support via `@creit.tech/stellar-wallets-kit` is tracked as an open issue.
- **Browser E2E automation**: Component, Horizon, SEP-38, validation property tests, `axe-core` accessibility tests, and live Node-based testnet integration tests are automated, while full Playwright browser E2E automation is tracked as an open issue.

---

## Documentation and Upstream Packages

- **15-Minute Developer Quickstart**: [docs/quickstart.md](docs/quickstart.md)
- **Manual Testnet Verification Checklist**: [docs/MANUAL-TEST.md](docs/MANUAL-TEST.md)
- **Deployment Guide**: [docs/DEPLOY.md](docs/DEPLOY.md)
- **Contributing Guidelines**: [CONTRIBUTING.md](CONTRIBUTING.md)
- **Security Policy**: [SECURITY.md](SECURITY.md)
- **License**: [Apache-2.0](LICENSE)

### Upstream Repositories

- **Core SDK**: [@nairaramp/core](https://github.com/redclay-labs/nairaramp-core)
- **React Components & Hooks**: [@nairaramp/react](https://github.com/redclay-labs/nairaramp-react)
