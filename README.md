# TailGuard Agent 🦎🛡️

**Vet any Solana long-tail token in seconds — with receipts.**

Paste a mint address. TailGuard pulls **CoinGecko onchain data** (pools, liquidity,
24h volume, FDV, pool age) and checks the mint account directly on **Solana RPC**
(mint/freeze authority, top-10 holder concentration), then writes a cited risk
memo with a transparent 0–100 score. Every number names its source; nothing is
invented. Built during the Long Tail hackathon (1–15 Dec 2026), AI Agents track.

**Live demo:** https://sdwous.github.io/tailguard-agent/
**Demo video:** see `docs/demo.mp4` in this repo (also linked in the submission).

## Why it exists
Solana's long tail launches thousands of tokens a day. The first question is
always the same — *is this a rug?* — and answering it means stitching together
a DEX aggregator, an explorer and authority checkers by hand. TailGuard is the
agent that does that stitching autonomously and shows its work factor by factor.

## What it does
- **Due-diligence memo** for any mint: price, FDV, liquidity across all pools,
  deepest pool + age, authority status, concentration — plus a factorised risk
  score (liquidity depth, liquidity/FDV, pool age, concentration, live
  authorities, churn, violent moves).
- **Live long-tail board:** CoinGecko onchain trending Solana pools, one click
  to vet any of them.
- **Watchlist agent:** vetted tokens are remembered; one click re-checks them
  all and surfaces verdict changes.
- **Three surfaces, one engine:** web UI, CLI agent, and an MCP server so
  Claude/Cursor/other agents can call `vet_solana_token` as a tool.

## How CoinGecko API is used
CoinGecko data is the core of the product:
- `GET /onchain/networks/solana/trending_pools` — the live trending board.
- `GET /onchain/networks/solana/tokens/{mint}` and `.../pools` — token price,
  FDV, market cap, per-pool reserve/volume/age/txns behind every memo.
  With a hackathon Analyst key (`COINGECKO_API_KEY`) these run on
  `pro-api.coingecko.com`; without a key the agent falls back to CoinGecko's
  GeckoTerminal public API (same dataset and schema), so the demo never dies
  on a missing key.
- Attribution ("Data by CoinGecko API") is shown in the UI and every memo.

## How Solana is used
- Direct Solana mainnet RPC: `getAccountInfo` parses the SPL mint account
  (mint authority, freeze authority, supply, decimals — parsed byte-by-byte,
  no indexer), `getTokenLargestAccounts` measures holder concentration.
- The product is Solana-native end to end: Solana pools, Solana mints,
  Solana risk patterns (live authorities, fresh pools, thin liquidity).

## Run it
```bash
# Web UI (static, no build)
npx serve .   # static site at repo root (GitHub Pages)

# CLI agent
node src/cli.mjs DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263   # BONK memo
node src/cli.mjs trending                                        # live board
node src/cli.mjs <mint> --json

# MCP server (stdio) for Claude/Cursor
node src/mcp.mjs
# tools: vet_solana_token {mint}, solana_trending_pools {}

# Tests
node --test test/engine.test.mjs
```
Optional: copy `.env.example` to `.env` and set `COINGECKO_API_KEY` to your
hackathon Analyst key for higher limits and the pro onchain endpoints.
Never commit a real key.

## Architecture
`src/engine.js` is the single shared engine (data fetching, mint parsing,
risk scoring, memo rendering) used unchanged by `public/index.html`,
`src/cli.mjs` and `src/mcp.mjs`. Zero dependencies, Node ≥ 18 / any modern
browser.

## Screenshots
![TailGuard home](docs/shot-home.png)
![Due-diligence memo](docs/shot-memo.png)

MIT licensed. Not financial advice.
