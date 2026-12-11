// Render README screenshots + demo slides (SVG -> PNG via resvg) using the
// real BONK memo numbers captured 2026-12-11.
import { Resvg } from '/home/hatch/workspace/nft-images/node_modules/@resvg/resvg-js/index.js';
import { writeFileSync } from 'node:fs';
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
function slide(title, lines, accent='#2dd4bf'){
  const body=lines.map((l,i)=>`<text x="70" y="${210+i*52}" font-family="DejaVu Sans" font-size="34" fill="${l.startsWith('!')?'#f87171':l.startsWith('+')?'#34d399':'#e8f1f8'}">${esc(l.replace(/^[!+]/,''))}</text>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900">
  <rect width="1600" height="900" fill="#070b12"/>
  <rect x="0" y="0" width="1600" height="10" fill="${accent}"/>
  <text x="70" y="120" font-family="DejaVu Sans" font-weight="bold" font-size="58" fill="#ffffff">${esc(title)}</text>
  ${body}
  <text x="70" y="845" font-family="DejaVu Sans" font-size="26" fill="#8fa6bb">TailGuard Agent · Data by CoinGecko API · Solana RPC</text></svg>`;
}
const shots={
 'docs/shot-home.png': slide('TailGuard Agent',[
   'Vet any Solana long-tail token in seconds — with receipts.','',
   'Paste a mint address. The agent pulls CoinGecko onchain',
   'data and checks the mint account on Solana RPC:','',
   '+ pools, liquidity, volume, FDV, pool age',
   '+ mint / freeze authority, holder concentration',
   '+ transparent 0–100 risk score, factor by factor','',
   'No invented numbers. Every figure names its source.']),
 'docs/shot-memo.png': slide('BONK memo — RELATIVELY CLEAN (20/100)',[
   'Price $0.00000186 · FDV $163.28M',
   'Liquidity $686.0K across 20 pools · 24h volume $374.4K',
   'Deepest pool: Bonk/USDC on Meteora (age 224 days)','',
   '+ Healthy liquidity            +0',
   '! Liquidity/FDV only 0.42%      +20',
   '+ Mint authority revoked        +0',
   '+ Freeze authority revoked      +0','',
   'Sources: CoinGecko GeckoTerminal API + Solana RPC']),
 'docs/slide-3.png': slide('Three surfaces, one engine',[
   'Web UI — paste a mint, get the memo','',
   'CLI agent — node src/cli.mjs <mint>','',
   'MCP server — vet_solana_token tool for',
   'Claude, Cursor and other agents','',
   '+ Watchlist re-checks with verdict changes',
   '+ Live trending-pools board, one-click vetting']),
 'docs/slide-4.png': slide('Why judges can trust it',[
   '+ Every number cited to its endpoint',
   '+ Authority parsed byte-by-byte from the mint account',
   '+ Zero dependencies · tests included',
   '+ Works without a key; Analyst key upgrades limits','',
   'sdwous.github.io/tailguard-agent']),
};
for(const [file,svg] of Object.entries(shots)){
  const png=new Resvg(svg,{fitTo:{mode:'width',value:1600}}).render().asPng();
  writeFileSync(file,png); console.log(file,png.length);
}
