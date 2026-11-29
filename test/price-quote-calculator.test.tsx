import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as core from "@nairaramp/core";
import { NairaRampError } from "@nairaramp/core";
import { PriceQuoteCalculator } from "../app/components/PriceQuoteCalculator";
import * as rampModule from "../lib/ramp";

vi.mock("../lib/ramp", () => ({
  makeRamp: vi.fn(),
}));

vi.mock("@nairaramp/core", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@nairaramp/core")>();
  return {
    ...actual,
    getAnchor: vi.fn(),
  };
});

describe("PriceQuoteCalculator component", () => {
  const testAddress = "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5";
  let mockGetPrice: ReturnType<typeof vi.fn>;

  const sep38Anchor: core.AnchorEntry = {
    id: "sdf-testanchor",
    name: "SDF Test Anchor",
    homeDomain: "testanchor.stellar.org",
    network: "testnet",
    assets: [
      {
        code: "SRT",
        issuer: "GCDNJUBQSX7AJWLJACMJ7I4BC3Z47BQUTMHEICZLE6MU4KQBRYG5JY6B",
      },
    ],
    seps: ["sep10", "sep24", "sep38"],
    countries: [],
    verifiedAt: "2026-11-01",
  };

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_STELLAR_NETWORK = "testnet";
    process.env.NEXT_PUBLIC_NAIRARAMP_ANCHOR_ID = "sdf-testanchor";

    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        assets: [
          {
            asset:
              "stellar:SRT:GCDNJUBQSX7AJWLJACMJ7I4BC3Z47BQUTMHEICZLE6MU4KQBRYG5JY6B",
          },
          { asset: "iso4217:USD" },
          { asset: "iso4217:CAD" },
        ],
      }),
    } as unknown as Response);

    mockGetPrice = vi.fn().mockResolvedValue({
      sellAsset: "iso4217:USD",
      buyAsset:
        "stellar:SRT:GCDNJUBQSX7AJWLJACMJ7I4BC3Z47BQUTMHEICZLE6MU4KQBRYG5JY6B",
      sellAmount: "10",
      buyAmount: "9.85",
      price: "1.015",
      totalFee: "0.15",
      feeAsset: "iso4217:USD",
    });

    vi.mocked(core.getAnchor).mockReturnValue(sep38Anchor);
    vi.mocked(rampModule.makeRamp).mockReturnValue({
      getPrice: mockGetPrice,
    } as unknown as ReturnType<typeof rampModule.makeRamp>);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders nothing when disconnected or not on testnet", () => {
    const { container: c1 } = render(
      <PriceQuoteCalculator address={null} isTestnet={true} />
    );
    expect(c1.firstChild).toBeNull();

    const { container: c2 } = render(
      <PriceQuoteCalculator address={testAddress} isTestnet={false} />
    );
    expect(c2.firstChild).toBeNull();
  });

  it("shows notice when anchor does not support SEP-38", () => {
    vi.mocked(core.getAnchor).mockReturnValue({
      ...sep38Anchor,
      seps: ["sep10", "sep24"],
    });

    render(<PriceQuoteCalculator address={testAddress} isTestnet={true} />);

    expect(
      screen.getByText(/SEP-38 indicative quotes are not advertised by SDF Test Anchor/i)
    ).toBeDefined();
    expect(mockGetPrice).not.toHaveBeenCalled();
  });

  it("discovers /sep38/info currencies without calling getPrice until user clicks button", async () => {
    render(<PriceQuoteCalculator address={testAddress} isTestnet={true} />);

    const fiatSelect = (await screen.findByLabelText(
      /Fiat Currency:/i
    )) as HTMLSelectElement;

    await waitFor(() => {
      expect(fiatSelect.options).toHaveLength(2);
      expect(fiatSelect.value).toBe("iso4217:USD");
    });

    // Must not trigger SEP-10 / getPrice automatically on mount
    expect(mockGetPrice).not.toHaveBeenCalled();

    const fetchBtn = screen.getByRole("button", {
      name: /Get indicative quote/i,
    });
    fireEvent.click(fetchBtn);

    await waitFor(() => {
      expect(mockGetPrice).toHaveBeenCalledWith({
        sellAsset: "iso4217:USD",
        buyAsset:
          "stellar:SRT:GCDNJUBQSX7AJWLJACMJ7I4BC3Z47BQUTMHEICZLE6MU4KQBRYG5JY6B",
        sellAmount: "10",
        context: "sep6",
      });
    });

    const summary = await screen.findByTestId("quote-summary");
    expect(summary.textContent).toContain("9.85 SRT");
    expect(summary.textContent).toContain("1.015");
    expect(summary.textContent).toContain("0.15 (iso4217:USD)");
  });

  it("handles QUOTE_UNAVAILABLE errors gracefully", async () => {
    mockGetPrice.mockRejectedValueOnce(
      new NairaRampError("QUOTE_UNAVAILABLE", "Pair not supported on testnet")
    );

    render(<PriceQuoteCalculator address={testAddress} isTestnet={true} />);

    const fetchBtn = await screen.findByRole("button", {
      name: /Get indicative quote/i,
    });
    fireEvent.click(fetchBtn);

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("[QUOTE_UNAVAILABLE]");
    expect(alert.textContent).toContain("Pair not supported on testnet");
  });

  it("switches fiat currency and quote direction between buy and sell", async () => {
    render(<PriceQuoteCalculator address={testAddress} isTestnet={true} />);

    const fiatSelect = (await screen.findByLabelText(
      /Fiat Currency:/i
    )) as HTMLSelectElement;
    await waitFor(() => {
      expect(fiatSelect.options).toHaveLength(2);
    });

    fireEvent.change(fiatSelect, { target: { value: "iso4217:CAD" } });

    const directionSelect = screen.getByLabelText(/Direction:/i);
    fireEvent.change(directionSelect, { target: { value: "sell_crypto" } });

    const fetchBtn = screen.getByRole("button", {
      name: /Get indicative quote/i,
    });
    fireEvent.click(fetchBtn);

    await waitFor(() => {
      expect(mockGetPrice).toHaveBeenCalledWith({
        sellAsset:
          "stellar:SRT:GCDNJUBQSX7AJWLJACMJ7I4BC3Z47BQUTMHEICZLE6MU4KQBRYG5JY6B",
        buyAsset: "iso4217:CAD",
        sellAmount: "10",
        context: "sep6",
      });
    });
  });

  it("uses shared ramp prop when provided instead of creating a duplicate Ramp", async () => {
    const sharedGetPrice = vi.fn().mockResolvedValue({
      sellAsset: "iso4217:USD",
      buyAsset:
        "stellar:SRT:GCDNJUBQSX7AJWLJACMJ7I4BC3Z47BQUTMHEICZLE6MU4KQBRYG5JY6B",
      sellAmount: "10",
      buyAmount: "9.90",
      price: "1.01",
      totalFee: "0.10",
      feeAsset: "iso4217:USD",
    });
    const sharedRamp = {
      getPrice: sharedGetPrice,
    } as unknown as ReturnType<typeof rampModule.makeRamp>;

    render(
      <PriceQuoteCalculator
        address={testAddress}
        isTestnet={true}
        ramp={sharedRamp}
      />
    );

    const fetchBtn = await screen.findByRole("button", {
      name: /Get indicative quote/i,
    });
    fireEvent.click(fetchBtn);

    await waitFor(() => {
      expect(sharedGetPrice).toHaveBeenCalledTimes(1);
    });
    expect(rampModule.makeRamp).not.toHaveBeenCalled();
  });
});
