// সাইটের সব পাতা এখান থেকে যায় (vercel.json এর rewrites দেখুন)
import { loadData, renderPage, shell, siteUrl } from './_lib/site.js';

const send = (res, status, html, headers = {}) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
  res.end(html);
};

export default async function handler(req, res) {
  const url = new URL(req.url, 'http://x');
  const route = url.searchParams.get('route') || 'home';
  const arg = url.searchParams.get('arg') || null;

  if (route === 'admin') {
    return send(res, 200, shell({ title: 'অ্যাডমিন', admin: true }), { 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'public, max-age=0, s-maxage=3600' });
  }
  const page = route === 'section' || route === 'news' || route === 'search' ? route : route === 'home' ? 'home' : 'news';
  const id = route === 'search' ? (url.searchParams.get('q') || '').slice(0, 100)
    : route === 'home' || route === 'section' || route === 'news' ? arg : null; // অচেনা ঠিকানা → পাওয়া যায়নি
  let raw;
  try {
    raw = await loadData();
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
