import { useState, useCallback } from "react";
import { BrowserProvider } from "ethers";

export function useWallet() {
  const [account, setAccount] = useState(null);
  const [provider, setProvider] = useState(null);
  const [error, setError] = useState(null);

  const connect = useCallback(async () => {
    setError(null);

    if (typeof window.ethereum === "undefined") {
      setError("No wallet detected. Please install MetaMask to continue.");
      return;
    }

    try {
      const browserProvider = new BrowserProvider(window.ethereum);
      const accounts = await browserProvider.send("eth_requestAccounts", []);

      setProvider(browserProvider);
      setAccount(accounts[0]);
    } catch (err) {
      setError(err?.message || "Wallet connection was rejected.");
    }
  }, []);

  return { account, provider, connect, error };
}
