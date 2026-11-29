export type AmountValidationResult =
  | { ok: true; value: string | undefined }
  | { ok: false; error: string };

/**
 * Stellar amounts have at most 7 decimal places (1 stroop = 0.0000001).
 */
export const MAX_STELLAR_DECIMALS = 7;

/**
 * Validates an optional positive numeric amount string compatible with
 * Stellar's 7-decimal-place precision (stroops).
 * Empty or whitespace-only input is valid and resolves to `undefined`.
 */
export function validateOptionalAmount(raw: string): AmountValidationResult {
  const trimmed = raw.trim();
  if (trimmed === "") {
    return { ok: true, value: undefined };
  }

  if (!/^\d+(\.\d+)?$/.test(trimmed)) {
    return {
      ok: false,
      error: "Amount must be a positive number (e.g. 50 or 10.5).",
    };
  }

  const decimalIndex = trimmed.indexOf(".");
  if (
    decimalIndex !== -1 &&
    trimmed.length - decimalIndex - 1 > MAX_STELLAR_DECIMALS
  ) {
    return {
      ok: false,
      error: `Amount supports at most ${MAX_STELLAR_DECIMALS} decimal places (Stellar stroop precision).`,
    };
  }

  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return {
      ok: false,
      error: "Amount must be greater than zero.",
    };
  }

  return { ok: true, value: trimmed };
}
