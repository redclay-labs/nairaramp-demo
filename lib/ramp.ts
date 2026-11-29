import {
  createRamp,
  freighterSigner,
  walletsKitSigner,
  type Ramp,
} from "@nairaramp/core";
import { getConfig } from "./config";
import { getWalletsKitAdapter, type WalletProvider } from "./wallet";

export type { Ramp };

/**
 * Creates a Ramp instance configured for Stellar Testnet using the active
 * wallet signer (Freighter or Stellar Wallets Kit).
 * Enforces testnet-only policy and throws if application configuration is invalid.
 */
export function makeRamp(
  address?: string,
  anchorIdOverride?: string,
  walletProvider: WalletProvider = "freighter"
): Ramp {
  const config = getConfig();

  if (!config.ok) {
    throw new Error(`Cannot create ramp: configuration error (${config.error})`);
  }

  // address is accepted to bind to the connected wallet session
  void address;

  const anchorId = anchorIdOverride?.trim() || config.anchorId;
  const signer =
    walletProvider === "wallets-kit"
      ? walletsKitSigner(getWalletsKitAdapter())
      : freighterSigner();

  return createRamp({
    network: "testnet",
    anchorId,
    signer,
  });
}
