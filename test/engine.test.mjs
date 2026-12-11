import { test } from 'node:test';
import assert from 'node:assert';
import { scoreRisk, parseMintAccount, memoMarkdown, fmt } from '../src/engine.js';

test('clean token scores low', () => {
  const r = scoreRisk({ liquidityUsd: 2_000_000, volume24hUsd: 500_000, fdvUsd: 10_000_000,
    poolAgeDays: 400, top10Share: 0.2, hasMintAuth: false, hasFreezeAuth: false, priceChange24h: 3 });
  assert.ok(r.score <= 10, r.score); assert.equal(r.verdict, 'RELATIVELY CLEAN');
});
test('rug pattern scores AVOID', () => {
  const r = scoreRisk({ liquidityUsd: 2_000, volume24hUsd: 90_000, fdvUsd: 5_000_000,
    poolAgeDays: 0.2, top10Share: 0.95, hasMintAuth: true, hasFreezeAuth: true, priceChange24h: 400 });
  assert.ok(r.score >= 65, r.score); assert.equal(r.verdict, 'AVOID');
  assert.ok(r.factors.length >= 7);
});
test('parseMintAccount reads authorities/supply/decimals', () => {
  const b = Buffer.alloc(82);
  b.writeUInt32LE(1, 0); b.writeBigUInt64LE(1_000_000_000n, 36); b[44] = 6; b.writeUInt32LE(0, 46);
  const p = parseMintAccount(b.toString('base64'));
  assert.equal(p.hasMintAuth, true); assert.equal(p.hasFreezeAuth, false);
  assert.equal(p.decimals, 6); assert.equal(p.supply, '1000000000');
});
test('memo cites sources and verdict', () => {
  const m = memoMarkdown({ mint: 'X', started: 't', symbol: 'ABC', name: 'Abc', priceUsd: 1,
    fdvUsd: 2, marketCapUsd: 2, liquidityUsd: 3, volume24hUsd: 4, poolCount: 1, topPool: null,
    onchain: { mintAuthorityLive: false, freezeAuthorityLive: false, top10Share: 0.1 },
    risk: { score: 5, verdict: 'RELATIVELY CLEAN', factors: [{ points: 0, label: 'ok', detail: 'fine' }] },
    sources: ['CoinGecko onchain: /x'] });
  assert.match(m, /RELATIVELY CLEAN/); assert.match(m, /CoinGecko/);
});
test('fmt scales', () => { assert.equal(fmt(1_500_000), '1.50M'); assert.equal(fmt(null), '—'); });
