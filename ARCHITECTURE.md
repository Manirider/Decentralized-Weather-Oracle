# Architecture

This document covers how the pieces of the Weather Oracle dApp fit together, what each component is responsible for, and the reasoning behind key design choices.

## High-Level Overview

```
┌──────────────────────────────────────────────────────────┐
│                      End User                            │
│                   (MetaMask / browser)                   │
└──────────┬───────────────────────────────┬───────────────┘
           │ requestWeather()              │ GraphQL query
           ▼                               ▼
┌─────────────────────┐     ┌──────────────────────────────┐
│  WeatherOracle.sol  │     │         The Graph             │
│  (Ethereum)         │     │  ┌────────────────────────┐   │
│                     │     │  │ Subgraph mapping       │   │
│  weatherReports     │     │  │ (AssemblyScript)       │   │
│  (on-chain mapping) │     │  └──────────┬─────────────┘   │
│                     │     │             │                  │
│  Events:            │     │  ┌──────────▼─────────────┐   │
│  WeatherRequested   │     │  │ PostgreSQL (entities)  │   │
│  WeatherReported ───┼─────│──│                        │   │
│  OracleUpdated      │     │  └────────────────────────┘   │
│  JobIdUpdated       │     └──────────────────────────────┘
│  FeeUpdated         │
└──────────┬──────────┘
           │ Chainlink request
           ▼
┌─────────────────────┐     ┌─────────────────────┐
│  Chainlink Oracle   │────▶│  OpenWeatherMap API  │
│  (off-chain node)   │◀────│  (JSON / REST)       │
└─────────────────────┘     └─────────────────────┘
```

## Components

### Smart Contract

`WeatherOracle.sol` is the on-chain entry point. It inherits from `ChainlinkClient` for oracle communication and `ConfirmedOwner` for access control.

When a user calls `requestWeather(city)`, the contract builds a Chainlink request, sends it along with a LINK payment, and stores temporary metadata (city name and requester address) keyed by the request ID. Once the oracle responds through `fulfill()`, the contract writes a permanent `WeatherReport` struct, emits an event, and cleans up the temporary data.

The contract uses custom Solidity errors instead of require strings. Admin setters emit events so configuration changes are traceable on-chain.

### Chainlink Oracle

The contract delegates the actual API call to a Chainlink oracle node. The node reads the `city` parameter from the request, hits the weather API, extracts the temperature (scaled by 100 for two-decimal precision) and a short description, and calls back into the contract.

### Subgraph

The subgraph watches for `WeatherReported` events and writes each one into an immutable `WeatherReport` entity. The entity ID comes directly from the Chainlink request ID, which makes re-indexing idempotent. There is no update logic because each request ID only fires once.

### Frontend

The React app connects to MetaMask through ethers.js, sends transactions to the contract, and queries the subgraph for historical data using Apollo Client. It polls every 10 seconds so new reports show up automatically.

### Docker Stack

`docker-compose.yml` wires up four services for local development:

| Service      | Port | What it does                        |
| ------------ | ---- | ----------------------------------- |
| hardhat-node | 8545 | Local Ethereum node                 |
| graph-node   | 8000 | GraphQL endpoint for the subgraph   |
| ipfs         | 5001 | Storage backend for Graph Node      |
| postgres     | 5432 | Persistent store for indexed data   |

## Data Flow

1. User types a city name in the frontend and clicks submit.
2. The frontend sends a `requestWeather` transaction through MetaMask.
3. The contract validates the input, builds a Chainlink request, and emits `WeatherRequested`.
4. The Chainlink node picks up the request, calls the weather API, and parses the response.
5. The oracle calls `fulfill()` on the contract with the temperature and description.
6. The contract stores the report, increments the counter, and emits `WeatherReported`.
7. The Graph Node catches that event and writes a new entity.
8. The frontend's next poll picks it up and renders the report card.

## Design Rationale

| Choice | Why |
| ------ | --- |
| `ConfirmedOwner` instead of OpenZeppelin `Ownable` | Already ships with ChainlinkClient; avoids conflicting ownership patterns |
| Custom errors | Cheaper than revert strings on failed transactions |
| Admin events | Makes configuration changes auditable without trawling through transaction inputs |
| Temperature × 100 | Two decimal places of precision with pure integer math |
| Immutable subgraph entities | Reports never change after creation, so immutable entities improve indexing performance |
| Temporary map cleanup | Deleting fulfilled metadata returns a gas refund |
| 10-second polling | Responsive enough for users without hammering the RPC endpoint |
