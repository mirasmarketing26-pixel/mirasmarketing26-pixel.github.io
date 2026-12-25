/* GET /api/work-file?k=<key>&w=480|960|1600: a portfolio picture, passed through this site so a visitor's browser asks Google
   and YouTube for nothing until they press play. Only pictures on the current list are served. */
import { portfolio, keysOf, picture } from './_portfolio.mjs';

const WIDTHS = [480, 960, 1600];
let known = { at: 0, keys: new Set() };

async function allowed(k, origin) {
  if (known.keys.has(k)) return true;
  if (Date.now() - known.at < 20000) return false;
  // the cached list first: it costs nothing. A protected preview can't read itself, so it asks Drive
  const cached = await fetch(`${origin}/api/work`, { signal: AbortSignal.timeout(8000) }).then(r => (r.ok ? r.json() : null)).catch(() => null);
  let keys = cached?.ok ? keysOf(cached) : new Set();
  if (!keys.has(k)) keys = keysOf(await portfolio().catch(() => ({ projects: [] })));
  if (keys.size) known = { at: Date.now(), keys };
  return keys.has(k);
}

export async function GET(request) {
  const url = new URL(request.url), k = url.searchParams.get('k') || '', want = +url.searchParams.get('w') || 960;
  const w = WIDTHS.find(x => x >= want) || 1600;
  if (!k || k.length > 2000 || !(await allowed(k, url.origin))) return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'public, s-maxage=30' } });
  const p = await picture(k, w);
  if (!p) return new Response('Not ready', { status: 404, headers: { 'Cache-Control': 'public, s-maxage=60' } });
  return new Response(p.body, { headers: { 'Content-Type': p.type, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'public, max-age=86400, s-maxage=2592000, stale-while-revalidate=2592000' } });
}
