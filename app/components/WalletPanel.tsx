"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchTestnetAccountFunding } from "../../lib/horizon";
import {
  connect,
  connectWalletsKit,
  disconnectWalletsKit,
  getNetwork,
  getWalletsKitNetwork,
  isInstalled,
  shortenAddress,
  type WalletProvider,
} from "../../lib/wallet";

export interface WalletPanelProps {
  onAddressChange?: (address: string | null) => void;
  onNetworkChange?: (isTestnet: boolean) => void;
  onProviderChange?: (provider: WalletProvider) => void;
}

type AccountFundingState = "idle" | "checking" | "funded" | "unfunded" | "error";

export function WalletPanel({
  onAddressChange,
  onNetworkChange,
  onProviderChange,
}: WalletPanelProps) {
  const [provider, setProvider] = useState<WalletProvider>("freighter");
  const [hasFreighter, setHasFreighter] = useState<boolean | null>(null);
  const [address, setAddress] = useState<string | null>(null);
  const [network, setNetwork] = useState<string | null>(null);
  const [isTestnet, setIsTestnet] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fundingState, setFundingState] = useState<AccountFundingState>("idle");
  const [xlmBalance, setXlmBalance] = useState<string | null>(null);

  const syncWalletEnvironment = useCallback(async () => {
    if (provider === "wallets-kit") {
      if (!address) {
        setIsTestnet(true);
        setNetwork("TESTNET");
        onNetworkChange?.(true);
        return;
      }
      const netRes = await getWalletsKitNetwork();
      if (netRes.ok) {
        setNetwork(netRes.data.network);
        setIsTestnet(netRes.data.isTestnet);
        onNetworkChange?.(netRes.data.isTestnet);
      } else {
        setErrorMessage(netRes.error);
      }
      return;
    }

    const installRes = await isInstalled();
    if (!installRes.ok) {
      setHasFreighter(false);
      return;
    }
    setHasFreighter(installRes.data);

    if (installRes.data) {
      const netRes = await getNetwork();
      if (netRes.ok) {
        setNetwork(netRes.data.network);
        setIsTestnet(netRes.data.isTestnet);
        onNetworkChange?.(netRes.data.isTestnet);
      } else {
        setErrorMessage(netRes.error);
      }
    }
  }, [provider, address, onNetworkChange]);

  useEffect(() => {
    if (provider !== "freighter") {
      return;
    }

    let mounted = true;

    async function checkStatus() {
      const installRes = await isInstalled();
      if (!mounted) return;

      if (!installRes.ok) {
        setHasFreighter(false);
        return;
      }
      setHasFreighter(installRes.data);

      if (installRes.data) {
        const netRes = await getNetwork();
        if (!mounted) return;
        if (netRes.ok) {
          setNetwork(netRes.data.network);
          setIsTestnet(netRes.data.isTestnet);
          onNetworkChange?.(netRes.data.isTestnet);
        }
      }
    }

    void checkStatus();

    return () => {
      mounted = false;
    };
  }, [provider, onNetworkChange]);

  useEffect(() => {
    if (!address || !isTestnet) {
      return;
    }

    let mounted = true;

    async function checkAccountFunding() {
      setFundingState("checking");
      const result = await fetchTestnetAccountFunding(address!);
      if (!mounted) return;

      if (result.status === "funded") {
        setXlmBalance(result.xlmBalance);
        setFundingState("funded");
      } else if (result.status === "unfunded") {
        setXlmBalance(null);
        setFundingState("unfunded");
      } else {
        setXlmBalance(null);
        setFundingState("error");
      }
    }

    void checkAccountFunding();

    return () => {
      mounted = false;
    };
  }, [address, isTestnet]);

  const handleProviderChange = async (nextProvider: WalletProvider) => {
    if (nextProvider === provider) return;

    if (provider === "wallets-kit" && address) {
      await disconnectWalletsKit();
    }

    setProvider(nextProvider);
    setAddress(null);
    setFundingState("idle");
    setXlmBalance(null);
    setErrorMessage(null);
    setIsTestnet(true);
    setNetwork(nextProvider === "wallets-kit" ? "TESTNET" : null);
    onAddressChange?.(null);
    onNetworkChange?.(true);
    onProviderChange?.(nextProvider);
  };

  const handleConnect = async () => {
    setLoading(true);
    setErrorMessage(null);

    if (provider === "wallets-kit") {
      const res = await connectWalletsKit();
      if (!res.ok) {
        setLoading(false);
        setErrorMessage(res.error);
        return;
      }

      const netRes = await getWalletsKitNetwork();
      setLoading(false);
      if (netRes.ok) {
        setNetwork(netRes.data.network);
        setIsTestnet(netRes.data.isTestnet);
        onNetworkChange?.(netRes.data.isTestnet);
        if (!netRes.data.isTestnet) {
          return;
        }
      }

      setAddress(res.data.address);
      onAddressChange?.(res.data.address);
      return;
    }

    const netRes = await getNetwork();
    if (!netRes.ok) {
      setLoading(false);
      setErrorMessage(netRes.error);
      return;
    }

    setNetwork(netRes.data.network);
    setIsTestnet(netRes.data.isTestnet);
    onNetworkChange?.(netRes.data.isTestnet);
    if (!netRes.data.isTestnet) {
      setLoading(false);
      return;
    }

    const res = await connect();
    setLoading(false);

    if (!res.ok) {
      setErrorMessage(res.error);
      return;
    }

    setAddress(res.data.address);
    onAddressChange?.(res.data.address);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    setErrorMessage(null);
    await syncWalletEnvironment();
    setRefreshing(false);
  };

  const handleDisconnect = async () => {
    if (provider === "wallets-kit") {
      await disconnectWalletsKit();
    }
    setAddress(null);
    setFundingState("idle");
    setXlmBalance(null);
    setErrorMessage(null);
    onAddressChange?.(null);
  };

  const isFreighterBlocked =
    provider === "freighter" && (hasFreighter === false || !isTestnet);

  return (
    <section
      aria-label="Wallet Connection"
      style={{
        padding: "1rem",
        border: "1px solid #ccc",
        borderRadius: "8px",
        marginTop: "1rem",
        marginBottom: "1rem",
      }}
    >
      <h2 style={{ margin: "0 0 0.5rem 0", fontSize: "1.25rem" }}>
        Wallet Connection
      </h2>

      <div style={{ marginBottom: "0.75rem" }}>
        <label
          htmlFor="wallet-provider"
          style={{ display: "block", marginBottom: "0.25rem" }}
        >
          Wallet Provider:
        </label>
        <select
          id="wallet-provider"
          value={provider}
          onChange={(e) => {
            void handleProviderChange(e.target.value as WalletProvider);
          }}
          style={{
            padding: "0.5rem",
            borderRadius: "4px",
            border: "1px solid #ccc",
            minWidth: "240px",
          }}
        >
          <option value="freighter">Freighter (Browser Extension)</option>
          <option value="wallets-kit">
            Stellar Wallets Kit (Albedo, xBull, Hana, ...)
          </option>
        </select>
      </div>

      {provider === "freighter" && hasFreighter === false && (
        <div
          role="alert"
          style={{
            padding: "0.5rem",
            backgroundColor: "#ffebee",
            color: "#c62828",
            borderRadius: "4px",
            marginBottom: "0.75rem",
          }}
        >
          Freighter extension is not installed. Please install{" "}
          <a
            href="https://www.freighter.app/"
            target="_blank"
            rel="noopener noreferrer"
            style={{ textDecoration: "underline" }}
          >
            Freighter
          </a>{" "}
          or switch to Stellar Wallets Kit to use this demo.
        </div>
      )}

      {((provider === "freighter" && hasFreighter) ||
        provider === "wallets-kit") &&
        !isTestnet && (
          <div
            role="alert"
            style={{
              padding: "0.5rem",
              backgroundColor: "#fff3e0",
              color: "#e65100",
              borderRadius: "4px",
              marginBottom: "0.75rem",
              fontWeight: "bold",
            }}
          >
            Wrong Network:{" "}
            {provider === "freighter" ? "Freighter" : "Wallet"} must be
            connected to Stellar Testnet
            {network ? ` (currently on ${network})` : ""}.
          </div>
        )}

      {errorMessage && (
        <div
          role="alert"
          style={{
            padding: "0.5rem",
            backgroundColor: "#ffebee",
            color: "#c62828",
            borderRadius: "4px",
            marginBottom: "0.75rem",
          }}
        >
          {errorMessage}
        </div>
      )}

      {!address ? (
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={handleConnect}
            disabled={loading || isFreighterBlocked}
            style={{
              padding: "0.5rem 1rem",
              fontSize: "1rem",
              cursor:
                loading || isFreighterBlocked ? "not-allowed" : "pointer",
            }}
          >
            {loading
              ? "Connecting..."
              : provider === "wallets-kit"
                ? "Connect with Stellar Wallets Kit"
                : "Connect Freighter"}
          </button>

          {provider === "freighter" && (
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing || loading}
              style={{
                padding: "0.5rem 1rem",
                fontSize: "1rem",
                cursor: refreshing || loading ? "not-allowed" : "pointer",
              }}
            >
              {refreshing ? "Refreshing..." : "Refresh network"}
            </button>
          )}
        </div>
      ) : (
        <div>
          <p style={{ margin: "0.25rem 0" }}>
            <strong>Connected Key:</strong>{" "}
            <span
              title={address}
              aria-label={`Connected address: ${shortenAddress(address)}`}
            >
              {shortenAddress(address)}
            </span>{" "}
            <span style={{ fontSize: "0.85rem", color: "#555" }}>
              ({provider === "wallets-kit" ? "Stellar Wallets Kit" : "Freighter"})
            </span>
          </p>

          {fundingState === "funded" && xlmBalance && (
            <p
              style={{
                margin: "0.25rem 0",
                fontSize: "0.875rem",
                color: "#2e7d32",
              }}
            >
              Testnet balance: {xlmBalance} XLM
            </p>
          )}

          {fundingState === "unfunded" && (
            <p
              style={{
                margin: "0.25rem 0",
                fontSize: "0.875rem",
                color: "#e65100",
              }}
            >
              Account is not funded on Stellar Testnet yet.
            </p>
          )}

          <p style={{ margin: "0.25rem 0" }}>
            <a
              href={`https://laboratory.stellar.org/#account-creator?network=test&account=${encodeURIComponent(
                address
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{ textDecoration: "underline" }}
            >
              Fund account with Friendbot
            </a>
          </p>

          <div
            style={{
              display: "flex",
              gap: "0.5rem",
              flexWrap: "wrap",
              marginTop: "0.5rem",
            }}
          >
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              style={{
                padding: "0.35rem 0.75rem",
                fontSize: "0.875rem",
                cursor: refreshing ? "not-allowed" : "pointer",
              }}
            >
              {refreshing ? "Refreshing..." : "Refresh network"}
            </button>

            <button
              type="button"
              onClick={() => {
                void handleDisconnect();
              }}
              style={{
                padding: "0.35rem 0.75rem",
                fontSize: "0.875rem",
                cursor: "pointer",
              }}
            >
              Disconnect
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
