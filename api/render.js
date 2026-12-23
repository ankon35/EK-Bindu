// সাইটের সব পাতা এখান থেকে যায় (vercel.json এর rewrites দেখুন)
import { loadData, withBody, renderPage, shell, siteUrl } from './_lib/site.js';

const send = (res, status, html, headers = {}) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
  res.end(html);
};

// একই IP থেকে খুব ঘন ঘন অনুরোধ (ক্যাশ এড়াতে এলোমেলো ?query দিয়ে) এলে ফাংশন আর ডেটাবেস বাঁচাতে 429।
// সাধারণ পাঠকের পাতা CDN ক্যাশ থেকে যায়, এখানে আসেই না; তাই সীমাটা শুধু অস্বাভাবিক ট্রাফিকে লাগে
const WINDOW = 60e3, LIMIT = 120, hits = new Map();
function limited(req) {
  const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  if (!ip) return false;
  const now = Date.now();
  if (hits.size > 5000) for (const [k, v] of hits) if (now - v.at > WINDOW) hits.delete(k);
  const h = hits.get(ip);
  if (!h || now - h.at > WINDOW) { hits.set(ip, { at: now, n: 1 }); return false; }
  return ++h.n > LIMIT;
}

export default async function handler(req, res) {
  if (limited(req)) return send(res, 429, '<!DOCTYPE html><html lang="bn"><meta charset="utf-8"><title>একটু পরে চেষ্টা করুন</title><p>অনেক বেশি অনুরোধ এসেছে, এক মিনিট পরে আবার চেষ্টা করুন।</p>', { 'Retry-After': '60', 'Cache-Control': 'no-store' });
  const url = new URL(req.url, 'http://x');
  const route = url.searchParams.get('route') || 'home';
  const arg = url.searchParams.get('arg') || null;

  if (route === 'admin') {
    return send(res, 200, shell({ title: 'অ্যাডমিন', admin: true }), { 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'public, max-age=0, s-maxage=3600' });
  }
  const page = route === 'section' || route === 'news' || route === 'search' || route === 'info' ? route : route === 'home' ? 'home' : 'news';
  const id = route === 'search' ? (url.searchParams.get('q') || '').slice(0, 100)
    : route === 'home' || route === 'section' || route === 'news' || route === 'info' ? arg : null; // অচেনা ঠিকানা → পাওয়া যায়নি
  let raw;
  try {
    raw = await loadData();
    if (page === 'news' && id) raw = await withBody(raw, id);
  } catch (e) {
    console.error('render: data', e.message);
    // সাময়িক সমস্যা: সার্চ ইঞ্জিনকে পরে আসতে বলি, মানুষ ব্রাউজারেই ডেটা পাবে
    return send(res, 503, shell({ title: 'Ekbindu News', robots: 'noindex' }), { 'Retry-After': '120', 'Cache-Control': 'no-store' });
  }
  const cat = route === 'home' ? (url.searchParams.get('cat') || '').slice(0, 60) : '';
  const { status, html } = renderPage({ raw, page, arg: id, base: siteUrl(req), cat });
  send(res, status, html, {
    'Cache-Control': status === 200 ? 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' : 'public, max-age=0, s-maxage=60',
    ...(status === 404 ? { 'X-Robots-Tag': 'noindex' } : {}),
  });
}
