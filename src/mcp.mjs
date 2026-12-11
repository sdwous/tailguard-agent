#!/usr/bin/env node
// TailGuard MCP server (stdio, JSON-RPC 2.0) — lets any MCP client
// (Claude, Cursor, …) call the agent as tools:
//   vet_solana_token { mint }  -> cited risk memo
//   solana_trending_pools {}   -> live long-tail board
import { createInterface } from 'node:readline';
import { diligence, memoMarkdown, solanaTrendingPools, fmt } from './engine.js';
const apiKey = process.env.COINGECKO_API_KEY || undefined;
const tools = [
  { name: 'vet_solana_token', description: 'Due-diligence memo for a Solana token mint: CoinGecko onchain pools/liquidity/FDV + Solana RPC mint/freeze authority and holder concentration, with a transparent risk score. Every figure cited.',
    inputSchema: { type: 'object', properties: { mint: { type: 'string', description: 'Solana token mint address' } }, required: ['mint'] } },
  { name: 'solana_trending_pools', description: 'Live Solana trending DEX pools from CoinGecko onchain (price, 24h change, liquidity, volume).',
    inputSchema: { type: 'object', properties: {} } },
];
async function call(name, args) {
  if (name === 'vet_solana_token') return memoMarkdown(await diligence(args.mint, { apiKey }));
  if (name === 'solana_trending_pools') {
    const pools = await solanaTrendingPools({ apiKey });
    return pools.slice(0, 15).map(p => { const a = p.attributes;
      return `${a.name} $${Number(a.base_token_price_usd || 0).toPrecision(3)} 24h ${Number(a.price_change_percentage?.h24 || 0).toFixed(1)}% liq $${fmt(Number(a.reserve_in_usd || 0))}`;
    }).join('\n');
  }
  throw new Error('unknown tool ' + name);
}
const rl = createInterface({ input: process.stdin });
rl.on('line', async line => {
  let msg; try { msg = JSON.parse(line); } catch { return; }
  const reply = result => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: msg.id, result }) + '\n');
  try {
    if (msg.method === 'initialize') reply({ protocolVersion: '2024-11-05', capabilities: { tools: {} },
      serverInfo: { name: 'tailguard', version: '1.0.0' } });
    else if (msg.method === 'tools/list') reply({ tools });
    else if (msg.method === 'tools/call') {
      const text = await call(msg.params.name, msg.params.arguments || {});
      reply({ content: [{ type: 'text', text }] });
    } else if (msg.id != null) reply({});
  } catch (e) {
    process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: msg.id,
      error: { code: -32000, message: String(e.message || e) } }) + '\n');
  }
});
