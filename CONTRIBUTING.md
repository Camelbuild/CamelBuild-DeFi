# Contributing to CamelBuild DeFi Suite

Thanks for your interest in contributing. This project is at the **specification and design** stage, so most early contributions are documentation, research, and specification improvements.

## Ground rules

1. **English only.** All documentation, code comments, commit messages, and issues are written in English.
2. **No fabricated data.** Never present projections, targets, or example numbers as real on-chain metrics. Charts and tables must be labelled as *targets*, *projections*, or *examples*.
3. **No deployed addresses unless verified.** Contract addresses, audits, or TVL figures may only be added when they are publicly verifiable.
4. **Safety first.** DeFi code moves user funds. Any smart contract contribution must be readable, commented, and accompanied by tests.

## How to contribute

1. Fork the repository and create a branch from `main`:
   ```bash
   git clone https://github.com/<your-username>/CamelBuild-DeFi.git
   cd CamelBuild-DeFi
   git checkout -b docs/improve-architecture
   ```
2. Make your changes.
3. Verify the documentation locally (no dependencies required):
   ```bash
   node scripts/verify-docs.mjs
   ```
4. Open a pull request using the template and describe:
   - **What** changed,
   - **Why** it changed,
   - **How** it was verified.

## Contribution types we welcome

| Type | Examples | Difficulty |
| :-- | :--- | :-- |
| 📄 Documentation | Tutorials, FAQs, diagrams, translations | Beginner |
| 📐 Specification | AMM curve math, interest-rate model, risk parameters | Intermediate |
| 🧪 Research | Competitor analysis, oracle design, economic attack review | Intermediate |
| ⚙️ Engineering | Solidity modules, test suites, SDK, dashboard | Advanced |
| 🔐 Security | Threat models, invariant lists, audit checklists | Advanced |

## Commit convention

Use [Conventional Commits](https://www.conventionalcommits.org/):

```
docs: add oracle adapter specification
feat: add constant-product pool interface
fix: correct liquidation threshold example in docs
```

## Reporting issues

- **Bugs in docs** → open a normal issue with the file path.
- **Security vulnerabilities** → follow [SECURITY.md](SECURITY.md). Do **not** open a public issue.

By contributing, you agree that your contributions are licensed under the [MIT License](LICENSE).
