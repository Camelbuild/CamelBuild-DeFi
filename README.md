<div align="center">

<img src="docs/assets/banner.svg" alt="CamelBuild DeFi Suite banner" width="100%">

# CamelBuild DeFi Suite

**An open, modular DeFi protocol suite — one repository, three financial primitives.**

![Status](https://img.shields.io/badge/status-spec_v0.1-f59e0b?style=flat-square)
![Scope](https://img.shields.io/badge/scope-DEX%20%C2%B7%20Staking%20%C2%B7%20Lending-6366f1?style=flat-square)
![Docs](https://img.shields.io/badge/docs-English-0ea5e9?style=flat-square)
![License](https://img.shields.io/badge/license-MIT-10b981?style=flat-square)
![PRs](https://img.shields.io/badge/PRs-welcome-22c55e?style=flat-square)
![Open Issues](https://img.shields.io/badge/help%20wanted-open-ec4899?style=flat-square)

[![Architecture](https://img.shields.io/badge/read-specification-22d3ee?style=flat-square)](#architecture)
[![Roadmap](https://img.shields.io/badge/view-roadmap-a78bfa?style=flat-square)](#roadmap)
[![Contribute](https://img.shields.io/badge/contribute-first%20PR-34d399?style=flat-square)](#contributing)

</div>

> [!IMPORTANT]
> **This repository is the public specification, design, and development hub for the CamelBuild DeFi Suite.**
> The protocol is in active design. **Nothing is deployed to mainnet, no contracts are audited yet, and no token has been distributed.** Any contract address, airdrop site, or TVL figure claiming to belong to this project should be treated as a scam until verified against this repository. Nothing here is financial advice.

---

## Table of contents

1. [Mission](#mission)
2. [Protocol at a glance](#protocol-at-a-glance)
3. [Architecture](#architecture)
4. [Design parameters](#design-parameters)
5. [Projections](#projections)
6. [Repository layout](#repository-layout)
7. [Roadmap](#roadmap)
8. [Getting started](#getting-started)
9. [Documentation](#documentation)
10. [Security](#security)
11. [Contributing](#contributing)
12. [License](#license)

---

## Mission

CamelBuild exists to make the three core DeFi primitives — **trading, yield, and credit** — readable, auditable, and composable by anyone.

| Principle | What it means here |
| :--- | :--- |
| 🔍 **Readable** | Every contract targets a single responsibility, with the math written out in the spec before any line of Solidity exists. |
| 🧱 **Modular** | DEX, Staking, and Lending are independent modules that share one token, one governance layer, and one risk framework. |
| ⚖️ **Sustainable** | Fees, emissions, and interest rates are modelled to converge instead of inflate — see [Design parameters](#design-parameters). |
| 🔐 **Defensive-first** | No upgrade key without a timelock, no unbounded minting, no admin that can silently move user funds. |
| 🌍 **English-first** | All code, documentation, issues, and pull requests are written in English so contributors worldwide can join. |

**The goal of this repository:** build the specifications, diagrams, parameters, and eventually the audited contracts for a production-grade **Decentralized Exchange (DEX)**, **Staking** system, and **Lending protocol** — in the open.

---

## Protocol at a glance

| Module | Status | What it does | Key mechanic |
| :---: | :---: | :--- | :--- |
| 🔁 **DEX** | 🟧 Specified | Swap tokens with deep liquidity and predictable fees. | Constant-product AMM pools, multi-tier swap fees, LP share accounting. |
| 🔒 **Staking** | 🟨 Designing | Lock the protocol token and earn a share of protocol emissions. | Gauge-weighted emissions, time-based lock multipliers, no inflationary surprises. |
| 🏦 **Lending** | 🟧 Specified | Supply assets for yield, or borrow against collateral. | Over-collateralised markets, utilisation-driven interest rates, safe liquidations. |
| 🗳️ **Governance** | 🟨 Designing | Change parameters safely, with a public delay. | Proposal → timelock → execution, all module parameters in scope. |
| 📡 **Oracle layer** | 🟨 Designing | Feed prices to the lending risk engine. | Pluggable price adapter with staleness and deviation checks. |

### Module build progress

```text
Documentation & specification   🟩🟩🟩🟩🟩🟩🟩🟩🟧⬜   85%
DEX (AMM core)                  🟩🟩🟩🟩🟧🟧⬜⬜⬜⬜   45%
Staking (gauges & locks)        🟩🟩🟩🟧⬜⬜⬜⬜⬜⬜   30%
Lending (rates & liquidation)   🟩🟩🟩🟧⬜⬜⬜⬜⬜⬜   30%
Dashboard & analytics UI        🟩🟩🟧⬜⬜⬜⬜⬜⬜⬜   25%
Audit & mainnet readiness       🟩🟧⬜⬜⬜⬜⬜⬜⬜⬜   10%
```

*Progress reflects merged work in this repository and will update as modules land.*

---

## Architecture

Everything shares one token, one governance path, and one risk model — three products, one system.

```mermaid
flowchart LR
    subgraph USERS["Users"]
        direction TB
        U1["👤 Trader"]
        U2["💧 Liquidity provider"]
        U3["🔐 Token holder / staker"]
        U4["🏦 Supplier or borrower"]
    end

    subgraph PROTOCOL["CamelBuild DeFi Suite"]
        direction TB
        DEX["🔁 DEX<br/>AMM pools · swap router · fee tiers"]
        STK["🔒 Staking<br/>gauges · time locks · reward shares"]
        LND["🏛️ Lending<br/>collateral vaults · rates · liquidations"]
        ORACLE["📡 Oracle adapter<br/>staleness + deviation checks"]
        GOV["🗳️ Governance<br/>proposals + timelock"]
        TREASURY["💼 Treasury<br/>fee routing + runway"]
    end

    subgraph OFFCHAIN["Off-chain stack"]
        direction TB
        NODES["⛓️ EVM RPC nodes"]
        INDEXER["📊 Indexer / subgraph"]
        UI["🖥️ Analytics dashboard"]
    end

    U1 --> DEX
    U2 --> DEX
    U3 --> STK
    U4 --> LND

    DEX -->|swap fees| TREASURY
    LND -->|reserve factor| TREASURY
    STK -->|directed emissions| DEX
    DEX -.->|LP shares as collateral| LND

    ORACLE --> LND
    GOV -->|parameter control| DEX & STK & LND

    DEX <--> NODES
    STK <--> NODES
    LND <--> NODES
    NODES --> INDEXER
    INDEXER --> UI
    UI -.->|read / write| NODES
```

**Data flow in one line:** users sign transactions → the EVM executes module logic → events stream to the indexer → the dashboard renders live charts — without any party taking custody of user funds.

---

## Design parameters

These are the numbers the protocol is designed around. They live in the spec so they can be reviewed, challenged, and later voted on-chain.

### DEX

| Parameter | Value | Note |
| :--- | :---: | :--- |
| Pricing model | Constant product `x · y = k` | With a 0.30% input-side swap fee credited to LPs |
| LP share standard | ERC-20 compatible shares | Minted on deposit, burned on withdrawal |
| Protocol fee switch | On/off by governance | Default: 1/6 of the swap fee routes to the treasury |
| Flash-swap / flash-loan fee | 0.05% | Repaid within the same transaction |

### Staking

| Parameter | Value | Note |
| :--- | :---: | :--- |
| Reward source | Protocol fee share + capped emissions | Emission schedule decays quarterly |
| Lock periods | 30 / 90 / 180 / 365 days | Longer lock → higher reward weight |
| Reward accounting | `rewardPerToken` accumulator | Pro-rata by weight, no rebase needed |
| Early exit | Blocked while locked | Unlocks are permissionless and automatic at maturity |

### Lending

| Parameter | Value | Note |
| :--- | :---: | :--- |
| Collateral model | Over-collateralised | Max LTV per asset, tiered by risk class |
| Interest rate | Utilisation-based kink model | Rates rise sharply past the kink |
| Liquidation threshold | 80% | Liquidation bonus 5%, close factor 50% |
| Reserve factor | 10% of interest paid | Absorbs bad debt before it reaches suppliers |
| Oracle requirement | Fresh price ≤ 1% deviation | Market pauses when the feed is stale |

<div align="center">
  <img src="docs/assets/rate-model.svg" alt="Target rate model across DEX, staking and lending" width="100%">
</div>

---

## Projections

Growth and distribution models used for planning. **They are targets, not results — this protocol is not yet deployed.**

<div align="center">
  <img src="docs/assets/tvl-projection.svg" alt="Projected Total Value Locked growth curve" width="100%">
</div>

### Planning targets

| Metric | Target (12 months post-launch) | How it is achieved |
| :--- | :---: | :--- |
| Total Value Locked | **$140M – $205M** | LP incentives + lending supply yields |
| DEX monthly volume | **$40M – $90M** | Fee tiers, routing, aggregator integrations |
| Number of listed markets | **12 – 18** | Conservative, deeply liquid assets only |
| Bad-debt budget | **< 0.05% of TVL** | Conservative LTVs, reserve factor, oracle guards |
| Treasury runway | **24+ months** | Fee routing independent of token emissions |

<div align="center">
  <img src="docs/assets/token-allocation.svg" alt="Proposed token allocation donut chart" width="100%">
</div>

---

## Repository layout

```text
CamelBuild-DeFi/
├── README.md                     # you are here — overview, charts, roadmap
├── LICENSE                       # MIT
├── CONTRIBUTING.md               # how to contribute (English-only policy)
├── SECURITY.md                   # vulnerability disclosure policy
├── .github/
│   └── workflows/
│       └── docs-check.yml        # CI: verifies docs on every push
├── docs/
│   ├── ARCHITECTURE.md           # module boundaries, interfaces, event flows
│   ├── ROADMAP.md                # phase-by-phase delivery plan
│   └── assets/                   # charts & banners (SVG, generated by hand)
│       ├── banner.svg
│       ├── tvl-projection.svg
│       ├── rate-model.svg
│       └── token-allocation.svg
└── scripts/
    └── verify-docs.mjs           # dependency-free documentation checker
```

---

## Roadmap

```mermaid
gantt
    title CamelBuild DeFi Suite — delivery roadmap
    dateFormat YYYY-MM-DD
    axisFormat %b %Y
    section Foundation
    Protocol specification and architecture docs :done, spec, 2026-09-01, 45d
    Repository, CI and contribution workflow    :done, docs, after spec, 30d
    section DEX
    AMM core math and invariants                 :active, dex1, 2026-11-15, 45d
    Router, fee tiers and LP accounting           :dex2, after dex1, 45d
    Testnet deployment                           :milestone, m1, after dex2, 0d
    section Staking
    Gauge and lock module design                 :stk1, after dex1, 30d
    Reward distributor implementation            :stk2, after stk1, 45d
    section Lending
    Interest-rate controller                     :lnd1, after dex2, 40d
    Liquidation engine and risk parameters       :lnd2, after lnd1, 40d
    section Launch
    Third-party audit                           :crit, audit, 2027-06-01, 60d
    Public testnet and bug bounty                :bt, after audit, 45d
    Mainnet launch                               :milestone, after bt, 0d
```

### Phase checklist

- [x] **Phase 0 — Foundation.** Protocol vision, module boundaries, parameter tables, documentation site-ready structure, CI for docs.
- [ ] **Phase 1 — DEX.** Constant-product pools, router, fee tiers, LP accounting, invariant test suite.
- [ ] **Phase 2 — Staking.** Lock weights, gauges, reward accumulator, emission decay schedule.
- [ ] **Phase 3 — Lending.** Rate model, collateral tiers, liquidation engine, oracle adapter.
- [ ] **Phase 4 — Composability.** LP-token collateral vaults, treasury routing, subgraph + dashboard charts.
- [ ] **Phase 5 — Assurance.** External audit, public testnet, bug bounty, parameter freeze.
- [ ] **Phase 6 — Launch.** Governance handover, mainnet deployment, published addresses verified here.

Full detail per phase: [docs/ROADMAP.md](docs/ROADMAP.md).

---

## Getting started

The repository currently ships **documentation, architecture, and tooling for verifying it** — no smart-contract toolchain is required yet.

```bash
# 1. Clone the repository
git clone https://github.com/CamelBuild/CamelBuild-DeFi.git
cd CamelBuild-DeFi

# 2. Verify the documentation (no dependencies, Node.js >= 18)
node scripts/verify-docs.mjs

# 3. Read the specification
#    docs/ARCHITECTURE.md  ->  module boundaries and interfaces
#    docs/ROADMAP.md       ->  delivery phases
```

<details>
<summary><b>Planned development workflow</b> (enabled as each module lands)</summary>

<br>

```bash
# Smart contracts (Phase 1+)
npm install                # installs the Hardhat workspace
npm run compile            # compiles Solidity and emits ABIs
npm test                   # runs the invariant + unit test suites
npm run coverage           # branch coverage report

# Dashboard (Phase 4+)
npm run dev                # local analytics UI
npm run build              # production build
```

Commands above describe the upcoming workspace; they are documented early so contributors know what to expect.

</details>

---

## Documentation

| Document | Contents |
| :--- | :--- |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Module boundaries, state machines, events, invariants |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Phases, acceptance criteria, dependency graph |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Branching, commit style, review expectations |
| [SECURITY.md](SECURITY.md) | Disclosure process, scope, response times |
| [LICENSE](LICENSE) | MIT — use it, fork it, build on it |

---

## Security

- **Responsible disclosure** is handled privately through GitHub Security Advisories — see [SECURITY.md](SECURITY.md). Acknowledgement within 72 hours.
- **No audited contracts exist yet.** Audit badges, deployment addresses, and TVL figures are only ever published from this repository once independently verifiable.
- **Every module ships with an invariant list** in its specification before implementation begins (conservation of funds, solvency, monotonic rewards).
- **Admin powers are bounded:** timelocked parameters, no unbounded mint, no silent upgrade path.

Found a flaw in the specification itself? That is one of the most valuable reports you can open. 🙏

---

## Contributing

**This project is English-first and built in public.** Documentation, specifications, research, diagrams, tests, and contracts are all welcome.

```bash
git clone https://github.com/CamelBuild/CamelBuild-DeFi.git
cd CamelBuild-DeFi
git checkout -b docs/improve-architecture
node scripts/verify-docs.mjs   # must pass before you open a PR
git commit -m "docs: clarify liquidation threshold example"
git push origin docs/improve-architecture
```

Read [CONTRIBUTING.md](CONTRIBUTING.md) for the full guidelines, and pick up anything labelled `help wanted` or `good first issue`.

<div align="center">

![Good first issue](https://img.shields.io/badge/good%20first%20issue-ready-22c55e?style=flat-square)
![English](https://img.shields.io/badge/language-English-blue?style=flat-square)
![Node](https://img.shields.io/badge/tooling-Node%20%3E%3D%2018-5fa046?style=flat-square)

</div>

---

## License

Released under the [MIT License](LICENSE) — free to use, modify, and distribute, with the copyright notice preserved.

```
MIT License · Copyright (c) 2026 CamelBuild
```

---

<div align="center">

**CamelBuild DeFi Suite** — decentralized exchange, staking, and lending, designed in the open.

<sub>Specifications and projections in this repository are design targets, not financial advice and not live protocol data.</sub>

</div>
