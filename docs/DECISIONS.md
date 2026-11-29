# Decisions

GitHub owner: redclay-labs

| Date | Decision | Reason |
| --- | --- | --- |
| 2026-11-09 | Wallet: Freighter only | Most common testnet wallet; keeps the demo short |
| 2026-11-09 | No CSS framework beyond what create-next-app adds | The demo shows the components, not a design system |
| 2026-11-09 | Use `next-tmp` directory with `--disable-git` and `--no-agents-md` | npm project naming disallows leading period in `.next-tmp`; flags avoid nested git and preserve root AGENTS.md |
| 2026-11-09 | Use actions/checkout@v4, pnpm/action-setup@v4, actions/setup-node@v4 | Current major GitHub Actions versions supporting Node 20 with pnpm caching |
| 2026-11-09 | Map Freighter isInstalled to isConnected | @stellar/freighter-api exports isConnected() to test extension availability; isInstalled is not exported in v6.0.1 |
| 2026-11-09 | Use usePayWithNaira in DepositSection | PayWithNaira does not expose TransactionStatus or status callbacks required for StatusTimeline; usePayWithNaira provides reactive status |
| 2026-11-09 | Synchronous window opening in WithdrawSection | Open popup before awaiting async SEP-24 withdraw call to avoid browser popup blockers |
| 2026-11-09 | Ref guard for completeWithdrawal in WithdrawSection | Use completedWithdrawalRef to ensure ramp.completeWithdrawal is called exactly once when status reaches pending_user_transfer_start |
| 2026-11-09 | Use amount 5 in quickstart sample | sdf-testanchor enforces max limit of 10 SRT on testnet; amount 5 ensures quickstart sample succeeds out-of-the-box |
| 2026-11-17 | Extract shared `validateOptionalAmount` helper in `lib/validation.ts` | Avoids duplicating amount validation across DepositSection, WithdrawSection, and PriceQuoteCalculator |
| 2026-11-17 | Key inner forms by `${address}-${anchorId}-${asset.code}` | Ensures switching wallet, anchor, or asset resets active transaction state and cleans up watchers without synchronous `setState` in `useEffect` |
| 2026-11-17 | Use `vitest.config.mts` | Eliminates Vite native configLoader ESM-in-CJS warning on every test run |
| 2026-11-29 | Extract Horizon helpers into `lib/horizon.ts` and enforce 7-decimal stroop precision in `lib/validation.ts` | Eliminates duplicated Horizon fetch code, distinguishes HTTP 404 (unfunded/missing) from 5xx/network errors, and matches Stellar's 7-decimal stroop precision |
| 2026-11-29 | Discover SEP-38 fiat currencies via public `/sep38/info`, use `context: "sep6"`, and require explicit button click in `PriceQuoteCalculator` | Live testnet testing showed `testanchor.stellar.org` advertises `USD`/`CAD` (not `NGN`) and rejects `context=sep24`; explicit click avoids unsolicited SEP-10 Freighter popups on wallet connect |
| 2026-11-29 | Lift `makeRamp` into `app/page.tsx` and pass shared `ramp` prop | Shares cached SEP-10 JWT across Quote, Deposit, and Withdraw sections instead of re-authenticating per section |
| 2026-11-29 | Separate live Stellar Testnet tests into `vitest.testnet.config.mts` (`pnpm test:testnet`) | Keeps default `pnpm test` fast and deterministic offline in CI while enabling opt-in live Horizon + SEP-10/24/38 verification |
| 2026-11-29 | Lazily dynamic-import `@creit.tech/stellar-wallets-kit@2.8.0` static API in `lib/wallet.ts` | Avoids SSR/prerender crashes from browser-only wallet kit globals while wiring `walletsKitSigner` from `@nairaramp/core` |
| 2026-11-29 | Configure Playwright Chromium E2E in `playwright.config.ts` and `.github/workflows/ci.yml` | Validates real browser hydration, wallet provider switching, anchor/asset selection, and mobile touch target ergonomics |
