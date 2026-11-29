import crypto from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { createRamp, getAnchor, keypairSigner, type Ramp } from "@nairaramp/core";
import { fetchTestnetAccountFunding, fetchTestnetTrustline } from "../lib/horizon";
import { fetchSep38FiatAssets } from "../lib/sep38";

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function crc16xmodem(buffer: Buffer): number {
  let crc = 0x0000;
  for (const byte of buffer) {
    crc ^= byte << 8;
    for (let i = 0; i < 8; i++) {
      crc =
        (crc & 0x8000) !== 0
          ? ((crc << 1) ^ 0x1021) & 0xffff
          : (crc << 1) & 0xffff;
    }
  }
  return crc;
}

function base32Encode(buffer: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = "";
  for (const byte of buffer) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

function generateEphemeralTestnetSecret(): string {
  const rawSeed = crypto.randomBytes(32);
  const versioned = Buffer.concat([Buffer.from([18 << 3]), rawSeed]);
  const checksum = Buffer.alloc(2);
  checksum.writeUInt16LE(crc16xmodem(versioned), 0);
  return base32Encode(Buffer.concat([versioned, checksum]));
}

describe("Live Stellar Testnet integration (Horizon + sdf-testanchor)", () => {
  let publicKey: string;
  let ramp: Ramp;
  const anchor = getAnchor("sdf-testanchor");
  const srtAsset = anchor.assets.find((a) => a.code === "SRT")!;

  beforeAll(async () => {
    const secret = generateEphemeralTestnetSecret();
    const signer = keypairSigner(secret);
    publicKey = await signer.getPublicKey();

    const fb = await fetch(
      `https://friendbot.stellar.org/?addr=${encodeURIComponent(publicKey)}`
    );
    expect(fb.ok).toBe(true);

    ramp = createRamp({
      network: "testnet",
      anchorId: anchor.id,
      signer,
    });
  });

  it("verifies funded XLM balance and missing SRT trustline on live Horizon Testnet", async () => {
    const funding = await fetchTestnetAccountFunding(publicKey);
    expect(funding.status).toBe("funded");
    if (funding.status === "funded") {
      expect(Number(funding.xlmBalance)).toBeGreaterThan(0);
    }

    const trustline = await fetchTestnetTrustline(
      publicKey,
      srtAsset.code,
      srtAsset.issuer
    );
    expect(trustline).toEqual({ status: "missing" });
  });

  it("discovers live SEP-38 fiat assets from testanchor.stellar.org/sep38/info", async () => {
    const discovery = await fetchSep38FiatAssets(anchor.homeDomain);
    expect(discovery.ok).toBe(true);
    if (discovery.ok) {
      expect(discovery.assets.length).toBeGreaterThan(0);
      expect(discovery.assets.some((a) => a.code === "USD")).toBe(true);
    }
  });

  it("authenticates via SEP-10 and fetches a live SEP-38 indicative quote", async () => {
    const token = await ramp.authenticate();
    expect(token.split(".")).toHaveLength(3);

    const quote = await ramp.getPrice({
      sellAsset: "iso4217:USD",
      buyAsset: `stellar:${srtAsset.code}:${srtAsset.issuer}`,
      sellAmount: "10",
      context: "sep6",
    });

    expect(Number(quote.buyAmount)).toBeGreaterThan(0);
    expect(Number(quote.price)).toBeGreaterThan(0);
    expect(quote.sellAmount).toBe("10");
  });

  it("initiates a live SEP-24 deposit and reads back transaction status", async () => {
    const deposit = await ramp.deposit({
      assetCode: srtAsset.code,
      amount: "5",
    });

    expect(deposit.id).toBeTruthy();
    expect(deposit.url).toMatch(/^https:\/\//);

    const tx = await ramp.getTransaction(deposit.id);
    expect(tx.id).toBe(deposit.id);
    expect(tx.status).toBe("incomplete");
  });
});
