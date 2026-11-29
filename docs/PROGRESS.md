# Progress log

## 2026-11-09 - Step 00: Rules

- **What was built:**
  - `AGENTS.md`: Created project instructions, scope boundary, hard rules, commit and push prompts, end of step guidelines, and command list.
  - `docs/DECISIONS.md`: Initialized decisions log with starting rows and recorded GitHub owner (`redclay-labs`).
  - `docs/UPSTREAM-REQUESTS.md`: Initialized requests to sibling repositories log.
  - `VERSIONS.md`: Initialized pinned versions log.
  - `docs/PROGRESS.md`: Initialized progress log.
  - Checked git configuration without committing: confirmed origin URL points to `https://github.com/redclay-labs/nairaramp-demo.git` (owner: `redclay-labs`) and current branch is `main`.
- **Commands run with results:**
  - `git remote -v`: Confirmed origin points to `https://github.com/redclay-labs/nairaramp-demo.git` (exit code 0).
  - `git branch --show-current`: Confirmed branch is `main` (exit code 0).
- **Open issues:** None.

## 2026-11-09 - Step 01: Upstream intake

- **What was built:**
  - `upstream/core-API.md`: Downloaded core API contract from `https://raw.githubusercontent.com/redclay-labs/nairaramp-core/v0.1.0/docs/API.md` with source header line `Source: redclay-labs/nairaramp-core tag v0.1.0, downloaded 2026-11-09`.
  - `upstream/react-API.md`: Downloaded react API contract from `https://raw.githubusercontent.com/redclay-labs/nairaramp-react/v0.1.0/docs/API.md` with source header line `Source: redclay-labs/nairaramp-react tag v0.1.0, downloaded 2026-11-09`.
  - Confirmed via `npm view` that `@nairaramp/core` is version `0.1.0` and `@nairaramp/react` is version `0.1.0`, and recorded them in `VERSIONS.md`.
  - Verified required exports documented in contracts: `createRamp`, `freighterSigner`, `getAnchor`, `listAnchors`, `TransactionStatus`, `Ramp` (`withdraw`, `completeWithdrawal`, `watch`, `deposit`) from core, and `PayWithNaira`, `StatusTimeline`, `usePayWithNaira` from react. No missing exports detected.
- **Commands run with results:**
  - `curl.exe -fsSL https://raw.githubusercontent.com/redclay-labs/nairaramp-core/v0.1.0/docs/API.md -o ...`: Downloaded core API contract cleanly (exit code 0).
  - `curl.exe -fsSL https://raw.githubusercontent.com/redclay-labs/nairaramp-react/v0.1.0/docs/API.md -o ...`: Downloaded react API contract cleanly (exit code 0).
  - `npm view @nairaramp/core version`: Verified version `0.1.0` (exit code 0).
  - `npm view @nairaramp/react version`: Verified version `0.1.0` (exit code 0).
- **Open issues:** None.

## 2026-11-09 - Step 02: Next.js app

- **What was built:**
  - Initialized Next.js 16 App Router application scaffold via `pnpm dlx create-next-app@latest next-tmp` with `--ts`, `--app`, `--eslint`, `--no-tailwind`, `--no-src-dir`, `--import-alias "@/*"`, `--use-pnpm`, `--yes`, `--skip-install`, `--disable-git`, `--no-agents-md`.
  - Moved files from temporary directory to root without overwriting `AGENTS.md`, `docs/`, `upstream/`, or `VERSIONS.md`. Merged `.gitignore` (preserving `.env*` and ignoring `.next-tmp`, `next-tmp`). Deleted temporary directory.
  - Configured `package.json` with `"packageManager": "pnpm@9.15.9"`, `"engines": { "node": ">=20" }`, exact dependencies (`@nairaramp/core@0.1.0`, `@nairaramp/react@0.1.0`, `@stellar/freighter-api@6.0.1`, `next@16.4.5`, `react@19.3.0`, `react-dom@19.3.0`), and devDependencies (`@testing-library/react@16.3.3`, `@types/node@26.6.6`, `@types/react@19.3.0`, `@types/react-dom@19.3.0`, `@vitejs/plugin-react@6.3.0`, `eslint@9.22.0`, `eslint-config-next@16.4.5`, `jsdom@26.0.0`, `typescript@5.8.3`, `vitest@5.1.0`).
  - Added `.nvmrc` pinned to `20`.
  - Configured `vitest.config.ts` with `jsdom` environment and `@vitejs/plugin-react`.
  - Replaced starter page (`app/page.tsx`) with heading "NairaRamp demo" and "Testnet only" notice.
  - Added smoke test in `test/smoke.test.tsx` verifying page heading and notice rendering.
  - Recorded all pinned package versions in `VERSIONS.md`.
  - Recorded decision regarding temporary directory naming in `docs/DECISIONS.md`.
- **Commands run with results:**
  - `pnpm dlx create-next-app@latest ...`: Bootstrapped Next.js template in `next-tmp` (exit code 0).
  - `pnpm install`: Installed dependencies and generated `pnpm-lock.yaml` (exit code 0).
  - `pnpm lint`: Ran ESLint, passed with 0 errors (exit code 0).
  - `pnpm typecheck`: Ran `tsc --noEmit`, passed with 0 errors (exit code 0).
  - `pnpm test`: Ran Vitest smoke test, passed 1 test (exit code 0).
  - `pnpm build`: Ran Next.js Turbopack production build, compiled successfully (exit code 0).
- **Open issues:** None.

## 2026-11-09 - Step 03: Continuous integration

- **What was built:**
  - `.github/workflows/ci.yml`: Created GitHub Actions CI pipeline running on `pull_request` and `push` to `main` with Node `20` on `ubuntu-latest`.
  - Configured step sequence: `actions/checkout@v4` -> `pnpm/action-setup@v4` -> `actions/setup-node@v4` (with pnpm cache) -> `pnpm install --frozen-lockfile` -> `pnpm lint` -> `pnpm typecheck` -> `pnpm test` -> `pnpm build`.
  - Added build environment variables `NEXT_PUBLIC_STELLAR_NETWORK=testnet` and `NEXT_PUBLIC_NAIRARAMP_ANCHOR_ID=sdf-testanchor` to the build step.
  - Validated YAML syntax via `pnpm dlx js-yaml .github/workflows/ci.yml`.
  - Logged GitHub Action major versions in `docs/DECISIONS.md`.
- **Commands run with results:**
  - `pnpm dlx js-yaml .github/workflows/ci.yml`: Successfully parsed workflow YAML into valid JSON (exit code 0).
  - `pnpm lint`: Ran ESLint, passed with 0 errors (exit code 0).
  - `pnpm typecheck`: Ran `tsc --noEmit`, passed with 0 errors (exit code 0).
  - `pnpm test`: Ran Vitest, 1 test passed (exit code 0).
  - `pnpm build`: Ran Next.js Turbopack production build, compiled successfully (exit code 0).
- **Open issues:** None.

## 2026-11-09 - Step 04: License, docs, templates

- **What was built:**
  - `package.json`: Specified `"license": "Apache-2.0"`.
  - `LICENSE`: Added Apache-2.0 license text with copyright 2026 John Imeobong Abasiediedu.
  - `SECURITY.md`: Added security policy referencing GitHub private vulnerability reporting and scope boundaries (`nairaramp-core` for SDK/logic, `nairaramp-react` for components).
  - `.env.example`: Added environment template with placeholders (`NEXT_PUBLIC_STELLAR_NETWORK=testnet`, `NEXT_PUBLIC_NAIRARAMP_ANCHOR_ID=sdf-testanchor`).
  - `docs/MANUAL-TEST.md`: Created manual testnet verification checklist covering wallet connection, deposit flow, withdrawal flow, and wrong-network warning.
  - `CONTRIBUTING.md`: Created contributing guide with required sections in exact order: project description (two sentences), setup instructions, test commands, scope boundaries, branching and PR rules ("Closes #n", screenshots required), Stellar Wave participation guidelines, and testnet code rules.
  - `README.md`: Created README stub with heading, one-line summary, "Testnet only" notice, and links to governance documents and related repositories.
  - `.github/ISSUE_TEMPLATE/config.yml`: Configured `blank_issues_enabled: false`.
  - `.github/ISSUE_TEMPLATE/bug.yml`: Created bug issue form with required screenshots textarea and label `bug`.
  - `.github/ISSUE_TEMPLATE/feature.yml`: Created feature issue form with required "Done when" checklist, required screenshots textarea, and label `enhancement`.
  - `.github/ISSUE_TEMPLATE/spike.yml`: Created spike investigation issue form with label `spike`.
  - `.github/pull_request_template.md`: Created PR template with "Closes #", summary, test evidence, and verification checklist.
  - Validated all YAML templates using `pnpm dlx js-yaml`.
- **Commands run with results:**
  - `pnpm dlx js-yaml ...`: Parsed all issue form YAML files successfully (exit code 0).
  - `pnpm lint`: Ran ESLint, passed with 0 errors (exit code 0).
  - `pnpm typecheck`: Ran `tsc --noEmit`, passed with 0 errors (exit code 0).
  - `pnpm test`: Ran Vitest, 1 test passed (exit code 0).
  - `pnpm build`: Ran Next.js Turbopack production build, compiled successfully (exit code 0).
- **Open issues:** None.

## 2026-11-09 - Step 05: Config and wallet connection

- **What was built:**
  - `lib/config.ts`: Added environment configuration validator checking `NEXT_PUBLIC_STELLAR_NETWORK` and `NEXT_PUBLIC_NAIRARAMP_ANCHOR_ID`. Strictly enforces `testnet` and returns typed error state when invalid.
  - `test/config.test.ts`: Added unit tests verifying valid testnet configuration and error states for missing/invalid network or anchor ID.
  - `docs/DECISIONS.md`: Recorded mapping of Freighter `isInstalled` to `isConnected` as exported by `@stellar/freighter-api@6.0.1`.
  - `lib/wallet.ts`: Integrated `@stellar/freighter-api` with `isInstalled`, `connect` (request access, get address), `getNetwork`, and `shortenAddress`, returning typed results and never throwing raw errors.
  - `lib/ramp.ts`: Added `makeRamp(address)` calling `createRamp` from `@nairaramp/core` with `network: "testnet"`, configured anchor ID, and `freighterSigner()`. Enforces error guard when config is invalid.
  - `app/components/WalletPanel.tsx`: Created client component featuring connect button, shortened public key display, missing extension warning, wrong-network warning, and Friendbot link for connected key.
  - `test/wallet-panel.test.tsx`: Added unit tests verifying `WalletPanel` states (missing extension warning, wrong-network warning, successful connection and Friendbot link, and error state) with mocked wallet module.
  - `app/page.tsx`: Rendered `WalletPanel` on home page; when configuration is invalid, renders an error alert explaining why and nothing else.
  - `test/smoke.test.tsx`: Updated smoke test suite to verify both valid configuration rendering and the error guard display.
- **Commands run with results:**
  - `pnpm lint`: Ran ESLint across workspace, passed with 0 errors (exit code 0).
  - `pnpm typecheck`: Ran `tsc --noEmit`, passed with 0 errors (exit code 0).
  - `pnpm test`: Ran Vitest suite (10 tests across 3 test files), all passed (exit code 0).
  - `pnpm build`: Ran Next.js Turbopack production build, compiled successfully (exit code 0).
- **Open issues:** None.

## 2026-11-09 - Step 06: Deposit section

- **What was built:**
  - `docs/DECISIONS.md`: Recorded decision to use `usePayWithNaira` in `DepositSection` because `PayWithNaira` does not expose the `TransactionStatus` required by `StatusTimeline`.
  - `app/components/DepositSection.tsx`: Created client component visible only when connected on testnet. Uses `getAnchor(anchorId)` from `@nairaramp/core` to select the first asset, queries Horizon testnet balances to display trustline instructions with asset code and issuer when missing, and renders the deposit flow with `StatusTimeline` driven by `usePayWithNaira` and `makeRamp`.
  - `test/deposit-section.test.tsx`: Added unit test suite covering visibility when disconnected/connected, missing trustline warning, optional amount input handling, awaiting user anchor popup state, and error handling with reset.
  - `app/components/WalletPanel.tsx`: Added `onNetworkChange` callback prop to notify parent of active network state changes.
  - `app/page.tsx`: Updated Home page to coordinate wallet connection and network state with `DepositSection`.
- **Commands run with results:**
  - `pnpm lint`: Ran ESLint across workspace, passed with 0 errors (exit code 0).
  - `pnpm typecheck`: Ran `tsc --noEmit`, passed with 0 errors (exit code 0).
  - `pnpm test`: Ran Vitest suite (16 tests across 4 test files), all passed (exit code 0).
  - `pnpm build`: Ran Next.js Turbopack production build, compiled successfully (exit code 0).
- **Open issues:** None.

## 2026-11-09 - Step 07: Withdraw section

- **What was built:**
  - `app/components/WithdrawSection.tsx`: Created client component visible only when connected on testnet. Renders "Cash out" button that calls `ramp.withdraw({ assetCode, amount? })`, opens popup window synchronously in click handler, subscribes to status changes via `ramp.watch`, invokes `ramp.completeWithdrawal(id)` exactly once when status reaches `pending_user_transfer_start`, renders `<StatusTimeline />`, displays Stellar transaction hash linked to `https://stellar.expert/explorer/testnet/tx/<hash>`, displays `NairaRampError` message and code (`Error [code]: message`), and stops active watcher subscription on component unmount.
  - `app/page.tsx`: Mounted `WithdrawSection` alongside `DepositSection` and `WalletPanel`.
  - `test/withdraw-section.test.tsx`: Created unit test suite verifying `WithdrawSection` behavior with mocked ramp: visibility checks, cash out initiation with optional amount and popup opening, `completeWithdrawal` called exactly once upon `pending_user_transfer_start`, watcher cleanup on unmount, and error rendering across `withdraw` failure, `completeWithdrawal` rejection, and watcher `onError`.
  - `docs/DECISIONS.md`: Recorded synchronous popup opening and `completedWithdrawalRef` guard decisions.
- **Commands run with results:**
  - `pnpm lint`: Ran ESLint across workspace, passed with 0 errors (exit code 0).
  - `pnpm typecheck`: Ran `tsc --noEmit`, passed with 0 errors (exit code 0).
  - `pnpm test`: Ran Vitest suite (24 tests across 5 test files), all passed (exit code 0).
  - `pnpm build`: Ran Next.js Turbopack production build, compiled successfully (exit code 0).
  - `node dev server probe`: Verified local development server is running and responding with HTTP status 200 at `http://localhost:3000`.
- **Open issues:** None.

## 2026-11-09 - Step 08: Quickstart

- **What was built:**
  - `docs/quickstart.md`: Created 15-minute quickstart guide with all required sections:
    1. What you will build and time estimate (15 minutes).
    2. Prerequisites: Node 20+, React or Next.js app, Freighter on Testnet funded with Friendbot and SRT trustline.
    3. Install: exact versions from `VERSIONS.md` (`@nairaramp/core@0.1.0`, `@nairaramp/react@0.1.0`, `@stellar/freighter-api@6.0.1`).
    4. Create a ramp: `createRamp` with `network: "testnet"`, `anchorId: "sdf-testanchor"`, and `signer: freighterSigner()`.
    5. Add the button: `<PayWithNaira />` and `<StatusTimeline />` components.
    6. Run it and complete a deposit: end-to-end description of user interactions, anchor popup, and timeline transitions.
    7. Next steps: withdrawals link to `app/components/WithdrawSection.tsx` in this repository, choosing a real anchor linking to `docs/anchors-nigeria.md` in `nairaramp-core` on GitHub, and the mainnet guard linking to `docs/API.md` in `nairaramp-core` on GitHub.
  - Verified and type-checked all code samples in temporary directory `app/_quickstart-check/` via `pnpm typecheck` before deleting it.
  - `docs/DECISIONS.md`: Recorded decision to specify amount 5 in quickstart sample to comply with test anchor limits.
- **Commands run with results:**
  - `pnpm typecheck` on `app/_quickstart-check/`: Verified all quickstart code samples compile cleanly with 0 errors (exit code 0).
  - `pnpm lint`: Ran ESLint, passed with 0 errors (exit code 0).
  - `pnpm typecheck`: Ran `tsc --noEmit` across workspace, passed with 0 errors (exit code 0).
  - `pnpm test`: Ran Vitest suite (24 tests across 5 test files), all passed (exit code 0).
  - `pnpm build`: Ran Next.js Turbopack production build, compiled successfully (exit code 0).
- **Open issues:** None.

## 2026-11-09 - Step 09: README and deploy docs

- **What was built:**
  - `README.md`: Updated README with two-sentence project description, live demo placeholder `Live demo: LIVE_DEMO_URL`, demo video placeholder `Demo video: DEMO_VIDEO_URL`, local run and execution steps, and links to `docs/quickstart.md`, `docs/MANUAL-TEST.md`, `CONTRIBUTING.md`, `https://github.com/redclay-labs/nairaramp-core`, and `https://github.com/redclay-labs/nairaramp-react`.
  - `docs/DEPLOY.md`: Created deployment guide covering Vercel project import (framework Next.js, root directory the repo root, install command `pnpm install --frozen-lockfile`, environment variables from `.env.example`), and procedures for testing that the deployed application strictly refuses non-testnet networks via both wallet-level and config-level guards.
- **Commands run with results:**
  - `pnpm lint`: Ran ESLint, passed with 0 errors (exit code 0).
  - `pnpm typecheck`: Ran `tsc --noEmit`, passed with 0 errors (exit code 0).
  - `pnpm test`: Ran Vitest suite (24 tests across 5 test files), all passed (exit code 0).
  - `pnpm build`: Ran Next.js Turbopack production build, compiled successfully (exit code 0).
- **Open issues:** None.

## 2026-11-09 - Step 10: Seed issues and final audit

- **What was built:**
  - `docs/seed-issues/01.md` through `docs/seed-issues/09.md`: Created 9 actionable seed issue templates from real repository opportunities with Context citations, "Done when" checklists, files to touch, complexity ratings with reasoning (3 Trivial, 3 Medium, 3 High), and labels.
  - `docs/seed-issues.md`: Created summary table of all 9 seed issues and exact non-interactive `gh issue create` commands.
  - Conducted full project audit across testnet refusal, deposit flow, withdrawal flow, quickstart typechecks, README placeholders, CI configuration, documentation, templates, and strict upstream SDK usage boundaries.
- **Commands run with results:**
  - `pnpm lint`: Ran ESLint, passed with 0 errors (exit code 0).
  - `pnpm typecheck`: Ran `tsc --noEmit`, passed with 0 errors (exit code 0).
  - `pnpm test`: Ran Vitest suite (24 tests across 5 test files), all passed (exit code 0).
  - `pnpm build`: Ran Next.js Turbopack production build, compiled successfully (exit code 0).
- **Open issues:** None.


## 2026-11-17 - Post-Audit Substantive Improvements (Phases 1–4)

- **What was built:**
  - `test/wallet.test.ts` & `test/ramp.test.ts` (`067f87f`): Added 19 unit tests covering `lib/wallet.ts` (`isInstalled`, `connect` fallback, `getNetwork`, `shortenAddress`) and `lib/ramp.ts` (`makeRamp` config guard and `createRamp` wiring).
  - `lib/validation.ts`, `test/validation.test.ts`, `app/components/DepositSection.tsx`, `app/components/WithdrawSection.tsx` (`e86291c`): Added shared positive numeric amount validation, stable `useMemo` config dependencies, deposit completion banner with `transactionId` and reset button, Horizon trustline error distinction with re-check button, withdrawal reset flow, popup-blocked guidance, and `StatusTimeline` anchor `message` forwarding.
  - `app/components/WalletPanel.tsx` & `test/wallet-panel.test.tsx` (`aa784cb`): Added `Refresh network` and `Disconnect` controls, surfaced `getNetwork()` errors in `handleConnect`, and added Horizon Testnet account funding status check.
  - `app/components/AnchorSelector.tsx`, `test/anchor-selector.test.tsx`, `lib/ramp.ts`, `app/page.tsx` (`ee9154b`): Added dynamic testnet anchor and asset selector using `listAnchors({ network: "testnet" })` with automatic form state reset on anchor/asset change.
  - `app/components/PriceQuoteCalculator.tsx`, `test/price-quote-calculator.test.tsx`, `app/page.tsx` (`93a9df3`): Added SEP-38 indicative price quote calculator using `ramp.getPrice()` with debounced queries, buy/sell direction switching, and `QUOTE_UNAVAILABLE` / unsupported-SEP-38 handling.
  - `app/globals.css` & `app/page.tsx` (`70e0a26`): Added responsive layout, 44px minimum touch targets, `:focus-visible` outlines, and testnet badge styling.
  - `vitest.config.mts`, `README.md`, `docs/DECISIONS.md` (`9eb6e08`): Eliminated Vite ESM-in-CJS config warning, removed unused `create-next-app` starter SVGs, removed literal `LIVE_DEMO_URL` / `DEMO_VIDEO_URL` placeholders from `README.md`, and logged engineering decisions.
  - `test/a11y.test.tsx`, `package.json`, `pnpm-lock.yaml`, `VERSIONS.md` (`41728f5`): Added automated `axe-core@4.14.0` accessibility checks across all UI components and `Home`.
- **Commands run with results:**
  - `pnpm lint`: Passed (exit code 0).
  - `pnpm typecheck`: Passed (exit code 0).
  - `pnpm test`: 11 test files, 68 tests passed (exit code 0).
  - `pnpm build`: Next.js 16.4.5 production build passed (exit code 0).
- **Open issues:** Playwright E2E suite (optional Phase 4 item) deferred due to Windows OneDrive symlink constraints; unit, integration, and `axe-core` accessibility suites are complete and passing.

## 2026-11-29 - Stellar Wave Audit & v0.2.0 Substantive Improvements

- **What was built:**
  - `lib/horizon.ts`, `lib/validation.ts`, `test/horizon.test.ts`, `test/validation.test.ts`: Extracted shared Horizon Testnet account funding and trustline helpers (properly distinguishing HTTP 404 from 5xx/network errors), enforced Stellar 7-decimal stroop precision in `validateOptionalAmount`, and added 400 deterministic property/fuzz test cases plus Horizon failure-path fixtures.
  - `lib/sep38.ts`, `test/sep38.test.ts`, `app/components/PriceQuoteCalculator.tsx`, `app/page.tsx`, `app/components/DepositSection.tsx`, `app/components/WithdrawSection.tsx`, `test/price-quote-calculator.test.tsx`: Fixed two live Stellar Testnet SEP-38 bugs against `testanchor.stellar.org` (dynamic `/sep38/info` ISO-4217 fiat discovery instead of hardcoded `iso4217:NGN`, and `context: "sep6"` instead of unsupported `context: "sep24"`), switched quote fetching to an explicit button click to prevent unsolicited SEP-10 Freighter popups on wallet connect, and lifted `makeRamp` into `app/page.tsx` so SEP-10 JWTs are cached and shared across Quote, Deposit, and Withdraw sections.
  - `scripts/verify-testnet.mjs`, `test/testnet.integration.test.ts`, `vitest.testnet.config.mts`, `vitest.config.mts`, `package.json`: Added a standalone 2-minute live Stellar Testnet verification script (`pnpm verify:testnet`) and opt-in Vitest live integration suite (`pnpm test:testnet`) exercising ephemeral keypair generation, Friendbot funding, Horizon Testnet account/trustline lookup, SEP-38 `/info` discovery, SEP-10 authentication, SEP-38 indicative quote, and SEP-24 deposit initiation with zero committed secrets.
  - `README.md`, `docs/DEPLOY.md`, `docs/MANUAL-TEST.md`, `docs/DECISIONS.md`, `docs/seed-issues.md`: Fixed documentation inaccuracies, added Mermaid architecture & SEP data-flow diagram, documented `<5-minute` live testnet verification with expected output, added honest Known Limitations, and retired 4 already-implemented seed issues.
  - `package.json`: Bumped version to `0.2.0` for tagged release.
- **Commands run with results:**
  - `eslint`: Passed (0 errors).
  - `tsc --noEmit`: Passed (0 errors).
  - `vitest run` (offline unit + property + a11y): 13 test files, 87 tests passed.
  - `vitest run --config vitest.testnet.config.mts` (live Stellar Testnet): 1 test file, 4 tests passed (14.69s).
  - `node scripts/verify-testnet.mjs` (live Stellar Testnet): All 7 checks passed (10.9s).
  - `next build`: Passed.
- **Open issues:** Tracked on GitHub (one-click `changeTrust`, copyable code snippet panel, Nigerian Pidgin i18n toggle, Horizon recent transactions panel, interactive SEP-24 lookup by ID, Stellar Wallets Kit support, Playwright E2E suite).

## 2026-11-29 - v0.3.0: Stellar Wallets Kit Multi-Wallet Support & Playwright E2E Suite

- **What was built:**
  - `lib/wallet.ts`, `lib/ramp.ts`, `app/components/WalletPanel.tsx`, `app/page.tsx`, `test/wallet-panel.test.tsx`, `test/ramp.test.ts`: Added `@creit.tech/stellar-wallets-kit@2.8.0` alongside Freighter using lazy client-side dynamic imports (`Networks.TESTNET` + `defaultModules()`), wired `walletsKitSigner(getWalletsKitAdapter())` from `@nairaramp/core` in `makeRamp`, enforced Testnet-only checks for both providers, and added unit tests (Closes #4).
  - `playwright.config.ts`, `e2e/demo.spec.ts`, `.github/workflows/ci.yml`, `package.json`, `.gitignore`, `vitest.config.mts`: Added `@playwright/test@1.65.1` Chromium E2E suite (`pnpm test:e2e`) covering Testnet hydration, wallet provider switching, anchor/asset controls, and mobile 375px layout with >= 44px touch targets; wired Playwright Chromium execution into GitHub Actions CI (Closes #5).
  - `docs/UPSTREAM-REQUESTS.md`, `VERSIONS.md`, `README.md`, `docs/DECISIONS.md`, `docs/seed-issues.md`: Logged upstream request to `redclay-labs/nairaramp-core` for Nigerian testnet anchors (`iso4217:NGN`), pinned new versions in `VERSIONS.md`, and updated documentation and `package.json` (`0.3.0`).
- **Commands run with results:**
  - `eslint`: Passed (0 errors).
  - `tsc --noEmit`: Passed (0 errors).
  - `vitest run`: 13 test files, 90 tests passed.
  - `playwright test` (Chromium): 2 E2E tests passed (26.9s).
  - `next build`: Passed.
- **Open issues:** #1, #2, #3, #6, #7 remain open for contributors; Nigerian testnet anchor registration is logged in `docs/UPSTREAM-REQUESTS.md`; Vercel deployment awaits interactive `vercel login && vercel --prod`.
