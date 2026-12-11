// TailGuard engine — shared by web UI, CLI and MCP server.
// Every figure is traceable: each finding carries its source + endpoint.
export const CG_PUBLIC = 'https://api.coingecko.com/api/v3';
export const CG_PRO = 'https://pro-api.coingecko.com/api/v3';
export const SOLANA_RPC = 'https://api.mainnet-beta.solana.com';
export const MINT_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export function cgBase(apiKey) { return apiKey ? CG_PRO : CG_PUBLIC; }
export function cgHeaders(apiKey) {
  return apiKey ? { 'x-cg-pro-api-key': apiKey } : {};
}
async function jget(url, headers = {}, fetchImpl = fetch) {
  const r = await fetchImpl(url, { headers });
  if (!r.ok) throw new Error(`HTTP ${r.status} ${url.split('?')[0]}`);
  return r.json();
}

export async function searchCoins(q, { apiKey, fetchImpl } = {}) {
  const d = await jget(`${cgBase(apiKey)}/search?query=${encodeURIComponent(q)}`, cgHeaders(apiKey), fetchImpl);
  return (d.coins || []).slice(0, 8);
}
export async function coinDetail(id, { apiKey, fetchImpl } = {}) {
  return jget(`${cgBase(apiKey)}/coins/${id}?localization=false&tickers=false&market_data=true&community_data=false&developer_data=false`,
    cgHeaders(apiKey), fetchImpl);
}
export async function solanaTrendingPools({ apiKey, fetchImpl } = {}) {
  const d = await jget(`${cgBase(apiKey)}/onchain/networks/solana/trending_pools?page=1`, cgHeaders(apiKey), fetchImpl);
  return d.data || [];
}
// Onchain token endpoints need a key on CoinGecko proper; without one we use
// CoinGecko's own GeckoTerminal public API (same dataset, same schema).
export const GT = 'https://api.geckoterminal.com/api/v2';
export async function tokenPools(mint, { apiKey, fetchImpl } = {}) {
  const url = apiKey
    ? `${CG_PRO}/onchain/networks/solana/tokens/${mint}/pools?page=1`
    : `${GT}/networks/solana/tokens/${mint}/pools?page=1`;
  const d = await jget(url, cgHeaders(apiKey), fetchImpl);
  return d.data || [];
}
export async function tokenInfo(mint, { apiKey, fetchImpl } = {}) {
  const url = apiKey
    ? `${CG_PRO}/onchain/networks/solana/tokens/${mint}`
    : `${GT}/networks/solana/tokens/${mint}`;
  const d = await jget(url, cgHeaders(apiKey), fetchImpl);
  return d.data || null;
}
async function rpc(method, params, fetchImpl = fetch) {
  const r = await fetchImpl(SOLANA_RPC, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  });
  const d = await r.json();
  if (d.error) throw new Error(`Solana RPC ${method}: ${d.error.message}`);
  return d.result;
}
// Parse a classic SPL mint account (82 bytes): mintAuthority option+key,
// supply u64, decimals, freezeAuthority option+key.
export function parseMintAccount(base64) {
  const bin = typeof Buffer !== 'undefined'
    ? Buffer.from(base64, 'base64')
    : Uint8Array.from(atob(base64), c => c.charCodeAt(0));
  if (bin.length < 82) return null;
  const dv = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);
  const hasMintAuth = dv.getUint32(0, true) === 1;
  const supply = dv.getBigUint64(36, true);
  const decimals = bin[44];
  const hasFreezeAuth = dv.getUint32(46, true) === 1;
  return { hasMintAuth, hasFreezeAuth, supply: supply.toString(), decimals };
}
export async function mintOnchain(mint, { fetchImpl } = {}) {
  const [acc, largest] = await Promise.all([
    rpc('getAccountInfo', [mint, { encoding: 'base64' }], fetchImpl).catch(() => null),
    rpc('getTokenLargestAccounts', [mint], fetchImpl).catch(() => null),
  ]);
  let parsed = null;
  const data = acc?.value?.data?.[0];
  if (data) { try { parsed = parseMintAccount(data); } catch { /* token-2022 etc */ } }
  let top10Share = null;
  if (largest?.value?.length && parsed) {
    const supply = Number(parsed.supply);
    if (supply > 0) {
      const top = largest.value.slice(0, 10).reduce((s, a) => s + Number(a.amount), 0);
      top10Share = top / supply;
    }
  }
  return { parsed, top10Share, largestCount: largest?.value?.length ?? 0 };
}

// ---- Risk scoring: transparent, factorised, cited ----
export function scoreRisk({ liquidityUsd, volume24hUsd, fdvUsd, poolAgeDays, top10Share, hasMintAuth, hasFreezeAuth, priceChange24h }) {
  const factors = [];
  let score = 0; // 0 safe .. 100 dangerous
  const add = (points, label, detail) => { score += points; factors.push({ points, label, detail }); };
  if (liquidityUsd == null) add(15, 'Liquidity unknown', 'No pool liquidity reported by CoinGecko onchain');
  else if (liquidityUsd < 5_000) add(30, 'Paper-thin liquidity', `$${fmt(liquidityUsd)} — a small sell moves price violently`);
  else if (liquidityUsd < 50_000) add(20, 'Thin liquidity', `$${fmt(liquidityUsd)} in pools`);
  else if (liquidityUsd < 250_000) add(10, 'Modest liquidity', `$${fmt(liquidityUsd)} in pools`);
  else add(0, 'Healthy liquidity', `$${fmt(liquidityUsd)} in pools`);
  if (fdvUsd && liquidityUsd) {
    const ratio = liquidityUsd / fdvUsd;
    if (ratio < 0.01) add(20, 'Liquidity/FDV < 1%', `Only ${(ratio * 100).toFixed(2)}% of FDV is actually tradeable`);
    else if (ratio < 0.05) add(10, 'Liquidity/FDV < 5%', `${(ratio * 100).toFixed(1)}% of FDV in pools`);
    else add(0, 'Liquidity/FDV sane', `${(ratio * 100).toFixed(1)}% of FDV in pools`);
  }
  if (poolAgeDays != null) {
    if (poolAgeDays < 1) add(15, 'Pool < 1 day old', 'Brand-new pool — no track record, classic rug window');
    else if (poolAgeDays < 7) add(8, 'Pool < 7 days old', `${poolAgeDays.toFixed(1)} days of history`);
    else add(0, 'Pool seasoned', `${Math.floor(poolAgeDays)} days old`);
  }
  if (top10Share != null) {
    if (top10Share > 0.8) add(20, 'Top-10 wallets > 80%', `${(top10Share * 100).toFixed(1)}% of supply in 10 accounts (incl. pools/LP)`);
    else if (top10Share > 0.5) add(12, 'Top-10 wallets > 50%', `${(top10Share * 100).toFixed(1)}% concentration`);
    else if (top10Share > 0.3) add(5, 'Top-10 wallets > 30%', `${(top10Share * 100).toFixed(1)}% concentration`);
    else add(0, 'Supply dispersed', `Top-10 hold ${(top10Share * 100).toFixed(1)}%`);
  }
  if (hasMintAuth) add(12, 'Mint authority LIVE', 'Creator can mint unlimited new supply');
  else if (hasMintAuth === false) add(0, 'Mint authority revoked', 'Supply cannot be inflated');
  if (hasFreezeAuth) add(12, 'Freeze authority LIVE', 'Creator can freeze your tokens');
  else if (hasFreezeAuth === false) add(0, 'Freeze authority revoked', 'Tokens cannot be frozen');
  if (volume24hUsd != null && liquidityUsd) {
    const churn = volume24hUsd / liquidityUsd;
    if (churn > 10) add(8, 'Volume/liquidity > 10x', 'Extreme churn — wash-trading or exit liquidity pattern');
    else add(0, 'Churn normal', `24h volume is ${churn.toFixed(1)}x liquidity`);
  }
  if (priceChange24h != null && Math.abs(priceChange24h) > 100)
    add(5, 'Violent 24h move', `${priceChange24h.toFixed(0)}% in 24h — volatility is the risk`);
  score = Math.max(0, Math.min(100, score));
  const verdict = score >= 65 ? 'AVOID' : score >= 45 ? 'HIGH RISK' : score >= 25 ? 'CAUTION' : 'RELATIVELY CLEAN';
  return { score, verdict, factors };
}
export function fmt(n) {
  if (n == null || !isFinite(n)) return '—';
  if (Math.abs(n) >= 1e9) return (n / 1e9).toFixed(2) + 'B';
  if (Math.abs(n) >= 1e6) return (n / 1e6).toFixed(2) + 'M';
  if (Math.abs(n) >= 1e3) return (n / 1e3).toFixed(1) + 'K';
  return Number(n).toFixed(2);
}

// Full due-diligence memo for a Solana mint. Every number cited.
export async function diligence(mint, opts = {}) {
  const started = new Date().toISOString();
  const [info, pools, onchain] = await Promise.all([
    tokenInfo(mint, opts).catch(() => null),
    tokenPools(mint, opts).catch(() => []),
    mintOnchain(mint, opts).catch(() => ({ parsed: null, top10Share: null })),
  ]);
  const a = info?.attributes || {};
  const sorted = [...pools].sort((x, y) =>
    Number(y.attributes?.reserve_in_usd || 0) - Number(x.attributes?.reserve_in_usd || 0));
  const top = sorted[0]?.attributes || {};
  const liquidityUsd = sorted.reduce((s, p) => s + Number(p.attributes?.reserve_in_usd || 0), 0)
    || Number(a.total_reserve_in_usd || 0) || null;
  const volume24hUsd = sorted.reduce((s, p) => s + Number(p.attributes?.volume_usd?.h24 || 0), 0)
    || Number(a.volume_usd?.h24 || 0) || null;
  const poolAgeDays = top.pool_created_at
    ? (Date.now() - new Date(top.pool_created_at).getTime()) / 864e5 : null;
  const risk = scoreRisk({
    liquidityUsd, volume24hUsd,
    fdvUsd: Number(a.fdv_usd || top.fdv_usd || 0) || null,
    poolAgeDays, top10Share: onchain.top10Share,
    hasMintAuth: onchain.parsed?.hasMintAuth ?? null,
    hasFreezeAuth: onchain.parsed?.hasFreezeAuth ?? null,
    priceChange24h: Number(top.price_change_percentage?.h24 ?? NaN) || null,
  });
  return {
    mint, started,
    name: a.name || null, symbol: a.symbol || null,
    priceUsd: Number(a.price_usd || top.base_token_price_usd || 0) || null,
    fdvUsd: Number(a.fdv_usd || top.fdv_usd || 0) || null,
    marketCapUsd: Number(a.market_cap_usd || 0) || null,
    liquidityUsd, volume24hUsd, poolCount: sorted.length,
    topPool: sorted[0] ? {
      name: top.name, dex: sorted[0].relationships?.dex?.data?.id || null,
      address: top.address, createdAt: top.pool_created_at, ageDays: poolAgeDays,
      priceChange: top.price_change_percentage || null,
      txns24h: top.transactions?.h24 || null,
    } : null,
    onchain: {
      mintAuthorityLive: onchain.parsed?.hasMintAuth ?? null,
      freezeAuthorityLive: onchain.parsed?.hasFreezeAuth ?? null,
      decimals: onchain.parsed?.decimals ?? null,
      top10Share: onchain.top10Share,
    },
    risk,
    sources: [
      opts.apiKey
        ? `CoinGecko API (Analyst): /onchain/networks/solana/tokens/${mint} + /pools`
        : `CoinGecko GeckoTerminal API: /networks/solana/tokens/${mint} + /pools (Analyst key upgrades to CoinGecko onchain endpoints)`,
      `Solana RPC: getAccountInfo + getTokenLargestAccounts (${mint})`,
    ],
  };
}
export function memoMarkdown(d) {
  const lines = [
    `# TailGuard memo — ${d.symbol || '?'} (${d.name || 'unknown'})`,
    ``,
    `Mint: \`${d.mint}\` · Generated ${d.started} · Verdict: **${d.risk.verdict}** (risk ${d.risk.score}/100)`,
    ``,
    `- Price: $${d.priceUsd ?? '—'} · FDV: $${fmt(d.fdvUsd)} · Market cap: $${fmt(d.marketCapUsd)}`,
    `- Pool liquidity (all pools): $${fmt(d.liquidityUsd)} across ${d.poolCount} pool(s) · 24h volume: $${fmt(d.volume24hUsd)}`,
    d.topPool ? `- Deepest pool: ${d.topPool.name} on ${d.topPool.dex || '?'} (age ${d.topPool.ageDays?.toFixed(1)}d)` : `- No pools found`,
    `- Mint authority live: ${d.onchain.mintAuthorityLive} · Freeze authority live: ${d.onchain.freezeAuthorityLive} · Top-10 share: ${d.onchain.top10Share != null ? (d.onchain.top10Share * 100).toFixed(1) + '%' : '—'}`,
    ``, `## Risk factors`,
    ...d.risk.factors.map(f => `- [+${f.points}] **${f.label}** — ${f.detail}`),
    ``, `## Sources`, ...d.sources.map(s => `- ${s}`),
    ``, `Data by CoinGecko API. Not financial advice.`,
  ];
  return lines.join('\n');
}
