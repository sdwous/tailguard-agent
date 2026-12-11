#!/usr/bin/env node
// TailGuard CLI agent: node src/cli.mjs <mint> [--json]
//                   node src/cli.mjs trending
import { diligence, memoMarkdown, solanaTrendingPools, fmt } from './engine.js';
const apiKey = process.env.COINGECKO_API_KEY || undefined;
const arg = process.argv[2];
if (!arg) { console.error('Usage: cli.mjs <solana-mint>|trending [--json]'); process.exit(1); }
if (arg === 'trending') {
  const pools = await solanaTrendingPools({ apiKey });
  for (const p of pools.slice(0, 15)) {
    const a = p.attributes;
    console.log(`${a.name}  $${Number(a.base_token_price_usd || 0).toPrecision(3)}  24h ${Number(a.price_change_percentage?.h24 || 0).toFixed(1)}%  liq $${fmt(Number(a.reserve_in_usd || 0))}  vol $${fmt(Number(a.volume_usd?.h24 || 0))}`);
  }
} else {
  const d = await diligence(arg, { apiKey });
  console.log(process.argv.includes('--json') ? JSON.stringify(d, null, 2) : memoMarkdown(d));
}
