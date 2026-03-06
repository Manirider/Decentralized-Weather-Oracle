# Weather Oracle dApp

A decentralized application that fetches real-world weather data and stores it on-chain using Chainlink oracles. Historical weather reports are indexed through The Graph Protocol and displayed through a React frontend.

```
User ──▶ React UI ──▶ WeatherOracle.sol ──▶ Chainlink Oracle ──▶ Weather API
                          │                         │
                          │◀── fulfill() ───────────┘
                          │
                   emit WeatherReported
                          │
                 The Graph (subgraph) ──▶ GraphQL ──▶ React UI
```

## What It Does

Users connect their wallet, type in a city name, and submit a weather request. The smart contract forwards the request to a Chainlink oracle, which fetches weather data from an external API and writes the result back to the blockchain. The Graph picks up the emitted event and makes it queryable via GraphQL. The frontend polls the subgraph and renders incoming reports in real time.

## Tech Stack

| Layer           | Tools                                             |
| --------------- | ------------------------------------------------- |
| Smart Contracts | Solidity 0.8.19, Hardhat, Chainlink, ConfirmedOwner |
| Indexing        | The Graph Protocol, GraphQL, AssemblyScript       |
| Frontend        | React 18, Ethers.js v6, Apollo Client             |
| Testing         | Mocha, Chai, Hardhat Testing Framework            |
| DevOps          | Docker Compose, Node.js 18+                       |

## Project Layout

```
├── contracts/
│   ├── WeatherOracle.sol
│   └── test/MockLinkToken.sol
├── scripts/
│   ├── deploy.js
│   └── requestWeather.js
├── test/
│   └── WeatherOracle.test.js
├── subgraph/
│   ├── schema.graphql
│   ├── subgraph.yaml
│   └── src/mappings/weather-oracle.ts
├── frontend/
│   ├── public/index.html
│   └── src/
│       ├── App.js
│       ├── App.css
│       ├── components/
│       │   ├── WeatherForm.js
│       │   └── WeatherReportsList.js
│       ├── graphql/queries.js
│       └── hooks/useWallet.js
├── docker-compose.yml
├── hardhat.config.js
├── .env.example
├── ARCHITECTURE.md
└── SECURITY.md
```

## Getting Started

### Prerequisites

- Node.js 18 or higher
- Docker and Docker Compose
- MetaMask browser extension

### 1. Install Dependencies

```bash
git clone https://github.com/your-org/weather-oracle-dapp.git
cd weather-oracle-dapp
npm install
```

### 2. Set Up Environment Variables

```bash
cp .env.example .env
```

Fill in your RPC endpoint URL, deployer private key, and Chainlink oracle details.

### 3. Start the Local Dev Stack

```bash
docker-compose up -d
```

This brings up a Hardhat node, Graph Node, IPFS, and PostgreSQL.

### 4. Compile and Deploy

```bash
npx hardhat compile
npx hardhat run scripts/deploy.js --network localhost
```

Copy the printed contract address into your `.env` file under `CONTRACT_ADDRESS`.

### 5. Deploy the Subgraph

```bash
cd subgraph
npm install
npm run codegen
npm run create:local
npm run deploy:local
cd ..
```

### 6. Launch the Frontend

```bash
cd frontend
npm install
npm start
```

Visit http://localhost:3000, connect MetaMask, and submit your first weather request.

## Tests

```bash
npx hardhat test
```

The test suite includes 28 tests covering input validation, fulfillment storage, event emissions, access control for every admin function, custom error verification, LINK withdrawal, and view helper correctness.

## Sample GraphQL Queries

Fetch the 10 most recent reports:

```graphql
{
  weatherReports(first: 10, orderBy: timestamp, orderDirection: desc) {
    id
    city
    temperature
    description
    timestamp
    requester
  }
}
```

Filter by city:

```graphql
{
  weatherReports(where: { city: "London" }, orderBy: timestamp, orderDirection: desc) {
    temperature
    description
    timestamp
  }
}
```

Look up a single report:

```graphql
{
  weatherReport(id: "0xabc123...") {
    city
    temperature
    description
    requester
    blockNumber
    transactionHash
  }
}
```

## CLI Weather Request

```bash
CITY=Tokyo npx hardhat run scripts/requestWeather.js --network sepolia
```

## Deploying to Sepolia

1. Fund your deployer wallet with Sepolia ETH and LINK tokens.
2. Fill in `RPC_URL`, `PRIVATE_KEY`, `CHAINLINK_ORACLE_ADDRESS`, and `CHAINLINK_JOB_ID` in `.env`.
3. Run `npx hardhat run scripts/deploy.js --network sepolia`.
4. Transfer LINK to the deployed contract address.
5. Update `CONTRACT_ADDRESS` in `.env`.

## Further Reading

- [ARCHITECTURE.md](ARCHITECTURE.md) — system design, data flow, and component responsibilities
- [SECURITY.md](SECURITY.md) — threat model, gas optimizations, and audit checklist

## License

MIT


## Author

MANIKANTA SURYASAI

bLOCKCHAIN DEVELOPER