export interface Sep38FiatAsset {
  id: string;
  code: string;
}

export type Sep38DiscoveryResult =
  | { ok: true; assets: Sep38FiatAsset[] }
  | { ok: false; error: string };

export const DEFAULT_FALLBACK_FIAT_ASSETS: readonly Sep38FiatAsset[] = [
  { id: "iso4217:USD", code: "USD" },
  { id: "iso4217:NGN", code: "NGN" },
];

const ISO4217_RE = /^iso4217:([A-Z]{3})$/;

/**
 * Parses a SEP-38 GET /info JSON payload and extracts supported ISO-4217 fiat
 * assets (e.g., "iso4217:USD", "iso4217:NGN"). Deduplicates entries and places
 * NGN first when supported by the anchor.
 */
export function parseSep38FiatAssets(payload: unknown): Sep38FiatAsset[] {
  if (!payload || typeof payload !== "object") {
    return [];
  }

  const rawAssets = (payload as { assets?: unknown }).assets;
  if (!Array.isArray(rawAssets)) {
    return [];
  }

  const seen = new Set<string>();
  const result: Sep38FiatAsset[] = [];

  for (const item of rawAssets) {
    if (!item || typeof item !== "object") continue;
    const assetStr = (item as { asset?: unknown }).asset;
    if (typeof assetStr !== "string") continue;

    const match = ISO4217_RE.exec(assetStr.trim());
    if (!match) continue;

    const id = `iso4217:${match[1]}`;
    if (seen.has(id)) continue;
    seen.add(id);
    result.push({ id, code: match[1] });
  }

  // Prefer NGN first when an anchor supports it (e.g. Nigerian anchors)
  const ngnIndex = result.findIndex((a) => a.code === "NGN");
  if (ngnIndex > 0) {
    const [ngn] = result.splice(ngnIndex, 1);
    result.unshift(ngn);
  }

  return result;
}

/**
 * Fetches supported SEP-38 fiat assets from an anchor's public `/sep38/info`
 * endpoint. Requires no SEP-10 authentication.
 */
export async function fetchSep38FiatAssets(
  homeDomain: string,
  fetchImpl: typeof fetch = fetch
): Promise<Sep38DiscoveryResult> {
  const domain = homeDomain.trim().replace(/^https?:\/\//, "").replace(/\/+$/, "");
  if (!domain) {
    return { ok: false, error: "Anchor homeDomain is empty." };
  }

  try {
    const response = await fetchImpl(`https://${domain}/sep38/info`, {
      headers: { Accept: "application/json" },
    });

    if (!response.ok) {
      return {
        ok: false,
        error: `SEP-38 /info returned HTTP ${response.status} from ${domain}.`,
      };
    }

    const data: unknown = await response.json();
    const assets = parseSep38FiatAssets(data);

    if (assets.length === 0) {
      return {
        ok: false,
        error: `No ISO-4217 fiat assets advertised by ${domain}/sep38/info.`,
      };
    }

    return { ok: true, assets };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : `Could not reach https://${domain}/sep38/info.`,
    };
  }
}
