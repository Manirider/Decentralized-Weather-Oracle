import React, { useState, useCallback } from "react";
import WeatherForm from "./components/WeatherForm";
import WeatherReportsList from "./components/WeatherReportsList";
import { useWallet } from "./hooks/useWallet";
import "./App.css";

export default function App() {
  const { account, provider, connect, error: walletError } = useWallet();
  const [pendingTx, setPendingTx] = useState(null);

  const handleRequestSent = useCallback((txHash) => {
    setPendingTx(txHash);
  }, []);

  const handleTxConfirmed = useCallback(() => {
    setPendingTx(null);
  }, []);

  return (
    <div className="app">
      <header className="header">
        <h1>⛅ Weather Oracle</h1>
        <p className="subtitle">
          Decentralized weather reports — powered by Chainlink &amp; The Graph
        </p>

        {account ? (
          <span className="badge" title={account}>
            {account.slice(0, 6)}…{account.slice(-4)}
          </span>
        ) : (
          <button className="btn btn-connect" onClick={connect}>
            Connect Wallet
          </button>
        )}
      </header>

      {walletError && <p className="error">{walletError}</p>}

      {account && provider && (
        <WeatherForm
          provider={provider}
          onRequestSent={handleRequestSent}
          onTxConfirmed={handleTxConfirmed}
        />
      )}

      {pendingTx && (
        <p className="pending">
          ⏳ Transaction pending:{" "}
          <code>
            {pendingTx.slice(0, 10)}…{pendingTx.slice(-8)}
          </code>
        </p>
      )}

      <WeatherReportsList />
    </div>
  );
}
