/* GET /api/work: the portfolio as JSON (see _portfolio.mjs). Vercel keeps the answer for five minutes and refreshes it behind
   the scenes, so a new file in Drive shows within minutes and no visitor waits for Google. If Google fails, the last good
   answer stays. */
import { portfolio } from './_portfolio.mjs';

export async function GET() {
  try {
    const data = await portfolio();
    return Response.json(data, { headers: { 'Cache-Control': data.ok
      ? 'public, max-age=60, s-maxage=300, stale-while-revalidate=604800, stale-if-error=604800'
      : 'public, max-age=0, s-maxage=30' } });
  } catch (e) {
    console.error('[work]', e.message);
    return Response.json({ ok: false, reason: 'Google Drive did not answer', projects: [] }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
