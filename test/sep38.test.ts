import { describe, expect, it, vi } from "vitest";
import { fetchSep38FiatAssets, parseSep38FiatAssets } from "../lib/sep38";

describe("lib/sep38", () => {
  describe("parseSep38FiatAssets", () => {
    it("extracts USD and CAD from a real sdf-testanchor /sep38/info fixture", () => {
      const fixture = {
        assets: [
          {
            asset:
              "stellar:SRT:GCDNJUBQSX7AJWLJACMJ7I4BC3Z47BQUTMHEICZLE6MU4KQBRYG5JY6B",
          },
          {
            asset:
              "stellar:USDC:GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5",
          },
          { asset: "stellar:native" },
          { asset: "iso4217:USD", country_codes: ["US"] },
          { asset: "iso4217:CAD", country_codes: ["CA"] },
        ],
      };

      expect(parseSep38FiatAssets(fixture)).toEqual([
        { id: "iso4217:USD", code: "USD" },
        { id: "iso4217:CAD", code: "CAD" },
      ]);
    });

    it("prioritizes NGN first when supported and deduplicates entries", () => {
      const payload = {
        assets: [
          { asset: "iso4217:USD" },
          { asset: "iso4217:NGN" },
          { asset: "iso4217:USD" },
          { asset: "iso4217:invalid" },
          { asset: "stellar:native" },
        ],
      };

      expect(parseSep38FiatAssets(payload)).toEqual([
        { id: "iso4217:NGN", code: "NGN" },
        { id: "iso4217:USD", code: "USD" },
      ]);
    });

    it("returns empty array for malformed payloads", () => {
      expect(parseSep38FiatAssets(null)).toEqual([]);
      expect(parseSep38FiatAssets({})).toEqual([]);
      expect(parseSep38FiatAssets({ assets: "bad" })).toEqual([]);
    });
  });

  describe("fetchSep38FiatAssets", () => {
    it("fetches and parses supported fiat assets from /sep38/info", async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          assets: [{ asset: "iso4217:USD" }, { asset: "iso4217:CAD" }],
        }),
      });

      const res = await fetchSep38FiatAssets(
        "testanchor.stellar.org",
        mockFetch as unknown as typeof fetch
      );

      expect(mockFetch).toHaveBeenCalledWith(
        "https://testanchor.stellar.org/sep38/info",
        { headers: { Accept: "application/json" } }
      );
      expect(res).toEqual({
        ok: true,
        assets: [
          { id: "iso4217:USD", code: "USD" },
          { id: "iso4217:CAD", code: "CAD" },
        ],
      });
    });

    it("returns typed failure on HTTP error, empty fiat list, or network failure", async () => {
      const mock404 = vi.fn().mockResolvedValue({ ok: false, status: 404 });
      const res404 = await fetchSep38FiatAssets(
        "testanchor.stellar.org",
        mock404 as unknown as typeof fetch
      );
      expect(res404.ok).toBe(false);

      const mockNoFiat = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ assets: [{ asset: "stellar:native" }] }),
      });
      const resNoFiat = await fetchSep38FiatAssets(
        "testanchor.stellar.org",
        mockNoFiat as unknown as typeof fetch
      );
      expect(resNoFiat.ok).toBe(false);

      const mockOffline = vi.fn().mockRejectedValue(new Error("DNS failed"));
      const resOffline = await fetchSep38FiatAssets(
        "testanchor.stellar.org",
        mockOffline as unknown as typeof fetch
      );
      expect(resOffline).toEqual({ ok: false, error: "DNS failed" });
    });
  });
});
