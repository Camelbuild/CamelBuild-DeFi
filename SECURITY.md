# Security Policy

## Status of this project

CamelBuild DeFi Suite is in **active specification and development**.

- There is **no mainnet deployment**.
- There are **no audited contracts** published from this repository yet.
- Nothing here should be used with real funds.

Any contract address, audit badge, or TVL number that appears elsewhere claiming to be this protocol should be independently verified before you interact with it.

## Reporting a vulnerability

DeFi vulnerabilities directly translate into loss of user funds, so responsible disclosure matters.

| Item | Detail |
| :--- | :--- |
| **Report via** | GitHub Security Advisory → *Report a vulnerability* on this repository |
| **Response time** | Acknowledgement within 72 hours |
| **Please include** | Affected file/module, impact, reproduction steps or proof of concept, suggested fix |

If private reporting is unavailable, open a minimal public issue titled `[SECURITY]` containing **no exploit details**, and maintainers will contact you privately.

## Scope

In scope: any code, specification, or documented parameter in this repository that could lead to loss of funds, unauthorized state transitions, or incorrect accounting.

Out of scope: third-party protocols, social-engineering attacks, and issues in example code that is clearly marked `EXAMPLE` or `NOT FOR PRODUCTION`.

## Safe-handling rules for researchers

- Do not access funds that are not yours.
- Use local test networks only.
- Give us reasonable time to fix and release before publishing details.

## Disclosure policy

Accepted reports are credited (unless anonymity is requested) in `SECURITY.md` and in release notes once a fix ships.
