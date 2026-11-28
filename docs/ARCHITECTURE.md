# Architecture

> Module boundaries, state machines, events, and invariants for the **CamelBuild DeFi Suite**.
> Specification stage — interfaces below describe the intended design and may change before an audit.

---

## Table of contents

1. [Design goals](#design-goals)
2. [Module map](#module-map)
3. [DEX](#dex)
4. [Staking](#staking)
5. [Lending](#lending)
6. [Shared infrastructure](#shared-infrastructure)
7. [State machines](#state-machines)
8. [Invariants](#invariants)
9. [Event and indexing model](#event-and-indexing-model)
10. [Threat model summary](#threat-model-summary)

---

## Design goals

| Goal | Rule enforced in design |
| :--- | :--- |
| **Custody safety** | No module holds authority to move a user's funds outside the rules the user explicitly signed. |
| **Bounded supply** | Only the token contract can mint, and only within a fixed supply cap set at deployment. |
| **Predictable accounting** | Balances derive from accumulators (`feePerShare`, `rewardPerToken`), never from loops over users. |
| **Graceful degradation** | An oracle failure pauses borrowing, but never freezes users out of their own collateral. |
| **Composability** | LP shares are standard ERC-20-like shares so they can be used as collateral in the lending module. |

---

## Module map

| Module | Responsibilities | Depends on |
| :--- | :--- | :--- |
| `CamelToken` | Fixed-cap ERC-20 governance/reward token | — |
| `CamelRouter` | Multi-hop swaps, path validation, slippage checks | `CamelPair` |
| `CamelPair` | Constant-product pool, fee accrual, LP shares | — |
| `CamelGauge` | Lock weights, emission distribution, claim logic | `CamelToken` |
| `CamelLendingPool` | Deposits, borrows, interest accrual, liquidations | Oracle adapter, `CamelToken` |
| `CamelOracle` | Price feed adapter with staleness & deviation guards | External feeds |
| `CamelGovernance` | Proposals, timelock, parameter updates | All parameterised modules |
| `CamelTreasury` | Receives protocol fees, spends under governance | DEX, Lending |

Dependency direction is strictly downward: **governance → modules → token/oracle**, with no circular calls.

---

## DEX

### Pool

A pool holds two reserves, `reserve0` and `reserve1`, and enforces the invariant:

```text
k = reserve0 * reserve1   (k never decreases after a swap fee is applied)
```

**Swap fee** — 0.30% of the input amount stays in the pool, which increases `k` and therefore the value of each LP share.

```text
amountInWithFee = amountIn * 997 / 1000
amountOut       = (amountInWithFee * reserveOut) / (reserve0 + amountInWithFee)
```

### LP shares

```text
sharesOut = amountIn * totalSupply / reserve        // first deposit locks a minimum liquidity
amountOut = sharesIn * reserve / totalSupply       // withdrawal is always proportional
```

A minimum liquidity (`MINIMUM_LIQUIDITY = 1000`) is permanently locked on first deposit to prevent share-price manipulation with tiny deposits.

### Router

- Validates paths, deadlines, and minimum-output slippage bounds.
- Supports single-hop and multi-hop swaps (`A → B → C`).
- Never holds funds between operations: input is pulled and output is pushed within one transaction.

---

## Staking

### Reward accumulator

Rewards are computed with a single accumulator instead of per-user loops:

```text
rewardPerToken = rewardPerTokenStored
               + (lastApplicableTime - rewardPerTokenLastUpdated) * rate * 1e18 / totalWeight

earned(user) = balanceOf(user) * (rewardPerToken - userRewardPerTokenPaid[user]) / 1e18
             + rewards[user]
```

### Lock weights

| Lock period | Multiplier |
| :--- | :---: |
| 30 days | 1.0× |
| 90 days | 1.5× |
| 180 days | 2.0× |
| 365 days | 3.0× |

Weight = `amount × multiplier`. Total weight, not total staked balance, determines each user's share of emissions.

### Rules

- Locked balances cannot be transferred or withdrawn before maturity; unlocking is permissionless and automatic.
- Emission rate decays on a fixed schedule and can only be reduced (never raised) without a governance proposal.

---

## Lending

### Interest-rate model (utilisation `U`)

```text
U  = totalBorrows / (totalCash + totalBorrows)

U <= kink :  borrowRate = baseRate + slope1 * (U / kink)
U >  kink :  borrowRate = baseRate + slope1 + slope2 * ((U - kink) / (1 - kink))

supplyRate = borrowRate * U * (1 - reserveFactor)
```

The kink keeps rates low in the healthy zone and rises sharply past it to pull utilisation back down.

### Collateral and health

```text
borrowingPower = Σ (collateralValue_i * ltv_i)
healthFactor   = Σ (collateralValue_i * liquidationThreshold_i) / totalBorrowValue

liquidatable when  healthFactor < 1
```

### Liquidation

1. A liquidator repays up to the **close factor** (50% of the debt).
2. They receive the collateral at a **liquidation bonus** (5%).
3. Bad debt beyond that is absorbed by the **reserve factor** before affecting supplier balances.

### Oracle guardrails

A price is accepted only if:

- **Fresh** — timestamp within the module's maximum age (default 1 hour).
- **Consistent** — deviation from the previous accepted price below 1%.
- **Bounded** — price change per block within a configured band.

If a guard fails, new borrows and liquidations pause; users can still withdraw unencumbered collateral.

---

## Shared infrastructure

| Component | Role |
| :--- | :--- |
| **Token** | Fixed-cap ERC-20 used for staking, governance weight, and fee routing. |
| **Governance** | Propose → vote → **timelock (48 h)** → execute. Controls only parameter setters, never user balances. |
| **Treasury** | Receives the 1/6 protocol swap fee and the lending reserve factor; spends only via governance execution. |
| **Indexer** | Consumes module events into the analytics dashboard that powers the repository's charts. |

---

## State machines

### Lending position

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Supplied : supply(asset)
    Supplied --> Borrowing : borrow(asset)
    Borrowing --> Supplied : repay(debt)
    Supplied --> Idle : withdraw(asset)
    Borrowing --> Liquidating : healthFactor < 1
    Liquidating --> Supplied : liquidation clears debt
    Liquidating --> Idle : collateral fully closed
    Idle --> [*]
```

### Governance proposal

```mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> Active : propose()
    Active --> Succeeded : quorum reached
    Active --> Defeated : quorum not reached
    Succeeded --> Queued : queue() in timelock
    Queued --> Executed : execute() after delay
    Queued --> Expired : 7 days pass
    Executed --> [*]
```

---

## Invariants

Every module must document and test the following before implementation is considered complete.

| # | Invariant | Applies to |
| :--: | :--- | :--- |
| I1 | **Conservation:** sum of user balances + accrued fees == tracked total supply. | All |
| I2 | **Solvency:** `totalCash + totalBorrows >= totalSupplied + reserves` at every block. | Lending |
| I3 | **Monotonic rewards:** `earned(user)` never decreases, except when rewards are claimed. | Staking |
| I4 | **No free swaps:** a swap cannot return more value than was paid in, after fees. | DEX |
| I5 | **Share monotonicity:** an LP share is worth ≥ its value at mint time. | DEX |
| I6 | **Bounded mint:** total minted ≤ `MAX_SUPPLY`, and only the token contract mints. | Token |
| I7 | **Delayed admin:** no parameter change is executable before the timelock expires. | Governance |
| I8 | **Oracle monotonicity:** a stale or deviating price can never move a health factor. | Lending |

---

## Event and indexing model

```text
CamelPair      → Swap(sender, amount0In, amount1In, amount0Out, amount1Out, to)
                 Mint(sender, amount0, amount1), Burn(sender, amount0, amount1, to)
                 Sync(reserve0, reserve1)

CamelGauge     → Staked(user, amount, lockUntil), Unstaked(user, amount)
                 RewardPaid(user, reward), EmissionRateUpdated(rate)

CamelLendingPool→ Supply(asset, amount), Withdraw(asset, amount)
                 Borrow(asset, amount), Repay(asset, amount)
                 Liquidate(borrower, collateralAsset, repaidAmount, seizedAmount)
                 ReserveFactorUpdated(factor)
```

The indexer consumes these events to produce the analytics layer: TVL series, per-market utilisation, and emission distribution — the same data shape used by the charts in the [README](../README.md).

---

## Threat model summary

| Risk | Mitigation |
| :--- | :--- |
| Oracle manipulation | Multi-guard adapter, per-block price band, pause on failure. |
| Flash-loan governance attack | Voting weight snapshotted at proposal creation, never live balance. |
| Reward inflation bug | Accumulator-based accounting; emission rate is non-increasing by rule. |
| Donation / share-price attack | Minimum locked liquidity in DEX, virtual-offset accounting in lending. |
| Admin key compromise | Timelock (48 h) + parameter allow-list + public monitoring of pending actions. |
| Runaway utilisation | Kink rate model pushes borrow rates up and incentivises repayment. |
| Contract upgrade risk | No silent proxies; any upgrade flows through governance with a visible delay. |
