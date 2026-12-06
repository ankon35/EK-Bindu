// /ads.txt: সাইট সেটিংয়ের অ্যাডসেন্স পাবলিশার আইডি থেকে বানানো
import { loadData, adsTxt } from './_lib/site.js';

export default async function handler(req, res) {
  try {
    const txt = adsTxt(await loadData());
    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300, stale-while-revalidate=3600');
    res.end(txt);
  } catch (e) {
    console.error('ads.txt', e.message);
    res.statusCode = 503;
    res.setHeader('Retry-After', '300');
    res.end('ads.txt unavailable');
  }
}
