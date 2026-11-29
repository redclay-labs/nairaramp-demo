import { describe, expect, it, vi } from "vitest";
import {
  HORIZON_TESTNET_URL,
  fetchTestnetAccountFunding,
  fetchTestnetTrustline,
  findAssetTrustline,
  parseNativeBalance,
} from "../lib/horizon";

describe("lib/horizon", () => {
  const address = "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5";
  const srtIssuer = "GCDNJUBQSX7AJWLJACMJ7I4BC3Z47BQUTMHEICZLE6MU4KQBRYG5JY6B";

  describe("parseNativeBalance", () => {
    it("extracts native XLM balance when present", () => {
      expect(
        parseNativeBalance({
          balances: [
            { asset_type: "credit_alphanum4", asset_code: "SRT", balance: "5.0000000" },
            { asset_type: "native", balance: "9999.9999800" },
          ],
        })
      ).toBe("9999.9999800");
    });

    it("returns null when balances are missing or malformed", () => {
      expect(parseNativeBalance({})).toBeNull();
      expect(parseNativeBalance({ balances: [] })).toBeNull();
      expect(
        parseNativeBalance({
          balances: [{ asset_type: "native" }],
        })
      ).toBeNull();
    });
  });

  describe("findAssetTrustline", () => {
    it("matches both asset_code and asset_issuer strictly", () => {
      const payload = {
        balances: [
          {
            asset_type: "credit_alphanum4",
            asset_code: "SRT",
            asset_issuer: "GOTHERISSUER",
            balance: "1.0",
          },
          {
            asset_type: "credit_alphanum4",
            asset_code: "SRT",
            asset_issuer: srtIssuer,
            balance: "42.0000000",
          },
        ],
      };

      const match = findAssetTrustline(payload, "SRT", srtIssuer);
      expect(match?.balance).toBe("42.0000000");
      expect(findAssetTrustline(payload, "USDC", srtIssuer)).toBeUndefined();
    });
  });

  describe("fetchTestnetAccountFunding", () => {
    it("returns funded with XLM balance on HTTP 200", async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          balances: [{ asset_type: "native", balance: "10000.0000000" }],
        }),
      });

      const res = await fetchTestnetAccountFunding(
        address,
        mockFetch as unknown as typeof fetch
      );
      expect(mockFetch).toHaveBeenCalledWith(
        `${HORIZON_TESTNET_URL}/accounts/${address}`
      );
      expect(res).toEqual({ status: "funded", xlmBalance: "10000.0000000" });
    });

    it("returns unfunded on HTTP 404", async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
      });

      const res = await fetchTestnetAccountFunding(
        address,
        mockFetch as unknown as typeof fetch
      );
      expect(res).toEqual({ status: "unfunded" });
    });

    it("returns error on HTTP 503 instead of misclassifying as unfunded", async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 503,
      });

      const res = await fetchTestnetAccountFunding(
        address,
        mockFetch as unknown as typeof fetch
      );
      expect(res.status).toBe("error");
      if (res.status === "error") {
        expect(res.message).toContain("503");
      }
    });

    it("returns error on network failure or invalid JSON", async () => {
      const mockFetch = vi.fn().mockRejectedValue(new Error("ECONNREFUSED"));
      const res = await fetchTestnetAccountFunding(
        address,
        mockFetch as unknown as typeof fetch
      );
      expect(res).toEqual({ status: "error", message: "ECONNREFUSED" });

      const badJsonFetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => null,
      });
      const badRes = await fetchTestnetAccountFunding(
        address,
        badJsonFetch as unknown as typeof fetch
      );
      expect(badRes.status).toBe("error");
    });
  });

  describe("fetchTestnetTrustline", () => {
    it("returns present with balance when trustline exists", async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          balances: [
            {
              asset_type: "credit_alphanum4",
              asset_code: "SRT",
              asset_issuer: srtIssuer,
              balance: "15.5000000",
            },
          ],
        }),
      });

      const res = await fetchTestnetTrustline(
        address,
        "SRT",
        srtIssuer,
        mockFetch as unknown as typeof fetch
      );
      expect(res).toEqual({ status: "present", balance: "15.5000000" });
    });

    it("returns missing on HTTP 404 or when asset is absent", async () => {
      const mock404 = vi.fn().mockResolvedValue({ ok: false, status: 404 });
      expect(
        await fetchTestnetTrustline(
          address,
          "SRT",
          srtIssuer,
          mock404 as unknown as typeof fetch
        )
      ).toEqual({ status: "missing" });

      const mockNoLine = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          balances: [{ asset_type: "native", balance: "100.0" }],
        }),
      });
      expect(
        await fetchTestnetTrustline(
          address,
          "SRT",
          srtIssuer,
          mockNoLine as unknown as typeof fetch
        )
      ).toEqual({ status: "missing" });
    });

    it("returns error on HTTP 429/500 or network exception", async () => {
      const mock500 = vi.fn().mockResolvedValue({ ok: false, status: 500 });
      const res500 = await fetchTestnetTrustline(
        address,
        "SRT",
        srtIssuer,
        mock500 as unknown as typeof fetch
      );
      expect(res500.status).toBe("error");

      const mockOffline = vi.fn().mockRejectedValue(new Error("timeout"));
      const resOffline = await fetchTestnetTrustline(
        address,
        "SRT",
        srtIssuer,
        mockOffline as unknown as typeof fetch
      );
      expect(resOffline).toEqual({ status: "error", message: "timeout" });
    });
  });
});
