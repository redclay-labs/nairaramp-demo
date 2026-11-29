#!/usr/bin/env node
/**
 * End-to-end Stellar Testnet verification script for nairaramp-demo.
 *
 * Generates an ephemeral Ed25519 Stellar keypair in memory (never written to
 * disk or printed), funds it via Friendbot, verifies its Horizon Testnet
 * balance, discovers SEP-38 fiat assets on sdf-testanchor, authenticates via
 * SEP-10, fetches a live SEP-38 indicative quote, initiates a SEP-24 deposit,
 * and reads back the transaction status.
 *
 * Usage:
 *   node scripts/verify-testnet.mjs
 *   pnpm verify:testnet
 */

import crypto from "node:crypto";
import { createRamp, getAnchor, keypairSigner } from "@nairaramp/core";

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function crc16xmodem(buffer) {
  let crc = 0x0000;
  for (const byte of buffer) {
    crc ^= byte << 8;
    for (let i = 0; i < 8; i++) {
      crc = (crc & 0x8000) !== 0 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc;
}

function base32Encode(buffer) {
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

function encodeStrKey(versionByte, payload) {
  const versioned = Buffer.concat([Buffer.from([versionByte]), payload]);
  const checksum = Buffer.alloc(2);
  checksum.writeUInt16LE(crc16xmodem(versioned), 0);
  return base32Encode(Buffer.concat([versioned, checksum]));
}

export function generateEphemeralTestnetSecret() {
  // Generate 32-byte Ed25519 seed and encode as Stellar SEP-23 secret seed (version byte 18 << 3 = 144)
  const rawSeed = crypto.randomBytes(32);
  return encodeStrKey(18 << 3, rawSeed);
}

async function main() {
  const start = Date.now();
  console.log("=== NairaRamp Demo: Live Stellar Testnet Verification ===\n");

  // 1. Ephemeral keypair (never log the secret seed)
  const secret = generateEphemeralTestnetSecret();
  const signer = keypairSigner(secret);
  const publicKey = await signer.getPublicKey();
  console.log(`1. Ephemeral testnet account: ${publicKey}`);

  // 2. Fund via Friendbot
  const friendbotRes = await fetch(
    `https://friendbot.stellar.org/?addr=${encodeURIComponent(publicKey)}`
  );
  if (!friendbotRes.ok) {
    throw new Error(`Friendbot funding failed with HTTP ${friendbotRes.status}`);
  }
  console.log("2. Friendbot funding: OK");

  // 3. Verify Horizon Testnet account balance
  const horizonRes = await fetch(
    `https://horizon-testnet.stellar.org/accounts/${encodeURIComponent(publicKey)}`
  );
  if (!horizonRes.ok) {
    throw new Error(`Horizon account lookup failed with HTTP ${horizonRes.status}`);
  }
  const accountData = await horizonRes.json();
  const native = (accountData.balances ?? []).find(
    (b) => b.asset_type === "native"
  );
  console.log(`3. Horizon Testnet balance: ${native?.balance ?? "unknown"} XLM`);

  // 4. Anchor registry + live SEP-38 /info discovery
  const anchor = getAnchor("sdf-testanchor");
  const srtAsset = anchor.assets.find((a) => a.code === "SRT") ?? anchor.assets[0];
  const sep38InfoRes = await fetch(`https://${anchor.homeDomain}/sep38/info`, {
    headers: { Accept: "application/json" },
  });
  if (!sep38InfoRes.ok) {
    throw new Error(`SEP-38 /info failed with HTTP ${sep38InfoRes.status}`);
  }
  const sep38Info = await sep38InfoRes.json();
  const fiatAssets = (sep38Info.assets ?? [])
    .map((a) => a.asset)
    .filter((id) => typeof id === "string" && id.startsWith("iso4217:"));
  console.log(
    `4. Anchor ${anchor.id} (${anchor.homeDomain}) SEP-38 fiat assets: ${fiatAssets.join(", ")}`
  );

  // 5. SEP-10 authentication via @nairaramp/core
  const ramp = createRamp({
    network: "testnet",
    anchorId: anchor.id,
    signer,
  });
  const jwt = await ramp.authenticate();
  if (!jwt || jwt.split(".").length !== 3) {
    throw new Error("SEP-10 authentication did not return a valid JWT.");
  }
  console.log("5. SEP-10 authentication: OK (JWT issued)");

  // 6. Live SEP-38 indicative quote
  const fiatAsset = fiatAssets[0] ?? "iso4217:USD";
  const stellarAsset = `stellar:${srtAsset.code}:${srtAsset.issuer}`;
  const quote = await ramp.getPrice({
    sellAsset: fiatAsset,
    buyAsset: stellarAsset,
    sellAmount: "10",
    context: "sep6",
  });
  console.log(
    `6. SEP-38 quote (${fiatAsset} -> ${srtAsset.code}): sell ${quote.sellAmount}, buy ${quote.buyAmount}, price ${quote.price}, fee ${quote.totalFee} (${quote.feeAsset})`
  );

  // 7. Live SEP-24 deposit initiation + transaction status lookup
  const deposit = await ramp.deposit({
    assetCode: srtAsset.code,
    amount: "5",
  });
  const tx = await ramp.getTransaction(deposit.id);
  const safeUrl = new URL(deposit.url);
  if (safeUrl.searchParams.has("token")) {
    safeUrl.searchParams.set("token", "<redacted>");
  }
  console.log(`7. SEP-24 deposit initiated: id=${deposit.id}, status=${tx.status}`);
  console.log(`   Interactive URL: ${safeUrl.toString()}`);

  const elapsed = ((Date.now() - start) / 1000).toFixed(1);
  console.log(`\nALL LIVE TESTNET CHECKS PASSED in ${elapsed}s.`);
}

const isDirectRun =
  process.argv[1] &&
  import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/"));

if (isDirectRun) {
  main().catch((err) => {
    console.error("\nLive testnet verification failed:", err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
