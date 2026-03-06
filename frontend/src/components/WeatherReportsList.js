import React from "react";
import { useQuery } from "@apollo/client";
import { GET_WEATHER_REPORTS } from "../graphql/queries";

export default function WeatherReportsList() {
  const { loading, error, data } = useQuery(GET_WEATHER_REPORTS, {
    pollInterval: 10_000,
  });

  if (loading) {
    return <p className="loading">Loading reports</p>;
  }

  if (error) {
    return (
      <p className="error">
        Subgraph query failed — {error.message}
      </p>
    );
  }

  const reports = data?.weatherReports ?? [];

  if (reports.length === 0) {
    return (
      <p className="empty">
        No weather reports yet. Connect your wallet and submit the first request!
      </p>
    );
  }

  return (
    <section className="reports-section">
      <h2>Recent Weather Reports</h2>

      {reports.map((r) => {
        const tempC = (Number(r.temperature) / 100).toFixed(2);
        const date = new Date(Number(r.timestamp) * 1000).toLocaleString();
        const addr = r.requester;
        const short = `${addr.slice(0, 6)}…${addr.slice(-4)}`;

        return (
          <div key={r.id} className="report-card">
            <div className="city">{r.city}</div>
            <div className="temp">{tempC} °C</div>
            <div className="desc">{r.description}</div>
            <div className="meta">
              {date} · Requester: <span title={addr}>{short}</span>
            </div>
          </div>
        );
      })}
    </section>
  );
}
