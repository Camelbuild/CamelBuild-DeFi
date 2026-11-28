# Roadmap

> Delivery plan for the **CamelBuild DeFi Suite**: Decentralized Exchange, Staking, and Lending.
> Dates are planned targets for a public, in-the-open build. Nothing is deployed to mainnet today.

---

## Table of contents

1. [How to read this plan](#how-to-read-this-plan)
2. [Phase 0 — Foundation](#phase-0--foundation)
3. [Phase 1 — DEX](#phase-1--dex)
4. [Phase 2 — Staking](#phase-2--staking)
5. [Phase 3 — Lending](#phase-3--lending)
6. [Phase 4 — Composability](#phase-4--composability)
7. [Phase 5 — Assurance](#phase-5--assurance)
8. [Phase 6 — Launch](#phase-6--launch)
9. [Dependency graph](#dependency-graph)
10. [What we will not do](#what-we-will-not-do)

---

## How to read this plan

Each phase has **acceptance criteria** — a phase is only marked complete when every criterion is verifiable in this repository (a document, a test, an address, or a report). Status legend:

| Symbol | Meaning |
| :---: | :--- |
| ✅ | Complete and verifiable in this repository |
| 🔄 | In progress |
| ⬜ | Not started |
| 🛑 | Gated — blocked by a prior phase |

---

## Phase 0 — Foundation ✅

| Criterion | Status |
| :--- | :---: |
| Protocol vision, module boundaries, and parameter tables published | ✅ |
| Architecture specification with state machines and invariant list | ✅ |
| Security disclosure policy (`SECURITY.md`) | ✅ |
| Contribution policy, English-first, conventional commits | ✅ |
| Continuous integration that verifies documentation integrity | ✅ |
| Visual asset set (banner, TVL projection, rate model, allocation) | ✅ |

**Exit condition:** a new contributor can understand the full design without a call.

---

## Phase 1 — DEX 🔄

| Criterion | Status |
| :--- | :---: |
| Constant-product pool with `k` invariant tests | 🔄 |
| LP share accounting + minimum locked liquidity | ⬜ |
| Multi-hop router with slippage and deadline checks | ⬜ |
| Fee-tier switch routed to the treasury under governance | ⬜ |
| Fuzz tests covering rounding direction on every path | ⬜ |
| Testnet deployment (Sepolia) with verified source | ⬜ |

**Exit condition:** swap, add-liquidity, and remove-liquidity pass the invariant suite on a public testnet.

---

## Phase 2 — Staking ⬜

| Criterion | Status |
| :--- | :---: |
| Lock weights and maturity enforcement | ⬜ |
| `rewardPerToken` accumulator with unit tests | ⬜ |
| Emission schedule (decaying, non-increasing) | ⬜ |
| Claim and compound flows gas-profiled | ⬜ |
| Migration path from the pre-launch test distribution | ⬜ |

**Exit condition:** reward distribution matches the spec to the wei across fuzzed stake/unstake sequences.

---

## Phase 3 — Lending ⬜

| Criterion | Status |
| :--- | :---: |
| Utilisation-based interest-rate model (kink curve) | ⬜ |
| Collateral tiers, LTV, and liquidation threshold tables | ⬜ |
| Liquidation engine with close factor and bonus | ⬜ |
| Oracle adapter with staleness, deviation, and per-block guards | ⬜ |
| Reserve factor accounting and bad-debt absorption | ⬜ |
| Solvency invariant (I2) verified continuously in CI | ⬜ |

**Exit condition:** a simulated market stress scenario leaves `totalCash + totalBorrows` ≥ `totalSupplied` at every block.

---

## Phase 4 — Composability ⬜

| Criterion | Status |
| :--- | :---: |
| LP-share collateral vaults | ⬜ |
| Treasury routing for DEX fees and lending reserve | ⬜ |
| Indexer emitting the event model from `ARCHITECTURE.md` | ⬜ |
| Analytics dashboard rendering live TVL, utilisation, and APY charts | ⬜ |
| Public testnet front end | ⬜ |

---

## Phase 5 — Assurance 🛑

| Criterion | Status |
| :--- | :---: |
| Internal threat-model review against the invariant list | ⬜ |
| Third-party audit published as a public report | ⬜ |
| Bug bounty live with defined scopes and payout tiers | ⬜ |
| Parameter freeze candidate reviewed by governance | ⬜ |
| All findings remediated or formally accepted | ⬜ |

**Exit condition:** no critical/high findings open, audit PDF linked from this repository.

---

## Phase 6 — Launch 🛑

| Criterion | Status |
| :--- | :---: |
| Deployment addresses verified and linked from the README | ⬜ |
| Timelock and governance transferred to the public process | ⬜ |
| Monitoring dashboards for pending governance actions | ⬜ |
| Post-launch incident runbook published | ⬜ |

---

## Dependency graph

```mermaid
flowchart LR
    P0["Phase 0<br/>Foundation"] --> P1["Phase 1<br/>DEX"]
    P0 --> P2["Phase 2<br/>Staking"]
    P1 --> P3["Phase 3<br/>Lending"]
    P1 --> P4["Phase 4<br/>Composability"]
    P2 --> P4
    P3 --> P4
    P4 --> P5["Phase 5<br/>Assurance"]
    P5 --> P6["Phase 6<br/>Launch"]
```

Staking can proceed in parallel with the DEX once the token specification is frozen; lending depends on both the oracle adapter and the treasury routing defined in Phase 1.

---

## What we will not do

- ❌ Launch with unaudited contracts holding real value.
- ❌ Publish token distribution, airdrop claims, or contract addresses anywhere but this repository.
- ❌ Ship an admin key that can move user funds without a timelock.
- ❌ Report projections as if they were actual on-chain results.
