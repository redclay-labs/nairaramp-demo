"use client";

import { useEffect, useMemo, useState } from "react";
import { getAnchor, isNairaRampError, NairaRampError } from "@nairaramp/core";
import type { Quote } from "@nairaramp/core";
import { getConfig } from "../../lib/config";
import { makeRamp } from "../../lib/ramp";
import {
  DEFAULT_FALLBACK_FIAT_ASSETS,
  fetchSep38FiatAssets,
  type Sep38FiatAsset,
} from "../../lib/sep38";
import { validateOptionalAmount } from "../../lib/validation";

export interface PriceQuoteCalculatorProps {
  address: string | null;
  isTestnet?: boolean;
  anchorId?: string;
  assetCode?: string;
  ramp?: ReturnType<typeof makeRamp> | null;
}

type QuoteDirection = "buy_crypto" | "sell_crypto";

export function PriceQuoteCalculator({
  address,
  isTestnet = true,
  anchorId: anchorIdProp,
  assetCode: assetCodeProp,
  ramp: rampProp,
}: PriceQuoteCalculatorProps) {
  const [direction, setDirection] = useState<QuoteDirection>("buy_crypto");
  const [sellAmount, setSellAmount] = useState<string>("10");
  const [fiatAssets, setFiatAssets] = useState<readonly Sep38FiatAsset[]>(
    DEFAULT_FALLBACK_FIAT_ASSETS
  );
  const [selectedFiatId, setSelectedFiatId] = useState<string>(
    DEFAULT_FALLBACK_FIAT_ASSETS[0].id
  );
  const [discoveryNotice, setDiscoveryNotice] = useState<string | null>(null);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const config = getConfig();
  const anchorId = anchorIdProp ?? (config.ok ? config.anchorId : null);

  const anchor = useMemo(() => {
    if (!anchorId) return null;
    try {
      return getAnchor(anchorId);
    } catch {
      return null;
    }
  }, [anchorId]);

  const asset = useMemo(() => {
    if (!anchor?.assets?.length) return null;
    if (assetCodeProp) {
      return (
        anchor.assets.find((a) => a.code === assetCodeProp) ?? anchor.assets[0]
      );
    }
    return anchor.assets[0];
  }, [anchor, assetCodeProp]);

  const ramp = useMemo(() => {
    if (rampProp) return rampProp;
    if (!address || !isTestnet || !anchorId) return null;
    try {
      return makeRamp(address, anchorId);
    } catch {
      return null;
    }
  }, [rampProp, address, isTestnet, anchorId]);

  const supportsSep38 = Boolean(anchor?.seps?.includes("sep38"));

  // Discover supported ISO-4217 fiat currencies from the anchor's public
  // /sep38/info endpoint (no SEP-10 authentication required).
  useEffect(() => {
    if (!anchor || !supportsSep38) {
      return;
    }

    let cancelled = false;
    const homeDomain = anchor.homeDomain;

    async function discoverFiatAssets() {
      const result = await fetchSep38FiatAssets(homeDomain);
      if (cancelled) return;

      if (result.ok) {
        setFiatAssets(result.assets);
        setSelectedFiatId((current) =>
          result.assets.some((a) => a.id === current)
            ? current
            : result.assets[0].id
        );
        setDiscoveryNotice(null);
      } else {
        setFiatAssets(DEFAULT_FALLBACK_FIAT_ASSETS);
        setSelectedFiatId(DEFAULT_FALLBACK_FIAT_ASSETS[0].id);
        setDiscoveryNotice(
          `Could not auto-discover SEP-38 fiat currencies from ${homeDomain}; showing default options.`
        );
      }
    }

    void discoverFiatAssets();

    return () => {
      cancelled = true;
    };
  }, [anchor, supportsSep38]);

  if (!address || !isTestnet || !config.ok || !anchor || !asset || !ramp) {
    return null;
  }

  const activeFiat =
    fiatAssets.find((a) => a.id === selectedFiatId) ?? fiatAssets[0];

  const amountValidation = validateOptionalAmount(sellAmount);
  const inlineValidationError =
    sellAmount.trim() === ""
      ? "Enter an amount to get an indicative quote."
      : !amountValidation.ok
        ? amountValidation.error
        : null;

  const handleFetchQuote = async () => {
    if (!amountValidation.ok || !amountValidation.value) {
      return;
    }

    const stellarAsset = `stellar:${asset.code}:${asset.issuer}`;
    const sellAsset =
      direction === "buy_crypto" ? activeFiat.id : stellarAsset;
    const buyAsset =
      direction === "buy_crypto" ? stellarAsset : activeFiat.id;

    setLoading(true);
    setError(null);
    try {
      const result = await ramp.getPrice({
        sellAsset,
        buyAsset,
        sellAmount: amountValidation.value,
        context: "sep6",
      });
      setQuote(result);
    } catch (err) {
      setQuote(null);
      if (isNairaRampError(err) || err instanceof NairaRampError) {
        setError(`[${err.code}] ${err.message}`);
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to fetch indicative quote."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      aria-label="Indicative Price Quote"
      style={{
        padding: "1rem",
        border: "1px solid #ccc",
        borderRadius: "8px",
        marginTop: "1rem",
        marginBottom: "1rem",
      }}
    >
      <h2 style={{ margin: "0 0 0.5rem 0", fontSize: "1.25rem" }}>
        Indicative Price Quote (SEP-38)
      </h2>

      {!supportsSep38 ? (
        <p style={{ margin: 0, fontSize: "0.875rem", color: "#555" }}>
          SEP-38 indicative quotes are not advertised by {anchor.name}.
        </p>
      ) : (
        <div>
          {discoveryNotice && (
            <p
              style={{
                margin: "0 0 0.5rem 0",
                fontSize: "0.85rem",
                color: "#666",
              }}
            >
              {discoveryNotice}
            </p>
          )}

          <div
            style={{
              display: "flex",
              gap: "1rem",
              flexWrap: "wrap",
              alignItems: "flex-end",
              marginBottom: "0.75rem",
            }}
          >
            <div>
              <label
                htmlFor="quote-fiat"
                style={{ display: "block", marginBottom: "0.25rem" }}
              >
                Fiat Currency:
              </label>
              <select
                id="quote-fiat"
                value={activeFiat.id}
                onChange={(e) => {
                  setQuote(null);
                  setError(null);
                  setSelectedFiatId(e.target.value);
                }}
                style={{
                  padding: "0.5rem",
                  borderRadius: "4px",
                  border: "1px solid #ccc",
                }}
              >
                {fiatAssets.map((fiat) => (
                  <option key={fiat.id} value={fiat.id}>
                    {fiat.code}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="quote-direction"
                style={{ display: "block", marginBottom: "0.25rem" }}
              >
                Direction:
              </label>
              <select
                id="quote-direction"
                value={direction}
                onChange={(e) => {
                  setQuote(null);
                  setError(null);
                  setDirection(e.target.value as QuoteDirection);
                }}
                style={{
                  padding: "0.5rem",
                  borderRadius: "4px",
                  border: "1px solid #ccc",
                }}
              >
                <option value="buy_crypto">
                  Buy {asset.code} with {activeFiat.code}
                </option>
                <option value="sell_crypto">
                  Sell {asset.code} for {activeFiat.code}
                </option>
              </select>
            </div>

            <div>
              <label
                htmlFor="quote-amount"
                style={{ display: "block", marginBottom: "0.25rem" }}
              >
                Sell Amount (
                {direction === "buy_crypto" ? activeFiat.code : asset.code}):
              </label>
              <input
                id="quote-amount"
                type="text"
                inputMode="decimal"
                value={sellAmount}
                onChange={(e) => {
                  setQuote(null);
                  setError(null);
                  setSellAmount(e.target.value);
                }}
                placeholder="e.g. 10"
                style={{
                  padding: "0.5rem",
                  borderRadius: "4px",
                  border: "1px solid #ccc",
                  width: "160px",
                }}
              />
            </div>

            <div>
              <button
                type="button"
                onClick={handleFetchQuote}
                disabled={loading || Boolean(inlineValidationError)}
                style={{
                  padding: "0.5rem 1rem",
                  fontSize: "1rem",
                  cursor:
                    loading || inlineValidationError
                      ? "not-allowed"
                      : "pointer",
                }}
              >
                {loading ? "Fetching quote..." : "Get indicative quote"}
              </button>
            </div>
          </div>

          {inlineValidationError && (
            <p
              role="alert"
              style={{
                margin: "0.25rem 0",
                color: "#c62828",
                fontSize: "0.875rem",
              }}
            >
              {inlineValidationError}
            </p>
          )}

          {error && (
            <div
              role="alert"
              style={{
                padding: "0.5rem",
                backgroundColor: "#ffebee",
                color: "#c62828",
                borderRadius: "4px",
                marginTop: "0.5rem",
              }}
            >
              {error}
            </div>
          )}

          {quote && !loading && !error && (
            <div
              data-testid="quote-summary"
              style={{
                padding: "0.75rem",
                backgroundColor: "#f5f5f5",
                borderRadius: "4px",
                fontSize: "0.9rem",
              }}
            >
              <p style={{ margin: "0 0 0.25rem 0" }}>
                <strong>Estimated Receive:</strong> {quote.buyAmount}{" "}
                {direction === "buy_crypto" ? asset.code : activeFiat.code}
              </p>
              <p style={{ margin: "0 0 0.25rem 0" }}>
                <strong>Indicative Rate:</strong> {quote.price}
              </p>
              <p style={{ margin: 0 }}>
                <strong>Estimated Fee:</strong> {quote.totalFee} (
                {quote.feeAsset})
              </p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
