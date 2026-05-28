# SUIVIZ — Interactive Visual Sui Explainer

An ETHVIZ-inspired interactive visual explainer for the Sui blockchain. Covers
the object-centric data model, Move, Mysticeti consensus, gas and storage
rebate, zkLogin, Walrus, Programmable Transaction Blocks, and more, with
hands-on visualizations and code that reflects mainnet behavior as of
**May 28, 2026**.

## Run

```bash
pnpm install
pnpm dev
```

Open <http://localhost:3000>.

## Stack

- Next.js 15 (App Router) + React 19
- TypeScript, Tailwind CSS
- Framer Motion for animations
- D3 for data-driven SVG visualizations
- Shiki for syntax highlighting (Move, Rust, TS)

## Pages

| Path | Topic |
| --- | --- |
| `/` | Home |
| `/life-of-a-transaction` | Life of a Sui Transaction |
| `/wallet-seed-phrase` | Wallets, seed phrases, multisig, zkLogin |
| `/gas-fee-explained` | Gas, storage gas, storage rebate |
| `/deploy-move-package` | Publishing a Move package |
| `/move-basics` | Move language basics on Sui |
| `/move-deep-dive-1` | Objects & ownership |
| `/move-deep-dive-2` | PTBs, dynamic fields, hot potato |
| `/prediction-markets` | Prediction markets on Sui |
| `/mysticeti` | Mysticeti consensus |
| `/zklogin` | zkLogin cryptography |
| `/walrus` | Walrus storage |
| `/deepbook` | DeepBook v3 on-chain CLOB |
| `/native-usdc` | Sui native USDC and stablecoins |
| `/bridges` | Bridges and crossing risk |
| `/account-abstraction` | Account abstraction by construction |
| `/articles` | Article index |
| `/about` | About |
| `/resources` | External resources |
