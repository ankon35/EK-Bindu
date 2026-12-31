// /api/card?id=... : একটা সংবাদের পুরো লেখা। পাঠকের ব্রাউজার এক সংবাদ থেকে আরেকটায় গেলে এটা ডাকে,
// Supabase কে না। উত্তর Vercel এর CDN এ ক্যাশ থাকে, তাই একই সংবাদ হাজারজন পড়লেও Supabase এ যায় খুব কম
import { cardBody, pageCache } from './_lib/site.js';

const ID_OK = /^[a-z0-9_-]{1,64}$/i;

export default async function handler(req, res) {
  const id = new URL(req.url, 'http://x').searchParams.get('id') || '';
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (!ID_OK.test(id)) { res.statusCode = 404; res.setHeader('Cache-Control', 'public, max-age=300'); return res.end('{}'); }
  try {
    const body = await cardBody(id);
    res.statusCode = body == null ? 404 : 200;
    pageCache(res, res.statusCode);
    res.setHeader('Cache-Control', body == null ? 'public, max-age=60, s-maxage=600' : 'public, max-age=30, s-maxage=1800, stale-while-revalidate=300');
    res.end(JSON.stringify(body == null ? {} : { body }));
  } catch (e) {
    console.error('card', e.message);
    res.statusCode = 503; res.setHeader('Cache-Control', 'no-store'); res.end('{}');
  }
}
