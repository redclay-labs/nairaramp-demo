import {
  getAddress as freighterGetAddress,
  getNetwork as freighterGetNetwork,
  isConnected as freighterIsConnected,
  requestAccess as freighterRequestAccess,
} from "@stellar/freighter-api";

export type WalletProvider = "freighter" | "wallets-kit";

export type WalletResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export type WalletNetworkInfo = {
  network: string;
  isTestnet: boolean;
};

export interface WalletsKitAdapter {
  getAddress(): Promise<{ address: string }>;
  signTransaction(
    xdr: string,
    opts?: { networkPassphrase?: string; address?: string }
  ): Promise<{ signedTxXdr: string }>;
}

/**
 * Verifies whether a network name or Stellar passphrase corresponds to Testnet.
 */
export function isTestnetNetwork(
  network?: string,
  networkPassphrase?: string
): boolean {
  const netName = (network ?? "").trim().toUpperCase();
  const passphrase = networkPassphrase ?? "";
  return (
    netName === "TESTNET" ||
    netName === "TEST NET" ||
    passphrase.includes("Test SDF Network")
  );
}

/**
 * Checks whether the Freighter browser extension is installed.
 * Uses freighterIsConnected() under the hood, returning a typed result.
 */
export async function isInstalled(): Promise<WalletResult<boolean>> {
  try {
    const res = await freighterIsConnected();
    if (res.error) {
      return { ok: false, error: String(res.error) };
    }
    return { ok: true, data: Boolean(res.isConnected) };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Failed to check Freighter extension installation.",
    };
  }
}

/**
 * Connects to Freighter by requesting access and obtaining the user's public address.
 * Never throws raw errors to the UI.
 */
export async function connect(): Promise<WalletResult<{ address: string }>> {
  try {
    const accessRes = await freighterRequestAccess();
    if (accessRes.error) {
      return { ok: false, error: String(accessRes.error) };
    }

    if (accessRes.address && accessRes.address.trim() !== "") {
      return { ok: true, data: { address: accessRes.address.trim() } };
    }

    const addrRes = await freighterGetAddress();
    if (addrRes.error) {
      return { ok: false, error: String(addrRes.error) };
    }

    if (addrRes.address && addrRes.address.trim() !== "") {
      return { ok: true, data: { address: addrRes.address.trim() } };
    }

    return {
      ok: false,
      error: "Freighter did not return an active account address.",
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Failed to connect to Freighter wallet.",
    };
  }
}

/**
 * Retrieves the currently active network configuration from Freighter.
 * Verifies whether the active network matches Stellar Testnet.
 */
export async function getNetwork(): Promise<WalletResult<WalletNetworkInfo>> {
  try {
    const res = await freighterGetNetwork();
    if (res.error) {
      return { ok: false, error: String(res.error) };
    }

    const isTestnet = isTestnetNetwork(res.network, res.networkPassphrase);

    return {
      ok: true,
      data: {
        network: res.network ?? "",
        isTestnet,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Failed to query Freighter network.",
    };
  }
}

let walletsKitInitialized = false;

async function loadWalletsKit() {
  const [{ StellarWalletsKit, Networks }, { defaultModules }] =
    await Promise.all([
      import("@creit.tech/stellar-wallets-kit"),
      import("@creit.tech/stellar-wallets-kit/modules/utils"),
    ]);

  if (!walletsKitInitialized) {
    StellarWalletsKit.init({
      network: Networks.TESTNET,
      modules: defaultModules(),
    });
    walletsKitInitialized = true;
  }

  return StellarWalletsKit;
}

/**
 * Opens the Stellar Wallets Kit modal configured for Stellar Testnet and
 * returns the connected public address.
 */
export async function connectWalletsKit(): Promise<
  WalletResult<{ address: string }>
> {
  try {
    const kit = await loadWalletsKit();
    const res = await kit.authModal();
    if (res?.address && res.address.trim() !== "") {
      return { ok: true, data: { address: res.address.trim() } };
    }
    return {
      ok: false,
      error: "Selected wallet did not return an active account address.",
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Failed to connect via Stellar Wallets Kit.",
    };
  }
}

/**
 * Queries the active network from the selected Stellar Wallets Kit module.
 * Enforces Stellar Testnet; if a wallet module does not implement getNetwork,
 * defaults to the kit's pinned Testnet configuration.
 */
export async function getWalletsKitNetwork(): Promise<
  WalletResult<WalletNetworkInfo>
> {
  try {
    const kit = await loadWalletsKit();
    const res = await kit.getNetwork();
    const isTestnet = isTestnetNetwork(res.network, res.networkPassphrase);
    return {
      ok: true,
      data: {
        network: res.network ?? "TESTNET",
        isTestnet,
      },
    };
  } catch {
    return {
      ok: true,
      data: {
        network: "TESTNET",
        isTestnet: true,
      },
    };
  }
}

/**
 * Disconnects the active Stellar Wallets Kit session cleanly.
 */
export async function disconnectWalletsKit(): Promise<void> {
  if (!walletsKitInitialized) return;
  try {
    const kit = await loadWalletsKit();
    await kit.disconnect();
  } catch {
    // ignore disconnect errors from modules that do not require explicit teardown
  }
}

/**
 * Returns a WalletsKit-compatible adapter for `@nairaramp/core`'s `walletsKitSigner`.
 */
export function getWalletsKitAdapter(): WalletsKitAdapter {
  return {
    async getAddress() {
      const kit = await loadWalletsKit();
      return kit.getAddress();
    },
    async signTransaction(xdr, opts) {
      const kit = await loadWalletsKit();
      return kit.signTransaction(xdr, opts);
    },
  };
}

/**
 * Helper to shorten a Stellar public key for display in the UI.
 * e.g. "GBBD4XYZ...WXYZ" -> "GBBD...WXYZ"
 */
export function shortenAddress(address: string): string {
  if (!address || address.length < 10) {
    return address;
  }
  return `${address.slice(0, 4)}...${address.slice(-4)}`;
}
