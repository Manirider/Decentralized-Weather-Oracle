import React, { useState } from "react";
import { Contract } from "ethers";

const ORACLE_ABI = [
  "function requestWeather(string calldata city) external returns (bytes32)",
  "event WeatherRequested(bytes32 indexed requestId, string city, address indexed requester)",
  "event WeatherReported(bytes32 indexed requestId, string city, int256 temperature, string description, uint256 timestamp, address indexed requester)",
];

const CONTRACT_ADDRESS =
  process.env.REACT_APP_CONTRACT_ADDRESS ||
  "0x0000000000000000000000000000000000000000";

export default function WeatherForm({ provider, onRequestSent, onTxConfirmed }) {
  const [city, setCity] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmed = city.trim();
    if (!trimmed) return;

    setError(null);
    setLoading(true);

    try {
      const signer = await provider.getSigner();
      const contract = new Contract(CONTRACT_ADDRESS, ORACLE_ABI, signer);

      const tx = await contract.requestWeather(trimmed);
      onRequestSent(tx.hash);

      await tx.wait();
      onTxConfirmed();
      setCity("");
    } catch (err) {
      let msg = "Transaction failed — check the console for details.";
      if (err?.reason) {
        msg = err.reason;
      } else if (err?.data?.message) {
        msg = err.data.message;
      } else if (err?.message) {
        msg = err.message;
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <form className="weather-form" onSubmit={handleSubmit}>
        <input
          id="city-input"
          type="text"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          placeholder="Enter city name  (e.g. London)"
          maxLength={100}
          disabled={loading}
          autoComplete="off"
        />
        <button
          id="request-btn"
          className="btn btn-request"
          type="submit"
          disabled={loading || !city.trim()}
        >
          {loading ? "Sending…" : "Request Weather"}
        </button>
      </form>
      {error && <p className="error">{error}</p>}
    </>
  );
}
