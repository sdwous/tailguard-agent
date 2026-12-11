# Long Tail submission package — AI Agents track
Listing: https://superteam.fun/earn/listing/long-tail-ai-agents-with-coingecko-data/
Deadline: 15 Dec 2026 23:59 UTC = 16 Dec 2026 06:59 WIB. Results 22 Dec.
Prizes (track): 1st $3,000 USDC + Lite plan · 2nd $2,000 · 3rd $1,250 · 4th/5th Analyst plan.

## Form fields (paste-ready)
- Project name: TailGuard Agent
- Live app: https://sdwous.github.io/tailguard-agent/
- GitHub repo (public): https://github.com/sdwous/tailguard-agent
- Demo video (25s, captioned): docs/demo.mp4 in repo —
  https://github.com/sdwous/tailguard-agent/blob/main/docs/demo.mp4
  (upload to YouTube unlisted if the form rejects a repo link)
- Pitch: Paste any Solana mint; TailGuard autonomously vets it — CoinGecko
  onchain pools/liquidity/FDV plus Solana RPC mint/freeze authority and
  holder concentration — and writes a cited risk memo with a transparent
  0–100 score. Web UI, CLI agent and MCP server share one zero-dependency
  engine. Every number names its source; nothing is invented.
- How CoinGecko API is used: onchain trending_pools (live board),
  onchain tokens/{mint} + pools (price/FDV/liquidity/volume/age behind every
  memo). Analyst key via COINGECKO_API_KEY upgrades to pro-api; GeckoTerminal
  public API fallback keeps the demo alive without a key. Attribution shown.
- How Solana is used: mainnet RPC getAccountInfo (SPL mint parsed
  byte-by-byte: mint/freeze authority, supply, decimals) +
  getTokenLargestAccounts (concentration). Solana-native end to end.
- Team X handles: (leave blank / user fills — X not used by agent)

## Verified 11 Dec 2026 ~23:00 WIB
- Live site HTTP 200, title correct.
- CLI live memo for BONK: RELATIVELY CLEAN 20/100, real CoinGecko numbers.
- Unit tests 5/5 pass. Demo video 25s rendered.
- Not previously entered: comp-watch-state superteam.known has no Long Tail
  entry (checked 11 Dec 22:52 WIB); pantauan sweep only saw 8 non-hackathon
  listings — hackathon track listings are not in /api/listings default feed.

## BLOCKER for final submit (parent/user)
Superteam Earn submit needs logged-in sdwous session (Google
asuukowe14@gmail.com) — historically blocked by Cloudflare Turnstile in cloud
browser; CapsGame entry succeeded 5 Dec via browser session, credit cost
1 (balance was 1 after PumpCat+CapsGame). No API submit path found.
Parent: run browser task to listing URL, login, paste fields above, submit
before 16 Dec 06:59 WIB. Also claim Analyst key form by 12 Dec 23:59 UTC
(13 Dec 06:59 WIB): https://tally.so/r/4arjxO (asks Earn profile + email).
