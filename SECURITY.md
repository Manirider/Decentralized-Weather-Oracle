# Security

This document covers the threat model, access control design, gas optimizations, and known trade-offs in the Weather Oracle dApp.

## Access Control

| Function | Who can call it | Enforcement |
| -------- | --------------- | ----------- |
| `requestWeather` | Anyone | Open (public) |
| `fulfill` | Chainlink oracle only | `recordChainlinkFulfillment` modifier |
| `setOracle` | Contract owner | `onlyOwner` |
| `setJobId` | Contract owner | `onlyOwner` |
| `setFee` | Contract owner | `onlyOwner` |
| `withdrawLink` | Contract owner | `onlyOwner` |

## Input Validation

The contract rejects empty city names (`CityEmpty`) and names longer than 100 bytes (`CityTooLong`). The `setOracle` function rejects the zero address (`ZeroAddress`). All validation uses custom Solidity errors rather than require strings, which saves gas on failed transactions.

## Fulfillment Safety

The `recordChainlinkFulfillment` modifier does two things: it checks that the caller is the registered oracle, and it marks the request ID as consumed so the same request cannot be fulfilled twice. After writing the report, the contract deletes the temporary city and requester mappings to reclaim storage gas and prevent stale data from hanging around.

## Reentrancy

The contract does not make external calls during state changes (aside from the LINK token transfer in `withdrawLink`, which goes to the owner). There are no ETH transfers anywhere. The `fulfill` function only writes to storage and emits an event. Reentrancy is not a practical concern here, though adding a guard would be fine as defense in depth for a higher-stakes deployment.

## Admin Transparency

Every admin setter emits a dedicated event (`OracleUpdated`, `JobIdUpdated`, `FeeUpdated`) that includes both the old and new values. This means any monitoring tool or block explorer can flag configuration changes without having to decode transaction calldata.

## Gas Optimizations

| Technique | Where | Impact |
| --------- | ----- | ------ |
| Custom errors | Throughout the contract | ~50–200 gas cheaper per revert than string messages |
| `unchecked` increment | `reportCount++` in `fulfill` | Safe — overflow is impossible in practice |
| Storage deletion | Temporary maps after fulfillment | ~10,000 gas refund per cleared slot |
| `calldata` strings | Function parameters | Skips memory copy for read-only data |
| Optimizer at 200 runs | Hardhat config | Smaller bytecode, cheaper execution |

## Subgraph

The subgraph entities are immutable. Since each Chainlink request ID can only fire one `WeatherReported` event, there is no need for update logic. Using the request ID as the entity ID guarantees that re-indexing after a chain reorg produces the same result.

## Frontend

The frontend never touches private keys. All signing happens inside MetaMask. The contract address comes from an environment variable. User input is trimmed and length-checked before being sent to the contract.

## Known Trade-offs

**Single oracle.** The contract trusts one oracle to return accurate data. A compromised oracle could submit false weather readings. For anything higher-stakes, you would want a multi-oracle aggregation setup.

**No request timeout.** If the oracle never responds, the temporary metadata sticks around forever. Adding a `cancelChainlinkRequest` mechanism with a deadline would solve this.

**String storage.** Storing city names and descriptions on-chain is gas-expensive. For high-volume usage, it may be worth hashing city names on-chain and only emitting the full strings in events.

**Single owner.** All admin functions are controlled by one address. Production deployments should consider a multisig wallet or a timelock controller.

## Audit Checklist

- [x] Every admin function is gated by `onlyOwner`
- [x] Fulfillment restricted to oracle address
- [x] Input validation on all public functions
- [x] Custom errors instead of require strings
- [x] Admin setters emit state-change events
- [x] No hardcoded secrets or addresses
- [x] 28 passing unit tests covering all code paths
- [x] Storage cleanup after fulfillment
- [x] Compiler optimizer enabled
- [x] Reentrancy assessed as non-applicable
- [x] Subgraph handles re-indexing correctly
- [x] Frontend delegates all signing to the wallet
- [x] Environment variables documented in .env.example
- [x] Docker setup does not expose ports beyond localhost
