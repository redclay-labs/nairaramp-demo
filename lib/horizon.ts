export const HORIZON_TESTNET_URL = "https://horizon-testnet.stellar.org";

export interface HorizonBalance {
  asset_type?: string;
  asset_code?: string;
  asset_issuer?: string;
  balance?: string;
}

export interface HorizonAccountResponse {
  balances?: HorizonBalance[];
}

export type AccountFundingResult =
  | { status: "funded"; xlmBalance: string | null }
  | { status: "unfunded" }
  | { status: "error"; message: string };

export type TrustlineCheckResult =
  | { status: "present"; balance: string | null }
  | { status: "missing" }
  | { status: "error"; message: string };

/**
 * Extracts the native XLM balance string from a Horizon account payload.
 */
export function parseNativeBalance(
  accountData: HorizonAccountResponse
): string | null {
  const balances = Array.isArray(accountData?.balances)
    ? accountData.balances
    : [];
  const native = balances.find((b) => b.asset_type === "native");
  return typeof native?.balance === "string" ? native.balance : null;
}

/**
 * Checks whether a Horizon account payload contains a trustline for the
 * given asset code and issuer.
 */
export function findAssetTrustline(
  accountData: HorizonAccountResponse,
  assetCode: string,
  assetIssuer: string
): HorizonBalance | undefined {
  const balances = Array.isArray(accountData?.balances)
    ? accountData.balances
    : [];
  return balances.find(
    (b) => b.asset_code === assetCode && b.asset_issuer === assetIssuer
  );
}

/**
 * Fetches a Stellar Testnet account's XLM funding status from Horizon.
 * Treats HTTP 404 as unfunded; non-404 HTTP errors or network failures return "error".
 */
export async function fetchTestnetAccountFunding(
  address: string,
  fetchImpl: typeof fetch = fetch
): Promise<AccountFundingResult> {
  try {
    const response = await fetchImpl(
      `${HORIZON_TESTNET_URL}/accounts/${encodeURIComponent(address)}`
    );

    if (response.status === 404) {
      return { status: "unfunded" };
    }

    if (!response.ok) {
      return {
        status: "error",
        message: `Horizon Testnet returned HTTP ${response.status}.`,
      };
    }

    const data = (await response.json()) as HorizonAccountResponse;
    if (!data || typeof data !== "object") {
      return {
        status: "error",
        message: "Horizon Testnet returned an invalid account payload.",
      };
    }

    return {
      status: "funded",
      xlmBalance: parseNativeBalance(data),
    };
  } catch (err) {
    return {
      status: "error",
      message:
        err instanceof Error
          ? err.message
          : "Could not reach Horizon Testnet.",
    };
  }
}

/**
 * Checks whether a Stellar Testnet account has a trustline for a specific
 * issued asset on Horizon Testnet.
 * Treats HTTP 404 (unfunded account) as "missing"; 5xx or network errors return "error".
 */
export async function fetchTestnetTrustline(
  address: string,
  assetCode: string,
  assetIssuer: string,
  fetchImpl: typeof fetch = fetch
): Promise<TrustlineCheckResult> {
  try {
    const response = await fetchImpl(
      `${HORIZON_TESTNET_URL}/accounts/${encodeURIComponent(address)}`
    );

    if (response.status === 404) {
      return { status: "missing" };
    }

    if (!response.ok) {
      return {
        status: "error",
        message: `Horizon Testnet returned HTTP ${response.status}.`,
      };
    }

    const data = (await response.json()) as HorizonAccountResponse;
    if (!data || typeof data !== "object") {
      return {
        status: "error",
        message: "Horizon Testnet returned an invalid account payload.",
      };
    }

    const line = findAssetTrustline(data, assetCode, assetIssuer);
    if (!line) {
      return { status: "missing" };
    }

    return {
      status: "present",
      balance: typeof line.balance === "string" ? line.balance : null,
    };
  } catch (err) {
    return {
      status: "error",
      message:
        err instanceof Error
          ? err.message
          : "Could not verify trustline on Horizon Testnet.",
    };
  }
}
