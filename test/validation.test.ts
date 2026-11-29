import { describe, expect, it } from "vitest";
import {
  MAX_STELLAR_DECIMALS,
  validateOptionalAmount,
} from "../lib/validation";

/**
 * Simple deterministic PRNG (Mulberry32) for repeatable property/fuzz tests
 * with zero external dependencies.
 */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe("validateOptionalAmount", () => {
  it("returns undefined for empty or whitespace strings", () => {
    expect(validateOptionalAmount("")).toEqual({ ok: true, value: undefined });
    expect(validateOptionalAmount("   \t\n  ")).toEqual({
      ok: true,
      value: undefined,
    });
  });

  it("accepts valid positive integers and decimals up to 7 decimal places", () => {
    expect(validateOptionalAmount("50")).toEqual({ ok: true, value: "50" });
    expect(validateOptionalAmount(" 10.25 ")).toEqual({
      ok: true,
      value: "10.25",
    });
    expect(validateOptionalAmount("0.0000001")).toEqual({
      ok: true,
      value: "0.0000001",
    });
  });

  it("rejects amounts exceeding Stellar 7-decimal stroop precision", () => {
    const res = validateOptionalAmount("1.12345678");
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toContain(`${MAX_STELLAR_DECIMALS} decimal places`);
    }
    expect(validateOptionalAmount("0.00000001").ok).toBe(false);
  });

  it("rejects non-numeric, negative, scientific notation, commas, or zero values", () => {
    const invalidInputs = [
      "abc",
      "-5",
      "+5",
      "1e5",
      "1E-3",
      "1,000",
      "50.",
      ".5",
      "1.2.3",
      "Infinity",
      "NaN",
      "0x10",
      "50 NGN",
      "١٠٠", // Arabic-Indic digits
    ];
    for (const input of invalidInputs) {
      expect(validateOptionalAmount(input).ok, `expected "${input}" to fail`).toBe(
        false
      );
    }

    expect(validateOptionalAmount("0")).toEqual({
      ok: false,
      error: "Amount must be greater than zero.",
    });
    expect(validateOptionalAmount("0.0000000")).toEqual({
      ok: false,
      error: "Amount must be greater than zero.",
    });
  });

  it("property: accepts 200 generated positive decimals within 7-decimal precision", () => {
    const rand = mulberry32(20261129);
    for (let i = 0; i < 200; i++) {
      const whole = Math.floor(rand() * 1_000_000);
      const fracDigits = Math.floor(rand() * (MAX_STELLAR_DECIMALS + 1));
      let str = String(whole);
      if (fracDigits > 0) {
        let frac = "";
        for (let d = 0; d < fracDigits; d++) {
          frac += String(Math.floor(rand() * 10));
        }
        str = `${whole}.${frac}`;
      }
      if (Number(str) === 0) {
        str = "0.0000001";
      }
      const padded = ` ${str} `;
      const res = validateOptionalAmount(padded);
      expect(res).toEqual({ ok: true, value: str });
    }
  });

  it("fuzz: never throws on 200 random arbitrary strings and enforces invariants", () => {
    const rand = mulberry32(987654321);
    const alphabet =
      "0123456789.-+eE ,_$₦abcXYZ\t\n\r\u0000\u00a0";

    for (let i = 0; i < 200; i++) {
      const len = Math.floor(rand() * 20);
      let s = "";
      for (let j = 0; j < len; j++) {
        s += alphabet[Math.floor(rand() * alphabet.length)];
      }
      const res = validateOptionalAmount(s);
      if (res.ok && res.value !== undefined) {
        expect(res.value).toBe(s.trim());
        expect(Number(res.value)).toBeGreaterThan(0);
        const parts = res.value.split(".");
        expect(parts.length).toBeLessThanOrEqual(2);
        if (parts[1]) {
          expect(parts[1].length).toBeLessThanOrEqual(MAX_STELLAR_DECIMALS);
        }
      }
    }
  });
});
